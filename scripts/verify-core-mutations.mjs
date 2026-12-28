import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  buildGapReport,
  createGapEntry,
  parseJsonCliFlags,
  writeGapReport
} from './lib/gate-gap-report.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function runSeedCompilerOracle(mod) {
  assert.equal(mod.inferFieldTypeFromName('versionNo'), 'number');
  assert.equal(mod.inferFieldTypeFromName('planVersionNo'), 'number');
  assert.equal(mod.inferFieldTypeFromName('orderNo'), 'string');
  assert.equal(mod.inferFieldTypeFromName('paidAmountOrderCcy'), 'number');
  assert.equal(mod.inferFieldTypeFromName('orderCurrency'), 'string');
  assert.equal(mod.inferFieldTypeFromName('allergenTags'), 'array<string>');
  assert.equal(mod.inferFieldTypeFromName('isApproved'), 'boolean');
  assert.equal(mod.inferFieldTypeFromName('submittedAt'), 'datetime');
  assert.equal(mod.inferFieldTypeFromName('effectiveFrom'), 'date');
}

function runFieldLabelsOracle(mod) {
  assert.equal(mod.resolveFieldLabel({ label: '自定义中文标签' }, 'status'), '自定义中文标签');
  assert.equal(mod.resolveFieldLabel({ label: 'supplierName' }, 'supplierName'), '供应商名称');
  const translated = mod.tokenizeAndTranslateFieldKey('supplierName');
  assert.ok(mod.hasCjk(translated) && translated.length >= 2, `Expected CJK translation, got "${translated}"`);
}

function runDomainChecksOracle(mod) {
  assert.equal(mod.detectInstanceDomain('warehouse_mgmt 波次拣货 WMS'), 'wms');
  assert.equal(mod.detectInstanceDomain('enterprise erp inventory supply'), 'erp');
  const validSeed = {
    sku: [{ status: '在售', retailPrice: 100, memberPrice: 80, promoPrice: 60 }]
  };
  assert.equal(mod.checkSeedInvariants(validSeed, 'retail').length, 0);
  const badSeed = {
    sku: [{ status: '在售', retailPrice: 100, memberPrice: 80, promoPrice: 90 }]
  };
  const errs = mod.checkSeedInvariants(badSeed, 'retail');
  assert.ok(errs.some((e) => e.startsWith('price_violation:')), `Expected price_violation, got ${JSON.stringify(errs)}`);
}

