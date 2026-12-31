import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistries, validateBlueprint } from './verify-domain-blueprints.mjs';

const VALID_CARDINALITIES = new Set(['1:1', '1:N', 'N:M']);
const VALID_DELETE_POLICIES = new Set(['restrict', 'cascade', 'archive']);
const VALID_TRANSACTION_MODES = new Set(['atomic', 'saga']);
const VALID_COMPENSATION_MODES = new Set([
  'technical_rollback',
  'business_compensation',
  'irreversible_side_effect',
  'manual_intervention'
]);
const CORE_SCOPE_ENTITIES = ['work_order', 'fault_report', 'service_record', 'equipment', 'customer'];
const REQUIRED_SNAPSHOT_FIELDS = ['customerContractTier', 'responseWindowHours'];
const TERMINAL_STATES = new Set(['completed', 'cancelled', 'closed']);
const DEFAULT_SEED = 20261225;

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}

function createSeededRng(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getEntityMap(blueprint) {
  const map = new Map();
  const entities = Array.isArray(blueprint && blueprint.entities) ? blueprint.entities : [];
  for (const entity of entities) {
    if (entity && typeof entity.id === 'string') {
      map.set(entity.id, entity);
    }
  }
  return map;
}

function getDomainRoleIds(blueprint) {
  const roles = blueprint && blueprint.domain && Array.isArray(blueprint.domain.roles)
    ? blueprint.domain.roles
    : [];
  const ids = [];
  for (const role of roles) {
    if (typeof role === 'string' && role.trim()) {
      ids.push(role.trim());
    } else if (role && typeof role.id === 'string' && role.id.trim()) {
      ids.push(role.id.trim());
    }
  }
  return ids;
}

function checkB5A(blueprint, rules, rulesExists) {
  const violations = [];
  const label = (blueprint && blueprint.id) || 'blueprint';

  if (!rulesExists || !rules || typeof rules !== 'object') {
    violations.push({
      gate: 'B5-A-RULES',
      target: label,
      message: 'external .rules.json file is missing or unreadable'
    });
  } else {
    if (rules.blueprintId !== blueprint.id) {
      violations.push({
        gate: 'B5-A-RULES',
        target: label,
        message: `rules.blueprintId "${String(rules.blueprintId)}" does not match blueprint.id "${String(blueprint.id)}"`
      });
    }
    const evidenceSources = Array.isArray(rules.evidenceSources) ? rules.evidenceSources : [];
    if (evidenceSources.length < 2) {
      violations.push({
        gate: 'B5-A-RULES',
        target: label,
        message: `evidenceSources must have >= 2 entries, found ${evidenceSources.length}`
      });
    }
    const oracleRules = Array.isArray(rules.referenceOracleRules) ? rules.referenceOracleRules : [];
    if (oracleRules.length === 0) {
      violations.push({
        gate: 'B5-A-RULES',
        target: label,
        message: 'referenceOracleRules must be a non-empty array'
      });
    }
    const samples = Array.isArray(rules.realDocumentSamples) ? rules.realDocumentSamples : [];
    if (samples.length === 0) {
      violations.push({
        gate: 'B5-A-RULES',
        target: label,
        message: 'realDocumentSamples must be a non-empty array'
      });
    } else {
      for (const sample of samples) {
        const lines = Array.isArray(sample && sample.sparePartLines) ? sample.sparePartLines : [];
        if (lines.length < 2) {
          violations.push({
            gate: 'B5-A-RULES',
            target: label,
            message: `realDocumentSample "${String(sample && sample.sampleId)}" must contain >= 2 sparePartLines, found ${lines.length}`
          });
        }
      }
    }
    const blindScenarios = Array.isArray(rules.hiddenBlindScenarios) ? rules.hiddenBlindScenarios : [];
    if (blindScenarios.length < 5) {
      violations.push({
        gate: 'B5-A-RULES',
        target: label,
        message: `hiddenBlindScenarios must have >= 5 entries, found ${blindScenarios.length}`
      });
    }
  }

  const relations = Array.isArray(blueprint && blueprint.mockRelations) ? blueprint.mockRelations : [];
  let hasWorkOrderToServiceRecord = false;
  for (const rel of relations) {
    const edge = `${String(rel && rel.from)}->${String(rel && rel.to)}`;
    if (!rel || !VALID_CARDINALITIES.has(rel.cardinality)) {
      violations.push({
        gate: 'B5-A-CARDINALITY',
        target: edge,
        message: `invalid cardinality "${String(rel && rel.cardinality)}"`
      });
    }
    if (!rel || !VALID_DELETE_POLICIES.has(rel.deletePolicy)) {
      violations.push({
        gate: 'B5-A-CARDINALITY',
        target: edge,
        message: `invalid deletePolicy "${String(rel && rel.deletePolicy)}"`
      });
    }
    if (rel && rel.from === 'work_order' && rel.to === 'service_record') {
      hasWorkOrderToServiceRecord = true;
      if (rel.cardinality !== '1:N') {
        violations.push({
          gate: 'B5-A-CARDINALITY',
          target: edge,
          message: `transactional edge work_order->service_record must be 1:N, found "${String(rel.cardinality)}"`
        });
      }
    }
  }
  if (!hasWorkOrderToServiceRecord) {
    violations.push({
      gate: 'B5-A-CARDINALITY',
      target: 'work_order->service_record',
      message: 'missing required transactional 1:N relation work_order->service_record'
    });
  }

  const entityMap = getEntityMap(blueprint);
  const workOrderEntity = entityMap.get('work_order');
  if (!workOrderEntity) {
    violations.push({
      gate: 'B5-A-SNAPSHOT',
      target: 'work_order',
      message: 'missing work_order entity'
    });
  } else {
    const snapFields = Array.isArray(workOrderEntity.snapshotFields) ? workOrderEntity.snapshotFields : [];
    const refFields = Array.isArray(workOrderEntity.referenceFields) ? workOrderEntity.referenceFields : [];
    for (const sf of snapFields) {
      if (!sf || sf.semantic !== 'snapshot') {
        violations.push({
          gate: 'B5-A-SNAPSHOT',
          target: `work_order.${String(sf && sf.field)}`,
          message: `snapshotField "${String(sf && sf.field)}" must declare semantic "snapshot", found "${String(sf && sf.semantic)}"`
        });
      }
    }
    for (const requiredField of REQUIRED_SNAPSHOT_FIELDS) {
      const match = snapFields.find((item) => item && item.field === requiredField);
      if (!match) {
        violations.push({
          gate: 'B5-A-SNAPSHOT',
          target: `work_order.${requiredField}`,
          message: `missing required snapshotField "${requiredField}" on work_order`
        });
      } else if (match.semantic !== 'snapshot') {
        violations.push({
          gate: 'B5-A-SNAPSHOT',
          target: `work_order.${requiredField}`,
          message: `required snapshotField "${requiredField}" has non-snapshot semantic "${String(match.semantic)}"`
        });
      }
      const leakedRef = refFields.find((item) => item && item.field === requiredField);
      if (leakedRef) {
        violations.push({
          gate: 'B5-A-SNAPSHOT',
          target: `work_order.${requiredField}`,
          message: `snapshotField "${requiredField}" must not be declared as a referenceField`
        });
      }
    }
  }

  const rowScopeRules = Array.isArray(blueprint && blueprint.rowScopeRules) ? blueprint.rowScopeRules : [];
  const roleIds = getDomainRoleIds(blueprint);
  const scopeIndex = new Map();
  for (const rule of rowScopeRules) {
    if (rule && typeof rule.role === 'string' && typeof rule.entity === 'string') {
      scopeIndex.set(`${rule.role}:${rule.entity}`, rule);
    }
  }
  for (const roleId of roleIds) {
    for (const entityId of CORE_SCOPE_ENTITIES) {
      const entry = scopeIndex.get(`${roleId}:${entityId}`);
      if (!entry || typeof entry.scope !== 'string' || entry.scope.trim().length === 0) {
        violations.push({
          gate: 'B5-A-SCOPE',
          target: `${roleId}:${entityId}`,
          message: `missing rowScopeRule for role "${roleId}" on entity "${entityId}"`
        });
      }
    }
  }
  for (const entityId of CORE_SCOPE_ENTITIES) {
    const entry = scopeIndex.get(`customer:${entityId}`);
    if (!entry || entry.scope !== 'own_tenant') {
      violations.push({
        gate: 'B5-A-SCOPE',
        target: `customer:${entityId}`,
        message: `customer role must have scope "own_tenant" on "${entityId}", found "${String(entry && entry.scope)}"`
      });
    }
  }

  const orchestrations = Array.isArray(blueprint && blueprint.orchestrations) ? blueprint.orchestrations : [];
  let partsRequisition = null;
  for (const orch of orchestrations) {
    const orchId = (orch && orch.id) || '<unnamed>';
    if (!orch || !VALID_TRANSACTION_MODES.has(orch.transactionMode)) {
      violations.push({
        gate: 'B5-A-ORCHESTRATION',
        target: orchId,
        message: `invalid transactionMode "${String(orch && orch.transactionMode)}"`
      });
    }
    if (!orch || !VALID_COMPENSATION_MODES.has(orch.compensationMode)) {
      violations.push({
        gate: 'B5-A-ORCHESTRATION',
        target: orchId,
        message: `invalid compensationMode "${String(orch && orch.compensationMode)}"`
      });
    }
    if (!orch || typeof orch.compensationAction !== 'string' || orch.compensationAction.trim().length === 0) {
      violations.push({
        gate: 'B5-A-ORCHESTRATION',
        target: orchId,
        message: 'missing or empty compensationAction'
      });
    }
    if (!orch || typeof orch.recoveryPolicy !== 'string' || orch.recoveryPolicy.trim().length === 0) {
      violations.push({
        gate: 'B5-A-ORCHESTRATION',
        target: orchId,
        message: 'missing or empty recoveryPolicy'
      });
    }
    if (orch && orch.id === 'orch-parts-requisition') {
      partsRequisition = orch;
    }
  }
  if (!partsRequisition) {
    violations.push({
      gate: 'B5-A-ORCHESTRATION',
      target: 'orch-parts-requisition',
      message: 'missing required orchestration "orch-parts-requisition"'
    });
  } else {
    if (partsRequisition.compensationMode !== 'business_compensation') {
      violations.push({
        gate: 'B5-A-ORCHESTRATION',
        target: 'orch-parts-requisition',
        message: `orch-parts-requisition must declare compensationMode "business_compensation", found "${String(partsRequisition.compensationMode)}"`
      });
    }
    if (
      typeof partsRequisition.compensationAction !== 'string' ||
      partsRequisition.compensationAction.trim().length === 0
    ) {
      violations.push({
        gate: 'B5-A-ORCHESTRATION',
        target: 'orch-parts-requisition',
        message: 'orch-parts-requisition must declare non-empty compensationAction'
      });
    }
  }

  return violations;
}

function getSnapshotFieldMap(blueprint, entityId) {
  const entityMap = getEntityMap(blueprint);
  const entity = entityMap.get(entityId);
  const result = new Map();
  if (entity && Array.isArray(entity.snapshotFields)) {
    for (const item of entity.snapshotFields) {
      if (item && typeof item.field === 'string') {
        result.set(item.field, item);
      }
    }
  }
  return result;
}

function getTransitionList(blueprint, entityId) {
  const machines = Array.isArray(blueprint && blueprint.stateMachines) ? blueprint.stateMachines : [];
  const sm = machines.find((m) => m && m.entity === entityId);
  return sm && Array.isArray(sm.transitions) ? sm.transitions : [];
}

function getRowScopeRule(blueprint, role, entityId) {
  const rules = Array.isArray(blueprint && blueprint.rowScopeRules) ? blueprint.rowScopeRules : [];
  return rules.find((r) => r && r.role === role && r.entity === entityId) || null;
}

function getOrchestration(blueprint, orchId) {
  const list = Array.isArray(blueprint && blueprint.orchestrations) ? blueprint.orchestrations : [];
  return list.find((o) => o && o.id === orchId) || null;
}

function createBlueprintEngine(blueprint) {
  let nowHours = 0;
  let nextWoSeq = 1;
  const customers = new Map();
  const workOrders = new Map();
  const spareParts = new Map();
  const idempotencyKeys = new Map();
  const auditLog = [];

  const woSnapshotMap = getSnapshotFieldMap(blueprint, 'work_order');

  function seedCustomer({ id, contractLevel, responseLimitHours }) {
    customers.set(id, { id, contractLevel, responseLimitHours });
  }

  function seedSparePart({ id, stock, reservedQty = 0, version = 1, unitPrice = 1000 }) {
    spareParts.set(id, {
      id,
      stock,
      availableQty: stock - reservedQty,
      reservedQty,
      version,
      unitPrice
    });
  }

  function seedWorkOrder(wo) {
    workOrders.set(wo.id, {
      ...wo,
      supportEngineerIds: Array.isArray(wo.supportEngineerIds) ? [...wo.supportEngineerIds] : [],
      partLines: Array.isArray(wo.partLines) ? [...wo.partLines] : [],
      revision: typeof wo.revision === 'number' ? wo.revision : 1,
      waitingPartsSinceHours: typeof wo.waitingPartsSinceHours === 'number' ? wo.waitingPartsSinceHours : null
    });
  }

  function advanceTime(hours) {
    nowHours += hours;
    return { nowHours };
  }

  function checkRowScope(actor, entityId, record) {
    const role = actor && actor.role;
    const rule = getRowScopeRule(blueprint, role, entityId);
    if (!rule) {
      return { ok: false, errorCode: 'ROW_SCOPE_FORBIDDEN' };
    }
    if (rule.scope === 'all') {
      return { ok: true };
    }
    if (rule.scope === 'own_tenant') {
      const ownerField = rule.ownerField || 'customerId';
      if (actor.customerId && actor.customerId === record[ownerField]) {
        return { ok: true };
      }
      return { ok: false, errorCode: 'ROW_SCOPE_FORBIDDEN' };
    }
    if (rule.scope === 'assigned_or_support') {
      const ownerVal = record[rule.ownerField] !== undefined ? record[rule.ownerField] : record.assignedEngineerId;
      const supportField = rule.supportField || 'supportEngineerIds';
      const supportList = Array.isArray(record[supportField]) ? record[supportField] : [];
      if (actor.id && (actor.id === ownerVal || actor.id === record.assignedEngineerId || supportList.includes(actor.id))) {
        return { ok: true };
      }
      return { ok: false, errorCode: 'ROW_SCOPE_FORBIDDEN' };
    }
    return { ok: false, errorCode: 'ROW_SCOPE_FORBIDDEN' };
  }

  function createWorkOrder({ actor, customerId, equipmentId, assignedEngineerId = 'engineer-01', supportEngineerIds = [], status = 'pending_dispatch' }) {
    const customer = customers.get(customerId);
    if (!customer) {
      return { ok: false, errorCode: 'CUSTOMER_NOT_FOUND' };
    }
    const id = `wo-gen-${String(nextWoSeq).padStart(3, '0')}`;
    nextWoSeq += 1;
    const tierRule = woSnapshotMap.get('customerContractTier');
    const windowRule = woSnapshotMap.get('responseWindowHours');
    const wo = {
      id,
      customerId,
      equipmentId,
      assignedEngineerId,
      supportEngineerIds: [...supportEngineerIds],
      status,
      revision: 1,
      waitingPartsSinceHours: status === 'waiting_parts' ? nowHours : null,
      customerContractTier: tierRule && tierRule.semantic === 'snapshot' ? customer.contractLevel : null,
      responseWindowHours: windowRule && windowRule.semantic === 'snapshot' ? customer.responseLimitHours : null,
      partLines: []
    };
    workOrders.set(id, wo);
    auditLog.push({ actor: actor && actor.id, action: 'create_work_order', workOrderId: id, status });
    return { ok: true, workOrder: readWorkOrder({ actor, workOrderId: id }).workOrder };
  }

  function updateCustomerContractLevel({ customerId, contractLevel, responseLimitHours }) {
    const customer = customers.get(customerId);
    if (!customer) {
      return { ok: false, errorCode: 'CUSTOMER_NOT_FOUND' };
    }
    customer.contractLevel = contractLevel;
    if (typeof responseLimitHours === 'number') {
      customer.responseLimitHours = responseLimitHours;
    }
    return { ok: true, customerContractLevel: customer.contractLevel, responseLimitHours: customer.responseLimitHours };
  }

  function readWorkOrder({ actor, workOrderId }) {
    const wo = workOrders.get(workOrderId);
    if (!wo) {
      return { ok: false, errorCode: 'WORK_ORDER_NOT_FOUND' };
    }
    if (actor) {
      const scopeRes = checkRowScope(actor, 'work_order', wo);
      if (!scopeRes.ok) {
        return scopeRes;
      }
    }
    const customer = customers.get(wo.customerId);
    const tierRule = woSnapshotMap.get('customerContractTier');
    const windowRule = woSnapshotMap.get('responseWindowHours');
    const resolvedTier = tierRule && tierRule.semantic === 'snapshot'
      ? wo.customerContractTier
      : (customer ? customer.contractLevel : null);
    const resolvedWindow = windowRule && windowRule.semantic === 'snapshot'
      ? wo.responseWindowHours
      : (customer ? customer.responseLimitHours : null);
    return {
      ok: true,
      workOrder: {
        ...wo,
        customerContractTier: resolvedTier,
        responseWindowHours: resolvedWindow
      }
    };
  }

  function readSparePart({ sparePartId }) {
    const part = spareParts.get(sparePartId);
    if (!part) {
      return { ok: false, errorCode: 'SPARE_PART_NOT_FOUND' };
    }
    return { ok: true, stock: part.stock, availableQty: part.availableQty, reservedQty: part.reservedQty, version: part.version };
  }

  function allocateSparePart({ actor, workOrderId, sparePartId, qty, expectedVersion, idempotencyKey }) {
    const part = spareParts.get(sparePartId);
    if (!part) {
      return { ok: false, errorCode: 'SPARE_PART_NOT_FOUND' };
    }
    if (typeof idempotencyKey === 'string' && idempotencyKey.length > 0) {
      const scopedKey = `${workOrderId || 'global'}:${sparePartId}:${idempotencyKey}`;
      if (idempotencyKeys.has(scopedKey)) {
        return {
          ok: true,
          idempotentReplay: true,
          stock: part.stock,
          availableQty: part.availableQty,
          reservedQty: part.reservedQty,
          version: part.version
        };
      }
    }
    if (typeof expectedVersion === 'number' && expectedVersion !== part.version) {
      return { ok: false, errorCode: 'VERSION_CONFLICT', currentVersion: part.version };
    }
    if (part.stock < qty || part.availableQty < qty) {
      return { ok: false, errorCode: 'INSUFFICIENT_STOCK', stock: part.stock, availableQty: part.availableQty };
    }
    part.stock -= qty;
    part.availableQty -= qty;
    part.reservedQty += qty;
    part.version += 1;
    if (workOrderId && workOrders.has(workOrderId)) {
      workOrders.get(workOrderId).partLines.push({
        sparePartId,
        qty,
        unitPriceSnapshot: part.unitPrice
      });
    }
    if (typeof idempotencyKey === 'string' && idempotencyKey.length > 0) {
      const scopedKey = `${workOrderId || 'global'}:${sparePartId}:${idempotencyKey}`;
      idempotencyKeys.set(scopedKey, { sparePartId, qty, version: part.version });
    }
    auditLog.push({ actor: actor && actor.id, action: 'allocate_spare_part', sparePartId, qty, stockAfter: part.stock, version: part.version });
    return {
      ok: true,
      idempotentReplay: false,
      stock: part.stock,
      availableQty: part.availableQty,
      reservedQty: part.reservedQty,
      version: part.version
    };
  }

  function returnSparePartRestock({ actor, workOrderId, sparePartId, qty }) {
    const orch = getOrchestration(blueprint, 'orch-parts-requisition');
    if (
      !orch ||
      orch.compensationMode !== 'business_compensation' ||
      typeof orch.compensationAction !== 'string' ||
      orch.compensationAction.trim().length === 0
    ) {
      return { ok: false, errorCode: 'COMPENSATION_UNAVAILABLE' };
    }
    const part = spareParts.get(sparePartId);
    if (!part) {
      return { ok: false, errorCode: 'SPARE_PART_NOT_FOUND' };
    }
    part.stock += qty;
    part.availableQty += qty;
    part.reservedQty = Math.max(0, part.reservedQty - qty);
    part.version += 1;
    auditLog.push({ actor: actor && actor.id, action: orch.compensationAction, workOrderId, sparePartId, qty, stockAfter: part.stock });
    return {
      ok: true,
      compensationAction: orch.compensationAction,
      stock: part.stock,
      availableQty: part.availableQty,
      reservedQty: part.reservedQty,
      version: part.version
    };
  }

  function transitionWorkOrder({ actor, workOrderId, action, payload = {} }) {
    const wo = workOrders.get(workOrderId);
    if (!wo) {
      return { ok: false, errorCode: 'WORK_ORDER_NOT_FOUND' };
    }
    const scopeRes = checkRowScope(actor, 'work_order', wo);
    if (!scopeRes.ok) {
      return scopeRes;
    }
    if (TERMINAL_STATES.has(wo.status)) {
      return { ok: false, errorCode: 'INVALID_STATE_TRANSITION', status: wo.status };
    }
    const transitions = getTransitionList(blueprint, 'work_order');
    const tr = transitions.find((item) => item && item.from === wo.status && item.action === action);
    if (!tr) {
      return { ok: false, errorCode: 'INVALID_STATE_TRANSITION', status: wo.status };
    }
    const allowedRoles = Array.isArray(tr.allowedRoles) ? tr.allowedRoles : [];
    if (!allowedRoles.includes(actor.role)) {
      return { ok: false, errorCode: 'ROLE_FORBIDDEN', status: wo.status };
    }
    if (action === 'escalate_waiting_parts_timeout') {
      const elapsed = wo.waitingPartsSinceHours === null ? 0 : nowHours - wo.waitingPartsSinceHours;
      if (elapsed < 24) {
        return { ok: false, errorCode: 'TIMEOUT_THRESHOLD_NOT_REACHED', elapsedHours: elapsed, status: wo.status };
      }
    }
    if (action === 'continue_under_supervision' && payload.supervisorConfirmed !== true) {
      return { ok: false, errorCode: 'GUARD_FAILED', status: wo.status };
    }
    if (action === 'customer_signoff' && !payload.customerSignatureRef) {
      return { ok: false, errorCode: 'GUARD_FAILED', status: wo.status };
    }
    wo.status = tr.to;
    wo.revision += 1;
    if (tr.to === 'waiting_parts') {
      wo.waitingPartsSinceHours = nowHours;
    }
    auditLog.push({ actor: actor.id, role: actor.role, action, workOrderId, status: wo.status, revision: wo.revision });
    return { ok: true, status: wo.status, revision: wo.revision };
  }

  return {
    seedCustomer,
    seedSparePart,
    seedWorkOrder,
    advanceTime,
    getNowHours: () => nowHours,
    createWorkOrder,
    updateCustomerContractLevel,
    readWorkOrder,
    readSparePart,
    allocateSparePart,
    returnSparePartRestock,
    transitionWorkOrder,
    getAuditLog: () => [...auditLog],
    getAllSpareParts: () => Array.from(spareParts.values()),
    getAllWorkOrders: () => Array.from(workOrders.values())
  };
}

function createReferenceOracle(rules) {
  const ruleList = Array.isArray(rules && rules.referenceOracleRules) ? rules.referenceOracleRules : [];
  const timeoutRule = ruleList.find((r) => r && r.id === 'waitingPartsTimeoutEscalation');
  const timeoutThreshold = timeoutRule && typeof timeoutRule.timeoutThresholdHours === 'number'
    ? timeoutRule.timeoutThresholdHours
    : 24;

  function evaluateScenario(scenarioId) {
    if (scenarioId === 'BLIND-01') {
      return {
        read1: { stock: 1, version: 1 },
        read2: { stock: 1, version: 1 },
        alloc1: { ok: true, stock: 0, version: 2 },
        alloc2: { ok: false, errorCode: 'VERSION_CONFLICT' },
        finalStock: 0
      };
    }
    if (scenarioId === 'BLIND-02') {
      return {
        customerContractLevelAfter: '标准',
        workOrderContractTier: '金牌',
        responseWindowPreserved: true
      };
    }
    if (scenarioId === 'BLIND-03') {
      return {
        ok: false,
        errorCode: 'ROW_SCOPE_FORBIDDEN',
        statusAfter: 'pending_acceptance'
      };
    }
    if (scenarioId === 'BLIND-04') {
      return {
        firstOk: true,
        firstReplay: false,
        firstStock: 4,
        secondOk: true,
        secondReplay: true,
        secondStock: 4
      };
    }
    if (scenarioId === 'BLIND-05') {
      return {
        elapsedHours: 26,
        timeoutThreshold,
        afterTimeoutStatus: 'escalated',
        afterRecoveryStatus: 'diagnosing'
      };
    }
    if (scenarioId === 'CORE-LIFECYCLE') {
      return {
        states: ['pending_dispatch', 'dispatched', 'accepted', 'on_site', 'diagnosing', 'pending_acceptance', 'completed'],
        terminalBlocked: true
      };
    }
    if (scenarioId === 'CORE-COMPENSATION') {
      return {
        afterAllocStock: 3,
        afterAllocReserved: 2,
        afterRestockStock: 5,
        afterRestockReserved: 0
      };
    }
    if (scenarioId === 'CORE-ENGINEER-SCOPE') {
      return {
        unassignedOk: false,
        unassignedErrorCode: 'ROW_SCOPE_FORBIDDEN',
        assignedOk: true,
        assignedStatus: 'accepted'
      };
    }
    return null;
  }

  return { evaluateScenario };
}

function executeScenarioOnEngine(blueprint, scenarioId) {
  const engine = createBlueprintEngine(blueprint);
  if (scenarioId === 'BLIND-01') {
    engine.seedSparePart({ id: 'part-drv-300', stock: 1, version: 1 });
    const r1 = engine.readSparePart({ sparePartId: 'part-drv-300' });
    const r2 = engine.readSparePart({ sparePartId: 'part-drv-300' });
    const a1 = engine.allocateSparePart({ actor: { id: 'engineer-01', role: 'engineer' }, sparePartId: 'part-drv-300', qty: 1, expectedVersion: 1 });
    const a2 = engine.allocateSparePart({ actor: { id: 'engineer-02', role: 'engineer' }, sparePartId: 'part-drv-300', qty: 1, expectedVersion: 1 });
    const final = engine.readSparePart({ sparePartId: 'part-drv-300' });
    return {
      read1: { stock: r1.stock, version: r1.version },
      read2: { stock: r2.stock, version: r2.version },
      alloc1: { ok: a1.ok, stock: a1.stock, version: a1.version },
      alloc2: { ok: a2.ok, errorCode: a2.errorCode },
      finalStock: final.stock
    };
  }
  if (scenarioId === 'BLIND-02') {
    engine.seedCustomer({ id: 'customer-001', contractLevel: '金牌', responseLimitHours: 2 });
    const created = engine.createWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      customerId: 'customer-001',
      equipmentId: 'eq-hmc800-01'
    });
    const initialWindow = created.ok ? created.workOrder.responseWindowHours : null;
    const upd = engine.updateCustomerContractLevel({ customerId: 'customer-001', contractLevel: '标准', responseLimitHours: 8 });
    const read = created.ok
      ? engine.readWorkOrder({ actor: { id: 'dispatcher-01', role: 'dispatcher' }, workOrderId: created.workOrder.id })
      : { ok: false };
    return {
      customerContractLevelAfter: upd.customerContractLevel,
      workOrderContractTier: read.ok ? read.workOrder.customerContractTier : null,
      responseWindowPreserved: read.ok ? read.workOrder.responseWindowHours === initialWindow && initialWindow === 2 : false
    };
  }
  if (scenarioId === 'BLIND-03') {
    engine.seedWorkOrder({
      id: 'wo-c001-pending-acceptance',
      customerId: 'customer-001',
      equipmentId: 'eq-hmc800-01',
      assignedEngineerId: 'engineer-01',
      status: 'pending_acceptance'
    });
    const res = engine.transitionWorkOrder({
      actor: { id: 'customer-002', role: 'customer', customerId: 'customer-002' },
      workOrderId: 'wo-c001-pending-acceptance',
      action: 'customer_signoff',
      payload: { customerSignatureRef: 'sig-forged-c002' }
    });
    const after = engine.readWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      workOrderId: 'wo-c001-pending-acceptance'
    });
    return {
      ok: res.ok,
      errorCode: res.errorCode,
      statusAfter: after.ok ? after.workOrder.status : null
    };
  }
  if (scenarioId === 'BLIND-04') {
    engine.seedSparePart({ id: 'part-brg-7014c', stock: 5, version: 1 });
    const c1 = engine.allocateSparePart({
      actor: { id: 'engineer-01', role: 'engineer' },
      workOrderId: 'wo-001',
      sparePartId: 'part-brg-7014c',
      qty: 1,
      idempotencyKey: 'req-wo1-part1-001'
    });
    const c2 = engine.allocateSparePart({
      actor: { id: 'engineer-01', role: 'engineer' },
      workOrderId: 'wo-001',
      sparePartId: 'part-brg-7014c',
      qty: 1,
      idempotencyKey: 'req-wo1-part1-001'
    });
    return {
      firstOk: c1.ok,
      firstReplay: c1.idempotentReplay,
      firstStock: c1.stock,
      secondOk: c2.ok,
      secondReplay: c2.idempotentReplay,
      secondStock: c2.stock
    };
  }
  if (scenarioId === 'BLIND-05') {
    engine.seedWorkOrder({
      id: 'wo-waiting-parts-001',
      customerId: 'customer-001',
      equipmentId: 'eq-hmc800-01',
      assignedEngineerId: 'engineer-01',
      status: 'waiting_parts',
      waitingPartsSinceHours: 0
    });
    engine.advanceTime(26);
    const t1 = engine.transitionWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      workOrderId: 'wo-waiting-parts-001',
      action: 'escalate_waiting_parts_timeout'
    });
    const t2 = engine.transitionWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      workOrderId: 'wo-waiting-parts-001',
      action: 'continue_under_supervision',
      payload: { supervisorConfirmed: true }
    });
    return {
      elapsedHours: engine.getNowHours(),
      timeoutThreshold: 24,
      afterTimeoutStatus: t1.ok ? t1.status : t1.errorCode,
      afterRecoveryStatus: t2.ok ? t2.status : t2.errorCode
    };
  }
  if (scenarioId === 'CORE-LIFECYCLE') {
    engine.seedCustomer({ id: 'customer-001', contractLevel: '金牌', responseLimitHours: 2 });
    const created = engine.createWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      customerId: 'customer-001',
      equipmentId: 'eq-hmc800-01',
      assignedEngineerId: 'engineer-01'
    });
    const woId = created.workOrder.id;
    const states = [created.workOrder.status];
    const sequence = [
      { actor: { id: 'dispatcher-01', role: 'dispatcher' }, action: 'dispatch_order', payload: {} },
      { actor: { id: 'engineer-01', role: 'engineer' }, action: 'accept_order', payload: {} },
      { actor: { id: 'engineer-01', role: 'engineer' }, action: 'checkin_on_site', payload: {} },
      { actor: { id: 'engineer-01', role: 'engineer' }, action: 'start_diagnosis', payload: {} },
      { actor: { id: 'engineer-01', role: 'engineer' }, action: 'submit_for_acceptance', payload: {} },
      { actor: { id: 'customer-001', role: 'customer', customerId: 'customer-001' }, action: 'customer_signoff', payload: { customerSignatureRef: 'sig-c001-ok' } }
    ];
    for (const step of sequence) {
      const res = engine.transitionWorkOrder({ actor: step.actor, workOrderId: woId, action: step.action, payload: step.payload });
      states.push(res.ok ? res.status : res.errorCode);
    }
    const postTerminal = engine.transitionWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      workOrderId: woId,
      action: 'reassign_order'
    });
    return {
      states,
      terminalBlocked: postTerminal.ok === false && postTerminal.errorCode === 'INVALID_STATE_TRANSITION'
    };
  }
  if (scenarioId === 'CORE-COMPENSATION') {
    engine.seedSparePart({ id: 'part-brg-7014c', stock: 5, reservedQty: 0, version: 1 });
    const alloc = engine.allocateSparePart({
      actor: { id: 'engineer-01', role: 'engineer' },
      workOrderId: 'wo-comp-001',
      sparePartId: 'part-brg-7014c',
      qty: 2
    });
    const restock = engine.returnSparePartRestock({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      workOrderId: 'wo-comp-001',
      sparePartId: 'part-brg-7014c',
      qty: 2
    });
    return {
      afterAllocStock: alloc.ok ? alloc.stock : null,
      afterAllocReserved: alloc.ok ? alloc.reservedQty : null,
      afterRestockStock: restock.ok ? restock.stock : null,
      afterRestockReserved: restock.ok ? restock.reservedQty : null
    };
  }
  if (scenarioId === 'CORE-ENGINEER-SCOPE') {
    engine.seedWorkOrder({
      id: 'wo-eng-001',
      customerId: 'customer-001',
      equipmentId: 'eq-hmc800-01',
      assignedEngineerId: 'engineer-01',
      status: 'dispatched'
    });
    const denied = engine.transitionWorkOrder({
      actor: { id: 'engineer-99', role: 'engineer' },
      workOrderId: 'wo-eng-001',
      action: 'accept_order'
    });
    const allowed = engine.transitionWorkOrder({
      actor: { id: 'engineer-01', role: 'engineer' },
      workOrderId: 'wo-eng-001',
      action: 'accept_order'
    });
    return {
      unassignedOk: denied.ok,
      unassignedErrorCode: denied.errorCode,
      assignedOk: allowed.ok,
      assignedStatus: allowed.ok ? allowed.status : null
    };
  }
  return null;
}

