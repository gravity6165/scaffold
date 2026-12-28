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
  if (/['"`]系统用户['"`]/.test(source) || /['"`]常规业务流转审批申请['"`]/.test(source)) {
    errors.push('Issue #77 violation: hardcoded fake fallback literals found in H5 approval screen');
  }
  if (!source.includes('resolveFieldLabel(k, entity, entityFieldLabels)')) {
    errors.push('Issue #77 violation: BlueprintApprovalScreen must resolve field labels via resolveFieldLabel(k, entity, entityFieldLabels)');
  }
  if (!source.includes('entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}')) {
    errors.push('Issue #77 violation: BlueprintApprovalScreen call site must pass entityFieldLabels');
  }
  if (
    !source.includes('审批决策') ||
    !source.includes('查看详情') ||
    !source.includes('确认同意') ||
    !source.includes('确认驳回')
  ) {
    errors.push('Issue #77 violation: BlueprintApprovalScreen must mirror ApprovalActionView structure (查看详情, 审批决策, 确认同意, 确认驳回)');
  }
  if (!source.includes('bundle.manifest.shortName') || !source.includes('bundle.manifest.shortTitle')) {
    errors.push('Issue #77 violation: getWorkspaceTitle must prefer manifest.shortName / manifest.shortTitle');
  }
  if (!source.includes('snapshot.auditLogs.length > 0 ?') || source.includes('当前暂无操作记录')) {
    errors.push('Issue #77 violation: empty recent activity placeholder must be omitted when auditLogs is empty');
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
    <span>{record.owner ?? '系统用户'}</span>
    <span>{record.reason ?? '常规业务流转审批申请'}</span>
    <span>当前暂无操作记录</span>
    <div>{log.summary}</div>
  `;
  const redErrors = runChecks(badSample);
  if (redErrors.length < 8) {
    console.error(`SELF-TEST FAILED: expected red sample to trigger >=8 errors, got ${redErrors.length}`);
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
    const t = bundle.manifest.shortName || bundle.manifest.shortTitle;
    const lbl = resolveFieldLabel(k, entity, entityFieldLabels);
    const prop = 'entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}';
    <div>查看详情 审批决策 确认同意 确认驳回</div>
    {snapshot.auditLogs.length > 0 ? <section>近期动态</section> : null}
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

console.log(`PASS verify-batch3-h5 (pure phone frame, Issue #77 shortName/approval/activity parity, TPL-09 structured notifications, 2-mode workbench, Chinese wrapping, shortLabel gate, ${bpScan.checked} blueprints clean)`);
