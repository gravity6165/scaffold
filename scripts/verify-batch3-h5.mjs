import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const BROKEN_TILE_LABELS = new Set(['调停课申', '分包商名']);
const DANGLING_SUFFIX_RE = /[名申与及的和]$/;
const CJK_RE = /[\u4e00-\u9fff]/;

export function runChecks(source) {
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
  if (/近期动态|最近动态|当前暂无操作记录/.test(source)) {
    errors.push('H5 template purity violation: UniversalMobileEngine must NOT render 近期动态/最近动态 cards outside TPL-09 Messages tab (remove from workbench/todo)');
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
  if (!source.includes('whitespace-nowrap truncate')) {
    errors.push('Tile single-line violation: workbench tiles must use whitespace-nowrap truncate for single-line labels');
  }
  if (!source.includes('grid-cols-6') || !source.includes('grid-cols-4')) {
    errors.push('Fold-safe grid violation: workbench must use 4 columns on phone (grid-cols-4) and 6 columns on foldable (grid-cols-6)');
  }
  if (!source.includes('data-testid="workbench-category-group"') && !source.includes('data-testid={`workbench-category-group-')) {
    errors.push('TPL-04 grouped cards violation: workbench must split tiles into grouped category cards');
  }
  if (source.includes('bundle-reset-btn') || source.includes('bundle-clock-btn')) {
    errors.push('Right-panel minimalism violation: externalControlStrip must NOT contain bundle-reset-btn or bundle-clock-btn (role switcher only)');
  }
  if (!source.includes('resetAllData')) {
    errors.push('Global reset violation: UniversalMobileEngine onResetDemoData must reset both BlueprintRuntimeStore and h5Store (resetAllData)');
  }
  if (
    !source.includes('data-testid="l2-dual-tab-bar"') ||
    !source.includes('新增填报') ||
    !source.includes('历史记录')
  ) {
    errors.push('TPL-47 dual-tab violation: L2 business screen must render 新增填报 / 历史记录 dual-tab bar');
  }
  if (
    !source.includes("testId: 'h5-tab-workspace'") ||
    !source.includes("testId: 'h5-tab-im-list'") ||
    !source.includes("testId: 'h5-tab-inbox'") ||
    !source.includes("testId: 'h5-tab-profile'")
  ) {
    errors.push('Phase3 TPL tab testid violation: bottom 4 tabs must align to h5-tab-workspace / h5-tab-im-list / h5-tab-inbox / h5-tab-profile');
  }
  const l1TplMatches = source.match(/data-template-id=\{l1TemplateId\}/g) || [];
  if (l1TplMatches.length < 3) {
    errors.push(`Phase3 TPL-04/06/09 violation: L1 inline tabs must declare data-template-id={l1TemplateId} (found ${l1TplMatches.length})`);
  }
  if (!source.includes('data-testid="notifications-view"')) {
    errors.push('Phase3 TPL-09 violation: messages tab must expose data-testid="notifications-view"');
  }
  if (!source.includes("from '../DetailView'") || !source.includes('<DetailView')) {
    errors.push('H5 template reuse violation: UniversalMobileEngine must import and render official DetailView from apps/h5-mobile/src/views/DetailView.tsx instead of hand-writing a custom detail screen');
  }
  if (source.includes('function BlueprintDetailScreen')) {
    errors.push('H5 template reuse violation: hand-written BlueprintDetailScreen is forbidden; mount DetailView from apps/h5-mobile/src/views/DetailView.tsx via h5TemplateAdapters.ts');
  }
  if (!source.includes("from '../InboxView'") || !source.includes('<InboxView')) {
    errors.push('H5 template reuse violation: UniversalMobileEngine must import and render official InboxView from apps/h5-mobile/src/views/InboxView.tsx instead of hand-writing a custom todo tab');
  }
  if (source.includes('data-testid="blueprint-todo-tab"')) {
    errors.push('H5 template reuse violation: hand-written blueprint-todo-tab is forbidden; mount InboxView from apps/h5-mobile/src/views/InboxView.tsx via h5TemplateAdapters.ts');
  }
  if (!source.includes('data-template-id="TPL-14"')) {
    errors.push('Phase3 L2 template marker violation: approval screen must declare data-template-id TPL-14');
  }
  if (!source.includes("from './h5Routing'")) {
    errors.push('Phase3 routing violation: UniversalMobileEngine must import routing helpers from ./h5Routing');
  }

  return errors;
}

export function runChromeChecks({ toolbarSource, directorSource, printPreviewSource, routesTilesSource }) {
  const errors = [];
  if (toolbarSource != null) {
    if (toolbarSource.includes('preset.dimensionLabel') || /\d{3,4}\s*[x×]\s*\d{3,4}/.test(toolbarSource)) {
      errors.push('DeviceToolbar minimalism violation: top toolbar must NOT display raw pixel dimensions (e.g. 390 × 844 / 740 × 844)');
    }
    if (!toolbarSource.includes('h5-reset-demo-data')) {
      errors.push('DeviceToolbar reset violation: top toolbar must retain the single global h5-reset-demo-data button');
    }
  }
  if (directorSource != null) {
    if (
      directorSource.includes('director-reset-btn') ||
      directorSource.includes('重置数据') ||
      directorSource.includes('director-trigger-push') ||
      directorSource.includes('模拟推送')
    ) {
      errors.push('DirectorConsole minimalism violation: right floating panel must strictly contain role-switcher buttons only (no reset, push, date, or settings controls)');
    }
    if (!directorSource.includes('director-persona-')) {
      errors.push('DirectorConsole violation: right floating panel must retain role-switcher buttons');
    }
  }
  if (printPreviewSource != null) {
    const hasSpecs =
      printPreviewSource.includes('240') &&
      printPreviewSource.includes('140') &&
      printPreviewSource.includes('210') &&
      printPreviewSource.includes('297') &&
      printPreviewSource.includes('80');
    if (!hasSpecs) {
      errors.push('PC Print Preview violation: missing 4 Paper Media Specs (240x140mm, A4 210x297mm, A4 297x210mm, 80mm thermal)');
    }
    if (!printPreviewSource.includes('@page')) {
      errors.push('PC Print Preview violation: missing @page print stylesheet rules');
    }
  }
  if (routesTilesSource != null) {
    if (/stripped\.length\s*<=\s*6/.test(routesTilesSource)) {
      errors.push('Compiler shortLabel violation: routes-and-tiles.mjs deriveShortTileLabel still allows >4 chars (<= 6)');
    }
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
    if (shortLabel && CJK_RE.test(shortLabel) && shortLabel.length > 4) {
      errors.push(`${bpName}: tile shortLabel "${shortLabel}" exceeds 4 Chinese characters (entity=${targetEntity})`);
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


export function runIssue80DetailPurityChecks({ engineSource, helperSource, adapterSource }) {
  const errors = [];
  const detailCombined = `${engineSource || ''}\n${adapterSource || ''}`;
  if (!engineSource || !engineSource.includes("from './fieldDisplayHelpers'")) {
    errors.push('Issue #80 violation: UniversalMobileEngine must import resolveH5FieldLabel and formatH5FieldValue from ./fieldDisplayHelpers');
  }
  if (!detailCombined.includes('formatH5FieldValue(val, key') && !detailCombined.includes('formatFieldValue(val, key, statusEnums, entityKey)')) {
    errors.push('Issue #80 violation: H5 detail adapter must format all field values via formatH5FieldValue');
  }
  if (!detailCombined.includes('resolveH5FieldLabel(k, entity, entityFieldLabels, sub.fields)') && !detailCombined.includes('resolveFieldLabel(k, entity, entityFieldLabels, sub.fields)')) {
    errors.push('Issue #80 violation: H5 detail subTable rows must pass sub.fields to resolveH5FieldLabel');
  }
  if (!detailCombined.includes('formatH5FieldValue(v, k') && !detailCombined.includes('formatFieldValue(v, k, statusEnums, entityKey)')) {
    errors.push('Issue #80 violation: H5 approval/subTable rows must format values via formatH5FieldValue');
  }
  if (!helperSource) {
    errors.push('Issue #80 violation: apps/h5-mobile/src/views/runtime/fieldDisplayHelpers.ts is missing');
  } else {
    if (/return key;/.test(helperSource) && !helperSource.includes('CJK_RE.test(key)')) {
      errors.push('Issue #80 violation: fieldDisplayHelpers must not return raw non-CJK key');
    }
    if (!helperSource.includes('translateCamelCaseToChinese(key)')) {
      errors.push('Issue #80 violation: resolveH5FieldLabel must fall back to translateCamelCaseToChinese(key)');
    }
    if (!helperSource.includes('sanitizeFakeEnumValue(raw, fieldKey)')) {
      errors.push('Issue #80 violation: formatH5FieldValue must sanitize <camelCase>-01 fake enum values');
    }
    if (!helperSource.includes('dailyCapacityMinutes') || !helperSource.includes('equipmentState')) {
      errors.push('Issue #80 violation: COMMON_FIELD_LABEL_MAP must include dailyCapacityMinutes and equipmentState');
    }
  }
  return errors;
}

function runSelfTest() {
  const badSample = `
    <div data-testid="profile-role-btn-admin">切换角色</div>
    <button data-testid="profile-reset-btn">重置演示数据</button>
    <button data-testid="bundle-reset-btn">重置数据</button>
    <button data-testid="bundle-clock-btn">2026-07-01</button>
    <span>{record.owner ?? '系统用户'}</span>
    <span>{record.reason ?? '常规业务流转审批申请'}</span>
    <section><h2>近期动态</h2><span>当前暂无操作记录</span></section>
    function BlueprintDetailScreen() { return <div data-testid="blueprint-todo-tab"></div>; }
    <div>{log.summary}</div>
  `;
  const redErrors = runChecks(badSample);
  if (redErrors.length < 16) {
    console.error(`SELF-TEST FAILED: expected red sample to trigger >=16 errors, got ${redErrors.length}`);
    process.exit(1);
  }

  const redChromeErrors = runChromeChecks({
    toolbarSource: '<span>{preset.dimensionLabel} 390 × 844</span>',
    directorSource: '<button data-testid="director-reset-btn">重置数据</button><button data-testid="director-trigger-push">模拟推送</button>',
    printPreviewSource: '<div>A4 only</div>',
    routesTilesSource: 'if (stripped.length >= 2 && stripped.length <= 6) return stripped;',
  });
  if (redChromeErrors.length < 5) {
    console.error(`SELF-TEST FAILED: expected red chrome sample to trigger >=5 errors, got ${redChromeErrors.length}`);
    process.exit(1);
  }

  const badBp = {
    entities: [{ id: 'class_change_req', name: '调停课申请' }],
    mobileWorkbenchTiles: [
      { tileId: 't1', label: '调停课申', targetEntity: 'class_change_req' },
      { tileId: 't2', label: '产线与设备主档', shortLabel: '产线与设备主', targetEntity: 'line_master' },
    ],
  };
  const redBpErrors = checkBlueprintTileLabels(badBp, 'bad.blueprint.json');
  if (redBpErrors.length < 2) {
    console.error(`SELF-TEST FAILED: expected >=2 bad blueprint tile errors, got ${redBpErrors.length}`);
    process.exit(1);
  }

  const goodSample = `
    import { DetailView } from '../DetailView';
    import { InboxView } from '../InboxView';
    import { parseH5Location } from './h5Routing';
    const t = bundle.manifest.shortName || bundle.manifest.shortTitle;
    const lbl = resolveFieldLabel(k, entity, entityFieldLabels);
    const prop = 'entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}';
    const tabs = [{ testId: 'h5-tab-workspace' }, { testId: 'h5-tab-im-list' }, { testId: 'h5-tab-inbox' }, { testId: 'h5-tab-profile' }];
    <div data-template-id={l1TemplateId}></div>
    <div data-template-id={l1TemplateId}><main data-testid="notifications-view"></main></div>
    <InboxView items={[]} onOpenDetail={() => {}} onRequestReject={() => {}} />
    <div data-template-id={l1TemplateId}></div>
    <DetailView item={item} onBack={() => {}} onRequestReject={() => {}} />
    <div data-template-id="TPL-14"></div>
    <div>查看详情 审批决策 确认同意 确认驳回</div>
    <div data-testid="notification-item-structured"></div>
    <section data-workbench-nav-mode={workbenchNavMode}></section>
    <div data-testid="workbench-category-group" className={isFoldable ? 'grid-cols-6' : 'grid-cols-4'}></div>
    <span className="max-w-[65%] break-words text-right font-medium leading-snug">{title}</span>
    function deriveShortTileLabel(label: string) { return label.slice(0, 4); }
    <span className="whitespace-nowrap truncate">{tile.shortLabel || tile.label}</span>
    const onReset = () => { store.resetAll(); resetAllData(); };
    <div data-testid="l2-dual-tab-bar"><button>新增填报</button><button>历史记录</button></div>
  `;
  const greenErrors = runChecks(goodSample);
  if (greenErrors.length > 0) {
    console.error(`SELF-TEST FAILED: expected green sample to pass, got: ${greenErrors.join('; ')}`);
    process.exit(1);
  }

  const greenChromeErrors = runChromeChecks({
    toolbarSource: '<button data-testid="h5-reset-demo-data">重置数据</button>',
    directorSource: '<button data-testid="director-persona-admin">管理员</button>',
    printPreviewSource: 'const specs = [240, 140, 210, 297, 80]; const css = "@page { size: 240mm 140mm; }";',
    routesTilesSource: 'if (stripped.length >= 2 && stripped.length <= 4) return stripped;',
  });
  if (greenChromeErrors.length > 0) {
    console.error(`SELF-TEST FAILED: expected green chrome sample to pass, got: ${greenChromeErrors.join('; ')}`);
    process.exit(1);
  }

  const goodBp = {
    entities: [{ id: 'class_change_req', name: '调停课申请' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '调停课申请', shortLabel: '调停课', targetEntity: 'class_change_req' }],
  };
  const greenBpErrors = checkBlueprintTileLabels(goodBp, 'good.blueprint.json');
  if (greenBpErrors.length > 0) {
    console.error(`SELF-TEST FAILED: good blueprint tile label fixture failed: ${greenBpErrors.join('; ')}`);
    process.exit(1);
  }

  const redIssue80Errors = runIssue80DetailPurityChecks({
    engineSource: 'function resolveFieldLabel(key) { return key; } function formatFieldValue(v) { return String(v); }',
    helperSource: 'export function resolveH5FieldLabel(key) { return key; }',
  });
  if (redIssue80Errors.length < 7) {
    console.error(`SELF-TEST FAILED: expected >=7 Issue #80 red errors, got ${redIssue80Errors.length}`);
    process.exit(1);
  }
  const greenIssue80Errors = runIssue80DetailPurityChecks({
    engineSource: "import { formatH5FieldValue, resolveH5FieldLabel } from './fieldDisplayHelpers'; formatFieldValue(val, key, statusEnums, entityKey); resolveFieldLabel(k, entity, entityFieldLabels, sub.fields); formatFieldValue(v, k, statusEnums, entityKey);",
    helperSource: "const CJK_RE = /[\u4e00-\u9fff]/; const m = { dailyCapacityMinutes: '日可用产能(分钟)', equipmentState: '设备状态' }; if (CJK_RE.test(key)) return key; return translateCamelCaseToChinese(key); sanitizeFakeEnumValue(raw, fieldKey);",
  });
  if (greenIssue80Errors.length > 0) {
    console.error(`SELF-TEST FAILED: expected Issue #80 green sample to pass, got: ${greenIssue80Errors.join('; ')}`);
    process.exit(1);
  }
  console.log(`SELF-TEST PASSED verify-batch3-h5 (red=${redErrors.length}+${redChromeErrors.length}+${redBpErrors.length}+${redIssue80Errors.length} caught, green=0)`);
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const targetPath = path.join(ROOT, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx');
const helperPath = path.join(ROOT, 'apps/h5-mobile/src/views/runtime/fieldDisplayHelpers.ts');
const adapterPath = path.join(ROOT, 'apps/h5-mobile/src/views/runtime/h5TemplateAdapters.ts');
const toolbarPath = path.join(ROOT, 'apps/h5-mobile/src/device/DeviceToolbar.tsx');
const directorPath = path.join(ROOT, 'apps/h5-mobile/src/device/DirectorConsole.tsx');
const printPreviewPath = path.join(ROOT, 'apps/pc-admin/src/app/(admin)/templates/print-document-preview/page.tsx');
const routesTilesPath = path.join(ROOT, 'scripts/compose/routes-and-tiles.mjs');

const source = fs.readFileSync(targetPath, 'utf8');
const errors = runChecks(source);
errors.push(
  ...runChromeChecks({
    toolbarSource: fs.existsSync(toolbarPath) ? fs.readFileSync(toolbarPath, 'utf8') : null,
    directorSource: fs.existsSync(directorPath) ? fs.readFileSync(directorPath, 'utf8') : null,
    printPreviewSource: fs.existsSync(printPreviewPath) ? fs.readFileSync(printPreviewPath, 'utf8') : null,
    routesTilesSource: fs.existsSync(routesTilesPath) ? fs.readFileSync(routesTilesPath, 'utf8') : null,
  })
);
errors.push(
  ...runIssue80DetailPurityChecks({
    engineSource: source,
    helperSource: fs.existsSync(helperPath) ? fs.readFileSync(helperPath, 'utf8') : null,
    adapterSource: fs.existsSync(adapterPath) ? fs.readFileSync(adapterPath, 'utf8') : null,
  })
);
const bpScan = scanAllBlueprints();
errors.push(...bpScan.errors);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-batch3-h5: ${err}`);
  }
  process.exit(1);
}

console.log(`PASS verify-batch3-h5 (pure phone frame, Issue #77 shortName/approval/activity parity, TPL-09 structured notifications, 2-mode workbench, grouped cards, <=4-char single-line tiles, fold-safe 6-col, role-only right panel, pixel-free toolbar, TPL-47 dual-tab L2, PC 4-paper print preview, ${bpScan.checked} blueprints clean)`);