const MUTATION_SPECS = [
  {
    id: 'M1-versionNo-type-flip',
    moduleRel: 'scripts/lib/compose-seed-compiler.mjs',
    deps: ['scripts/lib/compose-field-labels.mjs'],
    symbol: 'inferFieldTypeFromName',
    oracle: runSeedCompilerOracle,
    find: "if (/(?:^|_)(?:versionno|planversionno)$/i.test(raw) || /(?:VersionNo|PlanVersionNo)$/.test(raw)) {\n    return 'number';\n  }",
    replace: "if (/(?:^|_)(?:versionno|planversionno)$/i.test(raw) || /(?:VersionNo|PlanVersionNo)$/.test(raw)) {\n    return 'string';\n  }"
  },
  {
    id: 'M2-currency-amount-guard-removed',
    moduleRel: 'scripts/lib/compose-seed-compiler.mjs',
    deps: ['scripts/lib/compose-field-labels.mjs'],
    symbol: 'inferFieldTypeFromName',
    oracle: runSeedCompilerOracle,
    find: "if ((lower.endsWith('currency') || lower.endsWith('ccy')) && !/(?:amount|amt|cost|price|diff|refundable|fee|tax|balance|debit|credit)/.test(lower)) {",
    replace: "if (lower.endsWith('currency') || lower.endsWith('ccy')) {"
  },
  {
    id: 'M3-array-suffix-flip',
    moduleRel: 'scripts/lib/compose-seed-compiler.mjs',
    deps: ['scripts/lib/compose-field-labels.mjs'],
    symbol: 'inferFieldTypeFromName',
    oracle: runSeedCompilerOracle,
    find: "if (lower.endsWith('ids') || lower.endsWith('tags') || lower.endsWith('stages') || lower.endsWith('flags')) {\n    return 'array<string>';\n  }",
    replace: "if (lower.endsWith('ids') || lower.endsWith('tags') || lower.endsWith('stages') || lower.endsWith('flags')) {\n    return 'string';\n  }"
  },
  {
    id: 'M4-cjk-explicit-label-bypass',
    moduleRel: 'scripts/lib/compose-field-labels.mjs',
    deps: [],
    symbol: 'resolveFieldLabel',
    oracle: runFieldLabelsOracle,
    find: 'if (rawLabel && hasCjk(rawLabel)) return rawLabel;',
    replace: 'if (false && rawLabel && hasCjk(rawLabel)) return rawLabel;'
  },
  {
    id: 'M5-camelcase-split-broken',
    moduleRel: 'scripts/lib/compose-field-labels.mjs',
    deps: [],
    symbol: 'tokenizeAndTranslateFieldKey',
    oracle: runFieldLabelsOracle,
    find: "const parts = String(fieldKey || '').replace(/([a-z0-9])([A-Z])/g, '$1_$2').split(/[\\s_-]+/).filter(Boolean);",
    replace: "const parts = String(fieldKey || '').split(/[\\s_-]+/).filter(Boolean);"
  },
  {
    id: 'M6-erp-before-wms-order-flip',
    moduleRel: 'scripts/lib/instance-domain-checks.mjs',
    deps: [],
    symbol: 'detectInstanceDomain',
    oracle: runDomainChecksOracle,
    find: "if (/(?:\\bwms\\b|wave.?pick|cross.?dock|cycle.?count|putaway|warehouse.?mgmt|波次|拣货|越库|盘点|仓储|库位)/.test(probe)) return 'wms';\n  if (/(?:engineering|\\boa\\b|\\bbpm\\b|progress.?billing|\\bwbs\\b|工程|总包|进度款|会签|审批)/.test(probe)) return 'engineering';\n  if (/(?:erp|inventory|warehouse|supply)/.test(probe)) return 'erp';",
    replace: "if (/(?:erp|inventory|warehouse|supply)/.test(probe)) return 'erp';\n  if (/(?:\\bwms\\b|wave.?pick|cross.?dock|cycle.?count|putaway|warehouse.?mgmt|波次|拣货|越库|盘点|仓储|库位)/.test(probe)) return 'wms';\n  if (/(?:engineering|\\boa\\b|\\bbpm\\b|progress.?billing|\\bwbs\\b|工程|总包|进度款|会签|审批)/.test(probe)) return 'engineering';"
  },
  {
    id: 'M7-promo-price-comparator-flip',
    moduleRel: 'scripts/lib/instance-domain-checks.mjs',
    deps: [],
    symbol: 'checkSeedInvariants',
    oracle: runDomainChecksOracle,
    find: "if (typeof r.promoPrice === 'number' && typeof r.memberPrice === 'number' && r.promoPrice > r.memberPrice) {",
    replace: "if (typeof r.promoPrice === 'number' && typeof r.memberPrice === 'number' && r.promoPrice < r.memberPrice) {"
  }
];

async function runSingleMutant(spec, tmpDir, oracleOverride = null) {
  const oracleFn = oracleOverride || spec.oracle;
  const srcAbs = path.join(REPO_ROOT, spec.moduleRel);
  const originalSrc = fs.readFileSync(srcAbs, 'utf8');
  if (!originalSrc.includes(spec.find)) {
    return {
      id: spec.id,
      ok: false,
      gap: createGapEntry({
        gate: 'verify-core-mutations',
        type: 'failed',
        location: `${spec.moduleRel}#${spec.symbol}`,
        check: spec.id,
        status: 'suspected_bug',
        detail: `Mutant target snippet not found in ${spec.moduleRel}`
      })
    };
  }

  const origMod = await import(pathToFileURL(srcAbs).href);
  try {
    oracleFn(origMod);
  } catch (err) {
    return {
      id: spec.id,
      ok: false,
      gap: createGapEntry({
        gate: 'verify-core-mutations',
        type: 'failed',
        location: `${spec.moduleRel}#${spec.symbol}`,
        check: `${spec.id}:baseline`,
        status: 'suspected_bug',
        detail: `Baseline oracle failed on unmutated module: ${err.message}`
      })
    };
  }

  const workDir = path.join(tmpDir, spec.id);
  fs.mkdirSync(workDir, { recursive: true });
  for (const depRel of spec.deps) {
    fs.copyFileSync(path.join(REPO_ROOT, depRel), path.join(workDir, path.basename(depRel)));
  }
  const mutatedSrc = originalSrc.replace(spec.find, spec.replace);
  const mutatedFile = path.join(workDir, path.basename(spec.moduleRel));
  fs.writeFileSync(mutatedFile, mutatedSrc, 'utf8');

  const mutatedMod = await import(`${pathToFileURL(mutatedFile).href}?mutant=${spec.id}`);
  let killed = false;
  let killReason = '';
  try {
    oracleFn(mutatedMod);
  } catch (err) {
    killed = true;
    killReason = err.message;
  }

  if (killed) {
    return {
      id: spec.id,
      ok: true,
      gap: createGapEntry({
        gate: 'verify-core-mutations',
        type: 'blind_spot',
        location: `${spec.moduleRel}#${spec.symbol}`,
        check: spec.id,
        status: 'killed',
        detail: `Mutant killed by oracle: ${killReason}`
      })
    };
  }
  return {
    id: spec.id,
    ok: false,
    gap: createGapEntry({
      gate: 'verify-core-mutations',
      type: 'blind_spot',
      location: `${spec.moduleRel}#${spec.symbol}`,
      check: spec.id,
      status: 'could_not_kill',
      detail: `Mutant survived oracle without failing`
    })
  };
}

