import fs from 'node:fs';
import path from 'node:path';

export const GAP_SCHEMA_VERSION = '1.0';
export const GAP_TYPES = Object.freeze(['uncollected', 'skipped', 'failed', 'blind_spot']);
export const GAP_STATUSES = Object.freeze(['killed', 'accepted', 'suspected_bug', 'could_not_kill']);

export function createGapEntry({ gate, type, location, check, status, detail = '' }) {
  if (!GAP_TYPES.includes(type)) {
    throw new Error(`Invalid gap type "${type}". Expected one of: ${GAP_TYPES.join(', ')}`);
  }
  if (!GAP_STATUSES.includes(status)) {
    throw new Error(`Invalid gap status "${status}". Expected one of: ${GAP_STATUSES.join(', ')}`);
  }
  return {
    gate: String(gate || 'unknown'),
    type,
    location: String(location || ''),
    check: String(check || gate || ''),
    status,
    detail: String(detail || '')
  };
}

export function buildGapReport({
  tool,
  mode = 'full',
  sinceRef = null,
  results = [],
  gaps = [],
  meta = {}
}) {
  const validatedGaps = gaps.map((g) => createGapEntry(g));
  const byType = Object.fromEntries(GAP_TYPES.map((t) => [t, 0]));
  const byStatus = Object.fromEntries(GAP_STATUSES.map((s) => [s, 0]));
  for (const g of validatedGaps) {
    byType[g.type] += 1;
    byStatus[g.status] += 1;
  }
  const total = results.length;
  const passed = results.filter((r) => r.status === 'passed' || r.status === 'cached').length;
  const cached = results.filter((r) => r.status === 'cached').length;
  const failed = results.filter((r) => r.status === 'failed').length;
  const blockingGaps = validatedGaps.filter((g) => g.status === 'suspected_bug' || g.status === 'could_not_kill');
  return {
    schemaVersion: GAP_SCHEMA_VERSION,
    tool: String(tool || 'verify-gate'),
    generatedAt: new Date().toISOString(),
    mode: String(mode),
    sinceRef: sinceRef || null,
    status: failed === 0 && blockingGaps.length === 0 ? 'PASS' : 'FAIL',
    summary: {
      total,
      passed,
      failed,
      cached,
      gaps: validatedGaps.length,
      blockingGaps: blockingGaps.length,
      byType,
      byStatus
    },
    meta,
    results,
    gaps: validatedGaps
  };
}

export function writeGapReport(report, outPath) {
  const payload = JSON.stringify(report, null, 2) + '\n';
  if (outPath) {
    const abs = path.resolve(outPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, payload, 'utf8');
  }
  return payload;
}

export function parseJsonCliFlags(argv) {
  let jsonStdout = false;
  let jsonOut = '';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      jsonStdout = true;
    } else if (arg === '--json-out' && argv[i + 1]) {
      jsonOut = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--json-out=')) {
      jsonOut = arg.slice('--json-out='.length);
    }
  }
  return { jsonStdout, jsonOut };
}
