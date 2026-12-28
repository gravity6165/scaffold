import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildUniqueEntityPrefixMap,
  generateMockSeedTs,
  generateSeedData,
  inferFieldTypeFromName,
  resolveSeedFieldLabel,
  shortEntityPrefix
} from './lib/compose-seed-compiler.mjs';
import { buildCreateButtonLabel } from './compose/routes-and-tiles.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const LEGACY_DOMAIN_TERMS = ['产妇', '月子', '产后', '48h', '6餐', '食安', '防错', '进食', '留样', '食谱'];

export function checkPrefixAvoidsForbidden(prefix, forbiddenTerms) {
  const errors = [];
  const upper = String(prefix || '').trim().toUpperCase();
  for (const rawTerm of forbiddenTerms || []) {
    const term = String(rawTerm || '').trim().toUpperCase();
    if (term && (upper === term || upper.includes(term))) {
      errors.push(`prefix_forbidden_collision:${upper}:${term}`);
    }
  }
  return errors;
}

export function checkGeneratedCodeNoComments(codeText, label = 'generated.ts') {
  const errors = [];
  const lines = String(codeText || '').split(/\r?\n/);
  const marker = String.fromCharCode(47, 47);
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trimStart();
    if (trimmed.startsWith(marker) || lines[i].includes(` ${marker}`)) {
      errors.push(`comment_leak:${label}:${i + 1}`);
    }
  }
  return errors;
}

export function checkRoutesAndTilesPurity(sourceText) {
  const errors = [];
  for (const term of LEGACY_DOMAIN_TERMS) {
    if (String(sourceText || '').includes(term)) {
      errors.push(`legacy_domain_term_in_routes:${term}`);
    }
  }
  if (/clean\.slice\(\s*0\s*,\s*6\s*\)/.test(String(sourceText || ''))) {
    errors.push('mid_word_slice_0_6_present');
  }
  return errors;
}

