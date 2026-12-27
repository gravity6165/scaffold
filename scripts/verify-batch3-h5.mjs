import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const BROKEN_TILE_LABELS = new Set(['调停课申', '分包商名']);
const DANGLING_SUFFIX_RE = /[名申]$/;

function runChecks(source) {
  const errors = [];

  if (source.includes('profile-role-btn-') || source.includes('profile-reset-btn')) {
    errors.push('Pure phone frame violation: demo role switcher or reset button found inside H5 profile screen');
  }
  if (/重置演示数据/.test(source)) {
    errors.push('Pure phone frame violation: reset demo data copy found inside H5 phone frame');
  }
  if (!source.includes('发起人：') || !source.includes('提交时间：') || !source.includes('申请事由：')) {
    errors.push('TPL-14 missing required decision slots (requester, submittedAt, reason)');
  }
  if (!source.includes('approval-addsign-btn') || !source.includes('approval-forward-btn')) {
    errors.push('TPL-14 missing add-sign or forward action controls');
  }
  if (!source.includes('notification-item-structured')) {
    errors.push('TPL-09 missing structured notification item layout');
  }
  if (!source.includes('data-workbench-nav-mode={workbenchNavMode}')) {
    errors.push('Workbench missing strict 2-mode navigation policy attribute');
  }
  if (!source.includes('break-words text-right font-medium leading-snug')) {
    errors.push('Profile screen missing Chinese subtitle/org wrapping fix');
  }
  if (!source.includes('function deriveShortTileLabel')) {
    errors.push('Issue #42 violation: UniversalMobileEngine missing deriveShortTileLabel helper');
  }
  if (!source.includes('{tile.shortLabel || tile.label}')) {
    errors.push('Issue #42 violation: workbench tiles must render tile.shortLabel || tile.label');
  }

  return errors;
}

export function checkBlueprintTileLabels(bp, bpName = 'blueprint') {
  const errors = [];
  const entityMap = new Map();
  for (const ent of Array.isArray(bp?.entities) ? bp.entities : []) {
    const id = String(ent?.id ?? ent?.key ?? '').trim();
    if (id) {
      entityMap.set(id, String(ent?.name ?? ent?.label ?? '').trim());
    }
  }
  for (const tile of Array.isArray(bp?.mobileWorkbenchTiles) ? bp.mobileWorkbenchTiles : []) {
    const label = String(tile?.label ?? '').trim();
    const shortLabel = String(tile?.shortLabel ?? '').trim();
    const targetEntity = String(tile?.targetEntity ?? tile?.entity ?? '').trim();
    const entName = entityMap.get(targetEntity) || '';
    if (BROKEN_TILE_LABELS.has(label) || (shortLabel && BROKEN_TILE_LABELS.has(shortLabel))) {
      errors.push(`${bpName}: truncated tile label "${label}" (entity=${targetEntity})`);
      continue;
    }
    if (
      entName &&
      label &&
      entName.startsWith(label) &&
      label.length < entName.length &&
      !shortLabel &&
      DANGLING_SUFFIX_RE.test(label)
    ) {
      errors.push(`${bpName}: tile "${label}" appears truncated from entity "${entName}" without shortLabel`);
    }
  }
  return errors;
}

function scanAllBlueprints() {
  const errors = [];
  const dirs = ['blueprints', 'overnight-lab/blueprints', 'overnight-lab/blind-tests'];
  let checked = 0;
  for (const rel of dirs) {
    const fullDir = path.join(ROOT, rel);
    if (!fs.existsSync(fullDir)) continue;
    for (const file of fs.readdirSync(fullDir).sort()) {
      if (!file.endsWith('.blueprint.json')) continue;
      const bp = JSON.parse(fs.readFileSync(path.join(fullDir, file), 'utf8'));
      checked += 1;
      errors.push(...checkBlueprintTileLabels(bp, `${rel}/${file}`));
    }
  }
  return { errors, checked };
}

function runSelfTest() {
  const badSample = `
    <div data-testid="profile-role-btn-admin">切换角色</div>
    <button data-testid="profile-reset-btn">重置演示数据</button>
    <div>{log.summary}</div>
  `;
  const redErrors = runChecks(badSample);
  if (redErrors.length < 6) {
    console.error(`SELF-TEST FAILED: expected red sample to trigger >=6 errors, got ${redErrors.length}`);
    process.exit(1);
  }

  const badBp = {
    entities: [{ id: 'class_change_req', name: '调停课申请' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '调停课申', targetEntity: 'class_change_req' }]
  };
  const redBpErrors = checkBlueprintTileLabels(badBp, 'bad.blueprint.json');
  if (redBpErrors.length === 0) {
    console.error('SELF-TEST FAILED: truncated tile label fixture was not caught');
    process.exit(1);
  }

  const goodSample = `
    <div>发起人：{owner}</div>
    <div>提交时间：{createdAt}</div>
    <div>申请事由：{reason}</div>
    <button data-testid="approval-addsign-btn">加签</button>
    <button data-testid="approval-forward-btn">转发</button>
    <div data-testid="notification-item-structured"></div>
    <section data-workbench-nav-mode={workbenchNavMode}></section>
    <span className="max-w-[65%] break-words text-right font-medium leading-snug">{title}</span>
    function deriveShortTileLabel(label: string) { return label; }
    <span>{tile.shortLabel || tile.label}</span>
  `;
  const greenErrors = runChecks(goodSample);
  if (greenErrors.length > 0) {
    console.error(`SELF-TEST FAILED: expected green sample to pass, got: ${greenErrors.join('; ')}`);
    process.exit(1);
  }

  const goodBp = {
    entities: [{ id: 'class_change_req', name: '调停课申请' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '调停课申请', shortLabel: '调停课', targetEntity: 'class_change_req' }]
  };
  const greenBpErrors = checkBlueprintTileLabels(goodBp, 'good.blueprint.json');
  if (greenBpErrors.length > 0) {
    console.error(`SELF-TEST FAILED: good blueprint tile label fixture failed: ${greenBpErrors.join('; ')}`);
    process.exit(1);
  }

  console.log(`SELF-TEST PASSED verify-batch3-h5 (red=${redErrors.length}+${redBpErrors.length} caught, green=0)`);
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const targetPath = path.join(ROOT, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx');
const source = fs.readFileSync(targetPath, 'utf8');
const errors = runChecks(source);
const bpScan = scanAllBlueprints();
errors.push(...bpScan.errors);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-batch3-h5: ${err}`);
  }
  process.exit(1);
}

console.log(`PASS verify-batch3-h5 (pure phone frame, TPL-14 decision slots, TPL-09 structured notifications, 2-mode workbench, Chinese wrapping, shortLabel gate, ${bpScan.checked} blueprints clean)`);
