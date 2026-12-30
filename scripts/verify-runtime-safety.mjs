import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  compileDeclarativeOrchestrations,
  collectEntityUniqueFields,
  collectAppendOnlyEntities,
  compileRowScopeRules,
  normalizeStateMachinesWithGuards
} from './compose/orchestration-compiler.mjs';
import { compileBlueprintV2 } from './compose-from-blueprint.mjs';

const ROOT = process.cwd();

function buildProbeBlueprint() {
  return {
    id: 'ws1-runtime-safety-probe',
    slug: 'ws1-runtime-safety-probe',
    schemaVersion: '2.0',
    domain: {
      name: 'Probe',
      roles: [
        { id: 'ops', name: 'Ops' },
        { id: 'finance', name: 'Finance' }
      ]
    },
    entities: [
      {
        id: 'sales_order',
        shortName: 'SalesOrd',
        label: 'Sales Order',
        uniqueFields: ['orderNo'],
        fields: [
          { name: 'id', type: 'string' },
          { name: 'orderNo', type: 'string' },
          { name: 'skuCode', type: 'string' },
          { name: 'requestedQty', type: 'number' },
          { name: 'status', type: 'string' },
          { name: 'warehouseId', type: 'string' }
        ]
      },
      {
        id: 'inventory_stock',
        shortName: 'InvStock',
        label: 'Inventory Stock',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'skuCode', type: 'string' },
          { name: 'availableQty', type: 'number' },
          { name: 'reservedQty', type: 'number' },
          { name: 'warehouseId', type: 'string' },
          { name: 'auditId', type: 'string' }
        ]
      },
      {
        id: 'inventory_ledger_entry',
        shortName: 'InvLedgr',
        label: 'Inventory Ledger',
        appendOnly: true,
        entityKind: 'ledger',
        fields: [
          { name: 'id', type: 'string' },
          { name: 'ledgerNo', type: 'string' },
          { name: 'orderNo', type: 'string' },
          { name: 'qty', type: 'number' },
          { name: 'eventType', type: 'string' },
          { name: 'createdAt', type: 'string' }
        ]
      }
    ],
    stateMachines: [
      {
        entity: 'sales_order',
        initialState: 'draft',
        states: [
          { id: 'draft', label: 'Draft', category: 'initial' },
          { id: 'approved', label: 'Approved', category: 'terminal' },
          { id: 'locked', label: 'Locked', category: 'active' }
        ],
        transitions: [
          { from: 'draft', to: 'locked', action: 'lock_inventory', allowedRoles: ['ops'] },
          { from: 'locked', to: 'approved', action: 'approve', allowedRoles: ['finance'] }
        ]
      }
    ],
    orchestrations: [
      {
        id: 'ORC-PROBE-01',
        sourceEntity: 'sales_order',
        targetEntity: 'inventory_stock',
        trigger: 'on_lock_inventory',
        mode: 'consume_lock',
        sourceField: 'requestedQty',
        targetField: 'availableQty'
      },
      {
        id: 'ORC-PROBE-02',
        sourceEntity: 'sales_order',
        targetEntity: 'inventory_ledger_entry',
        trigger: 'on_lock_inventory',
        mode: 'append_ledger'
      }
    ],
    rowScopeRules: [
      { role: 'ops', entity: 'sales_order', scope: 'assigned_warehouse', filterField: 'warehouseId' },
      { role: 'finance', entity: 'sales_order', scope: 'all_channels' }
    ],
    pcBindings: [
      {
        id: 'pc-sales-order',
        moduleName: 'Sales Orders',
        route: '/pc/sales-orders',
        primaryEntity: 'sales_order',
        templateCapability: 'domain-crud'
      }
    ],
    mobileBindings: [],
    mobileWorkbenchTiles: [],
    acceptanceScenarios: []
  };
}