export function checkSeedHygieneFixture() {
  const errors = [];
  const slaPrefix = shortEntityPrefix('substitute_lot_approval', ['SLA']);
  errors.push(...checkPrefixAvoidsForbidden(slaPrefix, ['SLA']));
  const prefixMap = buildUniqueEntityPrefixMap(
    [{ id: 'substitute_lot_approval' }, { id: 'sla_ticket' }],
    ['SLA']
  );
  errors.push(...checkPrefixAvoidsForbidden(prefixMap.get('substitute_lot_approval'), ['SLA']));
  errors.push(...checkPrefixAvoidsForbidden(prefixMap.get('sla_ticket'), ['SLA']));

  const bp = {
    slug: 'ws2-hygiene-fixture',
    forbiddenTerms: ['SLA'],
    entities: [
      {
        id: 'substitute_lot_approval',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'capacityDeltaPct', type: 'number' },
          { name: 'dailyCapacityMinutes', type: 'number' },
          { name: 'callerName', type: 'string' },
          { name: 'receiverName', type: 'string' }
        ]
      },
      {
        id: 'quota_allocation',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'totalQuotaQty', type: 'number' },
          { name: 'reservedQty', type: 'number' },
          { name: 'disbursedQty', type: 'number' },
          { name: 'availableQty', type: 'number' }
        ]
      },
      {
        id: 'line_receipt',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'expectedQty', type: 'number' },
          { name: 'receivedQty', type: 'number' },
          { name: 'shortageQty', type: 'number' }
        ]
      },
      {
        id: 'cell_lot_pick',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'expectedLotNo', type: 'string' },
          { name: 'scannedLotNo', type: 'string' },
          { name: 'mismatchFlag', type: 'boolean' }
        ]
      },
      {
        id: 'kanban_buffer',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'currentQty', type: 'number' },
          { name: 'pendingCallQty', type: 'number' },
          { name: 'maxBufferQty', type: 'number' }
        ]
      },
      {
        id: 'sales_order',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'orderCurrency', type: 'string' },
          { name: 'paidAmountOrderCcy', type: 'number' },
          { name: 'lockedFxRate', type: 'number' },
          { name: 'lockVersion', type: 'number' }
        ]
      },
      {
        id: 'refund_request',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'salesOrderId', type: 'string' },
          { name: 'refundAmountOrderCcy', type: 'number' },
          { name: 'lockedFxRate', type: 'number' }
        ]
      },
      {
        id: 'inventory_ledger_entry',
        kind: 'ledger',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'qtyDelta', type: 'number' }
        ]
      }
    ],
    mockRelations: [
      { from: 'sales_order', to: 'refund_request', foreignKey: 'salesOrderId' }
    ]
  };

  const seed = generateSeedData(bp);
  for (const row of seed.substitute_lot_approval || []) {
    if (String(row.id || '').startsWith('SLA-')) errors.push(`seed_prefix_leak:${row.id}`);
    if (row.capacityDeltaPct > 10) errors.push(`capacity_delta_out_of_range:${row.capacityDeltaPct}`);
    if (row.dailyCapacityMinutes < 60 || row.dailyCapacityMinutes > 1440) {
      errors.push(`daily_capacity_out_of_range:${row.dailyCapacityMinutes}`);
    }
    if (String(row.callerName || '').includes('业务事项')) errors.push(`caller_name_fallback:${row.callerName}`);
    if (String(row.receiverName || '').includes('业务事项')) errors.push(`receiver_name_fallback:${row.receiverName}`);
  }
  for (const row of seed.quota_allocation || []) {
    if (row.availableQty !== row.totalQuotaQty - row.reservedQty - row.disbursedQty) {
      errors.push(`quota_mismatch:${row.id}`);
    }
    if (row.availableQty < 0 || row.reservedQty < 0 || row.disbursedQty < 0) {
      errors.push(`quota_negative:${row.id}`);
    }
  }
  for (const row of seed.line_receipt || []) {
    if (row.shortageQty !== Math.max(0, row.expectedQty - row.receivedQty)) {
      errors.push(`shortage_mismatch:${row.id}`);
    }
  }
  for (const row of seed.cell_lot_pick || []) {
    if (row.mismatchFlag !== (row.scannedLotNo !== row.expectedLotNo)) {
      errors.push(`lot_mismatch_flag:${row.id}`);
    }
  }
  for (const row of seed.kanban_buffer || []) {
    if (row.currentQty + row.pendingCallQty > row.maxBufferQty) {
      errors.push(`buffer_overflow:${row.id}`);
    }
  }
  const soById = new Map((seed.sales_order || []).map((r) => [r.id, r]));
  for (const row of seed.refund_request || []) {
    const parent = soById.get(row.salesOrderId);
    if (!parent) {
      errors.push(`orphan_refund:${row.id}`);
      continue;
    }
    if (row.refundAmountOrderCcy > parent.paidAmountOrderCcy) {
      errors.push(`refund_gt_paid:${row.id}`);
    }
    if (row.lockedFxRate !== parent.lockedFxRate) {
      errors.push(`fx_drift:${row.id}`);
    }
  }
  for (const row of seed.sales_order || []) {
    if (typeof row.orderCurrency !== 'string' || !/^[A-Z]{3}$/.test(row.orderCurrency)) {
      errors.push(`currency_not_iso:${row.orderCurrency}`);
    }
    if (typeof row.lockVersion !== 'number' || row.lockVersion < 1) {
      errors.push(`lock_version_invalid:${row.lockVersion}`);
    }
  }
  for (const row of seed.inventory_ledger_entry || []) {
    if (Object.prototype.hasOwnProperty.call(row, 'status')) {
      errors.push(`stateless_ledger_has_status:${row.id}:${row.status}`);
    }
  }

  const tsOut = generateMockSeedTs(bp);
  errors.push(...checkGeneratedCodeNoComments(tsOut, 'mockSeed.gen.ts'));

  const typeChecks = [
    ['orderCurrency', 'string'],
    ['baseCcy', 'string'],
    ['lockVersion', 'number'],
    ['schemaVersion', 'number'],
    ['taktTimeSec', 'number'],
    ['cycleSeconds', 'number'],
    ['dailyCapacityMinutes', 'number'],
    ['totalWaitSec', 'number']
  ];
  for (const [fieldName, expected] of typeChecks) {
    const actual = inferFieldTypeFromName(fieldName);
    if (actual !== expected) {
      errors.push(`type_inference:${fieldName}:${actual}!=${expected}`);
    }
  }

  if (resolveSeedFieldLabel({}, 'paidAmountOrderCcy') === resolveSeedFieldLabel({}, 'fxDiffAmountBaseCcy')) {
    errors.push('label_collision:paidAmountOrderCcy==fxDiffAmountBaseCcy');
  }
  if (resolveSeedFieldLabel({}, 'mismatchFlag') === 'mismatchFlag') {
    errors.push('label_untranslated:mismatchFlag');
  }

  const routesPath = path.join(REPO_ROOT, 'scripts', 'compose', 'routes-and-tiles.mjs');
  const routesSrc = fs.readFileSync(routesPath, 'utf8');
  errors.push(...checkRoutesAndTilesPurity(routesSrc));

  const labelCases = [
    ['班次与换型日历', '新增班次与换型日历'],
    ['插单回滚时间轴', '新增插单回滚时间轴'],
    ['有限产能排产甘特', '新增有限产能排产甘特']
  ];
  for (const [input, expected] of labelCases) {
    const actual = buildCreateButtonLabel(input);
    if (actual !== expected) {
      errors.push(`button_label_truncated:${input}:${actual}!=${expected}`);
    }
  }
  if (buildCreateButtonLabel('任意超长模块名称', '自定义创建') !== '自定义创建') {
    errors.push('button_label_override_failed');
  }

  return errors;
}

function runSelfTest() {
  const redPrefix = checkPrefixAvoidsForbidden('SLA', ['SLA']).length > 0;
  const ds = String.fromCharCode(47, 47);
  const redComment = checkGeneratedCodeNoComments(`const x = 1;\n${ds} leaked comment\n`, 'store.gen.ts').length > 0;
  const redLegacy = checkRoutesAndTilesPurity('clean.replace(/产妇|食安/, ""); clean.slice(0, 6);').length >= 3;
  const greenErrors = checkSeedHygieneFixture();
  const greenOk = greenErrors.length === 0;
  const passed = redPrefix && redComment && redLegacy && greenOk;
  if (!greenOk) {
    console.log(`FAIL details: ${greenErrors.join(' | ')}`);
  }
  console.log(`${passed ? 'PASS' : 'FAIL'} verify-seed-hygiene self-test (redPrefix=${redPrefix} redComment=${redComment} redLegacy=${redLegacy} green=${greenOk})`);
  process.exit(passed ? 0 : 1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  }
  const errors = checkSeedHygieneFixture();
  if (errors.length === 0) {
    console.log('PASS verify-seed-hygiene');
    process.exit(0);
  }
  console.log(`FAIL verify-seed-hygiene (${errors.length}): ${errors.join(' | ')}`);
  process.exit(1);
}
