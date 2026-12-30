import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const IS_WIN = process.platform === 'win32';
const NPM_BIN = IS_WIN ? 'npm.cmd' : 'npm';
const NPX_BIN = IS_WIN ? 'npx.cmd' : 'npx';

export const CI_LOCAL_STEPS = [
  { name: 'kernel-gates', phase: 'fast', bin: NPM_BIN, args: ['run', 'verify:kernel'], label: 'npm run verify:kernel' },
  { name: 'pr-evidence-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-pr-evidence.mjs', '--self-test'], label: 'node scripts/verify-pr-evidence.mjs --self-test' },
  { name: 'workflow-lock-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-workflow-lock.mjs', '--self-test'], label: 'node scripts/verify-workflow-lock.mjs --self-test' },
  { name: 'archetype-parity-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-archetype-runtime-parity.mjs', '--self-test'], label: 'node scripts/verify-archetype-runtime-parity.mjs --self-test' },
  { name: 'archetype-parity', phase: 'fast', bin: process.execPath, args: ['scripts/verify-archetype-runtime-parity.mjs'], label: 'node scripts/verify-archetype-runtime-parity.mjs' },
  { name: 'copy-wall', phase: 'fast', bin: process.execPath, args: ['scripts/verify-copy-wall.mjs'], label: 'node scripts/verify-copy-wall.mjs' },
  { name: 'visual-qa-redlines-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-visual-qa-redlines.mjs', '--self-test'], label: 'node scripts/verify-visual-qa-redlines.mjs --self-test' },
  { name: 'visual-qa-redlines', phase: 'fast', bin: process.execPath, args: ['scripts/verify-visual-qa-redlines.mjs'], label: 'node scripts/verify-visual-qa-redlines.mjs' },
  { name: 'retired-slug-guard-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-retired-slug-guard.mjs', '--self-test'], label: 'node scripts/verify-retired-slug-guard.mjs --self-test' },
  { name: 'retired-slug-guard', phase: 'fast', bin: process.execPath, args: ['scripts/verify-retired-slug-guard.mjs'], label: 'node scripts/verify-retired-slug-guard.mjs' },
  { name: 'h5-ui-hygiene', phase: 'fast', bin: process.execPath, args: ['scripts/verify-h5-ui-hygiene.mjs'], label: 'node scripts/verify-h5-ui-hygiene.mjs' },
  { name: 'batch3-h5', phase: 'fast', bin: process.execPath, args: ['scripts/verify-batch3-h5.mjs'], label: 'node scripts/verify-batch3-h5.mjs' },
  { name: 'seed-domain-purity-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-seed-domain-purity.mjs', '--self-test'], label: 'node scripts/verify-seed-domain-purity.mjs --self-test' },
  { name: 'react-hooks-order-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-react-hooks-order.mjs', '--self-test'], label: 'node scripts/verify-react-hooks-order.mjs --self-test' },
  { name: 'human-naming-self-test', phase: 'fast', bin: process.execPath, args: ['scripts/verify-human-naming.mjs', '--self-test'], label: 'node scripts/verify-human-naming.mjs --self-test' },
  { name: 'eval-e2e-self-test', phase: 'fast', bin: NPM_BIN, args: ['run', 'eval:e2e:self-test'], label: 'npm run eval:e2e:self-test' },
  { name: 'blind-tests-compile', phase: 'heavy', bin: process.execPath, args: ['scripts/verify-blind-tests-compile.mjs'], label: 'node scripts/verify-blind-tests-compile.mjs' },
  { name: 'tsc-pc', phase: 'tsc', bin: NPX_BIN, args: ['--workspace=apps/pc-admin', 'tsc', '--noEmit'], label: 'npx --workspace=apps/pc-admin tsc --noEmit' },
  { name: 'tsc-h5', phase: 'tsc', bin: NPX_BIN, args: ['--workspace=apps/h5-mobile', 'tsc', '--noEmit'], label: 'npx --workspace=apps/h5-mobile tsc --noEmit' },
  { name: 'build-pc', phase: 'build', bin: NPM_BIN, args: ['run', 'build:pc'], label: 'npm run build:pc' },
  { name: 'build-h5', phase: 'build', bin: NPM_BIN, args: ['run', 'build:h5'], label: 'npm run build:h5' }
];

function runStepAsync(step) {
  return new Promise((resolve) => {
    const stepStart = Date.now();
    const useShell = IS_WIN && (step.bin.endsWith('.cmd') || step.bin.endsWith('.bat'));
    const child = spawn(step.bin, step.args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: useShell
    });
    let output = '';
    child.stdout.on('data', (d) => { output += d.toString(); });
    child.stderr.on('data', (d) => { output += d.toString(); });
    child.on('close', (code) => {
      resolve({
        step,
        code: typeof code === 'number' ? code : 1,
        elapsed: Date.now() - stepStart,
        output
      });
    });
  });
}

async function runPool(steps, concurrency) {
  let cursor = 0;
  const results = [];
  async function worker() {
    while (cursor < steps.length) {
      const idx = cursor;
      cursor += 1;
      const res = await runStepAsync(steps[idx]);
      results[idx] = res;
      if (res.code !== 0) {
        console.error(`FAIL [ci:local] ${res.step.name} exited with code ${res.code} (${res.elapsed}ms)`);
        if (res.output) process.stderr.write(res.output);
      } else {
        console.log(`PASS [ci:local] ${res.step.name} (${res.elapsed}ms)`);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, steps.length) }, () => worker()));
  const failed = results.find((r) => r.code !== 0);
  if (failed) process.exit(failed.code);
}

async function runAll() {
  const startedAt = Date.now();
  const mechanicalOnly = process.argv.includes('--mechanical-only');
  const cpus = Math.max(2, os.cpus().length);
  const fastSteps = CI_LOCAL_STEPS.filter((s) => s.phase === 'fast');
  const heavySteps = CI_LOCAL_STEPS.filter((s) => s.phase === 'heavy');
  const tscSteps = CI_LOCAL_STEPS.filter((s) => s.phase === 'tsc');
  const buildSteps = CI_LOCAL_STEPS.filter((s) => s.phase === 'build');

  await runPool(fastSteps, Math.min(4, cpus));
  await runPool(heavySteps, 1);
  if (!mechanicalOnly) {
    await runPool(tscSteps, 2);
    await runPool(buildSteps, 2);
  }
  const ranCount = mechanicalOnly ? fastSteps.length + heavySteps.length : CI_LOCAL_STEPS.length;
  console.log(`ALL ${ranCount}/${ranCount} CI:LOCAL CHECKS PASSED (${Date.now() - startedAt}ms)`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  runAll().catch((e) => { console.error(e); process.exit(1); });
}