export function auditStoreSource(storeSource) {
  const issues = [];
  if (!storeSource.includes('expectedRevision') || !storeSource.includes('Revision conflict')) {
    issues.push('MISSING_CAS_LOCK');
  }
  if (/Math\.max\s*\(\s*0\s*,\s*currentVal\s*-\s*delta\s*\)/.test(storeSource)) {
    issues.push('MATH_MAX_OVERSELL_MASKING');
  }
  if (!storeSource.includes('Insufficient ')) {
    issues.push('MISSING_NEGATIVE_BALANCE_REJECTION');
  }
  if (!storeSource.includes('Direct status mutation denied') || !storeSource.includes('findStateMachine')) {
    issues.push('UNGUARDED_UPDATE_ENTITY_STATUS_PATCH');
  }
  if (!storeSource.includes('APPEND_ONLY_ENTITIES') || !storeSource.includes('Append-only entity cannot be updated')) {
    issues.push('MISSING_APPEND_ONLY_GUARD');
  }
  if (!storeSource.includes('ROW_SCOPE_RULES') || !storeSource.includes('matchesRowScope')) {
    issues.push('MISSING_ROW_SCOPE_HELPER');
  }
  if (/sourceRecord\.waybillId|sourceRecord\.batchId|sourceRecord\.dedupeKey/.test(storeSource)) {
    issues.push('DOMAIN_RESIDUE_IN_CREATE_ENTITY');
  }
  if (!storeSource.includes('"orderNo"') || !storeSource.includes('"skuCode"') || !storeSource.includes('"auditId"')) {
    issues.push('EMPTY_OR_INCOMPLETE_UNIQUE_FIELDS');
  }
  return issues;
}

export function auditOrchestrationCompilation(blueprint) {
  const issues = [];
  const compiled = compileDeclarativeOrchestrations(blueprint);
  const rawCount = Array.isArray(blueprint.orchestrations) ? blueprint.orchestrations.length : 0;
  if (compiled.length !== rawCount) {
    issues.push(`DROPPED_ORCHESTRATIONS: ${compiled.length}/${rawCount}`);
  }
  for (const orch of compiled) {
    if (!orch.triggerEvent || !orch.sourceEntity || !orch.targetEntity || !orch.kind) {
      issues.push(`INCOMPLETE_ORCHESTRATION: ${orch.id}`);
    }
  }
  return issues;
}

export function auditStateMachineGuards(blueprint) {
  const issues = [];
  const normalized = normalizeStateMachinesWithGuards(blueprint);
  for (const sm of normalized) {
    for (const tr of sm.transitions) {
      if (!tr.guard || !String(tr.guard).trim()) {
        issues.push(`EMPTY_GUARD: ${sm.entity}.${tr.action}`);
      }
    }
  }
  return issues;
}

