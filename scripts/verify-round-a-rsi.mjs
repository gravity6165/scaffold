import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SLUGS_10 = [
  'news-cms',
  'university-scheduling',
  'property-maintenance-billing',
  'law-firm-cases',
  'hotel-revenue-pms',
  'pet-hospital-emr',
  'agri-supply-trace',
  'online-exam-lms',
  'construction-bidding',
  'food-testing-lims'
];

function relLum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

function contrastVsWhite(hex) {
  return 1.05 / (relLum(hex) + 0.05);
}

function extractPickBrandColor(source) {
  const match = source.match(/function pickBrandColor\([^)]*\)\s*\{[\s\S]*?\n\}/);
  if (!match) return null;
  return new Function(`${match[0]}; return pickBrandColor;`)();
}

function checkSources(instSource, compSource) {
  const errors = [];
  const fn = extractPickBrandColor(instSource);
  if (!fn) {
    errors.push('pickBrandColor function not found');
  } else {
    const colors = SLUGS_10.map((s) => fn(s));
    const uniqueCount = new Set(colors).size;
    if (uniqueCount < 8) {
      errors.push(`pickBrandColor dispersion too low on 10 blind tests: ${uniqueCount}/10 unique`);
    }
    const lowContrast = colors.filter((c) => contrastVsWhite(c) < 4.5);
    if (lowContrast.length > 0) {
      errors.push(`pickBrandColor WCAG AA (<4.5:1 vs white) violation: ${lowContrast.join(', ')}`);
    }
  }

  if (!compSource.includes('function unitScaleFactor(')) {
    errors.push('compose-from-blueprint.mjs missing unitScaleFactor for subTable rollup');
  }
  if (!compSource.includes('(?:Yuan|Cny|Usd|Rmb|Eur|Wan)?$')) {
    errors.push('compose-from-blueprint.mjs missing currency-suffix tolerance in subTable rollup');
  }
  if (!compSource.includes('subTable.id || subTable.name')) {
    errors.push('compose-from-blueprint.mjs must resolve subTable.id before subTable.name for rollup lookup');
  }
  if (!compSource.includes('pctVarKey')) {
    errors.push('compose-from-blueprint.mjs missing subTable variancePct reconciliation');
  }

  return errors;
}

function runSelfTest() {
  const badInst = `function pickBrandColor(blueprintId) {
  const palette = ['#1677ff', '#0d9488', '#4f46e5', '#2563eb', '#059669', '#d97706', '#7c3aed', '#0284c7'];
  let hash = 0;
  const s = String(blueprintId || 'demo');
  for (let i = 0; i < s.length; i += 1) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}`;
  const badComp = 'function reconcileParentSubTableTotals() {}';
  const redErrors = checkSources(badInst, badComp);
  if (redErrors.length < 4) {
    console.error(`SELF-TEST FAILED: expected >=4 red errors, got ${redErrors.length}: ${redErrors.join('; ')}`);
    process.exit(1);
  }

  const instSource = fs.readFileSync(path.join(ROOT, 'scripts/instantiate-demo.mjs'), 'utf8');
  const compSource = fs.readFileSync(path.join(ROOT, 'scripts/compose-from-blueprint.mjs'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'scripts/lib/compose-seed-compiler.mjs'), 'utf8');
  const greenErrors = checkSources(instSource, compSource);
  if (greenErrors.length > 0) {
    console.error(`SELF-TEST FAILED: expected green pass, got: ${greenErrors.join('; ')}`);
    process.exit(1);
  }
  console.log(`SELF-TEST PASSED verify-round-a-rsi (red=${redErrors.length} caught, green=0)`);
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const instSource = fs.readFileSync(path.join(ROOT, 'scripts/instantiate-demo.mjs'), 'utf8');
const compSource = fs.readFileSync(path.join(ROOT, 'scripts/compose-from-blueprint.mjs'), 'utf8') + '\n' + fs.readFileSync(path.join(ROOT, 'scripts/lib/compose-seed-compiler.mjs'), 'utf8');
const errors = checkSources(instSource, compSource);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-round-a-rsi: ${err}`);
  }
  process.exit(1);
}

const fn = extractPickBrandColor(instSource);
const colors = SLUGS_10.map((s) => fn(s));
const minCr = Math.min(...colors.map(contrastVsWhite)).toFixed(2);
console.log(`PASS verify-round-a-rsi (pickBrandColor ${new Set(colors).size}/10 unique, minContrast=${minCr}:1 AA, subTable unit-aware rollup)`);
