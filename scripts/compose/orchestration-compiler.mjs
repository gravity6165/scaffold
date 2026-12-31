import { normalizeFieldDef } from '../lib/compose-seed-compiler.mjs';
import { getEntityId, getStateId } from '../lib/compose-field-labels.mjs';

const DEDUCT_RE = /(?:deduct|decrement|consume|reserve)/;
const INCREASE_RE = /(?:increase|increment|add|restock|restore|bonus)/;
const SYNC_RE = /(?:sync_release|sync_status|sync_|writeback|status|mark_|close_|hold_|set_|activate_|bump_|refresh_|update_|adjust_|pause|shift_)/;
const CREATE_RE = /(?:create|botp_pull|kanban_pull|wave_batch|ledger_post|workflow_trigger|append_|spawn_|dispatch_|issue_|schedule_|clone_|assemble|raise_|link_|follow_up_|compute_|split|retention|aggregate|branch|apply_|insert)/;

export function inferOrchestrationKind(modeRaw) {
  const mode = String(modeRaw || '').trim().toLowerCase();
  if (!mode || mode === 'noop' || mode === 'none' || mode === 'unknown') {
    return null;
  }
  if (DEDUCT_RE.test(mode)) {
    return 'deduct_field';
  }
  if (INCREASE_RE.test(mode)) {
    return 'increase_field';
  }
  if (SYNC_RE.test(mode)) {
    return 'sync_status';
  }
  if (CREATE_RE.test(mode)) {
    return 'create_entity';
  }
  return null;
}

export function compileDeclarativeOrchestrations(blueprint, options = {}) {
  const strict = options.strict !== false;
  const raw = Array.isArray(blueprint && blueprint.orchestrations) ? blueprint.orchestrations : [];
  const compiled = [];
  const errors = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') {
      errors.push(`orchestrations[${i}]: expected object entry`);
      continue;
    }
    const orchId = String(item.id || `orch_${i}`).trim();
    let sourceEntity = String(item.sourceEntity || '').trim();
    let triggerEvent = String(item.trigger || item.triggerEvent || '').trim();
    if (!sourceEntity && triggerEvent.includes('.')) {
      const parts = triggerEvent.split('.');
      sourceEntity = String(parts[0] || '').trim();
      triggerEvent = String(parts[1] || '').trim();
    }
    triggerEvent = triggerEvent.replace(/^on_/, '').trim();

    let targetEntity = String(item.targetEntity || '').trim();
    const targetStr = String(item.target || item.targetAction || '').trim();
    if (!targetEntity && targetStr) {
      const dotMatch = /^([a-zA-Z0-9_]+)\.(?:create|update|transition)/.exec(targetStr);
      const wordMatch = /^(?:create|transition|decrement|increment|update)\s+([a-zA-Z0-9_]+)/i.exec(targetStr);
      if (dotMatch) targetEntity = dotMatch[1];
      else if (wordMatch) targetEntity = wordMatch[1];
    }

    let modeRaw = String(item.mode || item.kind || targetStr || '').trim();
    if ((!targetEntity || !modeRaw) && Array.isArray(item.steps) && item.steps.length > 0) {
      const parsedSteps = item.steps
        .map((step) => /^([a-zA-Z0-9_]+)\(([a-zA-Z0-9_]+)\)$/.exec(String(step || '').trim()))
        .filter(Boolean);
      const chosen = parsedSteps.find((m) => m[1].toLowerCase() !== 'snapshot') || parsedSteps[0];
      if (chosen) {
        if (!modeRaw) modeRaw = chosen[1];
        if (!targetEntity) targetEntity = chosen[2];
      }
    }
    const kind = inferOrchestrationKind(modeRaw);

    if (!sourceEntity || !triggerEvent || !targetEntity || !kind) {
      const reasons = [];
      if (!sourceEntity) reasons.push('missing sourceEntity');
      if (!triggerEvent) reasons.push('missing trigger/triggerEvent');
      if (!targetEntity) reasons.push('missing targetEntity');
      if (!kind) reasons.push(`unrecognized mode/kind "${modeRaw}"`);
      errors.push(`orchestration "${orchId}": ${reasons.join(', ')}`);
      continue;
    }

    compiled.push({
      id: orchId,
      sourceEntity,
      triggerEvent,
      targetEntity,
      kind,
      mode: modeRaw,
      sourceField: typeof item.sourceField === 'string' ? item.sourceField.trim() : '',
      targetField: typeof item.targetField === 'string' ? item.targetField.trim() : '',
      targetStatus: typeof item.targetStatus === 'string' ? item.targetStatus.trim() : '',
      targetValue: item.targetValue !== undefined ? item.targetValue : null,
      fkField: typeof item.fkField === 'string' ? item.fkField.trim() : '',
      copyFields: Array.isArray(item.copyFields) ? item.copyFields.map((f) => String(f || '').trim()).filter(Boolean) : [],
      extraFields: item.extraFields && typeof item.extraFields === 'object' && !Array.isArray(item.extraFields) ? item.extraFields : {}
    });
  }

  if (strict && errors.length > 0) {
    const err = new Error(`Failed to compile ${errors.length} orchestration(s): ${errors.join('; ')}`);
    err.orchestrationErrors = errors;
    throw err;
  }

  return compiled;
}

