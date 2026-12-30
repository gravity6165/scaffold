import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { evaluateRollbackCircuitBreaker } from './lib/live-smoke-oracle.mjs';

const __filename = fileURLToPath(import.meta.url);

async function cfRequest(url, token, method = 'GET') {
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    throw new Error(`Cloudflare API ${method} ${url} failed (${res.status}): ${JSON.stringify(data.errors || data)}`);
  }
  return data.result;
}

export async function findPreviousHealthyDeployment(deployments, currentDeploymentId = '') {
  const list = Array.isArray(deployments) ? deployments : [];
  for (const dep of list) {
    if (!dep || !dep.id) continue;
    if (currentDeploymentId && dep.id === currentDeploymentId) continue;
    if (dep.environment !== 'production') continue;
    const status = dep.latest_stage?.status;
    if (status === 'success') {
      return dep;
    }
  }
  return null;
}

async function runLiveRollback() {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID || '';
  const apiToken = process.env.CLOUDFLARE_API_TOKEN || '';
  const projectName = process.env.CF_PROJECT_NAME || 'scaffold-preview';
  const failedSha = process.env.GITHUB_SHA || '';
  const repo = process.env.GITHUB_REPOSITORY || 'gravity6165/scaffold';
  const lastRollbackSha = process.env.LAST_ROLLBACK_SHA || '';
  const lastRollbackIso = process.env.LAST_ROLLBACK_ISO || '';

  const breaker = evaluateRollbackCircuitBreaker({
    failedSha,
    lastRollbackSha,
    lastRollbackIso
  });
  if (!breaker.allowRollback) {
    console.log(`CIRCUIT_BREAKER_TRIPPED: ${breaker.reason}${breaker.remainingSec ? ` (${breaker.remainingSec}s remaining)` : ''}`);
    process.exit(0);
  }

  if (!accountId || !apiToken) {
    throw new Error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN');
  }

  const listUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/deployments?per_page=10`;
  const deployments = await cfRequest(listUrl, apiToken, 'GET');
  const currentId = deployments?.[0]?.id || '';
  const prevDep = await findPreviousHealthyDeployment(deployments, currentId);
  if (!prevDep) {
    throw new Error('No previous healthy production Cloudflare Pages deployment found for rollback');
  }

  const rollbackUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${projectName}/deployments/${prevDep.id}/rollback`;
  await cfRequest(rollbackUrl, apiToken, 'POST');
  console.log(`CLOUDFLARE_PAGES_ROLLED_BACK: ${currentId} -> ${prevDep.id} (${prevDep.url || projectName})`);

  const shortSha = failedSha.slice(0, 7) || 'unknown';
  const revertBranch = `revert/auto-smoke-${shortSha}`;
  if (failedSha && process.env.GH_TOKEN) {
    execFileSync('git', ['config', 'user.name', 'github-actions[bot]'], { stdio: 'inherit' });
    execFileSync('git', ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'], { stdio: 'inherit' });
    execFileSync('git', ['checkout', '-B', revertBranch, 'origin/main'], { stdio: 'inherit' });
    const parents = execFileSync('git', ['rev-list', '--parents', '-n', '1', failedSha], { encoding: 'utf8' }).trim().split(/\s+/);
    const revertArgs = parents.length > 2 ? ['revert', '--no-edit', '-m', '1', failedSha] : ['revert', '--no-edit', failedSha];
    execFileSync('git', revertArgs, { stdio: 'inherit' });
    execFileSync('git', ['push', '-u', 'origin', revertBranch], { stdio: 'inherit' });
    execFileSync(
      'gh',
      [
        'pr',
        'create',
        '--repo',
        repo,
        '--base',
        'main',
        '--head',
        revertBranch,
        '--title',
        `revert: auto-rollback ${shortSha} after post-deploy live smoke failure`,
        '--body',
        `Post-deploy live smoke failed twice on \`${failedSha}\`.\n\n- Cloudflare Pages rolled back to previous healthy deployment \`${prevDep.id}\`.\n- Circuit breaker recorded for SHA \`${failedSha}\` (30-min cooldown, max 1 rollback per SHA).`
      ],
      { stdio: 'inherit' }
    );
  }
}

async function runSelfTest() {
  const sample = [
    { id: 'dep-new', environment: 'production', latest_stage: { status: 'success' } },
    { id: 'dep-preview', environment: 'preview', latest_stage: { status: 'success' } },
    { id: 'dep-bad', environment: 'production', latest_stage: { status: 'failure' } },
    { id: 'dep-good-prev', environment: 'production', latest_stage: { status: 'success' } }
  ];
  const prev = await findPreviousHealthyDeployment(sample, 'dep-new');
  if (!prev || prev.id !== 'dep-good-prev') {
    console.error('FAIL findPreviousHealthyDeployment:', prev);
    process.exit(1);
  }
  console.log('PASS cf-pages-rollback --self-test (selected dep-good-prev, skipped current/preview/failed)');
}

if (process.argv[1] && process.argv[1].endsWith('cf-pages-rollback.mjs')) {
  if (process.argv.includes('--self-test')) {
    runSelfTest().catch((e) => { console.error(e); process.exit(1); });
  } else {
    runLiveRollback().catch((e) => { console.error(e); process.exit(1); });
  }
}
