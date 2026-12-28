import fs from 'node:fs';
import path from 'node:path';

const RUNTIME_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.jsx']);
const IGNORE_DIRS = new Set(['node_modules', '.next', 'out', 'dist', '.git']);

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) {
    return acc;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else if (RUNTIME_EXTS.has(path.extname(entry.name))) {
      acc.push(full);
    }
  }
  return acc;
}

export function checkNoBackToListWording(filePath, content) {
  const issues = [];
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('返回列表')) {
      issues.push(`${filePath}:${idx + 1}: forbidden wording "返回列表" (use "返回")`);
    }
  });
  return issues;
}

export function checkH5ViteBase(filePath, content) {
  const hardcodedRootBase = /base\s*:\s*['"]\/['"]/;
  if (hardcodedRootBase.test(content)) {
    return [`${filePath}: hardcoded "base: '/'" breaks subpath preview deployment`];
  }
  return [];
}

export function checkDeployHubWorkflow(filePath, content) {
  const issues = [];
  if (/<slug>|&lt;slug&gt;/i.test(content)) {
    issues.push(`${filePath}: literal "<slug>" placeholder found in hub workflow`);
  }
  const anchorMatches = content.match(/<a\b[^>]*>/gi) || [];
  const hubLinks = anchorMatches.filter(
    (tag) => tag.includes('/{slug}/') || /class\s*=\s*["'][^"']*\bbtn\b/i.test(tag)
  );
  for (const tag of hubLinks) {
    if (!/target\s*=\s*["']_blank["']/i.test(tag)) {
      issues.push(`${filePath}: hub link missing target="_blank": ${tag}`);
    }
  }
  return issues;
}

export function checkApprovalDetailRendering(filePath, content) {
  const hasRecordRef =
    /\bselectedRecord\b/.test(content) ||
    /\bselectedRow\.record\b/.test(content) ||
    /\bdetailFields\b/.test(content) ||
    /\bObject\.entries\s*\(/.test(content) ||
    /\bfieldDefs\b/.test(content) ||
    /\bbundle\.entityFields\b/.test(content);
  const hasDetailContainer =
    /<dl\b/i.test(content) ||
    /\bDescriptions\b/.test(content) ||
    /data-testid=["']approval-record-details["']/.test(content) ||
    /\bformatCellValue\s*\(\s*(?:selectedRecord|value|raw|val|entry)/.test(content);
  if (!hasRecordRef && !hasDetailContainer) {
    return [`${filePath}: selected record details are not rendered (only summary header + textarea)`];
  }
  return [];
}

export function auditRoot(rootDir) {
  const violations = [];
  const runtimeDir = path.join(rootDir, 'apps', 'pc-admin', 'src', 'components', 'runtime');
  for (const file of walkFiles(runtimeDir)) {
    const rel = path.relative(rootDir, file);
    const content = fs.readFileSync(file, 'utf8');
    violations.push(...checkNoBackToListWording(rel, content));
  }

  const viteRel = path.join('apps', 'h5-mobile', 'vite.config.ts');
  const vitePath = path.join(rootDir, viteRel);
  if (fs.existsSync(vitePath)) {
    violations.push(...checkH5ViteBase(viteRel, fs.readFileSync(vitePath, 'utf8')));
  }

  const wfRel = path.join('.github', 'workflows', 'deploy-cloudflare-pages.yml');
  const wfPath = path.join(rootDir, wfRel);
  if (fs.existsSync(wfPath)) {
    violations.push(...checkDeployHubWorkflow(wfRel, fs.readFileSync(wfPath, 'utf8')));
  }

  const approvalRel = path.join(
    'apps',
    'pc-admin',
    'src',
    'components',
    'runtime',
    'BlueprintApprovalCenterPage.tsx'
  );
  const approvalPath = path.join(rootDir, approvalRel);
  if (fs.existsSync(approvalPath)) {
    violations.push(...checkApprovalDetailRendering(approvalRel, fs.readFileSync(approvalPath, 'utf8')));
  }

  return violations;
}

function runSelfTest() {
  const redBackToList = checkNoBackToListWording('runtime/UniversalSurfaceEngine.tsx', '<button>返回列表</button>');
  const redViteBase = checkH5ViteBase('apps/h5-mobile/vite.config.ts', "export default defineConfig({ base: '/' });");
  const redHubSlug = checkDeployHubWorkflow(
    '.github/workflows/deploy-cloudflare-pages.yml',
    '<p class="sub">共 3 个实例 <code>/&lt;slug&gt;/</code></p><a class="btn primary" href="/{slug}/" target="_blank">PC</a>'
  );
  const redHubTarget = checkDeployHubWorkflow(
    '.github/workflows/deploy-cloudflare-pages.yml',
    '<a class="btn primary" href="/{slug}/">PC 管理端</a>'
  );
  const redApproval = checkApprovalDetailRendering(
    'BlueprintApprovalCenterPage.tsx',
    '<div><div>{selectedRow.title}</div><textarea value={comment} /></div>'
  );

  const greenBackToList = checkNoBackToListWording('runtime/UniversalSurfaceEngine.tsx', '<button>返回</button>');
  const greenViteBase = checkH5ViteBase(
    'apps/h5-mobile/vite.config.ts',
    "export default defineConfig({ base: process.env.VITE_BASE_PATH || './' });"
  );
  const greenHub = checkDeployHubWorkflow(
    '.github/workflows/deploy-cloudflare-pages.yml',
    '<p class="sub">共 3 个独立业务实例</p><a class="btn primary" href="/{slug}/" target="_blank" rel="noopener noreferrer">PC 管理端</a><a class="btn" href="/{slug}/h5/" target="_blank" rel="noopener noreferrer">H5 移动端</a>'
  );
  const greenApproval = checkApprovalDetailRendering(
    'BlueprintApprovalCenterPage.tsx',
    '<dl data-testid="approval-record-details">{Object.entries(selectedRecord).map(([k, value]) => <div key={k}><dt>{k}</dt><dd>{formatCellValue(value)}</dd></div>)}</dl>'
  );

  const redChecks = {
    redBackToList: redBackToList.length > 0,
    redViteBase: redViteBase.length > 0,
    redHubSlug: redHubSlug.length > 0,
    redHubTarget: redHubTarget.length > 0,
    redApproval: redApproval.length > 0
  };
  const greenChecks = {
    greenBackToList: greenBackToList.length === 0,
    greenViteBase: greenViteBase.length === 0,
    greenHub: greenHub.length === 0,
    greenApproval: greenApproval.length === 0
  };

  const allRed = Object.values(redChecks).every(Boolean);
  const allGreen = Object.values(greenChecks).every(Boolean);

  if (!allRed || !allGreen) {
    console.error('FAIL verify-visual-qa-redlines self-test', JSON.stringify({ redChecks, greenChecks }));
    process.exit(1);
  }

  console.log(
    `PASS verify-visual-qa-redlines self-test (redBackToList=${redChecks.redBackToList} redViteBase=${redChecks.redViteBase} redHubSlug=${redChecks.redHubSlug} redHubTarget=${redChecks.redHubTarget} redApproval=${redChecks.redApproval} green=true)`
  );
}

function parseRootArg() {
  const idx = process.argv.indexOf('--root');
  if (idx >= 0 && process.argv[idx + 1]) {
    return path.resolve(process.argv[idx + 1]);
  }
  return process.cwd();
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isCliEntry) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }

  const rootDir = parseRootArg();
  const violations = auditRoot(rootDir);
  if (violations.length > 0) {
    console.error(`FAIL verify-visual-qa-redlines (${violations.length} violation(s)):`);
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }
  console.log('PASS verify-visual-qa-redlines (all 4 visual QA redline checks clean)');
}