export function collectEntityUniqueFields(blueprint) {
  const result = {};
  const entities = Array.isArray(blueprint && blueprint.entities) ? blueprint.entities : [];
  for (const entity of entities) {
    const eid = getEntityId(entity);
    if (!eid) continue;
    const keys = new Set();
    for (const prop of ['uniqueFields', 'uniqueKeys', 'dedupeBy']) {
      if (Array.isArray(entity[prop])) {
        for (const k of entity[prop]) {
          if (typeof k === 'string' && k.trim()) keys.add(k.trim());
        }
      }
    }
    if (typeof entity.dedupeKey === 'string' && entity.dedupeKey.trim()) {
      keys.add(entity.dedupeKey.trim());
    }
    const fields = Array.isArray(entity.fields) ? entity.fields : [];
    for (const f of fields) {
      const norm = normalizeFieldDef(f);
      if (!norm.name) continue;
      if (
        norm.unique === true ||
        norm.dedupe === true ||
        norm.name === 'dedupeKey' ||
        norm.name === 'auditId' ||
        /(?:Code|No)$/.test(norm.name)
      ) {
        keys.add(norm.name);
      }
    }
    if (keys.size > 0) {
      result[eid] = Array.from(keys);
    }
  }
  return result;
}

export function collectAppendOnlyEntities(blueprint) {
  const result = new Set();
  const entities = Array.isArray(blueprint && blueprint.entities) ? blueprint.entities : [];
  for (const entity of entities) {
    const eid = getEntityId(entity);
    if (!eid) continue;
    const kind = String(entity.entityKind || '').trim().toLowerCase();
    if (
      entity.requiresLedger === true ||
      entity.appendOnly === true ||
      entity.immutable === true ||
      kind === 'audit' ||
      kind === 'ledger' ||
      /(?:_ledger_entry|_audit_log)$/.test(eid)
    ) {
      result.add(eid);
    }
  }
  return Array.from(result).sort();
}

export function compileRowScopeRules(blueprint) {
  const raw = Array.isArray(blueprint && blueprint.rowScopeRules) ? blueprint.rowScopeRules : [];
  const compiled = [];
  for (let i = 0; i < raw.length; i += 1) {
    const rule = raw[i];
    if (!rule || typeof rule !== 'object') continue;
    const role = String(rule.role || '*').trim() || '*';
    const entity = String(rule.entity || '*').trim() || '*';
    const scope = String(rule.scope || 'all').trim() || 'all';
    const isAll = scope === '*' || scope === 'all' || /^all_/i.test(scope);
    const filterField = typeof rule.filterField === 'string' && rule.filterField.trim()
      ? rule.filterField.trim()
      : (typeof rule.field === 'string' && rule.field.trim() ? rule.field.trim() : '');
    compiled.push({
      id: String(rule.id || `scope_${i}_${role}_${entity}`).trim(),
      role,
      entity,
      scope,
      unrestricted: isAll,
      filterField
    });
  }
  return compiled;
}

export function normalizeStateMachinesWithGuards(blueprint) {
  const raw = Array.isArray(blueprint && blueprint.stateMachines) ? blueprint.stateMachines.filter((sm) => sm && typeof sm === 'object') : [];
  return raw.map((sm) => ({
    entity: String(sm.entity || '').trim(),
    initialState: String(sm.initialState || '').trim(),
    states: (Array.isArray(sm.states) ? sm.states : []).map((s) => ({
      id: getStateId(s),
      label: s && typeof s === 'object' && typeof s.label === 'string' && s.label.trim() ? s.label.trim() : getStateId(s),
      category: s && typeof s === 'object' && typeof s.category === 'string' && s.category.trim() ? s.category.trim() : 'active'
    })),
    transitions: (Array.isArray(sm.transitions) ? sm.transitions.filter((tr) => tr && typeof tr === 'object') : []).map((tr) => {
      const from = String(tr.from || '').trim();
      const explicitGuard = typeof tr.guard === 'string' && tr.guard.trim()
        ? tr.guard.trim()
        : (typeof tr.precondition === 'string' && tr.precondition.trim()
          ? tr.precondition.trim()
          : (typeof tr.condition === 'string' && tr.condition.trim() ? tr.condition.trim() : ''));
      const fallbackGuard = from ? `status === '${from}'` : '';
      return {
        from,
        to: String(tr.to || '').trim(),
        action: String(tr.action || '').trim(),
        allowedRoles: Array.isArray(tr.allowedRoles) ? tr.allowedRoles.map((r) => String(r).trim()) : [],
        guard: explicitGuard || fallbackGuard,
        isException: Boolean(tr.isException)
      };
    })
  }));
}
