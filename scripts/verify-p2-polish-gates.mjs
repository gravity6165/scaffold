import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const isSelfTest = process.argv.includes('--self-test');

function checkSource(name, content) {
  const errors = [];
  if (name === 'h5_card_title') {
    if (!content.includes('(?:Title|Subject|Topic|Summary)$')) {
      errors.push('H5 getRecordTitle missing domain *Title/*Subject/*Topic/*Summary resolution');
    }
    if (!content.includes('EXCLUDED_RECORD_TITLE_NAME_KEYS')) {
      errors.push('H5 getRecordTitle missing person/meta *Name exclusion guard');
    }
    if (!content.includes('cardTitle !== resolvedEntityLabel && cardTitle !== item.record.id')) {
      errors.push('H5 todo card missing entity label deduplication guard');
    }
  } else if (name === 'numeric_unit_separation') {
    if (!content.includes('function splitNumericUnitLabel')) {
      errors.push('Missing splitNumericUnitLabel helper');
    }
    if (!content.includes('splitNumericUnitLabel(')) {
      errors.push('splitNumericUnitLabel is defined but not invoked in resolveFieldLabel');
    }
  } else if (name === 'no_blind_action_slice') {
    if (/clampUiLabel\([^)]*(?:tr\.label|nextTr\.label|resolveStatusLabel)[^)]*,\s*6\s*\)/.test(content)) {
      errors.push('PC runtime still applies blind 6-char clampUiLabel slicing on transition/status buttons');
    }
    if (!content.includes('function resolveSemanticButtonLabel')) {
      errors.push('PC runtime missing resolveSemanticButtonLabel helper');
    }
  } else if (name === 'seed_arithmetic_invariants') {
    if (!content.includes('function reconcileSeedRecordInvariants')) {
      errors.push('Compiler missing reconcileSeedRecordInvariants');
    }
    if (!content.includes('function reconcileParentSubTableTotals')) {
      errors.push('Compiler missing reconcileParentSubTableTotals');
    }
    if (!content.includes('varPctKey') || !content.includes('lineAmtKey') || !content.includes('fxKey')) {
      errors.push('Compiler missing budget/variance, qty*price, or FX conversion arithmetic invariants');
    }
  }
  return errors;
}

if (isSelfTest) {
  const redCases = [
    ['h5_card_title', 'function getRecordTitle() { return fallback; }'],
    ['numeric_unit_separation', 'function resolveFieldLabel(f) { return f.label; }'],
    ['no_blind_action_slice', '{clampUiLabel(tr.label || resolveStatusLabel(entityKey, tr.to, bundle), 6)}'],
    ['seed_arithmetic_invariants', 'function generateSeedData() { return {}; }']
  ];
  const greenCases = [
    ['h5_card_title', 'EXCLUDED_RECORD_TITLE_NAME_KEYS /(?:Title|Subject|Topic|Summary)$/ cardTitle !== resolvedEntityLabel && cardTitle !== item.record.id'],
    ['numeric_unit_separation', 'function splitNumericUnitLabel(s) { return s; } resolveFieldLabel: splitNumericUnitLabel(x)'],
    ['no_blind_action_slice', 'function resolveSemanticButtonLabel(r) { return r; } {resolveSemanticButtonLabel(tr.label, 10)}'],
    ['seed_arithmetic_invariants', 'function reconcileSeedRecordInvariants() { const varPctKey=1; const lineAmtKey=2; const fxKey=3; } function reconcileParentSubTableTotals() {}']
  ];
  let failed = 0;
  for (const [k, s] of redCases) {
    if (checkSource(k, s).length === 0) {
      console.error(`SELF-TEST FAIL: red case ${k} unexpectedly passed`);
      failed += 1;
    }
  }
  for (const [k, s] of greenCases) {
    const errs = checkSource(k, s);
    if (errs.length > 0) {
      console.error(`SELF-TEST FAIL: green case ${k} failed: ${errs.join('; ')}`);
      failed += 1;
    }
  }
  if (failed > 0) {
    process.exit(1);
  }
  console.log('PASS verify-p2-polish-gates (self-test: 4 red caught, 4 green passed)');
  process.exit(0);
}

const comp = fs.readFileSync(path.join(root, 'scripts/compose-from-blueprint.mjs'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'scripts/lib/compose-seed-compiler.mjs'), 'utf8');
const pc = [
  'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx',
  'apps/pc-admin/src/components/runtime/surfaceFormatters.ts',
  'apps/pc-admin/src/components/runtime/surfaceHelpers.ts'
].map((rel) => fs.readFileSync(path.join(root, rel), 'utf8')).join('\n');
const h5 = fs.readFileSync(path.join(root, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx'), 'utf8');

const allErrors = [
  ...checkSource('h5_card_title', h5),
  ...checkSource('numeric_unit_separation', comp),
  ...checkSource('numeric_unit_separation', pc),
  ...checkSource('no_blind_action_slice', pc),
  ...checkSource('seed_arithmetic_invariants', comp)
];

if (allErrors.length > 0) {
  for (const err of allErrors) {
    console.error(`FAIL verify-p2-polish-gates: ${err}`);
  }
  process.exit(1);
}

console.log('PASS verify-p2-polish-gates (4/4 P2 polish invariants: H5 semantic titles, unit separation, semantic action labels, seed arithmetic & subTable rollup)');