export async function runMutationSuite(specs = MUTATION_SPECS) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-core-mutations-'));
  const outcomes = [];
  try {
    for (const spec of specs) {
      outcomes.push(await runSingleMutant(spec, tmpDir));
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  return outcomes;
}

async function runSelfTest({ jsonStdout, jsonOut }) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-core-mutations-st-'));
  const cases = [];
  try {
    const weakOutcome = await runSingleMutant(MUTATION_SPECS[0], tmpDir, () => {});
    cases.push({
      name: 'RED detects surviving mutant when oracle is weak',
      ok: !weakOutcome.ok && weakOutcome.gap.status === 'could_not_kill'
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const realOutcomes = await runMutationSuite();
  const allKilled = realOutcomes.every((o) => o.ok && o.gap.status === 'killed');
  cases.push({
    name: `GREEN kills all ${realOutcomes.length}/${realOutcomes.length} core pure-function mutants`,
    ok: allKilled
  });

  const failedCases = cases.filter((c) => !c.ok);
  const report = buildGapReport({
    tool: 'verify-core-mutations',
    mode: 'self-test',
    results: cases.map((c) => ({ gate: c.name, status: c.ok ? 'passed' : 'failed' })),
    gaps: [
      ...realOutcomes.map((o) => o.gap),
      ...failedCases.map((c) =>
        createGapEntry({
          gate: 'verify-core-mutations',
          type: 'failed',
          location: 'scripts/verify-core-mutations.mjs',
          check: c.name,
          status: 'suspected_bug',
          detail: 'Self-test assertion failed'
        })
      )
    ]
  });
  const payload = writeGapReport(report, jsonOut);
  if (jsonStdout) {
    process.stdout.write(payload);
  } else {
    for (const c of cases) {
      console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}`);
    }
    console.log(`verify-core-mutations self-test: ${cases.length - failedCases.length}/${cases.length}`);
  }
  if (failedCases.length > 0) process.exit(1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const argv = process.argv.slice(2);
  const flags = parseJsonCliFlags(argv);
  if (argv.includes('--self-test')) {
    await runSelfTest(flags);
  } else {
    const outcomes = await runMutationSuite();
    const survivors = outcomes.filter((o) => !o.ok);
    const report = buildGapReport({
      tool: 'verify-core-mutations',
      mode: 'full',
      results: outcomes.map((o) => ({
        gate: o.id,
        status: o.ok ? 'passed' : 'failed',
        mutationStatus: o.gap.status
      })),
      gaps: outcomes.map((o) => o.gap)
    });
    const payload = writeGapReport(report, flags.jsonOut);
    if (flags.jsonStdout) {
      process.stdout.write(payload);
    } else {
      for (const o of outcomes) {
        console.log(`${o.ok ? 'KILLED' : 'SURVIVED'} ${o.id} (${o.gap.location})`);
      }
      console.log(
        `${survivors.length === 0 ? 'PASS' : 'FAIL'} verify-core-mutations (${outcomes.length - survivors.length}/${outcomes.length} killed)`
      );
    }
    if (survivors.length > 0) process.exit(1);
  }
}
