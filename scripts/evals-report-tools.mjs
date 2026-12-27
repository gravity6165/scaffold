import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VALID_ENTITY_SHAPES = new Set([
  '1:1',
  '1:N',
  '1:N:M',
  'tree',
  'effective-dated',
  'batch-aggregation'
]);
const VALID_APPROVALS = new Set(['none', 'single-stage', 'multi-stage', 'conditional']);
const VALID_ATTACHMENTS = new Set(['none', 'optional', 'required-blocking']);
const VALID_TIERS = new Set(['L1_CODE', 'L2_JUDGE']);

export function buildTransitionFailureMatrix(traces) {
  const counts = {};
  const rowSet = new Set();
  const colSet = new Set();
  let totalFailures = 0;

  for (const t of Array.isArray(traces) ? traces : []) {
    if (!t || !t.firstFailStep || t.firstFailStep === 'NONE') {
      continue;
    }
    const lastPass = String(t.lastPassStep || 'START').trim();
    const firstFail = String(t.firstFailStep).trim();
    rowSet.add(lastPass);
    colSet.add(firstFail);
    const key = `${lastPass} -> ${firstFail}`;
    counts[key] = (counts[key] || 0) + 1;
    totalFailures += 1;
  }

  const rows = [...rowSet].sort();
  const cols = [...colSet].sort();
  const matrix = {};
  for (const r of rows) {
    matrix[r] = {};
    for (const c of cols) {
      matrix[r][c] = counts[`${r} -> ${c}`] || 0;
    }
  }

  const ranked = Object.entries(counts)
    .map(([transition, count]) => ({ transition, count }))
    .sort((a, b) => b.count - a.count || a.transition.localeCompare(b.transition));

  return {
    totalFailures,
    rows,
    cols,
    matrix,
    ranked,
    topHotspot: ranked[0] || null
  };
}

export function formatTransitionMatrixMarkdown(result) {
  if (result.totalFailures === 0) {
    return 'No failures recorded (0 transitions).';
  }
  const header = `| lastPass \\\\ firstFail | ${result.cols.join(' | ')} |`;
  const sep = `| --- | ${result.cols.map(() => '---').join(' | ')} |`;
  const body = result.rows.map((r) => {
    const vals = result.cols.map((c) => String(result.matrix[r][c]));
    return `| ${r} | ${vals.join(' | ')} |`;
  });
  const top = result.topHotspot
    ? `Top upstream hotspot: ${result.topHotspot.transition} (${result.topHotspot.count}/${result.totalFailures})`
    : 'Top upstream hotspot: none';
  return [header, sep, ...body, '', top].join('\n');
}

export function summarizeAxialCoding(entries) {
  const errors = [];
  const categoryCounts = {};
  const list = Array.isArray(entries) ? entries : [];

  for (let i = 0; i < list.length; i += 1) {
    const item = list[i] || {};
    const label = item.proposedRule || item.linkedGate || `entry[${i}]`;
    const traceId = typeof item.traceId === 'string' ? item.traceId.trim() : '';
    const rawNote = typeof item.rawNote === 'string' ? item.rawNote.trim() : '';
    const category = typeof item.failureCategory === 'string' ? item.failureCategory.trim() : '';

    if (!traceId || !rawNote) {
      errors.push(`NO_RAW_TRACE_EVIDENCE: ${label} must include non-empty traceId and rawNote`);
    }
    if (!category) {
      errors.push(`MISSING_AXIAL_CATEGORY: ${label} must include non-empty failureCategory`);
    } else {
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    }
  }

  const rankedCategories = Object.entries(categoryCounts)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));

  return {
    status: errors.length === 0 ? 'PASS' : 'FAIL',
    totalEntries: list.length,
    rankedCategories,
    errors
  };
}