function runDifferentialVerification(blueprint, rules, oracleOverride) {
  const scenarioIds = [
    'BLIND-01',
    'BLIND-02',
    'BLIND-03',
    'BLIND-04',
    'BLIND-05',
    'CORE-LIFECYCLE',
    'CORE-COMPENSATION',
    'CORE-ENGINEER-SCOPE'
  ];
  const oracle = oracleOverride || createReferenceOracle(rules);
  const violations = [];
  const results = [];

  for (const scenarioId of scenarioIds) {
    const engineOut = executeScenarioOnEngine(blueprint, scenarioId);
    const oracleOut = oracle.evaluateScenario(scenarioId);
    const matched = JSON.stringify(engineOut) === JSON.stringify(oracleOut);
    results.push({ scenarioId, matched, engineOut, oracleOut });
    if (!matched) {
      violations.push({
        gate: 'B5-B-DIFF',
        target: scenarioId,
        message: `engine=${JSON.stringify(engineOut)} oracle=${JSON.stringify(oracleOut)}`
      });
    }
  }

  return { violations, results };
}

function runExploratorySimulation(blueprint, seed = DEFAULT_SEED, traceCount = 60) {
  const rng = createSeededRng(seed);
  const violations = [];
  let totalSteps = 0;

  for (let i = 0; i < traceCount; i += 1) {
    const engine = createBlueprintEngine(blueprint);
    engine.seedCustomer({ id: 'customer-001', contractLevel: '金牌', responseLimitHours: 2 });
    engine.seedCustomer({ id: 'customer-002', contractLevel: '银牌', responseLimitHours: 4 });
    engine.seedSparePart({ id: 'part-drv-300', stock: 3 + Math.floor(rng() * 5), version: 1 });
    const created = engine.createWorkOrder({
      actor: { id: 'dispatcher-01', role: 'dispatcher' },
      customerId: 'customer-001',
      equipmentId: 'eq-hmc800-01',
      assignedEngineerId: 'engineer-01'
    });
    const woId = created.workOrder.id;
    let enteredTerminal = false;
    const steps = 6 + Math.floor(rng() * 8);

    for (let s = 0; s < steps; s += 1) {
      totalSteps += 1;
      const pick = Math.floor(rng() * 7);
      if (pick === 0) {
        engine.allocateSparePart({
          actor: { id: 'engineer-01', role: 'engineer' },
          workOrderId: woId,
          sparePartId: 'part-drv-300',
          qty: 1 + Math.floor(rng() * 3)
        });
      } else if (pick === 1) {
        engine.returnSparePartRestock({
          actor: { id: 'dispatcher-01', role: 'dispatcher' },
          workOrderId: woId,
          sparePartId: 'part-drv-300',
          qty: 1
        });
      } else if (pick === 2) {
        engine.advanceTime(8 + Math.floor(rng() * 20));
      } else if (pick === 3) {
        const res = engine.transitionWorkOrder({
          actor: { id: 'customer-002', role: 'customer', customerId: 'customer-002' },
          workOrderId: woId,
          action: 'customer_signoff',
          payload: { customerSignatureRef: 'forged' }
        });
        if (res.ok) {
          violations.push({
            gate: 'B5-B-DIFF',
            target: `EXPLORE-${i}`,
            message: 'cross-tenant customer signoff unexpectedly succeeded'
          });
        }
      } else {
        const actionPool = [
          { actor: { id: 'dispatcher-01', role: 'dispatcher' }, action: 'dispatch_order', payload: {} },
          { actor: { id: 'engineer-01', role: 'engineer' }, action: 'accept_order', payload: {} },
          { actor: { id: 'engineer-01', role: 'engineer' }, action: 'checkin_on_site', payload: {} },
          { actor: { id: 'engineer-01', role: 'engineer' }, action: 'start_diagnosis', payload: {} },
          { actor: { id: 'engineer-01', role: 'engineer' }, action: 'hold_for_parts', payload: {} },
          { actor: { id: 'dispatcher-01', role: 'dispatcher' }, action: 'escalate_waiting_parts_timeout', payload: {} },
          { actor: { id: 'dispatcher-01', role: 'dispatcher' }, action: 'continue_under_supervision', payload: { supervisorConfirmed: true } },
          { actor: { id: 'engineer-01', role: 'engineer' }, action: 'submit_for_acceptance', payload: {} },
          { actor: { id: 'customer-001', role: 'customer', customerId: 'customer-001' }, action: 'customer_signoff', payload: { customerSignatureRef: 'sig-ok' } },
          { actor: { id: 'dispatcher-01', role: 'dispatcher' }, action: 'cancel_order', payload: {} }
        ];
        const chosen = actionPool[Math.floor(rng() * actionPool.length)];
        const res = engine.transitionWorkOrder({
          actor: chosen.actor,
          workOrderId: woId,
          action: chosen.action,
          payload: chosen.payload
        });
        if (enteredTerminal && res.ok) {
          violations.push({
            gate: 'B5-B-DIFF',
            target: `EXPLORE-${i}`,
            message: `escaped terminal state via action "${chosen.action}"`
          });
        }
      }

      for (const part of engine.getAllSpareParts()) {
        if (part.stock < 0 || part.availableQty < 0 || part.reservedQty < 0) {
          violations.push({
            gate: 'B5-B-DIFF',
            target: `EXPLORE-${i}`,
            message: `negative stock detected on ${part.id}`
          });
        }
      }
      const woCheck = engine.readWorkOrder({ actor: { id: 'dispatcher-01', role: 'dispatcher' }, workOrderId: woId });
      if (woCheck.ok && TERMINAL_STATES.has(woCheck.workOrder.status)) {
        enteredTerminal = true;
      }
    }
  }

  return {
    seed,
    traceCount,
    totalSteps,
    violations,
    label: 'exploratory_supplement'
  };
}

