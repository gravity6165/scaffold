import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VOLATILE_KEY_RE = /_v(?:[4-9]|[1-9]\d+)\b/;

function loadConfig(root) {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return {
      surfaces: { pc: true, h5: true },
      qaStorageStable: true
    };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, ...(parsed.surfaces || {}) },
    qaStorageStable: parsed.qaStorageStable !== false
  };
}

function extractTestIds(src) {
  const ids = new Set();
  const re = /data-testid="([^"]+)"/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    ids.add(m[1]);
  }
  return Array.from(ids).sort();
}

function checkStableStorageKeys(src, side) {
  const errors = [];
  const manifestMatch = src.match(/manifestState\s*:\s*['"]([^'"]+)['"]/);
  const inboxMatch = src.match(/inbox\s*:\s*['"]([^'"]+)['"]/);
  if (!manifestMatch || !manifestMatch[1]) {
    errors.push(`${side} qaStorage.ts is missing manifestState localStorage key`);
  } else if (VOLATILE_KEY_RE.test(manifestMatch[1])) {
    errors.push(`${side} qaStorage.ts manifestState key "${manifestMatch[1]}" uses volatile version suffix (_v4.._v7+ forbidden; keep persistent unversioned key)`);
  }
  if (!inboxMatch || !inboxMatch[1]) {
    errors.push(`${side} qaStorage.ts is missing inbox localStorage key`);
  } else if (VOLATILE_KEY_RE.test(inboxMatch[1])) {
    errors.push(`${side} qaStorage.ts inbox key "${inboxMatch[1]}" uses volatile version suffix (_v4.._v7+ forbidden; keep persistent unversioned key)`);
  }
  return errors;
}