export function validateTupleProbes(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    return { status: 'FAIL', probeCount: 0, errors: ['INVALID_PAYLOAD: expected JSON object'] };
  }
  if (payload.syntheticOnly !== true) {
    errors.push('MISSING_SYNTHETIC_FLAG: syntheticOnly must be true');
  }
  if (payload.notForProductionFaultRate !== true) {
    errors.push('MISSING_FAULT_RATE_GUARD: notForProductionFaultRate must be true');
  }
  const probes = Array.isArray(payload.probes) ? payload.probes : [];
  if (probes.length === 0) {
    errors.push('EMPTY_PROBES: probes array must contain at least 1 tuple');
  }
  for (let i = 0; i < probes.length; i += 1) {
    const p = probes[i] || {};
    const id = p.id || `probe[${i}]`;
    const dims = p.dimensions || {};
    if (typeof dims.industry !== 'string' || dims.industry.trim().length === 0) {
      errors.push(`INVALID_TUPLE(${id}): dimensions.industry required`);
    }
    if (!VALID_ENTITY_SHAPES.has(dims.entityShape)) {
      errors.push(`INVALID_TUPLE(${id}): dimensions.entityShape '${dims.entityShape}' unsupported`);
    }
    if (!VALID_APPROVALS.has(dims.approvals)) {
      errors.push(`INVALID_TUPLE(${id}): dimensions.approvals '${dims.approvals}' unsupported`);
    }
    if (!VALID_ATTACHMENTS.has(dims.attachments)) {
      errors.push(`INVALID_TUPLE(${id}): dimensions.attachments '${dims.attachments}' unsupported`);
    }
  }
  return {
    status: errors.length === 0 ? 'PASS' : 'FAIL',
    probeCount: probes.length,
    errors
  };
}

export function validateJudgeSpecs(spec) {
  const errors = [];
  const checks = Array.isArray(spec && spec.checks) ? spec.checks : [];
  if (checks.length === 0) {
    return { status: 'FAIL', checkCount: 0, errors: ['EMPTY_CHECKS: checks array required'] };
  }
  const seen = new Set();
  for (const c of checks) {
    const id = c && c.id ? String(c.id).trim() : 'unnamed';
    if (seen.has(id)) {
      errors.push(`DUPLICATE_CHECK_ID: ${id}`);
    }
    seen.add(id);
    if (!VALID_TIERS.has(c.tier)) {
      errors.push(`INVALID_TIER(${id}): must be L1_CODE or L2_JUDGE`);
    }
    if (c.binaryOutput !== true) {
      errors.push(`NON_BINARY_JUDGE(${id}): binaryOutput must be true`);
    }
    if (typeof c.contextSlice !== 'string' || c.contextSlice.trim().length === 0) {
      errors.push(`MISSING_CONTEXT_SLICE(${id}): minimal scoped contextSlice required`);
    }
    if (typeof c.failureMode !== 'string' || c.failureMode.trim().length === 0) {
      errors.push(`MISSING_FAILURE_MODE(${id}): single failureMode description required`);
    }
    if (Array.isArray(c.failureModes) && c.failureModes.length > 1) {
      errors.push(`MONOLITHIC_JUDGE(${id}): must cover exactly 1 failureMode`);
    }
    if (typeof c.linkedDefectEvidence !== 'string' || c.linkedDefectEvidence.trim().length === 0) {
      errors.push(`MISSING_DEFECT_EVIDENCE(${id}): linkedDefectEvidence required`);
    }
    if (c.tier === 'L2_JUDGE' && (typeof c.promptTemplate !== 'string' || c.promptTemplate.trim().length === 0)) {
      errors.push(`MISSING_PROMPT_TEMPLATE(${id}): L2_JUDGE requires promptTemplate`);
    }
  }
  return {
    status: errors.length === 0 ? 'PASS' : 'FAIL',
    checkCount: checks.length,
    l1Count: checks.filter((c) => c.tier === 'L1_CODE').length,
    l2Count: checks.filter((c) => c.tier === 'L2_JUDGE').length,
    errors
  };
}