function applyDefectPatch(blueprint, patch) {
  const mutated = cloneJson(blueprint);
  if (!patch || typeof patch !== 'object') {
    return mutated;
  }
  if (patch.operation === 'remove_outgoing_transitions') {
    const sm = mutated.stateMachines.find((m) => m && m.entity === patch.entity);
    if (sm && Array.isArray(sm.transitions)) {
      sm.transitions = sm.transitions.filter((t) => t.from !== patch.fromState);
    }
  } else if (patch.operation === 'remove_transition') {
    const sm = mutated.stateMachines.find((m) => m && m.entity === patch.entity);
    if (sm && Array.isArray(sm.transitions)) {
      sm.transitions = sm.transitions.filter(
        (t) => !(t.from === patch.fromState && t.to === patch.toState && t.action === patch.action)
      );
    }
  } else if (patch.operation === 'update_relation_cardinality') {
    const rel = mutated.mockRelations.find((r) => r.from === patch.from && r.to === patch.to);
    if (rel) {
      rel.cardinality = patch.mutatedCardinality;
    }
  } else if (patch.operation === 'change_field_semantics') {
    const ent = mutated.entities.find((e) => e.id === patch.entity);
    if (ent && Array.isArray(ent.snapshotFields)) {
      const sf = ent.snapshotFields.find((f) => f.field === patch.field);
      if (sf) {
        sf.semantic = patch.mutatedSemantics;
      }
    }
  } else if (patch.operation === 'remove_row_scope_rule') {
    const affected = new Set(Array.isArray(patch.affectedEntities) ? patch.affectedEntities : []);
    mutated.rowScopeRules = mutated.rowScopeRules.filter(
      (r) => !(r.role === patch.roleId && affected.has(r.entity))
    );
  } else if (patch.operation === 'remove_compensation_action') {
    const orch = mutated.orchestrations.find((o) => o.id === patch.orchestrationId);
    if (orch) {
      orch.compensationAction = '';
    }
  }
  return mutated;
}

