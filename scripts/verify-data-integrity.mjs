import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PLACEHOLDER_PATTERNS = [
  { name: 'tbd-placeholder', re: /\bTBD\b/i },
  { name: 'lorem-placeholder', re: /\bLorem\b/i },
  { name: 'cn-placeholder', re: /待补充/ }
];

function checkPlaceholderStrings(value, loc, errors) {
  if (typeof value === 'string') {
    for (const rule of PLACEHOLDER_PATTERNS) {
      if (rule.re.test(value)) {
        errors.push(`Placeholder text (${rule.name}) at ${loc}: ${value.slice(0, 48)}`);
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => checkPlaceholderStrings(item, `${loc}[${idx}]`, errors));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      checkPlaceholderStrings(v, `${loc}.${k}`, errors);
    }
  }
}

export function checkDataIntegrity({
  contractData = {},
  pcStoreSrc = '',
  h5StoreSrc = '',
  checkH5 = true
}) {
  const errors = [];
  const arrayKeys = Object.entries(contractData).filter(([, val]) => Array.isArray(val));
  for (const [key, arr] of arrayKeys) {
    if (key === 'modelingWaivers') {
      continue;
    }
    if (arr.length === 0) {
      errors.push(`Empty seed dataset "${key}" in contract`);
    }
    checkPlaceholderStrings(arr, key, errors);
  }

  if (Array.isArray(contractData.domainDatasets)) {
    for (const ds of contractData.domainDatasets) {
      const rows = Array.isArray(ds.seedRows)
        ? ds.seedRows
        : Array.isArray(ds.rows)
          ? ds.rows
          : null;
      if (rows && rows.length === 0) {
        errors.push(`Empty domainDatasets seedRows for "${ds.id || ds.name || 'unknown'}"`);
      }
      if (rows) {
        checkPlaceholderStrings(rows, `domainDatasets.${ds.id || ds.name || 'unknown'}`, errors);
      }
    }
  }

  const hasReset = (src) => /\b(?:resetData|resetAll)\b/.test(src);
  if (!pcStoreSrc || !hasReset(pcStoreSrc)) {
    errors.push('PC store is missing resetData or resetAll handler');
  }
  if (checkH5 && (!h5StoreSrc || !hasReset(h5StoreSrc))) {
    errors.push('H5 store is missing resetData or resetAll handler');
  }

  return errors;
}

function loadConfig(root) {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return { surfaces: { pc: true, h5: true } };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, ...(parsed.surfaces || {}) }
  };
}

function resolvePcStore(root) {
  const candidates = [
    'apps/pc-admin/src/store/demoStore.tsx',
    'apps/pc-admin/src/store/beibeiStore.tsx'
  ];
  for (const rel of candidates) {
    const full = path.join(root, rel);
    if (fs.existsSync(full)) {
      return fs.readFileSync(full, 'utf8');
    }
  }
  return '';
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes('--self-test')) {
    const emptyErrs = checkDataIntegrity({
      contractData: { items: [] },
      pcStoreSrc: 'const resetData = () => {};',
      h5StoreSrc: 'const resetData = () => {};',
      checkH5: true
    });

    const placeholderErrs = checkDataIntegrity({
      contractData: { items: [{ title: 'TBD item' }, { desc: 'Lorem ipsum' }, { note: '待补充说明' }] },
      pcStoreSrc: 'const resetData = () => {};',
      h5StoreSrc: 'const resetData = () => {};',
      checkH5: true
    });

    const missingResetErrs = checkDataIntegrity({
      contractData: { items: [{ title: '正式数据' }] },
      pcStoreSrc: 'export const useStore = () => ({});',
      h5StoreSrc: 'export const useH5Store = () => ({});',
      checkH5: true
    });

    const validErrs = checkDataIntegrity({
      contractData: { items: [{ title: '正式业务数据' }] },
      pcStoreSrc: 'const resetData = () => {};',
      h5StoreSrc: 'const resetData = () => {};',
      checkH5: true
    });

    const ok =
      emptyErrs.some((e) => e.includes('Empty seed dataset')) &&
      placeholderErrs.some((e) => e.includes('tbd-placeholder')) &&
      placeholderErrs.some((e) => e.includes('lorem-placeholder')) &&
      placeholderErrs.some((e) => e.includes('cn-placeholder')) &&
      missingResetErrs.some((e) => e.includes('PC store is missing resetData')) &&
      missingResetErrs.some((e) => e.includes('H5 store is missing resetData')) &&
      validErrs.length === 0;

    if (!ok) {
      console.error('SELF-TEST FAILED: verify-data-integrity missed expected probes', {
        emptyErrs,
        placeholderErrs,
        missingResetErrs,
        validErrs
      });
      process.exit(1);
    }

    console.log('SELF-TEST PASSED: verify-data-integrity caught empty seed, placeholders, missing resetData, and passed valid fixture');
    process.exit(0);
  }

  const root = process.cwd();
  const config = loadConfig(root);
  const contractPath = path.join(root, 'contracts/dual-end-contract.json');
  const contractData = fs.existsSync(contractPath)
    ? JSON.parse(fs.readFileSync(contractPath, 'utf8'))
    : {};
  const pcStoreSrc = resolvePcStore(root);
  const h5StorePath = path.join(root, 'apps/h5-mobile/src/store/h5Store.tsx');
  const h5StoreSrc = config.surfaces.h5 && fs.existsSync(h5StorePath)
    ? fs.readFileSync(h5StorePath, 'utf8')
    : '';

  const errors = checkDataIntegrity({
    contractData,
    pcStoreSrc,
    h5StoreSrc,
    checkH5: Boolean(config.surfaces.h5)
  });

  if (errors.length > 0) {
    errors.forEach((e) => console.error(`DATA INTEGRITY VIOLATION: ${e}`));
    process.exit(1);
  }

  console.log('PASS verify-data-integrity (seed coverage, zero placeholders, resetData wiring clean)');
}