function runGeneratedProbeCheck() {
  const baseBp = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'blueprints', 'fixture-standard.blueprint.json'), 'utf8'));
  const probeRaw = buildProbeBlueprint();
  const probe = {
    ...baseBp,
    id: probeRaw.id,
    slug: probeRaw.slug,
    name: 'WS1 Runtime Safety Probe',
    sourceProject: 'ws1-safety-probe',
    domain: { ...baseBp.domain, roles: [...(baseBp.domain?.roles || []), ...probeRaw.domain.roles] },
    entities: [...baseBp.entities, ...probeRaw.entities],
    stateMachines: [...baseBp.stateMachines, ...probeRaw.stateMachines],
    orchestrations: [...baseBp.orchestrations, ...probeRaw.orchestrations],
    rowScopeRules: [...(baseBp.rowScopeRules || []), ...probeRaw.rowScopeRules]
  };
  fs.mkdirSync(os.tmpdir(), { recursive: true });
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws1-safety-'));
  const bpFile = path.join(tmpDir, 'probe.blueprint.json');
  const outDir = path.join(tmpDir, 'out');
  try {
    fs.writeFileSync(bpFile, JSON.stringify(probe, null, 2), 'utf8');
    compileBlueprintV2({ root: ROOT, blueprintPath: bpFile, outDir, checkOnly: false });
    const storePath = path.join(outDir, 'src', 'generated', 'store.gen.ts');
    const smJsonPath = path.join(outDir, 'src', 'generated', 'state-machines.config.gen.json');
    const storeSource = fs.readFileSync(storePath, 'utf8');
    const smConfig = JSON.parse(fs.readFileSync(smJsonPath, 'utf8'));
    const issues = [
      ...auditStoreSource(storeSource),
      ...auditOrchestrationCompilation(probe),
      ...auditStateMachineGuards(probe)
    ];
    for (const sm of smConfig) {
      for (const tr of sm.transitions || []) {
        if (!tr.guard || !String(tr.guard).trim()) {
          issues.push(`EMITTED_EMPTY_GUARD: ${sm.entity}.${tr.action}`);
        }
      }
    }
    const uniqueFields = collectEntityUniqueFields(probe);
    if (!uniqueFields.sales_order || !uniqueFields.sales_order.includes('orderNo')) {
      issues.push('UNIQUE_FIELDS_MISSING_ORDER_NO');
    }
    const appendOnly = collectAppendOnlyEntities(probe);
    if (!appendOnly.includes('inventory_ledger_entry')) {
      issues.push('APPEND_ONLY_MISSING_LEDGER');
    }
    const rowScopeRules = compileRowScopeRules(probe);
    if (rowScopeRules.length < 2) {
      issues.push(`ROW_SCOPE_COUNT_MISMATCH: ${rowScopeRules.length}`);
    }
    return { issues, storeSource };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function runSelfTest() {
  const redFindings = [];

  let badOrchRejected = false;
  try {
    compileDeclarativeOrchestrations({
      orchestrations: [{ id: 'BAD-1', sourceEntity: 'a', targetEntity: 'b', trigger: 'on_x', mode: 'totally_invalid_gibberish' }]
    });
  } catch {
    badOrchRejected = true;
  }
  if (!badOrchRejected) {
    console.error('SELF-TEST FAILED (red): uncompilable orchestration did not fail fast');
    process.exit(1);
  }
  redFindings.push('dropped-orchestration');

  const brokenStore = [
    'export const ENTITY_UNIQUE_FIELDS: Record<string, string[]> = {};',
    'export const COMPILED_ORCHESTRATIONS = [];',
    'function updateEntity(entity, id, patch) { rows[idx] = { ...rows[idx], ...patch }; }',
    'target[destKey] = orch.kind === "deduct_field" ? Math.max(0, currentVal - delta) : currentVal + delta;',
    'if (typeof sourceRecord.waybillId === "string") draft.waybillId = sourceRecord.waybillId;'
  ].join('\n');
  const storeRedIssues = auditStoreSource(brokenStore);
  const requiredRed = [
    'MISSING_CAS_LOCK',
    'MATH_MAX_OVERSELL_MASKING',
    'UNGUARDED_UPDATE_ENTITY_STATUS_PATCH',
    'MISSING_ROW_SCOPE_HELPER',
    'DOMAIN_RESIDUE_IN_CREATE_ENTITY',
    'EMPTY_OR_INCOMPLETE_UNIQUE_FIELDS'
  ];
  for (const code of requiredRed) {
    if (!storeRedIssues.includes(code)) {
      console.error(`SELF-TEST FAILED (red): did not catch ${code}`);
      process.exit(1);
    }
    redFindings.push(code);
  }

  const { issues: greenIssues } = runGeneratedProbeCheck();
  if (greenIssues.length > 0) {
    console.error(`SELF-TEST FAILED (green): ${greenIssues.join('; ')}`);
    process.exit(1);
  }

  console.log(`PASS verify-runtime-safety --self-test (red=${redFindings.length} caught, green=0)`);
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const { issues } = runGeneratedProbeCheck();
if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`FAIL verify-runtime-safety: ${issue}`);
  }
  process.exit(1);
}
console.log('PASS verify-runtime-safety (all runtime safety checks clean)');