function checkHudV8Rules(src, side) {
  const errors = [];
  if (!src.includes('验收完毕')) {
    errors.push(`${side} QaReviewHud must include terminal completion text 验收完毕`);
  }
  if (src.includes('qa-hud-overview')) {
    errors.push(`${side} QaReviewHud must not render removed qa-hud-overview`);
  }
  if (!/status\s*!==\s*['"]pass['"]/.test(src)) {
    errors.push(`${side} QaReviewHud must skip already-passed items using status !== 'pass'`);
  }
  const lines = src.split('\n');
  lines.forEach((line, idx) => {
    if (line.includes('cursor-grab') && /qa-status|已通过|不通过|待验收/.test(line)) {
      errors.push(`${side} QaReviewHud line ${idx + 1} must not attach cursor-grab on status counter node`);
    }
  });
  return errors;
}

const REQUIRED_TOKENS = [
  'qa-hud-reset',
  'qa-hud-drag-handle',
  '已通过',
  '不通过',
  '待验收',
  '验收完毕',
  'origX -',
  '对客对齐',
  '保留',
  '修改',
  '删除',
  '待定',
  '导出对齐清单'
];

export function checkParity(
  pcSrc,
  h5Src,
  pcStorageSrc = '',
  h5StorageSrc = '',
  options = {}
) {
  const checkPc = options.pc !== false;
  const checkH5 = options.h5 !== false;

  const pcIds = checkPc ? extractTestIds(pcSrc) : [];
  const h5Ids = checkH5 ? extractTestIds(h5Src) : [];
  const missingInH5 = checkPc && checkH5 ? pcIds.filter((id) => !h5Ids.includes(id)) : [];
  const missingInPc = checkPc && checkH5 ? h5Ids.filter((id) => !pcIds.includes(id)) : [];
  const missingTokensInPc = checkPc ? REQUIRED_TOKENS.filter((token) => !pcSrc.includes(token)) : [];
  const missingTokensInH5 = checkH5 ? REQUIRED_TOKENS.filter((token) => !h5Src.includes(token)) : [];
  const storageErrors = [
    ...(checkPc && pcStorageSrc ? checkStableStorageKeys(pcStorageSrc, 'PC') : []),
    ...(checkH5 && h5StorageSrc ? checkStableStorageKeys(h5StorageSrc, 'H5') : [])
  ];
  const hudErrors = [
    ...(checkPc && pcSrc ? checkHudV8Rules(pcSrc, 'PC') : []),
    ...(checkH5 && h5Src ? checkHudV8Rules(h5Src, 'H5') : [])
  ];
  return {
    pcIds,
    h5Ids,
    missingInH5,
    missingInPc,
    missingTokensInPc,
    missingTokensInH5,
    storageErrors,
    hudErrors
  };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    const validSnippet =
      "<div data-testid=\"qa-review-hud\" /><div data-testid=\"qa-hud-drag-handle\" /><button data-testid=\"qa-hud-reset\" />status !== 'pass' 已通过 不通过 待验收 验收完毕 origX - dx 对客对齐 保留 修改 删除 待定 导出对齐清单";
    const validStorage =
      "manifestState: 'demo_factory_pc_qa_manifest_state', inbox: 'demo_factory_pc_qa_inbox'";
    const volatileStorageV7 =
      "manifestState: 'demo_factory_pc_qa_manifest_state_v7', inbox: 'demo_factory_pc_qa_inbox_v7'";
    const volatileStorageV4 =
      "manifestState: 'demo_factory_pc_qa_manifest_state_v4', inbox: 'demo_factory_pc_qa_inbox_v5'";

    const asymmetricRes = checkParity(
      `${validSnippet}<div data-testid="qa-pass-btn" />`,
      validSnippet,
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const missingDoneRes = checkParity(
      "<div data-testid=\"qa-review-hud\" /><div data-testid=\"qa-hud-drag-handle\" /><button data-testid=\"qa-hud-reset\" />status !== 'pass' 已通过 不通过 待验收 origX - dx 对客对齐 保留 修改 删除 待定 导出对齐清单",
      validSnippet,
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const missingAlignExportRes = checkParity(
      "<div data-testid=\"qa-review-hud\" /><div data-testid=\"qa-hud-drag-handle\" /><button data-testid=\"qa-hud-reset\" />status !== 'pass' 已通过 不通过 待验收 验收完毕 origX - dx 对客对齐 保留 修改 删除 待定",
      validSnippet,
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const missingAlignStatusRes = checkParity(
      validSnippet,
      "<div data-testid=\"qa-review-hud\" /><div data-testid=\"qa-hud-drag-handle\" /><button data-testid=\"qa-hud-reset\" />status !== 'pass' 已通过 不通过 待验收 验收完毕 origX - dx 对客对齐 保留 修改 待定 导出对齐清单",
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const missingSkipPassRes = checkParity(
      '<div data-testid="qa-review-hud" /><div data-testid="qa-hud-drag-handle" /><button data-testid="qa-hud-reset" />已通过 不通过 待验收 验收完毕 origX - dx 对客对齐 保留 修改 删除 待定 导出对齐清单',
      validSnippet,
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const overviewRes = checkParity(
      `${validSnippet}<div data-testid="qa-hud-overview" />`,
      validSnippet,
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const grabCounterRes = checkParity(
      `${validSnippet}\n<span className="cursor-grab">待验收</span>`,
      validSnippet,
      validStorage,
      validStorage,
      { pc: true, h5: true }
    );
    const volatileV7Res = checkParity(
      validSnippet,
      validSnippet,
      volatileStorageV7,
      validStorage,
      { pc: true, h5: true }
    );
    const volatileV4Res = checkParity(
      validSnippet,
      validSnippet,
      volatileStorageV4,
      validStorage,
      { pc: true, h5: true }
    );
    const pcOnlyRes = checkParity(
      validSnippet,
      '',
      validStorage,
      '',
      { pc: true, h5: false }
    );

    if (
      asymmetricRes.missingInH5.length === 0 ||
      !missingDoneRes.missingTokensInPc.includes('验收完毕') ||
      !missingAlignExportRes.missingTokensInPc.includes('导出对齐清单') ||
      !missingAlignStatusRes.missingTokensInH5.includes('删除') ||
      !missingSkipPassRes.hudErrors.some((e) => e.includes("status !== 'pass'")) ||
      !overviewRes.hudErrors.some((e) => e.includes('qa-hud-overview')) ||
      !grabCounterRes.hudErrors.some((e) => e.includes('cursor-grab')) ||
      volatileV7Res.storageErrors.length < 2 ||
      volatileV4Res.storageErrors.length < 2 ||
      pcOnlyRes.missingInH5.length !== 0 ||
      pcOnlyRes.storageErrors.length !== 0 ||
      pcOnlyRes.hudErrors.length !== 0
    ) {
      console.error('SELF-TEST FAILED: verify-qa-hud-parity missed drift', {
        asymmetricRes,
        missingDoneRes,
        missingAlignExportRes,
        missingAlignStatusRes,
        missingSkipPassRes,
        overviewRes,
        grabCounterRes,
        volatileV7Res,
        volatileV4Res,
        pcOnlyRes
      });
      process.exit(1);
    }
    console.log('SELF-TEST PASSED: verify-qa-hud-parity enforced stable unversioned localStorage keys, skip-passed guard, 验收完毕, customer alignment statuses, 导出对齐清单, zero qa-hud-overview, zero cursor-grab on counters, and PC+H5 parity');
    process.exit(0);
  }

  const root = process.cwd();
  const config = loadConfig(root);
  const pcSrc = config.surfaces.pc
    ? fs.readFileSync(path.join(root, 'apps/pc-admin/src/qa/QaReviewHud.tsx'), 'utf8')
    : '';
  const h5Src = config.surfaces.h5 && fs.existsSync(path.join(root, 'apps/h5-mobile/src/qa/QaReviewHud.tsx'))
    ? fs.readFileSync(path.join(root, 'apps/h5-mobile/src/qa/QaReviewHud.tsx'), 'utf8')
    : '';
  const pcStorageSrc = config.surfaces.pc
    ? fs.readFileSync(path.join(root, 'apps/pc-admin/src/qa/qaStorage.ts'), 'utf8')
    : '';
  const h5StorageSrc = config.surfaces.h5 && fs.existsSync(path.join(root, 'apps/h5-mobile/src/qa/qaStorage.ts'))
    ? fs.readFileSync(path.join(root, 'apps/h5-mobile/src/qa/qaStorage.ts'), 'utf8')
    : '';

  const {
    pcIds,
    missingInH5,
    missingInPc,
    missingTokensInPc,
    missingTokensInH5,
    storageErrors,
    hudErrors
  } = checkParity(pcSrc, h5Src, pcStorageSrc, h5StorageSrc, {
    pc: config.surfaces.pc,
    h5: config.surfaces.h5
  });

  if (
    missingInH5.length > 0 ||
    missingInPc.length > 0 ||
    missingTokensInPc.length > 0 ||
    missingTokensInH5.length > 0 ||
    storageErrors.length > 0 ||
    hudErrors.length > 0
  ) {
    console.error('QA HUD PARITY VIOLATION', {
      missingInH5,
      missingInPc,
      missingTokensInPc,
      missingTokensInH5,
      storageErrors,
      hudErrors
    });
    process.exit(1);
  }
  const modeLabel = config.surfaces.pc && config.surfaces.h5 ? 'PC+H5 parity' : config.surfaces.pc ? 'PC-only' : 'H5-only';
  console.log(`PASS verify-qa-hud-parity (${modeLabel}, ${pcIds.length} data-testid tokens checked, stable persistent localStorage keys & skip-passed HUD rules verified)`);
}
