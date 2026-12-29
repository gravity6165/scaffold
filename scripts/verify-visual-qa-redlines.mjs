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
  if (/class\s*=\s*["']slug["']|<code[^>]*>\s*\{(?:slug|item\.id)\}\s*<\/code>|<code[^>]*>\s*\$\{item\.id\}\s*<\/code>/i.test(content)) {
    issues.push(`${filePath}: raw slug pill badge rendered on preview hub card`);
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

export function checkApprovalHeaderCodeParity(filePath, content) {
  if (!/\binferRecordCode\b/.test(content) || !/\bdisplayCode\b/.test(content)) {
    return [`${filePath}: approval center header must derive display code from inferRecordCode()`];
  }
  return [];
}

export function checkApprovalLabelDisambiguation(filePath, content) {
  if (!/labelCounts/.test(content)) {
    return [`${filePath}: extractApprovalDetailFields must disambiguate duplicate field labels`];
  }
  return [];
}

export function checkSeedNoRawTokensOrCcyCollision(entityId, rows) {
  const issues = [];
  const currencyCodes = new Set(['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'SGD']);
  for (const [idx, row] of (rows || []).entries()) {
    for (const [k, v] of Object.entries(row || {})) {
      if (typeof v === 'string') {
        if (/^fieldChanged-\d+$/i.test(v)) {
          issues.push(`${entityId}[${idx}].${k}: raw placeholder token "${v}"`);
        }
        if (/(?:amount|amt|cost|price|diff|refundable|fee|debit|credit)(?:order|base|quote|settlement)?ccy$/i.test(k) && currencyCodes.has(v.trim().toUpperCase())) {
          issues.push(`${entityId}[${idx}].${k}: currency code "${v}" leaked into numeric amount field`);
        }
      }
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

export function checkH5MultiSegmentHashGuard(filePath, content) {
  const hasRedirect = /window\.location\.replace/.test(content) && /#/.test(content);
  if (!hasRedirect) {
    return [`${filePath}: missing multi-segment route hash redirect guard for relative base './'`];
  }
  return [];
}

export function checkH5EngineParity(filePath, content) {
  const violations = [];
  if (!/raw\.hasConditionalBranch\s*===\s*true/.test(content)) {
    violations.push(`${filePath}: isEntityExplicitWizard must honor raw.hasConditionalBranch === true`);
  }
  if (!/raw\.lineItems/.test(content)) {
    violations.push(`${filePath}: inferEntitiesFromBundle must normalize raw.lineItems into subTables`);
  }
  if (!/raw\.tileId/.test(content)) {
    violations.push(`${filePath}: resolveTiles must read raw.tileId from MOBILE_WORKBENCH_TILES`);
  }
  return violations;
}

export function checkPcListAutoFilters(filePath, content) {
  const violations = [];
  if (!/\bderiveListFilters\b/.test(content)) {
    violations.push(`${filePath}: PC list toolbar must auto-derive enum/date filters via deriveListFilters() in listFilterHelpers.ts`);
  }
  if (!/list-more-filters-toggle/.test(content)) {
    violations.push(`${filePath}: PC list toolbar must render BlueprintListFilterToolbar with collapsible "更多筛选" toggle`);
  }
  if (!/list-reset-filters/.test(content)) {
    violations.push(`${filePath}: PC list toolbar must render BlueprintListFilterToolbar with one-click "重置筛选" action`);
  }
  if (!/createdAt/.test(content) || !/updatedAt/.test(content)) {
    violations.push(`${filePath}: deriveListFilters() must fall back to createdAt/updatedAt when no explicit business date column exists`);
  }
  return violations;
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
    const approvalContent = fs.readFileSync(approvalPath, 'utf8');
    violations.push(...checkApprovalDetailRendering(approvalRel, approvalContent));
    violations.push(...checkApprovalHeaderCodeParity(approvalRel, approvalContent));
  }

  const hubScriptRel = path.join('scripts', 'build-preview-hub.mjs');
  const hubScriptPath = path.join(rootDir, hubScriptRel);
  if (fs.existsSync(hubScriptPath)) {
    violations.push(...checkDeployHubWorkflow(hubScriptRel, fs.readFileSync(hubScriptPath, 'utf8')));
  }

  const fmtRel = path.join('apps', 'pc-admin', 'src', 'components', 'runtime', 'surfaceFormatters.ts');
  const fmtPath = path.join(rootDir, fmtRel);
  if (fs.existsSync(fmtPath)) {
    violations.push(...checkApprovalLabelDisambiguation(fmtRel, fs.readFileSync(fmtPath, 'utf8')));
  }

  const h5IndexRel = path.join('apps', 'h5-mobile', 'index.html');
  const h5IndexPath = path.join(rootDir, h5IndexRel);
  if (fs.existsSync(h5IndexPath)) {
    violations.push(...checkH5MultiSegmentHashGuard(h5IndexRel, fs.readFileSync(h5IndexPath, 'utf8')));
  }

  const h5EngineRel = path.join('apps', 'h5-mobile', 'src', 'views', 'runtime', 'UniversalMobileEngine.tsx');
  const h5EnginePath = path.join(rootDir, h5EngineRel);
  if (fs.existsSync(h5EnginePath)) {
    violations.push(...checkH5EngineParity(h5EngineRel, fs.readFileSync(h5EnginePath, 'utf8')));
  }

  const pcEngineRel = path.join('apps', 'pc-admin', 'src', 'components', 'runtime', 'UniversalSurfaceEngine.tsx');
  const pcEnginePath = path.join(rootDir, pcEngineRel);
  const pcToolbarRel = path.join('apps', 'pc-admin', 'src', 'components', 'runtime', 'BlueprintListFilterToolbar.tsx');
  const pcToolbarPath = path.join(rootDir, pcToolbarRel);
  const pcHelperRel = path.join('apps', 'pc-admin', 'src', 'components', 'runtime', 'listFilterHelpers.ts');
  const pcHelperPath = path.join(rootDir, pcHelperRel);
  if (fs.existsSync(pcEnginePath)) {
    const combinedPcFilterSource =
      fs.readFileSync(pcEnginePath, 'utf8') +
      (fs.existsSync(pcToolbarPath) ? '\n' + fs.readFileSync(pcToolbarPath, 'utf8') : '') +
      (fs.existsSync(pcHelperPath) ? '\n' + fs.readFileSync(pcHelperPath, 'utf8') : '');
    violations.push(...checkPcListAutoFilters(pcEngineRel, combinedPcFilterSource));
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
  const redHubRawSlugPill = checkDeployHubWorkflow(
    '.github/workflows/deploy-cloudflare-pages.yml',
    '<code class="slug">{slug}</code><a class="btn primary" href="/{slug}/" target="_blank" rel="noopener noreferrer">PC</a>'
  );
  const redHeaderCodeParity = checkApprovalHeaderCodeParity(
    'BlueprintApprovalCenterPage.tsx',
    '<span>{selectedRow.recordId}</span>'
  );
  const redLabelDisambig = checkApprovalLabelDisambiguation(
    'surfaceFormatters.ts',
    'export function extractApprovalDetailFields() { return items; }'
  );
  const redH5HashGuard = checkH5MultiSegmentHashGuard('apps/h5-mobile/index.html', '<html><head><title>App</title></head></html>');
  const greenH5HashGuard = checkH5MultiSegmentHashGuard('apps/h5-mobile/index.html', "<script>window.location.replace('/#' + p);</script>");
  const redH5Engine = checkH5EngineParity('UniversalMobileEngine.tsx', 'function resolveTiles() { return raw.id; }');
  const greenH5Engine = checkH5EngineParity('UniversalMobileEngine.tsx', 'if (raw.hasConditionalBranch === true) return true; const li = raw.lineItems; const id = raw.tileId;');
  const redPcListFilters = checkPcListAutoFilters('UniversalSurfaceEngine.tsx', '<Input /><SegmentedFilter />');
  const greenPcListFilters = checkPcListAutoFilters('UniversalSurfaceEngine.tsx', 'const f = deriveListFilters(a, b); const x = "list-more-filters-toggle list-reset-filters createdAt updatedAt";');
  const redSeedTokens = checkSeedNoRawTokensOrCcyCollision('sales_order', [
    { grossAmountOrderCcy: 'CNY', fieldChanged: 'fieldChanged-01' }
  ]);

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

  const greenHeaderCodeParity = checkApprovalHeaderCodeParity(
    'BlueprintApprovalCenterPage.tsx',
    'const displayCode = inferRecordCode(selectedRecord); return <span>{displayCode}</span>;'
  );
  const greenLabelDisambig = checkApprovalLabelDisambiguation(
    'surfaceFormatters.ts',
    'const labelCounts = new Map(); return items;'
  );
  const greenSeedTokens = checkSeedNoRawTokensOrCcyCollision('sales_order', [
    { orderCurrency: 'CNY', grossAmountOrderCcy: 1280.5, fieldChanged: '销售挂牌价' }
  ]);

  const redChecks = {
    redBackToList: redBackToList.length > 0,
    redViteBase: redViteBase.length > 0,
    redHubSlug: redHubSlug.length > 0,
    redHubRawSlugPill: redHubRawSlugPill.length > 0,
    redHubTarget: redHubTarget.length > 0,
    redApproval: redApproval.length > 0,
    redHeaderCodeParity: redHeaderCodeParity.length > 0,
    redLabelDisambig: redLabelDisambig.length > 0,
    redSeedTokens: redSeedTokens.length >= 2,
    redH5HashGuard: redH5HashGuard.length > 0,
    redH5Engine: redH5Engine.length === 3,
    redPcListFilters: redPcListFilters.length === 4
  };
  const greenChecks = {
    greenBackToList: greenBackToList.length === 0,
    greenViteBase: greenViteBase.length === 0,
    greenHub: greenHub.length === 0,
    greenApproval: greenApproval.length === 0,
    greenHeaderCodeParity: greenHeaderCodeParity.length === 0,
    greenLabelDisambig: greenLabelDisambig.length === 0,
    greenSeedTokens: greenSeedTokens.length === 0,
    greenH5HashGuard: greenH5HashGuard.length === 0,
    greenH5Engine: greenH5Engine.length === 0,
    greenPcListFilters: greenPcListFilters.length === 0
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