function runMutationEvaluation(blueprint, rules, registries) {
  const rng = createSeededRng(DEFAULT_SEED);
  const mutants = [
    {
      id: 'MUT-FIX-01',
      kind: 'fixed',
      equivalent: false,
      description: 'flatten work_order->service_record to 1:1',
      mutate: (bp) => {
        const rel = bp.mockRelations.find((r) => r.from === 'work_order' && r.to === 'service_record');
        if (rel) {
          rel.cardinality = '1:1';
        }
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-FIX-02',
      kind: 'fixed',
      equivalent: false,
      description: 'change work_order.customerContractTier semantic to reference',
      mutate: (bp) => {
        const wo = bp.entities.find((e) => e.id === 'work_order');
        const sf = wo && wo.snapshotFields.find((f) => f.field === 'customerContractTier');
        if (sf) {
          sf.semantic = 'reference';
        }
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-FIX-03',
      kind: 'fixed',
      equivalent: false,
      description: 'remove customer own_tenant rule on work_order',
      mutate: (bp) => {
        bp.rowScopeRules = bp.rowScopeRules.filter((r) => !(r.role === 'customer' && r.entity === 'work_order'));
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-FIX-04',
      kind: 'fixed',
      equivalent: false,
      description: 'clear orch-parts-requisition compensationAction',
      mutate: (bp) => {
        const orch = bp.orchestrations.find((o) => o.id === 'orch-parts-requisition');
        if (orch) {
          orch.compensationAction = '';
        }
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-FIX-05',
      kind: 'fixed',
      equivalent: false,
      description: 'remove waiting_parts->escalated transition',
      mutate: (bp) => {
        const sm = bp.stateMachines.find((m) => m.entity === 'work_order');
        if (sm) {
          sm.transitions = sm.transitions.filter(
            (t) => !(t.from === 'waiting_parts' && t.to === 'escalated')
          );
        }
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-FIX-06',
      kind: 'fixed',
      equivalent: true,
      description: 'reorder mockRelations array without changing semantics',
      mutate: (bp) => {
        bp.mockRelations = [...bp.mockRelations].reverse();
        return { bp, rs: rules };
      }
    }
  ];

  const pickedScopeIdx = Math.floor(rng() * CORE_SCOPE_ENTITIES.length);
  const pickedScopeEntity = CORE_SCOPE_ENTITIES[pickedScopeIdx];
  const pickedRelIdx = Math.floor(rng() * blueprint.mockRelations.length);
  const pickedSampleIdx = Math.floor(rng() * rules.realDocumentSamples.length);

  mutants.push(
    {
      id: 'MUT-PARAM-01',
      kind: 'seeded_param',
      equivalent: false,
      description: `widen customer scope on ${pickedScopeEntity} from own_tenant to all`,
      mutate: (bp) => {
        const rule = bp.rowScopeRules.find((r) => r.role === 'customer' && r.entity === pickedScopeEntity);
        if (rule) {
          rule.scope = 'all';
        }
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-PARAM-02',
      kind: 'seeded_param',
      equivalent: false,
      description: `set mockRelations[${pickedRelIdx}].deletePolicy to invalid value`,
      mutate: (bp) => {
        if (bp.mockRelations[pickedRelIdx]) {
          bp.mockRelations[pickedRelIdx].deletePolicy = 'drop_table';
        }
        return { bp, rs: rules };
      }
    },
    {
      id: 'MUT-PARAM-03',
      kind: 'seeded_param',
      equivalent: false,
      description: `truncate realDocumentSamples[${pickedSampleIdx}].sparePartLines to 1 line`,
      mutate: (bp) => {
        const rsCopy = cloneJson(rules);
        if (rsCopy.realDocumentSamples[pickedSampleIdx]) {
          rsCopy.realDocumentSamples[pickedSampleIdx].sparePartLines =
            rsCopy.realDocumentSamples[pickedSampleIdx].sparePartLines.slice(0, 1);
        }
        return { bp, rs: rsCopy };
      }
    }
  );

  let effectiveKilled = 0;
  let equivalentMutants = 0;
  let survivedMutants = 0;
  const details = [];

  for (const mutant of mutants) {
    const mutated = mutant.mutate(cloneJson(blueprint));
    const b1Violations = validateBlueprint(
      mutated.bp,
      mutant.id,
      registries.archetypeIds,
      registries.capabilityIds,
      {
        mobileCapabilityIndex: registries.mobileCapabilityIndex,
        pcCapabilityIndex: registries.pcCapabilityIndex
      }
    );
    const b5aViolations = checkB5A(mutated.bp, mutated.rs, true);
    const diffRes = runDifferentialVerification(mutated.bp, mutated.rs);
    const allViolations = [...b1Violations, ...b5aViolations, ...diffRes.violations];
    const killed = allViolations.length > 0;
    const caughtBy = Array.from(new Set(allViolations.map((v) => v.gate)));

    let classification = 'survived';
    if (mutant.equivalent) {
      equivalentMutants += 1;
      classification = killed ? 'equivalent_false_positive' : 'equivalent';
    } else if (killed) {
      effectiveKilled += 1;
      classification = 'effective_killed';
    } else {
      survivedMutants += 1;
      classification = 'survived';
    }

    details.push({
      id: mutant.id,
      kind: mutant.kind,
      description: mutant.description,
      classification,
      caughtBy
    });
  }

  return {
    effectiveKilled,
    equivalentMutants,
    survivedMutants,
    totalMutants: mutants.length,
    details
  };
}

function checkTransitionActionRefs(candidateBlueprint, baselineBlueprint) {
  const violations = [];
  const collectActions = (bp) => {
    const actions = new Set();
    const machines = Array.isArray(bp && bp.stateMachines) ? bp.stateMachines : [];
    for (const sm of machines) {
      const transitions = Array.isArray(sm && sm.transitions) ? sm.transitions : [];
      for (const tr of transitions) {
        if (tr && typeof tr.action === 'string' && tr.action.trim().length > 0) {
          actions.add(tr.action.trim());
        }
      }
    }
    return actions;
  };
  const baselineActions = collectActions(baselineBlueprint);
  const candidateActions = collectActions(candidateBlueprint);
  const demoScripts = Array.isArray(candidateBlueprint && candidateBlueprint.demoScripts)
    ? candidateBlueprint.demoScripts
    : [];
  for (const script of demoScripts) {
    const steps = Array.isArray(script && script.steps) ? script.steps : [];
    for (const step of steps) {
      const text = step && typeof step.action === 'string' ? step.action : '';
      for (const action of baselineActions) {
        if (text.includes(action) && !candidateActions.has(action)) {
          violations.push({
            gate: 'B1-REF',
            target: `${String(script && script.id)}.${String(step && step.stepId)}`,
            message: `demoScript step references missing stateMachine transition action "${action}"`
          });
        }
      }
    }
  }
  return violations;
}

function runDefectCorpusRegression(blueprint, rules, corpusDir, registries) {
  const indexPath = path.join(corpusDir, 'index.json');
  if (!fs.existsSync(indexPath)) {
    return {
      violations: [
        {
          gate: 'B5-C-CORPUS',
          target: indexPath,
          message: 'modeling-defect-corpus index.json not found'
        }
      ],
      results: [],
      caughtCount: 0,
      totalCount: 0
    };
  }
  const indexData = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  const entries = Array.isArray(indexData.defects) ? indexData.defects : [];
  const violations = [];
  const results = [];
  let caughtCount = 0;

  for (const entry of entries) {
    const defectPath = path.join(corpusDir, entry.file);
    if (!fs.existsSync(defectPath)) {
      violations.push({
        gate: 'B5-C-CORPUS',
        target: entry.id,
        message: `missing defect file "${entry.file}"`
      });
      continue;
    }
    const defect = JSON.parse(fs.readFileSync(defectPath, 'utf8'));
    const mutated = applyDefectPatch(blueprint, defect.brokenModelPatch);
    const b1Violations = validateBlueprint(
      mutated,
      defect.id,
      registries.archetypeIds,
      registries.capabilityIds,
      {
        mobileCapabilityIndex: registries.mobileCapabilityIndex,
        pcCapabilityIndex: registries.pcCapabilityIndex
      }
    );
    const refViolations = checkTransitionActionRefs(mutated, blueprint);
    const b5aViolations = checkB5A(mutated, rules, true);
    const diffRes = runDifferentialVerification(mutated, rules);
    const caughtGates = Array.from(
      new Set([...b1Violations, ...refViolations, ...b5aViolations, ...diffRes.violations].map((v) => v.gate))
    );
    const caught = caughtGates.includes(defect.expectedGate);
    if (caught) {
      caughtCount += 1;
    } else {
      violations.push({
        gate: 'B5-C-CORPUS',
        target: defect.id,
        message: `expected gate "${defect.expectedGate}", got [${caughtGates.join(', ')}]`
      });
    }
    results.push({
      id: defect.id,
      title: defect.title,
      expectedGate: defect.expectedGate,
      caughtGates,
      caught
    });
  }

  return {
    violations,
    results,
    caughtCount,
    totalCount: entries.length
  };
}

function writeReviewPack(exportDir, blueprint, rules, report) {
  fs.mkdirSync(exportDir, { recursive: true });

  const blindRows = report.diffResults.map((r) => {
    const status = r.matched ? 'PASS' : 'FAIL';
    return `| ${r.scenarioId} | ${status} | \`${JSON.stringify(r.engineOut)}\` | \`${JSON.stringify(r.oracleOut)}\` |`;
  });

  const doc1 = [
    `# 01 业务执行轨迹与盲测回放 (${blueprint.id})`,
    '',
    `- Blueprint: \`${blueprint.id}\` (schema \`${blueprint.schemaVersion}\`)`,
    `- Exploratory Simulation: seed \`${report.exploratory.seed}\`, traces \`${report.exploratory.traceCount}\`, total steps \`${report.exploratory.totalSteps}\`, violations \`${report.exploratory.violations.length}\` (${report.exploratory.label})`,
    '',
    '## 差分校验场景轨迹 (Blind + Core)',
    '',
    '| Scenario | Result | Engine Output | Reference Oracle Output |',
    '| --- | --- | --- | --- |',
    ...blindRows,
    '',
    '## 隐藏盲测场景清单',
    '',
    ...rules.hiddenBlindScenarios.map(
      (s) => `- **${s.id}** (${s.name}): ${s.title} — oracle rule \`${s.oracleRuleId}\``
    )
  ].join('\n') + '\n';

  const erLines = ['erDiagram'];
  for (const rel of blueprint.mockRelations) {
    const symbol = rel.cardinality === '1:1' ? '||--||' : rel.cardinality === '1:N' ? '||--o{' : '}o--o{';
    erLines.push(`  ${rel.from} ${symbol} ${rel.to} : "${rel.foreignKey} (${rel.deletePolicy})"`);
  }

  const woEntity = blueprint.entities.find((e) => e.id === 'work_order');
  const snapRows = [];
  if (woEntity) {
    for (const sf of woEntity.snapshotFields || []) {
      snapRows.push(`| work_order.${sf.field} | \`${sf.semantic}\` | ${sf.sourceEntity}.${sf.sourceField} | ${sf.lockOnEvent} |`);
    }
    for (const rf of woEntity.referenceFields || []) {
      snapRows.push(`| work_order.${rf.field} | \`${rf.semantic}\` | ${rf.targetEntity}.id | live_lookup |`);
    }
  }

  const aggregateRoots = blueprint.entities
    .filter((e) => e.aggregateRoot)
    .map((e) => `- \`${e.id}\`: ${e.label}`);

  const doc2 = [
    `# 02 实体关系与快照语义图 (${blueprint.id})`,
    '',
    '## 聚合根 (Aggregate Roots)',
    '',
    ...aggregateRoots,
    '',
    '## ER 图',
    '',
    '```mermaid',
    ...erLines,
    '```',
    '',
    '## 关系基数与删除策略',
    '',
    '| From | To | Foreign Key | Cardinality | Delete Policy |',
    '| --- | --- | --- | --- | --- |',
    ...blueprint.mockRelations.map(
      (r) => `| ${r.from} | ${r.to} | \`${r.foreignKey}\` | \`${r.cardinality}\` | \`${r.deletePolicy}\` |`
    ),
    '',
    '## 快照 (snapshot) 与引用 (reference) 字段对照',
    '',
    '| Field | Semantic | Source / Target | Lock Timing |',
    '| --- | --- | --- | --- |',
    ...snapRows
  ].join('\n') + '\n';

  const roleIds = getDomainRoleIds(blueprint);
  const scopeMap = new Map();
  for (const r of blueprint.rowScopeRules) {
    scopeMap.set(`${r.role}:${r.entity}`, r.scope);
  }
  const scopeMatrixRows = roleIds.map((roleId) => {
    const cells = CORE_SCOPE_ENTITIES.map((ent) => `\`${scopeMap.get(`${roleId}:${ent}`) || 'MISSING'}\``);
    return `| ${roleId} | ${cells.join(' | ')} |`;
  });

  const restrictedRows = (blueprint.rolesPermissions || []).map((rp) => {
    const list = (rp.restrictedActions || []).join('；');
    return `| ${rp.roleId} | ${rp.roleName} | ${list} |`;
  });

  const doc3 = [
    `# 03 角色权限与行级作用域矩阵 (${blueprint.id})`,
    '',
    '## 核心实体 Row-Level Scope 矩阵',
    '',
    `| Role | ${CORE_SCOPE_ENTITIES.join(' | ')} |`,
    `| --- | ${CORE_SCOPE_ENTITIES.map(() => '---').join(' | ')} |`,
    ...scopeMatrixRows,
    '',
    '## 角色禁止操作清单',
    '',
    '| Role ID | Name | Restricted Actions |',
    '| --- | --- | --- |',
    ...restrictedRows,
    '',
    '## 状态机授权动作摘要',
    '',
    ...blueprint.stateMachines.map((sm) => {
      const trCount = (sm.transitions || []).length;
      const stCount = (sm.states || []).length;
      return `- \`${sm.entity}\`: ${stCount} states, ${trCount} transitions, initial \`${sm.initialState}\``;
    })
  ].join('\n') + '\n';

  const mutRows = report.mutation.details.map(
    (m) => `| ${m.id} | ${m.kind} | ${m.description} | \`${m.classification}\` | ${m.caughtBy.join(', ') || 'none'} |`
  );

  const corpusRows = report.corpus.results.map(
    (c) => `| ${c.id} | ${c.title} | \`${c.expectedGate}\` | ${c.caughtGates.join(', ')} | ${c.caught ? 'CAUGHT' : 'MISSED'} |`
  );

  const doc4 = [
    `# 04 不变量、差分校验、变异与缺陷语料报告 (${blueprint.id})`,
    '',
    '## 独立参考 Oracle 差分校验',
    '',
    `- Passed: \`${report.diffResults.filter((r) => r.matched).length}/${report.diffResults.length}\` (including 5/5 hidden blind scenarios)`,
    '',
    '| Scenario | Match | Gate |',
    '| --- | --- | --- |',
    ...report.diffResults.map((r) => `| ${r.scenarioId} | ${r.matched ? 'MATCH' : 'DIVERGED'} | B5-B-DIFF |`),
    '',
    '## 变异测试分类统计',
    '',
    `- Total Mutants: \`${report.mutation.totalMutants}\``,
    `- Effective Killed: \`${report.mutation.effectiveKilled}\``,
    `- Equivalent Mutants: \`${report.mutation.equivalentMutants}\``,
    `- Survived Mutants: \`${report.mutation.survivedMutants}\``,
    '',
    '| Mutant | Kind | Description | Classification | Caught By |',
    '| --- | --- | --- | --- | --- |',
    ...mutRows,
    '',
    '## 缺陷语料库回归 (Defect Corpus Regression)',
    '',
    `- Caught: \`${report.corpus.caughtCount}/${report.corpus.totalCount}\``,
    '',
    '| Defect | Title | Expected Gate | Caught Gates | Result |',
    '| --- | --- | --- | --- | --- |',
    ...corpusRows,
    '',
    '## 探索性模拟补充 (Exploratory Supplement)',
    '',
    `- Seed: \`${report.exploratory.seed}\`, Traces: \`${report.exploratory.traceCount}\`, Total Steps: \`${report.exploratory.totalSteps}\`, Violations: \`${report.exploratory.violations.length}\``,
    '',
    '## 人类领域专家反向审查 5 问',
    '',
    '1. 客户在工单创建后发生维保等级降级或响应时限调整，历史已闭环与在途工单是否确实需要保留创建时快照而不追溯重算？',
    '2. `work_order` 与 `service_record` 保持 `1:N` 后，在客户驳回返工与跨组支援场景下，备件耗用统计与计费口径是否按最新有效记录还是全部历史记录累加？',
    '3. 当工程师 `assigned_or_support` 行级作用域与 `engineer_shift` 改派并存时，原工程师在改派后是否允许保留历史服务记录的只读回看权限？',
    '4. `orch-parts-requisition` 采用 `business_compensation`（`return_spare_part_restock`）退料回库时，已拆封或消耗性辅料（如润滑脂）是否需要区分可退库与不可退库？',
    '5. `waiting_parts` 超过 24 小时触发升级后，是否存在节假日或客户方确认延期的豁免计时规则需要在未来版本补充到 `rules.json`？'
  ].join('\n') + '\n';

  const written = [
    path.join(exportDir, '01-business-traces.md'),
    path.join(exportDir, '02-entity-relationship-map.md'),
    path.join(exportDir, '03-role-action-scope-matrix.md'),
    path.join(exportDir, '04-invariant-mutation-report.md')
  ];
  fs.writeFileSync(written[0], doc1, 'utf8');
  fs.writeFileSync(written[1], doc2, 'utf8');
  fs.writeFileSync(written[2], doc3, 'utf8');
  fs.writeFileSync(written[3], doc4, 'utf8');
  return written;
}

function discoverBlueprints(root) {
  const dir = path.join(root, 'tests', 'fixtures', 'blueprints');
  if (!fs.existsSync(dir)) {
    return [];
  }
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.blueprint.json'))
    .sort()
    .map((f) => path.join(dir, f));
}

function checkGenericRulesMatch(blueprint, rules, rulesExists) {
  const violations = [];
  const label = (blueprint && blueprint.id) || 'blueprint';
  if (!rulesExists || !rules || typeof rules !== 'object') {
    violations.push({
      gate: 'B5-RULES',
      target: label,
      message: 'external .rules.json file is missing or unreadable'
    });
    return violations;
  }
  if (rules.blueprintId && rules.blueprintId !== blueprint.id) {
    violations.push({
      gate: 'B5-RULES',
      target: label,
      message: `rules.blueprintId "${String(rules.blueprintId)}" does not match blueprint.id "${String(blueprint.id)}"`
    });
  }
  const evidenceSources = Array.isArray(rules.evidenceSources) ? rules.evidenceSources : [];
  if (evidenceSources.length < 1) {
    violations.push({
      gate: 'B5-RULES',
      target: label,
      message: `evidenceSources must have >= 1 entry, found ${evidenceSources.length}`
    });
  }
  return violations;
}

export function verifyBlueprintModel({
  root = process.cwd(),
  blueprintPath = null,
  rulesPath = null,
  corpusDir = path.join(root, 'contracts', 'modeling-defect-corpus'),
  exportDir = null,
  skipCorpus = false,
  oracleOverride = null
} = {}) {
  const discovered = discoverBlueprints(root);
  const resolvedBlueprintPath = blueprintPath
    ? path.resolve(root, blueprintPath)
    : discovered[0];
  if (!resolvedBlueprintPath || !fs.existsSync(resolvedBlueprintPath)) {
    return {
      ok: false,
      violations: [
        {
          gate: 'B5-DISCOVERY',
          target: 'blueprints/',
          message: `blueprint file not found: ${String(resolvedBlueprintPath || '<none>')}`
        }
      ],
      diffResults: [],
      exploratory: { traceCount: 0, seed: DEFAULT_SEED, totalSteps: 0, violations: [] },
      mutation: { effectiveKilled: 0, equivalentMutants: 0, survivedMutants: 0, totalMutants: 0, details: [] },
      corpus: { violations: [], results: [], caughtCount: 0, totalCount: 0 },
      exportedFiles: []
    };
  }
  const resolvedRulesPath = rulesPath
    ? path.resolve(root, rulesPath)
    : resolvedBlueprintPath.replace(/\.blueprint\.json$/, '.rules.json');
  const blueprint = JSON.parse(fs.readFileSync(resolvedBlueprintPath, 'utf8'));
  const rulesExists = fs.existsSync(resolvedRulesPath);
  const rules = rulesExists ? JSON.parse(fs.readFileSync(resolvedRulesPath, 'utf8')) : null;
  const registries = loadRegistries(root);

  const b1Violations = validateBlueprint(
    blueprint,
    path.basename(resolvedBlueprintPath),
    registries.archetypeIds,
    registries.capabilityIds,
    {
      mobileCapabilityIndex: registries.mobileCapabilityIndex,
      pcCapabilityIndex: registries.pcCapabilityIndex
    }
  );

  const isLegacyFieldService = blueprint && blueprint.id === 'industrial-field-service';
  if (!isLegacyFieldService) {
    const genericViolations = checkGenericRulesMatch(blueprint, rules, rulesExists);
    const violations = [...b1Violations, ...genericViolations];
    return {
      ok: violations.length === 0,
      mode: 'generic-v2',
      blueprintId: blueprint.id,
      blueprintFile: path.basename(resolvedBlueprintPath),
      violations,
      diffResults: [],
      exploratory: { traceCount: 0, seed: DEFAULT_SEED, totalSteps: 0, violations: [] },
      mutation: { effectiveKilled: 0, equivalentMutants: 0, survivedMutants: 0, totalMutants: 0, details: [] },
      corpus: { violations: [], results: [], caughtCount: 0, totalCount: 0 },
      exportedFiles: []
    };
  }

  const b5aViolations = checkB5A(blueprint, rules, rulesExists);
  const diffRes = runDifferentialVerification(blueprint, rules, oracleOverride);
  const exploratory = runExploratorySimulation(blueprint, DEFAULT_SEED, 60);

  let mutation = { effectiveKilled: 0, equivalentMutants: 0, survivedMutants: 0, totalMutants: 0, details: [] };
  let corpus = { violations: [], results: [], caughtCount: 0, totalCount: 0 };

  if (!skipCorpus && rulesExists) {
    mutation = runMutationEvaluation(blueprint, rules, registries);
    corpus = runDefectCorpusRegression(blueprint, rules, corpusDir, registries);
  }

  const violations = [
    ...b1Violations,
    ...b5aViolations,
    ...diffRes.violations,
    ...exploratory.violations,
    ...corpus.violations
  ];

  const report = {
    ok: violations.length === 0,
    mode: 'legacy-field-service',
    blueprintId: blueprint.id,
    blueprintFile: path.basename(resolvedBlueprintPath),
    violations,
    diffResults: diffRes.results,
    exploratory,
    mutation,
    corpus,
    exportedFiles: []
  };

  if (report.ok && exportDir) {
    report.exportedFiles = writeReviewPack(exportDir, blueprint, rules, report);
  }

  return report;
}

function runSelfTest() {
  const root = process.cwd();
  const discovered = discoverBlueprints(root);
  if (discovered.length === 0) {
    console.error('SELF-TEST FAILED: no *.blueprint.json files discovered in blueprints/');
    process.exit(1);
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'b5-model-selftest-'));
  try {
    const baseBlueprintPath = discovered[0];
    const posReport = verifyBlueprintModel({ root, blueprintPath: baseBlueprintPath });
    if (!posReport.ok) {
      console.error('SELF-TEST FAILED: positive run failed', posReport.violations);
      process.exit(1);
    }
    const baseBlueprint = JSON.parse(fs.readFileSync(baseBlueprintPath, 'utf8'));
    const badRulesPath = path.join(tmpDir, 'bad.rules.json');
    fs.writeFileSync(badRulesPath, JSON.stringify({ blueprintId: 'wrong-id', evidenceSources: [] }), 'utf8');
    const negRules = verifyBlueprintModel({
      root,
      blueprintPath: baseBlueprintPath,
      rulesPath: badRulesPath
    });
    const missingReport = verifyBlueprintModel({
      root,
      blueprintPath: path.join(tmpDir, 'does-not-exist.blueprint.json')
    });
    if (negRules.ok || missingReport.ok || !baseBlueprint.id) {
      console.error('SELF-TEST FAILED: negative probes did not fail as expected', {
        negRules: negRules.violations,
        missingReport: missingReport.violations
      });
      process.exit(1);
    }
    console.log(`SELF-TEST PASSED: verify-blueprint-model dynamically discovered ${discovered.length} blueprint(s) and caught mismatched rules & missing blueprint probes`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function parseBlueprintCliArgs(argv) {
  let blueprintPath = null;
  let rulesPath = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--blueprint' && argv[i + 1]) {
      blueprintPath = argv[i + 1];
      i += 1;
    } else if (argv[i] === '--rules' && argv[i + 1]) {
      rulesPath = argv[i + 1];
      i += 1;
    }
  }
  return { blueprintPath, rulesPath };
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }
  const root = process.cwd();
  const { blueprintPath, rulesPath } = parseBlueprintCliArgs(process.argv.slice(2));
  const targets = blueprintPath
    ? [path.resolve(root, blueprintPath)]
    : discoverBlueprints(root);
  if (targets.length === 0) {
    console.error('MODEL VIOLATION [B5-DISCOVERY] blueprints/ - no *.blueprint.json files found');
    process.exit(1);
  }
  const allViolations = [];
  const summaries = [];
  for (const target of targets) {
    const report = verifyBlueprintModel({
      root,
      blueprintPath: target,
      rulesPath: blueprintPath ? rulesPath : null
    });
    if (!report.ok) {
      allViolations.push(...report.violations);
    } else {
      summaries.push(`${report.blueprintFile} (${report.mode})`);
    }
  }
  if (allViolations.length > 0) {
    for (const v of allViolations) {
      console.error(`MODEL VIOLATION [${v.gate}] ${v.target} - ${v.message}`);
    }
    process.exit(1);
  }
  console.log(`PASS verify-blueprint-model (${summaries.length} blueprint(s) clean: ${summaries.join(', ')})`);
}