function runSelfTest() {
  const redMatrix = buildTransitionFailureMatrix([
    { id: 't1', lastPassStep: 'blueprint-schema', firstFailStep: 'B5-RULES' },
    { id: 't2', lastPassStep: 'blueprint-schema', firstFailStep: 'B5-RULES' },
    { id: 't3', lastPassStep: 'B5-RULES', firstFailStep: 'pc-build' }
  ]);
  if (redMatrix.topHotspot?.transition !== 'blueprint-schema -> B5-RULES' || redMatrix.topHotspot.count !== 2) {
    console.error('SELF-TEST FAILED: transition-matrix hotspot mismatch');
    process.exit(1);
  }
  console.log(`GREEN transition-matrix: topHotspot=${redMatrix.topHotspot.transition} (${redMatrix.topHotspot.count}/${redMatrix.totalFailures})`);

  const redAxial = summarizeAxialCoding([{ proposedRule: 'speculative-gate', failureCategory: 'style' }]);
  const greenAxial = summarizeAxialCoding([
    { traceId: 'wave2-b1-cold-chain', rawNote: 'completed state failed outDegree=0 in B1-SM', failureCategory: 'schema-drift', linkedGate: 'B1-SM' },
    { traceId: 'wave2-b1-maritime', rawNote: 'rejected state failed outDegree=0 in B1-SM', failureCategory: 'schema-drift', linkedGate: 'B1-SM' }
  ]);
  if (redAxial.status !== 'FAIL' || greenAxial.status !== 'PASS') {
    console.error('SELF-TEST FAILED: axial-summary RED/GREEN check failed');
    process.exit(1);
  }
  console.log(`RED CAUGHT axial-summary: ${redAxial.errors[0]}`);
  console.log(`GREEN axial-summary: ${greenAxial.rankedCategories[0].category}=${greenAxial.rankedCategories[0].count}`);

  const redProbe = validateTupleProbes({
    syntheticOnly: false,
    probes: [{ id: 'p-bad', dimensions: { industry: 'retail', entityShape: 'unknown', approvals: 'none', attachments: 'none' } }]
  });
  const greenProbe = validateTupleProbes({
    syntheticOnly: true,
    notForProductionFaultRate: true,
    probes: [{ id: 'p-ok', dimensions: { industry: 'cold-chain', entityShape: '1:N', approvals: 'multi-stage', attachments: 'required-blocking' } }]
  });
  if (redProbe.status !== 'FAIL' || greenProbe.status !== 'PASS') {
    console.error('SELF-TEST FAILED: tuple-probe-check RED/GREEN check failed');
    process.exit(1);
  }
  console.log(`RED CAUGHT tuple-probe-check: ${redProbe.errors.length} violations`);
  console.log(`GREEN tuple-probe-check: ${greenProbe.probeCount} valid synthetic tuple(s)`);

  const redJudge = validateJudgeSpecs({
    checks: [{ id: 'monolith', tier: 'L2_JUDGE', binaryOutput: false, failureModes: ['a', 'b'], contextSlice: '' }]
  });
  const liveSpecPath = path.resolve(process.cwd(), 'contracts/critic-judge-specs.json');
  const greenJudge = validateJudgeSpecs(JSON.parse(fs.readFileSync(liveSpecPath, 'utf8')));
  if (redJudge.status !== 'FAIL' || greenJudge.status !== 'PASS') {
    console.error(`SELF-TEST FAILED: judge-spec-check red=${redJudge.status} green=${greenJudge.status} errors=${greenJudge.errors.join('; ')}`);
    process.exit(1);
  }
  console.log(`RED CAUGHT judge-spec-check: ${redJudge.errors.length} violations`);
  console.log(`GREEN judge-spec-check: ${greenJudge.checkCount} specs (L1=${greenJudge.l1Count}, L2=${greenJudge.l2Count})`);
  console.log('ALL EVALS REPORT TOOLS SELF-TESTS PASSED');
}

function readJsonArg(args) {
  const idx = args.indexOf('--input');
  if (idx < 0 || !args[idx + 1]) {
    console.error('Missing required --input <file.json>');
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(path.resolve(process.cwd(), args[idx + 1]), 'utf8'));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }
  const cmd = args[0];
  if (cmd === 'transition-matrix') {
    const data = readJsonArg(args);
    const result = buildTransitionFailureMatrix(Array.isArray(data) ? data : data.traces);
    console.log(formatTransitionMatrixMarkdown(result));
    process.exit(0);
  }
  if (cmd === 'axial-summary') {
    const data = readJsonArg(args);
    const result = summarizeAxialCoding(Array.isArray(data) ? data : data.entries);
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === 'PASS' ? 0 : 1);
  }
  if (cmd === 'tuple-probe-check') {
    const data = readJsonArg(args);
    const result = validateTupleProbes(data);
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === 'PASS' ? 0 : 1);
  }
  if (cmd === 'judge-spec-check') {
    const data = readJsonArg(args);
    const result = validateJudgeSpecs(data);
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === 'PASS' ? 0 : 1);
  }
  console.error('Usage: node scripts/evals-report-tools.mjs <transition-matrix|axial-summary|tuple-probe-check|judge-spec-check|--self-test> [--input <file>]');
  process.exit(1);
}
