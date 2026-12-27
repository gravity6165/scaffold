import { CHINESE_FIELD_LABELS, FIELD_TOKEN_ZH_MAP, MASTER_STATUS_LABELS, getEntityId, getStateId, hasCjk, tokenizeAndTranslateFieldKey, resolveFieldLabel } from './lib/compose-field-labels.mjs';
import { deterministicHash, inferFieldTypeFromName, normalizeFieldDef, buildUniqueEntityPrefixMap, shortEntityPrefix, formatBusinessCode, generateSeedData, generateMockSeedTs } from './lib/compose-seed-compiler.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistries, validateBlueprint } from './verify-domain-blueprints.mjs';

export const GENERATOR_VERSION = '2.0.0';

export function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function toWords(raw) {
  return String(raw || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

function toPascalCase(raw) {
  const words = toWords(raw);
  if (words.length === 0) {
    return 'Entity';
  }
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
}

function mapFieldTypeToTs(field) {
  const rawType = String(field && field.type ? field.type : 'string').trim().toLowerCase();
  if (rawType === 'enum') {
    const rawVals = Array.isArray(field.values) && field.values.length > 0
      ? field.values
      : (Array.isArray(field.options) && field.options.length > 0
        ? field.options
        : (Array.isArray(field.enum) && field.enum.length > 0 ? field.enum : []));
    const vals = rawVals
      .map((v) => (typeof v === 'string' ? v : (v && typeof v === 'object' ? String(v.value ?? v.label ?? '').trim() : '')))
      .filter(Boolean);
    if (vals.length > 0) {
      return vals.map((v) => JSON.stringify(v)).join(' | ');
    }
    return 'string';
  }
  if (rawType === 'number' || rawType === 'integer' || rawType === 'float' || rawType === 'decimal') {
    return 'number';
  }
  if (rawType === 'boolean' || rawType === 'bool') {
    return 'boolean';
  }
  if (rawType === 'array<string>' || rawType === 'string[]') {
    return 'string[]';
  }
  if (rawType === 'array<number>' || rawType === 'number[]') {
    return 'number[]';
  }
  if (rawType.startsWith('array<') || rawType === 'array') {
    return 'Record<string, unknown>[]';
  }
  if (rawType === 'object' || rawType === 'json') {
    return 'Record<string, unknown>';
  }
  return 'string';
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}




function splitNumericUnitLabel(rawLabel) {
  const s = String(rawLabel || '').trim();
  if (!s) return { label: s, unit: null };
  if (/(百分比|百分数)$/.test(s) && s.length > 3) {
    return { label: s.replace(/(百分比|百分数)$/, ''), unit: '%' };
  }
  if (/摄氏度$/.test(s) && s.length > 3) {
    return { label: s.replace(/摄氏度$/, ''), unit: '℃' };
  }
  if (/万元$/.test(s) && s.length > 2) {
    return { label: s.replace(/万元$/, ''), unit: '万元' };
  }
  const yuanMatch = s.match(/^(.*(?:金额|总额|单价|费用|成本|预算|营收|利润|收入|价格))元$/);
  if (yuanMatch && yuanMatch[1]) {
    return { label: yuanMatch[1], unit: '元' };
  }
  return { label: s, unit: null };
}


function normalizeSurfaceField(field) {
  const norm = normalizeFieldDef(field);
  const key = norm.name;
  const label = resolveFieldLabel(field, key);
  const type = String(norm.type || inferFieldTypeFromName(key) || 'string').trim();
  const entry = {
    name: key,
    key,
    label,
    type
  };
  if (typeof norm.required === 'boolean') {
    entry.required = norm.required;
  }
  return entry;
}

function normalizeSurfaceSubTables(subTables) {
  if (!Array.isArray(subTables)) {
    return [];
  }
  return subTables.map((st) => {
    if (!st || typeof st !== 'object') {
      const subId = String(st || '').trim();
      return { id: subId, name: subId, label: subId, fields: [], columns: [] };
    }
    const subId = String(st.id || st.name || '').trim();
    const rawLabel = (typeof st.label === 'string' && st.label.trim())
      || (typeof st.name === 'string' && st.name.trim())
      || (typeof st.title === 'string' && st.title.trim())
      || subId;
    const rawCols = Array.isArray(st.columns) && st.columns.length > 0
      ? st.columns
      : (Array.isArray(st.fields) ? st.fields : []);
    const normalizedCols = rawCols.map((col) => normalizeSurfaceField(col));
    return {
      ...st,
      id: subId,
      label: rawLabel,
      fields: normalizedCols,
      columns: normalizedCols
    };
  });
}

function getEntityLabel(entity, pcBindings = []) {
  if (entity && typeof entity === 'object') {
    if (typeof entity.label === 'string' && entity.label.trim().length > 0) {
      return entity.label.trim();
    }
    if (typeof entity.name === 'string' && entity.name.trim().length > 0) {
      return entity.name.trim();
    }
    if (typeof entity.title === 'string' && entity.title.trim().length > 0) {
      return entity.title.trim();
    }
  }
  const entityId = getEntityId(entity);
  if (Array.isArray(pcBindings) && entityId) {
    const matching = pcBindings.find(
      (b) => b && (b.primaryEntity === entityId || (Array.isArray(b.entities) && b.entities[0] === entityId))
    );
    if (matching) {
      const bLabel = matching.label || matching.moduleName || matching.title;
      if (typeof bLabel === 'string' && bLabel.trim().length > 0) {
        return bLabel.trim();
      }
    }
  }
  return entityId;
}

function getRoleId(role) {
  return typeof role === 'string' ? role.trim() : String(role.id || role.role || role.name || '').trim();
}

function getRoleName(role) {
  if (role && typeof role === 'object') {
    const name = role.name || role.label || role.id;
    if (typeof name === 'string' && name.trim().length > 0) {
      return name.trim();
    }
  }
  return getRoleId(role);
}


function getStateLabel(state) {
  if (state && typeof state === 'object' && typeof state.label === 'string' && state.label.trim().length > 0) {
    return state.label.trim();
  }
  return getStateId(state);
}

function getStateCategory(state) {
  if (state && typeof state === 'object' && typeof state.category === 'string' && state.category.trim().length > 0) {
    return state.category.trim();
  }
  return 'active';
}

function generateTypesTs(blueprint) {
  const roles = (blueprint.domain && Array.isArray(blueprint.domain.roles) ? blueprint.domain.roles : [])
    .map(getRoleId)
    .filter(Boolean);
  const roleUnion = roles.length > 0 ? roles.map((r) => JSON.stringify(r)).join(' | ') : 'never';

  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  const smStatusMap = new Map();
  const actionSet = new Set();

  for (const sm of stateMachines) {
    const entityId = String(sm.entity || '').trim();
    const stateIds = (Array.isArray(sm.states) ? sm.states : []).map(getStateId).filter(Boolean);
    const typeName = `${toPascalCase(entityId)}Status`;
    smStatusMap.set(entityId, { typeName, stateIds });
    for (const tr of Array.isArray(sm.transitions) ? sm.transitions : []) {
      if (tr && typeof tr.action === 'string' && tr.action.trim().length > 0) {
        actionSet.add(tr.action.trim());
      }
    }
  }

  const lines = [];
  lines.push(`export type RoleId = ${roleUnion};`);
  lines.push('');

  for (const [, info] of smStatusMap.entries()) {
    const union = info.stateIds.length > 0 ? info.stateIds.map((s) => JSON.stringify(s)).join(' | ') : 'never';
    lines.push(`export type ${info.typeName} = ${union};`);
  }
  if (smStatusMap.size > 0) {
    lines.push('');
  }

  const sortedActions = Array.from(actionSet).sort();
  const actionUnion = sortedActions.length > 0 ? sortedActions.map((a) => JSON.stringify(a)).join(' | ') : 'never';
  lines.push(`export type TransitionAction = ${actionUnion};`);
  lines.push('');

  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  const entityTypeEntries = [];

  for (const entity of entities) {
    const entityId = getEntityId(entity);
    const ifaceName = toPascalCase(entityId);
    entityTypeEntries.push({ entityId, ifaceName });
    lines.push(`export interface ${ifaceName} {`);
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    const emittedKeys = new Set();
    const hasIdField = fields.some((f) => normalizeFieldDef(f).name === 'id');
    if (!hasIdField) {
      lines.push('  id: string;');
      emittedKeys.add('id');
    }
    const topology = entity && typeof entity.topology === 'string' ? entity.topology.trim() : '';
    const temporalMode = entity && typeof entity.temporalMode === 'string' ? entity.temporalMode.trim() : '';
    const isTree = topology === 'tree';
    const isEffectiveDated = topology === 'effective-dated' || temporalMode === 'effective-dated' || temporalMode === 'versioned';
    const treeParentField = (entity && entity.treeConfig && typeof entity.treeConfig.parentField === 'string')
      ? entity.treeConfig.parentField.trim()
      : '';
    for (const field of fields) {
      const norm = normalizeFieldDef(field);
      const fName = norm.name;
      if (!fName) {
        continue;
      }
      emittedKeys.add(fName);
      const isNullable = norm.nullable === true
        || /^parent.*Id$/i.test(fName)
        || (isTree && (fName === 'parentId' || fName === treeParentField));
      const optional = (norm.required === false || isNullable) ? '?' : '';
      let tsType = mapFieldTypeToTs(norm);
      if (fName === 'status' && smStatusMap.has(entityId)) {
        tsType = smStatusMap.get(entityId).typeName;
      }
      if (isNullable && !tsType.includes('null')) {
        tsType = `${tsType} | null`;
      }
      lines.push(`  ${fName}${optional}: ${tsType};`);
    }
    if (!emittedKeys.has('status')) {
      const statusType = smStatusMap.has(entityId) ? smStatusMap.get(entityId).typeName : 'string';
      lines.push(`  status?: ${statusType};`);
      emittedKeys.add('status');
    }
    if (!emittedKeys.has('date')) {
      lines.push('  date?: string;');
      emittedKeys.add('date');
    }
    if (!emittedKeys.has('slot')) {
      lines.push('  slot?: string;');
      emittedKeys.add('slot');
    }
    if (!emittedKeys.has('updatedAt')) {
      lines.push('  updatedAt?: string;');
      emittedKeys.add('updatedAt');
    }
    if (isTree) {
      if (!emittedKeys.has('parentId')) {
        lines.push('  parentId?: string | null;');
        emittedKeys.add('parentId');
      }
      if (!emittedKeys.has('level')) {
        lines.push('  level?: number;');
        emittedKeys.add('level');
      }
      if (!emittedKeys.has('path')) {
        lines.push('  path?: string;');
        emittedKeys.add('path');
      }
    }
    if (isEffectiveDated) {
      if (!emittedKeys.has('versionNo')) {
        lines.push('  versionNo?: number;');
        emittedKeys.add('versionNo');
      }
      if (!emittedKeys.has('effectiveFrom')) {
        lines.push('  effectiveFrom?: string;');
        emittedKeys.add('effectiveFrom');
      }
      if (!emittedKeys.has('effectiveTo')) {
        lines.push('  effectiveTo?: string;');
        emittedKeys.add('effectiveTo');
      }
      if (!emittedKeys.has('versionHistory')) {
        lines.push('  versionHistory?: Record<string, unknown>[];');
        emittedKeys.add('versionHistory');
      }
    }
    const subTables = entity && Array.isArray(entity.subTables) ? entity.subTables : [];
    for (const subTable of subTables) {
      const subKey = typeof subTable === 'string'
        ? subTable.trim()
        : String((subTable && (subTable.id || subTable.name)) || '').trim();
      if (subKey && !emittedKeys.has(subKey)) {
        lines.push(`  ${subKey}?: Record<string, unknown>[];`);
        emittedKeys.add(subKey);
      }
    }
    const attachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
    for (const att of attachments) {
      const attKey = typeof att === 'string'
        ? att.trim()
        : String((att && (att.id || att.name)) || '').trim();
      if (attKey && !emittedKeys.has(attKey)) {
        lines.push(`  ${attKey}?: Record<string, unknown>[];`);
        emittedKeys.add(attKey);
      }
    }
    lines.push('}');
    lines.push('');
  }

  const entityIdUnion = entityTypeEntries.length > 0
    ? entityTypeEntries.map((e) => JSON.stringify(e.entityId)).join(' | ')
    : 'never';
  lines.push(`export type EntityId = ${entityIdUnion};`);
  lines.push('');

  lines.push('export interface BlueprintSeedState {');
  for (const entry of entityTypeEntries) {
    lines.push(`  ${entry.entityId}: ${entry.ifaceName}[];`);
  }
  lines.push('}');
  lines.push('');

  return `${lines.join('\n')}`;
}

function generateEnumsTs(blueprint) {
  const roles = (blueprint.domain && Array.isArray(blueprint.domain.roles) ? blueprint.domain.roles : [])
    .map((role) => ({
      id: getRoleId(role),
      name: getRoleName(role),
      surfaces: role && Array.isArray(role.surfaces) ? role.surfaces : []
    }));

  const statusEnums = {};
  for (const sm of Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : []) {
    const entityId = String(sm.entity || '').trim();
    statusEnums[entityId] = (Array.isArray(sm.states) ? sm.states : []).map((s) => ({
      id: getStateId(s),
      label: getStateLabel(s),
      category: getStateCategory(s)
    }));
  }

  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    if (!entityId || statusEnums[entityId]) {
      continue;
    }
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    const statusField = fields.find((f) => {
      const norm = normalizeFieldDef(f);
      return norm.name === 'status';
    });
    if (statusField && typeof statusField === 'object' && Array.isArray(statusField.values) && statusField.values.length > 0) {
      statusEnums[entityId] = statusField.values
        .filter((v) => typeof v === 'string' && v.trim())
        .map((v) => {
          const val = v.trim();
          return {
            id: val,
            label: MASTER_STATUS_LABELS[val] || val,
            category: val === 'active' ? 'active' : 'normal'
          };
        });
    }
  }

  const entityLabels = {};
  const entityFieldLabels = {};
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    entityLabels[entityId] = getEntityLabel(entity, pcBindings);

    const fieldMap = {};
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    for (const field of fields) {
      const norm = normalizeFieldDef(field);
      const key = norm.name;
      if (key) {
        fieldMap[key] = resolveFieldLabel(field, key);
      }
    }
    const subTables = entity && Array.isArray(entity.subTables) ? entity.subTables : [];
    for (const subTable of subTables) {
      const subKey = typeof subTable === 'string'
        ? subTable.trim()
        : String((subTable && (subTable.id || subTable.name)) || '').trim();
      if (subKey) {
        fieldMap[subKey] = resolveFieldLabel(subTable, subKey);
      }
      const subFields = subTable && Array.isArray(subTable.fields) ? subTable.fields : [];
      for (const sf of subFields) {
        const snorm = normalizeFieldDef(sf);
        if (snorm.name) {
          fieldMap[snorm.name] = resolveFieldLabel(sf, snorm.name);
        }
      }
    }
    const attachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
    for (const att of attachments) {
      const attKey = typeof att === 'string'
        ? att.trim()
        : String((att && (att.id || att.name)) || '').trim();
      if (attKey) {
        fieldMap[attKey] = resolveFieldLabel(att, attKey);
      }
    }
    entityFieldLabels[entityId] = fieldMap;
  }

  const lines = [
    `export const ROLE_ENUM = ${JSON.stringify(roles, null, 2)} as const;`,
    '',
    `export const STATUS_ENUMS = ${JSON.stringify(statusEnums, null, 2)} as const;`,
    '',
    `export const ENTITY_LABELS = ${JSON.stringify(entityLabels, null, 2)} as const;`,
    '',
    `export const ENTITY_FIELD_LABELS = ${JSON.stringify(entityFieldLabels, null, 2)} as const;`,
    ''
  ];

  return lines.join('\n');
}

function normalizeStateMachines(blueprint) {
  return (Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : []).map((sm) => ({
    entity: String(sm.entity || '').trim(),
    initialState: String(sm.initialState || '').trim(),
    states: (Array.isArray(sm.states) ? sm.states : []).map((s) => ({
      id: getStateId(s),
      label: getStateLabel(s),
      category: getStateCategory(s)
    })),
    transitions: (Array.isArray(sm.transitions) ? sm.transitions : []).map((tr) => ({
      from: String(tr.from || '').trim(),
      to: String(tr.to || '').trim(),
      action: String(tr.action || '').trim(),
      allowedRoles: Array.isArray(tr.allowedRoles) ? tr.allowedRoles.map((r) => String(r).trim()) : [],
      guard: typeof tr.guard === 'string' ? tr.guard : '',
      isException: Boolean(tr.isException)
    }))
  }));
}

function generateStateMachineTs(blueprint) {
  const machines = normalizeStateMachines(blueprint);
  const lines = [
    `import type { RoleId, TransitionAction } from './types.gen';`,
    '',
    'export interface StateDefinition {',
    '  id: string;',
    '  label: string;',
    '  category: string;',
    '}',
    '',
    'export interface TransitionDefinition {',
    '  from: string;',
    '  to: string;',
    '  action: string;',
    '  allowedRoles: string[];',
    '  guard: string;',
    '  isException: boolean;',
    '}',
    '',
    'export interface StateMachineDefinition {',
    '  entity: string;',
    '  initialState: string;',
    '  states: StateDefinition[];',
    '  transitions: TransitionDefinition[];',
    '}',
    '',
    `export const STATE_MACHINES: StateMachineDefinition[] = ${JSON.stringify(machines, null, 2)};`,
    '',
    'export function findStateMachine(entity: string): StateMachineDefinition | undefined {',
    '  return STATE_MACHINES.find((sm) => sm.entity === entity);',
    '}',
    '',
    'export function canTransition(entity: string, from: string, action: TransitionAction | string, role: RoleId | string): boolean {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return false;',
    '  }',
    '  return sm.transitions.some((tr) => tr.from === from && tr.action === action && tr.allowedRoles.includes(role));',
    '}',
    '',
    'export function getAllowedActionsForRole(entity: string, from: string, role: RoleId | string): TransitionDefinition[] {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return [];',
    '  }',
    '  return sm.transitions.filter((tr) => tr.from === from && tr.allowedRoles.includes(role));',
    '}',
    '',
    'function resolveGuardOperand(raw: string, context: Record<string, unknown>): unknown {',
    '  const token = raw.trim();',
    '  if (!token) return undefined;',
    `  if ((token.startsWith("'") && token.endsWith("'")) || (token.startsWith('\\"') && token.endsWith('\\"'))) {`,
    '    return token.slice(1, -1);',
    '  }',
    '  if (token === "true") return true;',
    '  if (token === "false") return false;',
    '  if (token === "null") return null;',
    '  if (/^-?\\d+(?:\\.\\d+)?$/.test(token)) return Number(token);',
    '  const lenMatch = /^([A-Za-z_][A-Za-z0-9_]*)\\.length$/.exec(token);',
    '  if (lenMatch) {',
    '    const v = context[lenMatch[1]];',
    '    if (typeof v === "string") return v.trim().length;',
    '    if (Array.isArray(v)) return v.length;',
    '    return 0;',
    '  }',
    '  if (token.includes("+")) {',
    '    const parts = token.split("+").map((p) => resolveGuardOperand(p, context));',
    '    if (parts.every((p) => typeof p === "number" && Number.isFinite(p))) {',
    '      return (parts as number[]).reduce((sum, n) => sum + n, 0);',
    '    }',
    '    return NaN;',
    '  }',
    '  return Object.prototype.hasOwnProperty.call(context, token) ? context[token] : undefined;',
    '}',
    '',
    'export function evaluateGuardExpression(',
    '  guard: string,',
    '  context?: Record<string, unknown>',
    '): { ok: true } | { ok: false; reason: string } {',
    '  const expr = String(guard || "").trim();',
    '  if (!expr || !context) {',
    '    return { ok: true };',
    '  }',
    '  const orGroups = expr.split("||").map((g) => g.trim()).filter(Boolean);',
    '  let lastFailure = `Guard failed: ${expr}`;',
    '  for (const group of orGroups) {',
    '    const clauses = group.split("&&").map((c) => c.trim()).filter(Boolean);',
    '    let groupPassed = true;',
    '    for (const clause of clauses) {',
    '      const cmp = /^(.+?)\\s*(===|!==|==|!=|<=|>=|<|>)\\s*(.+)$/.exec(clause);',
    '      if (!cmp) {',
    '        const val = resolveGuardOperand(clause, context);',
    '        if (val !== undefined && !val) {',
    '          groupPassed = false;',
    '          lastFailure = `Guard failed (${clause})`;',
    '          break;',
    '        }',
    '        continue;',
    '      }',
    '      const lhs = resolveGuardOperand(cmp[1], context);',
    '      const op = cmp[2];',
    '      const rhs = resolveGuardOperand(cmp[3], context);',
    '      if (lhs === undefined || rhs === undefined) {',
    '        groupPassed = false;',
    '        lastFailure = `Guard failed (missing operand in ${clause}): lhs=${String(lhs)}, rhs=${String(rhs)}`;',
    '        break;',
    '      }',
    '      const cmpLhs = (typeof lhs === "string" && rhs === "") ? lhs.trim() : lhs;',
    '      const cmpRhs = (typeof rhs === "string" && lhs === "") ? rhs.trim() : rhs;',
    '      let ok = true;',
    '      if (op === "===" || op === "==") ok = cmpLhs === cmpRhs;',
    '      else if (op === "!==" || op === "!=") ok = cmpLhs !== cmpRhs;',
    '      else if (op === "<=") ok = Number(lhs) <= Number(rhs);',
    '      else if (op === ">=") ok = Number(lhs) >= Number(rhs);',
    '      else if (op === "<") ok = Number(lhs) < Number(rhs);',
    '      else if (op === ">") ok = Number(lhs) > Number(rhs);',
    '      if (!ok) {',
    '        groupPassed = false;',
    '        lastFailure = `Guard failed (${clause}): got ${String(lhs)} ${op} ${String(rhs)}`;',
    '        break;',
    '      }',
    '    }',
    '    if (groupPassed) return { ok: true };',
    '  }',
    '  return { ok: false, reason: lastFailure };',
    '}',
    '',
    'function evaluateBuiltInPayloadGuards(',
    '  entity: string,',
    '  action: string,',
    '  context?: Record<string, unknown>',
    '): { ok: true } | { ok: false; reason: string } {',
    '  if (!context) return { ok: true };',
    '  const lowerEntity = String(entity || "").toLowerCase();',
    '  const lowerAction = String(action || "").toLowerCase();',
    '  if (/(?:reject|return|deny)/.test(lowerAction) && Object.prototype.hasOwnProperty.call(context, "rejectReason")) {',
    '    if (!String(context.rejectReason ?? "").trim()) {',
    '      return { ok: false, reason: "Guard failed (rejectReason required): rejectReason must be non-empty" };',
    '    }',
    '  }',
    '  if (/(?:dismiss|resolve|close|reverse)/.test(lowerAction)) {',
    '    for (const textKey of ["reversalReason", "handlingNote", "rootCause", "correctiveAction"]) {',
    '      if (Object.prototype.hasOwnProperty.call(context, textKey) && !String(context[textKey] ?? "").trim()) {',
    '        return { ok: false, reason: `Guard failed (${textKey} required): ${textKey} must be non-empty` };',
    '      }',
    '    }',
    '  }',
    '  for (const key of ["amount", "requestedAmount", "applyAmount", "reportedQty", "pickQty", "pickedQty"]) {',
    '    if (Object.prototype.hasOwnProperty.call(context, key) && typeof context[key] === "number") {',
    '      if (!Number.isFinite(context[key] as number) || (context[key] as number) <= 0) {',
    '        return { ok: false, reason: `Guard failed (${key} > 0): got ${String(context[key])}` };',
    '      }',
    '    }',
    '  }',
    '  if (typeof context.pickQty === "number" && typeof context.availableQty === "number" && context.pickQty > context.availableQty) {',
    '    return { ok: false, reason: `Guard failed (pickQty <= availableQty): got ${context.pickQty} > ${context.availableQty}` };',
    '  }',
    '  if (typeof context.pickedQty === "number" && typeof context.availableQtyAtLock === "number" && context.pickedQty > context.availableQtyAtLock) {',
    '    return { ok: false, reason: `Guard failed (pickedQty <= availableQtyAtLock): got ${context.pickedQty} > ${context.availableQtyAtLock}` };',
    '  }',
    '  const isVarianceEntity = /(?:variance|change_order|supplement)/.test(lowerEntity);',
    '  if (!isVarianceEntity && typeof context.requestedAmount === "number" && typeof context.remainingBudgetAmount === "number" && context.requestedAmount > context.remainingBudgetAmount) {',
    '    return { ok: false, reason: `Guard failed (requestedAmount <= remainingBudgetAmount): got ${context.requestedAmount} > ${context.remainingBudgetAmount}` };',
    '  }',
    '  for (const attKey of ["siteAcceptancePhotos", "attachments", "proofAttachments"]) {',
    '    if (Object.prototype.hasOwnProperty.call(context, attKey) && Array.isArray(context[attKey]) && (context[attKey] as unknown[]).length === 0) {',
    '      if (/(?:submit|post|confirm)/.test(lowerAction)) {',
    '        return { ok: false, reason: `Guard failed (${attKey}.length > 0): at least one attachment is required` };',
    '      }',
    '    }',
    '  }',
    '  return { ok: true };',
    '}',
    '',
    'export function applyTransition(',
    '  entity: string,',
    '  from: string,',
    '  action: TransitionAction | string,',
    '  role: RoleId | string,',
    '  context?: Record<string, unknown>',
    '): { ok: true; nextState: string; transition: TransitionDefinition } | { ok: false; reason: string } {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return { ok: false, reason: `Unknown state machine: ${entity}` };',
    '  }',
    '  const match = sm.transitions.find((tr) => tr.from === from && tr.action === action && tr.allowedRoles.includes(role));',
    '  if (!match) {',
    '    return { ok: false, reason: `Transition denied: ${entity} ${from} --(${action})--> by ${role}` };',
    '  }',
    '  const builtinGuard = evaluateBuiltInPayloadGuards(String(entity), String(action), context);',
    '  if (!builtinGuard.ok) {',
    '    return builtinGuard;',
    '  }',
    '  const guardResult = evaluateGuardExpression(match.guard, context);',
    '  if (!guardResult.ok) {',
    '    return guardResult;',
    '  }',
    '  return { ok: true, nextState: match.to, transition: match };',
    '}',
    ''
  ];
  return lines.join('\n');
}

function collectEntityUniqueFields(blueprint) {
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
      if (norm.unique === true || norm.dedupe === true || norm.name === 'dedupeKey') {
        keys.add(norm.name);
      }
    }
    if (keys.size > 0) {
      result[eid] = Array.from(keys);
    }
  }
  return result;
}

function compileDeclarativeOrchestrations(blueprint) {
  const raw = Array.isArray(blueprint && blueprint.orchestrations) ? blueprint.orchestrations : [];
  const compiled = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    let sourceEntity = String(item.sourceEntity || '').trim();
    let triggerEvent = String(item.trigger || '').trim();
    if (!sourceEntity && triggerEvent.includes('.')) {
      const [se, ev] = triggerEvent.split('.');
      sourceEntity = se.trim();
      triggerEvent = (ev || '').trim();
    }
    triggerEvent = triggerEvent.replace(/^on_/, '');
    let targetEntity = String(item.targetEntity || '').trim();
    const targetStr = String(item.target || item.targetAction || '').trim();
    if (!targetEntity && targetStr) {
      const dotMatch = /^([a-zA-Z0-9_]+)\.(?:create|update|transition)/.exec(targetStr);
      const wordMatch = /^(?:create|transition|decrement|increment|update)\s+([a-zA-Z0-9_]+)/i.exec(targetStr);
      if (dotMatch) targetEntity = dotMatch[1];
      else if (wordMatch) targetEntity = wordMatch[1];
    }
    const modeRaw = String(item.mode || item.kind || targetStr || '').toLowerCase();
    let kind = 'noop';
    if (/(?:deduct|decrement)/.test(modeRaw)) kind = 'deduct_field';
    else if (/(?:increase|increment|add)/.test(modeRaw)) kind = 'increase_field';
    else if (/(?:sync_release|sync_status|writeback|status)/.test(modeRaw)) kind = 'sync_status';
    else if (/(?:create|botp_pull)/.test(modeRaw)) kind = 'create_entity';
    if (!sourceEntity || !triggerEvent || !targetEntity || kind === 'noop') continue;
    compiled.push({
      id: String(item.id || `${sourceEntity}_${triggerEvent}_${targetEntity}`),
      sourceEntity,
      triggerEvent,
      targetEntity,
      kind,
      sourceField: typeof item.sourceField === 'string' ? item.sourceField.trim() : '',
      targetField: typeof item.targetField === 'string' ? item.targetField.trim() : '',
      targetStatus: typeof item.targetStatus === 'string' ? item.targetStatus.trim() : '',
      targetValue: item.targetValue !== undefined ? item.targetValue : null,
      fkField: typeof item.fkField === 'string' ? item.fkField.trim() : ''
    });
  }
  return compiled;
}

function generateStoreTs(blueprint) {
  const rawKey = String((blueprint && (blueprint.slug || blueprint.id)) || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  const storageKey = `demo_blueprint_store_v1:${rawKey}`;
  const uniqueFieldsMap = collectEntityUniqueFields(blueprint);
  const compiledOrchs = compileDeclarativeOrchestrations(blueprint);
  const lines = [
    `import { createInitialSeed } from './mockSeed.gen';`,
    `import { applyTransition } from './stateMachine.gen';`,
    `import type { BlueprintSeedState, EntityId, RoleId, TransitionAction } from './types.gen';`,
    '',
    `export const DEFAULT_STORE_STORAGE_KEY = ${JSON.stringify(storageKey)};`,
    `export const ENTITY_UNIQUE_FIELDS: Record<string, string[]> = ${JSON.stringify(uniqueFieldsMap, null, 2)};`,
    `export interface CompiledOrchestration {`,
    `  id: string;`,
    `  sourceEntity: string;`,
    `  triggerEvent: string;`,
    `  targetEntity: string;`,
    `  kind: 'deduct_field' | 'increase_field' | 'sync_status' | 'create_entity';`,
    `  sourceField: string;`,
    `  targetField: string;`,
    `  targetStatus: string;`,
    `  targetValue: unknown;`,
    `  fkField: string;`,
    `}`,
    `export const COMPILED_ORCHESTRATIONS: CompiledOrchestration[] = ${JSON.stringify(compiledOrchs, null, 2)};`,
    '',
    'export interface StoreSnapshot {',
    '  revision: number;',
    '  entities: BlueprintSeedState;',
    '}',
    '',
    'export interface CreateStoreOptions {',
    '  storageKey?: string;',
    '  persist?: boolean;',
    '}',
    '',
    'function isRecordLocked(record: Record<string, unknown>): boolean {',
    '  return record.isLocked === true || String(record.status || "").toLowerCase() === "locked";',
    '}',
    '',
    'function readPersistedSnapshot(storageKey: string): StoreSnapshot | null {',
    '  if (typeof window === "undefined" || !window.localStorage) {',
    '    return null;',
    '  }',
    '  try {',
    '    const raw = window.localStorage.getItem(storageKey);',
    '    if (!raw) return null;',
    '    const parsed = JSON.parse(raw) as StoreSnapshot;',
    '    if (!parsed || typeof parsed !== "object" || typeof parsed.revision !== "number" || !parsed.entities) {',
    '      return null;',
    '    }',
    '    return parsed;',
    '  } catch {',
    '    return null;',
    '  }',
    '}',
    '',
    'function writePersistedSnapshot(storageKey: string, snapshot: StoreSnapshot): void {',
    '  if (typeof window === "undefined" || !window.localStorage) {',
    '    return;',
    '  }',
    '  try {',
    '    window.localStorage.setItem(storageKey, JSON.stringify(snapshot));',
    '  } catch {',
    '    // ignore quota or restricted storage errors',
    '  }',
    '}',
    '',
    'export function clearPersistedStore(storageKey: string = DEFAULT_STORE_STORAGE_KEY): void {',
    '  if (typeof window === "undefined" || !window.localStorage) {',
    '    return;',
    '  }',
    '  try {',
    '    window.localStorage.removeItem(storageKey);',
    '  } catch {',
    '    // ignore restricted storage errors',
    '  }',
    '}',
    '',
    'export function createBlueprintStore(initial?: BlueprintSeedState, options?: CreateStoreOptions) {',
    '  const storageKey = options?.storageKey || DEFAULT_STORE_STORAGE_KEY;',
    '  const shouldPersist = options?.persist !== false;',
    '  const hydrated = (!initial && shouldPersist) ? readPersistedSnapshot(storageKey) : null;',
    '  let lastError: string | null = null;',
    '  let state: StoreSnapshot = hydrated || {',
    '    revision: 1,',
    '    entities: initial ? (JSON.parse(JSON.stringify(initial)) as BlueprintSeedState) : createInitialSeed()',
    '  };',
    '',
    '  function commit(): void {',
    '    if (shouldPersist) {',
    '      writePersistedSnapshot(storageKey, state);',
    '    }',
    '  }',
    '',
    '  function getState(): StoreSnapshot {',
    '    return JSON.parse(JSON.stringify(state)) as StoreSnapshot;',
    '  }',
    '',
    '  function getLastError(): string | null {',
    '    return lastError;',
    '  }',
    '',
    '  function listEntities(entity: EntityId): Record<string, unknown>[] {',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    return JSON.parse(JSON.stringify(rows || [])) as Record<string, unknown>[];',
    '  }',
    '',
    '  function createEntity(entity: EntityId, record: Record<string, unknown>): Record<string, unknown> {',
    '    lastError = null;',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const nextRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;',
    '    const rawId = typeof nextRecord.id === "string" ? nextRecord.id.trim() : (nextRecord.id != null ? String(nextRecord.id) : "");',
    '    if (!rawId) {',
    '      const prefix = String(entity || "REC").replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase() || "REC";',
    '      let seq = rows.length + 1;',
    '      let candidate = `${prefix}-${Date.now()}-${seq}`;',
    '      while (rows.some((r) => String(r.id) === candidate)) {',
    '        seq += 1;',
    '        candidate = `${prefix}-${Date.now()}-${seq}`;',
    '      }',
    '      nextRecord.id = candidate;',
    '    }',
    '    const uniqueKeys = ENTITY_UNIQUE_FIELDS[entity] || [];',
    '    for (const uKey of uniqueKeys) {',
    '      const val = nextRecord[uKey];',
    '      if (val === undefined || val === null || String(val).trim() === "") continue;',
    '      if (rows.some((r) => r && String(r[uKey]) === String(val))) {',
    '        lastError = `Duplicate ${entity}.${uKey}: ${String(val)}`;',
    '        throw new Error(lastError);',
    '      }',
    '    }',
    '    rows.push(nextRecord);',
    '    state.revision += 1;',
    '    commit();',
    '    return JSON.parse(JSON.stringify(nextRecord)) as Record<string, unknown>;',
    '  }',
    '',
    '  function updateEntity(entity: EntityId, id: string, patch: Record<string, unknown>): Record<string, unknown> | null {',
    '    lastError = null;',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const idx = rows.findIndex((row) => String(row.id) === id);',
    '    if (idx < 0) {',
    '      lastError = `Entity not found: ${entity}:${id}`;',
    '      return null;',
    '    }',
    '    if (isRecordLocked(rows[idx])) {',
    '      lastError = `Record is locked and cannot be edited: ${entity}:${id}`;',
    '      return null;',
    '    }',
    '    const merged = { ...rows[idx], ...patch };',
    '    rows[idx] = merged;',
    '    state.revision += 1;',
    '    commit();',
    '    return JSON.parse(JSON.stringify(merged)) as Record<string, unknown>;',
    '  }',
    '',
    '  function findTargetRow(targetRows: Record<string, unknown>[], sourceRecord: Record<string, unknown>, fkField: string): Record<string, unknown> | undefined {',
    '    if (fkField && sourceRecord[fkField] !== undefined) {',
    '      const direct = targetRows.find((r) => String(r.id) === String(sourceRecord[fkField]));',
    '      if (direct) return direct;',
    '    }',
    '    const targetIds = new Set(targetRows.map((r) => String(r.id)));',
    '    for (const [k, v] of Object.entries(sourceRecord)) {',
    '      if (k !== "id" && k.endsWith("Id") && typeof v === "string" && targetIds.has(v)) {',
    '        return targetRows.find((r) => String(r.id) === v);',
    '      }',
    '    }',
    '    return undefined;',
    '  }',
    '',
    '  function runOrchestrations(sourceEntity: string, action: string, nextState: string, sourceRecord: Record<string, unknown>): void {',
    '    for (const orch of COMPILED_ORCHESTRATIONS) {',
    '      if (orch.sourceEntity !== sourceEntity) continue;',
    '      if (orch.triggerEvent !== action && orch.triggerEvent !== nextState) continue;',
    '      const targetRows = (state.entities as unknown as Record<string, Record<string, unknown>[]>)[orch.targetEntity];',
    '      if (!Array.isArray(targetRows)) continue;',
    '      if (orch.kind === "deduct_field" || orch.kind === "increase_field") {',
    '        const target = findTargetRow(targetRows, sourceRecord, orch.fkField);',
    '        if (!target) continue;',
    '        const amountKeys = orch.sourceField ? [orch.sourceField] : ["laborCostAmount", "requestedAmount", "varianceAmount", "deltaAmount", "amount"];',
    '        const amountKey = amountKeys.find((k) => typeof sourceRecord[k] === "number" && Number.isFinite(sourceRecord[k] as number));',
    '        if (!amountKey) continue;',
    '        const delta = Number(sourceRecord[amountKey]);',
    '        const destKey = orch.targetField || (typeof target.remainingBudgetAmount === "number" ? "remainingBudgetAmount" : "");',
    '        if (!destKey) continue;',
    '        const currentVal = typeof target[destKey] === "number" ? Number(target[destKey]) : 0;',
    '        target[destKey] = orch.kind === "deduct_field" ? Math.max(0, currentVal - delta) : currentVal + delta;',
    '      } else if (orch.kind === "sync_status") {',
    '        const target = findTargetRow(targetRows, sourceRecord, orch.fkField);',
    '        if (!target) continue;',
    '        if (orch.targetField) {',
    '          target[orch.targetField] = orch.targetValue !== null ? orch.targetValue : true;',
    '        } else if (Object.prototype.hasOwnProperty.call(target, "settledFlag") && action === "settle") {',
    '          target.settledFlag = true;',
    '        } else {',
    '          target.status = orch.targetStatus || nextState;',
    '        }',
    '      } else if (orch.kind === "create_entity") {',
    '        const draft: Record<string, unknown> = {',
    '          status: orch.targetStatus || "draft",',
    '          sourceId: sourceRecord.id,',
    '          createdAt: new Date().toISOString()',
    '        };',
    '        if (typeof sourceRecord.dedupeKey === "string") draft.dedupeKey = sourceRecord.dedupeKey;',
    '        if (typeof sourceRecord.waybillId === "string") draft.waybillId = sourceRecord.waybillId;',
    '        if (typeof sourceRecord.batchId === "string") draft.batchId = sourceRecord.batchId;',
    '        try {',
    '          createEntity(orch.targetEntity as EntityId, draft);',
    '        } catch {',
    '          // ignore duplicate/dedupe collision during orchestration',
    '        }',
    '      }',
    '    }',
    '  }',
    '',
    '  function transitionEntity(',
    '    entity: EntityId,',
    '    id: string,',
    '    action: TransitionAction | string,',
    '    role: RoleId | string,',
    '    payload?: Record<string, unknown>',
    '  ): { ok: true; revision: number; nextState: string; record: Record<string, unknown> } | { ok: false; reason: string } {',
    '    lastError = null;',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const idx = rows.findIndex((row) => String(row.id) === id);',
    '    if (idx < 0) {',
    '      lastError = `Entity not found: ${entity}:${id}`;',
    '      return { ok: false, reason: lastError };',
    '    }',
    '    const current = rows[idx];',
    '    const fromState = String(current.status || "");',
    '    const guardContext = payload ? { ...current, ...payload } : current;',
    '    const result = applyTransition(entity, fromState, action, role, guardContext);',
    '    if (!result.ok) {',
    '      lastError = result.reason;',
    '      return result;',
    '    }',
    '    const nextRecord: Record<string, unknown> = { ...current, ...(payload || {}), status: result.nextState };',
    '    if (typeof current.revision === "number") {',
    '      nextRecord.revision = current.revision + 1;',
    '    }',
    '    rows[idx] = nextRecord;',
    '    runOrchestrations(String(entity), String(action), result.nextState, nextRecord);',
    '    state.revision += 1;',
    '    commit();',
    '    return {',
    '      ok: true,',
    '      revision: state.revision,',
    '      nextState: result.nextState,',
    '      record: JSON.parse(JSON.stringify(nextRecord)) as Record<string, unknown>',
    '    };',
    '  }',
    '',
    '  function resetData(): StoreSnapshot {',
    '    lastError = null;',
    '    if (shouldPersist) {',
    '      clearPersistedStore(storageKey);',
    '    }',
    '    state = {',
    '      revision: 1,',
    '      entities: createInitialSeed()',
    '    };',
    '    return getState();',
    '  }',
    '',
    '  return {',
    '    storageKey,',
    '    getLastError,',
    '    getState,',
    '    listEntities,',
    '    createEntity,',
    '    updateEntity,',
    '    transitionEntity,',
    '    resetData',
    '  };',
    '}',
    ''
  ];
  return lines.join('\n');
}


const VERBOSE_ENTITY_SUFFIX_RE = /(审批箱|评估单|申请单|通知单|汇总快照|登记单|质检单|批次单|配送单|反馈单|计划单|合同单|入库单|出库单|退货单|发票单|付款单|领用单|退料单|调拨单|盘点单|报损单|定损单|核赔单|采购单|工作单|预警单|整改单|评审单|异常单|督办单|工单|记录|档案|台账|主档|目录|配置|快照|食谱|字典|模板|画像|单|表)$/;

function buildCreateButtonLabel(rawLabel) {
  const original = String(rawLabel || '').trim().replace(/\s+/g, '');
  if (!original) {
    return '新增';
  }
  const suffixStripped = original.replace(VERBOSE_ENTITY_SUFFIX_RE, '') || original;
  let clean = suffixStripped;
  clean = clean.replace(/^(个性化|每日|食材|产妇|入住|超点|超额|实时|来料|采购|库存|月子|产后|48h|6餐|BOM|SOP)+/, (match) => {
    return clean.length - match.length >= 2 ? '' : match;
  });
  clean = clean.replace(/食安|防错|进食|动线|聚合|运营|规则|调整|密封/, (match) => {
    return clean.length - match.length >= 2 ? '' : match;
  });
  if (clean.length < 2) {
    clean = suffixStripped;
  }
  if (clean.length > 6) {
    clean = clean.slice(0, 6);
  }
  const result = clean ? `新增${clean}` : '新增';
  return result.length > 8 ? result.slice(0, 8) : result;
}

function generatePcRoutesTs(blueprint, archData) {
  const capIndex = archData && archData.capabilityIndex && typeof archData.capabilityIndex === 'object'
    ? archData.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const routes = bindings.map((binding) => {
    const cap = String(binding.templateCapability || '').trim();
    const resolved = capIndex[cap] || {};
    const title = String(binding.moduleName || binding.title || '').trim();
    return {
      id: String(binding.moduleId || binding.id || '').trim(),
      route: String(binding.route || '').trim(),
      title,
      createButtonLabel: buildCreateButtonLabel(title),
      templateCapability: cap,
      archetypeId: String(resolved.archetypeId || cap).trim(),
      roles: Array.isArray(binding.roles) ? binding.roles : [],
      entities: Array.isArray(binding.entities) ? binding.entities : [],
      extensionSlot: typeof binding.extensionSlot === 'string' ? binding.extensionSlot : 'none'
    };
  });

  const lines = [
    'export interface PcRouteEntry {',
    '  id: string;',
    '  route: string;',
    '  title: string;',
    '  createButtonLabel: string;',
    '  templateCapability: string;',
    '  archetypeId: string;',
    '  roles: string[];',
    '  entities: string[];',
    '  extensionSlot: string;',
    '}',
    '',
    `export const PC_ROUTES: PcRouteEntry[] = ${JSON.stringify(routes, null, 2)};`,
    ''
  ];
  return lines.join('\n');
}

function generateH5RoutesTs(blueprint, mobileData) {
  const v3Arch = mobileData && mobileData.v3Architecture && typeof mobileData.v3Architecture === 'object'
    ? mobileData.v3Architecture
    : {};
  const capIndex = v3Arch.capabilityIndex && typeof v3Arch.capabilityIndex === 'object'
    ? v3Arch.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : [];
  const routes = bindings.map((binding) => {
    const cap = String(binding.templateCapability || '').trim();
    const resolved = capIndex[cap] || {};
    return {
      id: String(binding.moduleId || binding.id || '').trim(),
      route: String(binding.route || '').trim(),
      title: String(binding.moduleName || binding.title || binding.scenario || '').trim(),
      templateCapability: cap,
      templateId: String(resolved.templateId || '').trim(),
      catalogPageId: String(resolved.catalogPageId || '').trim(),
      componentFile: String(resolved.componentFile || '').trim(),
      domainId: String(resolved.domainId || '').trim(),
      roles: Array.isArray(binding.roles) ? binding.roles : [],
      entities: Array.isArray(binding.entities) ? binding.entities : [],
      extensionSlot: typeof binding.extensionSlot === 'string' ? binding.extensionSlot : 'none'
    };
  });

  const lines = [
    'export interface H5RouteEntry {',
    '  id: string;',
    '  route: string;',
    '  title: string;',
    '  templateCapability: string;',
    '  templateId: string;',
    '  catalogPageId: string;',
    '  componentFile: string;',
    '  domainId: string;',
    '  roles: string[];',
    '  entities: string[];',
    '  extensionSlot: string;',
    '}',
    '',
    `export const H5_ROUTES: H5RouteEntry[] = ${JSON.stringify(routes, null, 2)};`,
    ''
  ];
  return lines.join('\n');
}

function normalizeBottomTabs(blueprint) {
  const tabs = Array.isArray(blueprint.mobileBottomTabs) ? blueprint.mobileBottomTabs : [];
  return tabs.map((tab) => ({
    id: String(tab && tab.id ? tab.id : '').trim(),
    label: String(tab && tab.label ? tab.label : '').trim(),
    route: String(tab && tab.route ? tab.route : '').trim()
  }));
}

function deriveShortTileLabel(label, explicitShortLabel) {
  const explicit = String(explicitShortLabel || '').trim();
  if (explicit) {
    return explicit;
  }
  const base = String(label || '').trim();
  if (!base || !hasCjk(base)) {
    return base;
  }
  const stripped = base
    .replace(/(?:名录|申请单|签证单|排课表|管理|台账|列表|记录|明细|清单|信息|报表|汇总|中心|申请|单据|方案|审批|流程|配置|设置|档案)$/, '')
    .trim();
  if (stripped.length >= 2 && stripped.length <= 6) {
    return stripped;
  }
  return base;
}

function resolveConciseTileLabel(tile, entityMap, pcBindings) {
  const candidates = [tile && tile.label, tile && tile.title, tile && tile.name];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0 && hasCjk(cand)) {
      return cand.trim();
    }
  }
  const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
  if (targetEntity) {
    const entity = entityMap.get(targetEntity);
    const resolved = getEntityLabel(entity || targetEntity, pcBindings);
    if (hasCjk(resolved)) {
      const stripped = resolved.replace(VERBOSE_ENTITY_SUFFIX_RE, '').trim() || resolved;
      return stripped.length > 6 ? stripped.replace(/^(?:集团|企业|多业态|专项|核心|智能)/, '').trim() || stripped : stripped;
    }
  }
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0) {
      return cand.trim();
    }
  }
  return targetEntity;
}

function resolveTileCategory(tile, group, dutyType, label) {
  const explicit = String((tile && tile.category) || '').trim();
  if (explicit === '基础档案' || explicit === '业务流转' || explicit === '审批协同' || explicit === '质检安全') {
    return explicit;
  }
  const text = `${group} ${dutyType} ${label}`;
  if (dutyType === 'approve' || /审批|审核|核赔|复核|协同/.test(text)) {
    return '审批协同';
  }
  if (/质检|验收|留样|食安|安全|质量|检查|定损|报损|巡检|防错/.test(text)) {
    return '质检安全';
  }
  if (/建档|档案|问卷|主档|字典|模板|方案|配置|画像|查询/.test(text)) {
    return '基础档案';
  }
  return '业务流转';
}

function normalizeWorkbenchTiles(blueprint) {
  const tiles = Array.isArray(blueprint.mobileWorkbenchTiles) ? blueprint.mobileWorkbenchTiles : [];
  const entityMap = new Map();
  for (const ent of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    const entId = getEntityId(ent);
    if (entId) {
      entityMap.set(entId, ent);
    }
  }
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  return tiles.map((tile) => {
    const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
    const label = resolveConciseTileLabel(tile, entityMap, pcBindings);
    const group = String(tile && tile.group ? tile.group : '').trim();
    const dutyType = String((tile && (tile.dutyType || tile.actionType)) || '').trim();
    return {
      tileId: String((tile && (tile.tileId || tile.id)) || '').trim(),
      label,
      shortLabel: deriveShortTileLabel(label, tile && tile.shortLabel),
      group,
      category: resolveTileCategory(tile, group, dutyType, label),
      dutyType,
      targetRoute: String((tile && (tile.targetRoute || tile.route)) || '').trim(),
      targetEntity,
      roles: Array.isArray(tile && tile.roles) ? tile.roles.map((r) => String(r).trim()).filter(Boolean) : []
    };
  });
}

function generateMobileWorkbenchTilesTs(blueprint) {
  const bottomTabs = normalizeBottomTabs(blueprint);
  const workbenchTiles = normalizeWorkbenchTiles(blueprint);
  const lines = [
    'export interface MobileBottomTabEntry {',
    '  id: string;',
    '  label: string;',
    '  route: string;',
    '}',
    '',
    'export interface MobileWorkbenchTileEntry {',
    '  tileId: string;',
    '  label: string;',
    '  shortLabel?: string;',
    '  group: string;',
    '  category: string;',
    '  dutyType: string;',
    '  targetRoute: string;',
    '  targetEntity: string;',
    '  roles: string[];',
    '}',
    '',
    `export const MOBILE_BOTTOM_TABS: MobileBottomTabEntry[] = ${JSON.stringify(bottomTabs, null, 2)};`,
    '',
    `export const MOBILE_WORKBENCH_TILES: MobileWorkbenchTileEntry[] = ${JSON.stringify(workbenchTiles, null, 2)};`,
    '',
    'export function getWorkbenchTilesForRole(roleId: string): MobileWorkbenchTileEntry[] {',
    '  return MOBILE_WORKBENCH_TILES.filter((tile) => tile.roles.includes(roleId));',
    '}',
    ''
  ];
  return lines.join('\n');
}

function generateAcceptanceSpecMjs(blueprint) {
  const exceptionHintRe = /exception|reject|forbid|block|denied|rollback|overflow|negative|禁止|拦截|拒绝|阻断|失败|回滚|不足|异常|超过|隔离|必须|防负/i;
  const scenarios = (Array.isArray(blueprint.acceptanceScenarios) ? blueprint.acceptanceScenarios : []).map((sc) => {
    const title = String(sc.title || sc.summary || '').trim();
    const expectedText = String(sc.expected || sc.expectedState || '').trim();
    const explicitKind = typeof sc.kind === 'string' ? sc.kind.trim() : '';
    const inferredKind = exceptionHintRe.test(`${title} ${expectedText}`) ? 'exception' : 'normal';
    return {
      id: String(sc.id || '').trim(),
      kind: explicitKind || inferredKind,
      title,
      roles: Array.isArray(sc.roles) ? sc.roles : [],
      surfaces: Array.isArray(sc.surfaces) ? sc.surfaces : [],
      steps: Array.isArray(sc.steps) ? sc.steps : [],
      expectedState: String(sc.expectedState || '').trim()
    };
  });

  const machines = normalizeStateMachines(blueprint);
  const allRoles = (blueprint.domain && Array.isArray(blueprint.domain.roles) ? blueprint.domain.roles : [])
    .map(getRoleId)
    .filter(Boolean);
  const seed = generateSeedData(blueprint);

  const lines = [
    `import assert from 'node:assert/strict';`,
    '',
    `export const ACCEPTANCE_SCENARIOS = ${JSON.stringify(scenarios, null, 2)};`,
    '',
    `export const STATE_MACHINE_METADATA = ${JSON.stringify(machines, null, 2)};`,
    '',
    `const KNOWN_ROLES_LIST = ${JSON.stringify(allRoles)};`,
    '',
    `const INITIAL_SEED = ${JSON.stringify(seed, null, 2)};`,
    '',
    'function cloneValue(value) {',
    '  return JSON.parse(JSON.stringify(value));',
    '}',
    '',
    'export function findStateMachine(entity) {',
    '  return STATE_MACHINE_METADATA.find((sm) => sm.entity === entity);',
    '}',
    '',
    'export function applyTransition(entity, currentState, action, role) {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return { ok: false, reason: "UNKNOWN_ENTITY", state: currentState };',
    '  }',
    '  const actionMatches = sm.transitions.filter((tr) => tr.from === currentState && tr.action === action);',
    '  if (actionMatches.length === 0) {',
    '    return { ok: false, reason: "INVALID_TRANSITION", state: currentState };',
    '  }',
    '  const allowed = actionMatches.find((tr) => tr.allowedRoles.includes(role));',
    '  if (!allowed) {',
    '    return { ok: false, reason: "ROLE_FORBIDDEN", state: currentState };',
    '  }',
    '  return { ok: true, nextState: allowed.to, state: allowed.to, transition: allowed };',
    '}',
    '',
    'export function createInMemoryStore(initial) {',
    '  let state = {',
    '    revision: 1,',
    '    entities: initial ? cloneValue(initial) : cloneValue(INITIAL_SEED)',
    '  };',
    '  function getState() {',
    '    return cloneValue(state);',
    '  }',
    '  function listEntities(entity) {',
    '    return cloneValue(state.entities[entity] || []);',
    '  }',
    '  function createEntity(entity, record) {',
    '    if (!Array.isArray(state.entities[entity])) {',
    '      state.entities[entity] = [];',
    '    }',
    '    const nextRecord = cloneValue(record);',
    '    state.entities[entity].push(nextRecord);',
    '    state.revision += 1;',
    '    return cloneValue(nextRecord);',
    '  }',
    '  function transitionEntity(entity, id, action, role) {',
    '    const rows = Array.isArray(state.entities[entity]) ? state.entities[entity] : [];',
    '    const idx = rows.findIndex((row) => String(row.id) === String(id));',
    '    if (idx < 0) {',
    '      return { ok: false, reason: "ENTITY_NOT_FOUND", state: null };',
    '    }',
    '    const current = rows[idx];',
    '    const fromState = String(current.status || "");',
    '    const result = applyTransition(entity, fromState, action, role);',
    '    if (!result.ok) {',
    '      return result;',
    '    }',
    '    const nextRecord = { ...current, status: result.nextState };',
    '    if (typeof current.revision === "number") {',
    '      nextRecord.revision = current.revision + 1;',
    '    }',
    '    rows[idx] = nextRecord;',
    '    state.revision += 1;',
    '    return { ok: true, revision: state.revision, nextState: result.nextState, record: cloneValue(nextRecord) };',
    '  }',
    '  function resetData() {',
    '    state = {',
    '      revision: 1,',
    '      entities: cloneValue(INITIAL_SEED)',
    '    };',
    '    return getState();',
    '  }',
    '  return { getState, listEntities, createEntity, transitionEntity, resetData };',
    '}',
    '',
    'export function runAcceptanceChecks() {',
    '  const knownRoles = new Set(KNOWN_ROLES_LIST);',
    '  const normalScenarios = ACCEPTANCE_SCENARIOS.filter((s) => s.kind === "normal");',
    '  const exceptionScenarios = ACCEPTANCE_SCENARIOS.filter((s) => s.kind === "exception");',
    '  assert.ok(ACCEPTANCE_SCENARIOS.length > 0, "acceptanceScenarios must not be empty");',
    '  assert.ok(normalScenarios.length > 0, "must include at least one normal acceptance scenario");',
    '  assert.ok(exceptionScenarios.length > 0, "must include at least one exception acceptance scenario");',
    '  for (const scenario of ACCEPTANCE_SCENARIOS) {',
    '    assert.ok(scenario.id.length > 0, "scenario id required");',
    '    for (const role of scenario.roles) {',
    '      assert.ok(knownRoles.has(role), `unknown role ${role} in ${scenario.id}`);',
    '    }',
    '  }',
    '  let runtimeTransitionsTested = 0;',
    '  let negativeRoleAssertions = 0;',
    '  let negativeTransitionAssertions = 0;',
    '  for (const sm of STATE_MACHINE_METADATA) {',
    '    const stateIds = new Set(sm.states.map((st) => st.id));',
    '    assert.ok(stateIds.has(sm.initialState), `missing initialState ${sm.initialState} in ${sm.entity}`);',
    '    const outgoingActionsByState = new Map();',
    '    const allowedByStateAction = new Map();',
    '    for (const tr of sm.transitions) {',
    '      assert.ok(stateIds.has(tr.from), `missing from state ${tr.from} in ${sm.entity}`);',
    '      assert.ok(stateIds.has(tr.to), `missing to state ${tr.to} in ${sm.entity}`);',
    '      for (const role of tr.allowedRoles) {',
    '        assert.ok(knownRoles.has(role), `unknown transition role ${role} in ${sm.entity}`);',
    '      }',
    '      if (!outgoingActionsByState.has(tr.from)) {',
    '        outgoingActionsByState.set(tr.from, new Set());',
    '      }',
    '      outgoingActionsByState.get(tr.from).add(tr.action);',
    '      const key = `${tr.from}::${tr.action}`;',
    '      if (!allowedByStateAction.has(key)) {',
    '        allowedByStateAction.set(key, new Set());',
    '      }',
    '      for (const role of tr.allowedRoles) {',
    '        allowedByStateAction.get(key).add(role);',
    '      }',
    '    }',
    '    for (const tr of sm.transitions) {',
    '      if (tr.allowedRoles.length > 0) {',
    '        const posResult = applyTransition(sm.entity, tr.from, tr.action, tr.allowedRoles[0]);',
    '        assert.strictEqual(posResult.ok, true, `expected transition ok for ${sm.entity} ${tr.from} --(${tr.action})--> ${tr.to}`);',
    '        assert.strictEqual(posResult.nextState, tr.to, `unexpected nextState for ${sm.entity} ${tr.from} --(${tr.action})-->`);',
    '        runtimeTransitionsTested += 1;',
    '      }',
    '      const unionAllowed = allowedByStateAction.get(`${tr.from}::${tr.action}`) || new Set();',
    '      const disallowedRole = KNOWN_ROLES_LIST.find((r) => !unionAllowed.has(r));',
    '      if (disallowedRole) {',
    '        const negRoleResult = applyTransition(sm.entity, tr.from, tr.action, disallowedRole);',
    '        assert.strictEqual(negRoleResult.ok, false, `expected role forbidden for ${sm.entity} ${tr.from} --(${tr.action})--> by ${disallowedRole}`);',
    '        assert.strictEqual(negRoleResult.reason, "ROLE_FORBIDDEN", `expected ROLE_FORBIDDEN reason for ${sm.entity} ${tr.from} --(${tr.action})-->`);',
    '        assert.strictEqual(negRoleResult.state, tr.from, `state must remain ${tr.from} when role forbidden`);',
    '        negativeRoleAssertions += 1;',
    '      }',
    '    }',
    '    const allActions = Array.from(new Set(sm.transitions.map((tr) => tr.action)));',
    '    const probeRole = KNOWN_ROLES_LIST[0] || "__unknown_role__";',
    '    for (const st of sm.states) {',
    '      const invalidResult = applyTransition(sm.entity, st.id, "__invalid_action__", probeRole);',
    '      assert.strictEqual(invalidResult.ok, false, `expected invalid transition for ${sm.entity} ${st.id}`);',
    '      assert.strictEqual(invalidResult.reason, "INVALID_TRANSITION", `expected INVALID_TRANSITION reason for ${sm.entity} ${st.id}`);',
    '      assert.strictEqual(invalidResult.state, st.id, `state must remain ${st.id} on invalid transition`);',
    '      negativeTransitionAssertions += 1;',
    '      const outgoing = outgoingActionsByState.get(st.id) || new Set();',
    '      if (st.category === "terminal" || outgoing.size === 0) {',
    '        const badAction = allActions.find((a) => !outgoing.has(a)) || "__terminal_action__";',
    '        const termResult = applyTransition(sm.entity, st.id, badAction, probeRole);',
    '        assert.strictEqual(termResult.ok, false, `expected terminal transition failure for ${sm.entity} ${st.id} --(${badAction})-->`);',
    '        assert.strictEqual(termResult.state, st.id, `terminal state must remain ${st.id}`);',
    '        negativeTransitionAssertions += 1;',
    '      }',
    '    }',
    '    const storeTr = sm.transitions.find((tr) => tr.from === sm.initialState && tr.allowedRoles.length > 0) || sm.transitions.find((tr) => tr.allowedRoles.length > 0);',
    '    if (storeTr) {',
    '      const store = createInMemoryStore();',
    '      const beforeState = store.getState();',
    '      const tempId = "__acceptance_tmp__";',
    '      store.createEntity(sm.entity, { id: tempId, status: storeTr.from, revision: 1 });',
    '      assert.strictEqual(store.getState().revision, beforeState.revision + 1, "createEntity must increment store revision");',
    '      const moved = store.transitionEntity(sm.entity, tempId, storeTr.action, storeTr.allowedRoles[0]);',
    '      assert.strictEqual(moved.ok, true, "store.transitionEntity must succeed for valid transition");',
    '      assert.strictEqual(moved.nextState, storeTr.to, "store.transitionEntity must update state");',
    '      assert.strictEqual(moved.record.revision, 2, "store.transitionEntity must increment record revision");',
    '      assert.strictEqual(moved.revision, beforeState.revision + 2, "store.transitionEntity must increment store revision");',
    '      const restored = store.resetData();',
    '      assert.strictEqual(restored.revision, 1, "resetData must restore store revision to 1");',
    '      assert.deepStrictEqual(restored.entities, beforeState.entities, "resetData must restore initial seed entities");',
    '    }',
    '  }',
    '  return {',
    '    ok: true,',
    '    total: ACCEPTANCE_SCENARIOS.length,',
    '    normal: normalScenarios.length,',
    '    exception: exceptionScenarios.length,',
    '    stateMachines: STATE_MACHINE_METADATA.length,',
    '    runtimeTransitionsTested,',
    '    negativeRoleAssertions,',
    '    negativeTransitionAssertions',
    '  };',
    '}',
    '',
    'const summary = runAcceptanceChecks();',
    'console.log(JSON.stringify(summary));',
    ''
  ];

  return lines.join('\n');
}

function generateExtensionStubTs() {
  const lines = [
    'export interface ExtensionSlotRegistry {',
    '  [slotName: string]: unknown;',
    '}',
    '',
    'export const EXTENSION_SLOTS: ExtensionSlotRegistry = {};',
    ''
  ];
  return lines.join('\n');
}

function listFilesRecursive(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, baseDir));
    } else if (entry.isFile()) {
      results.push(toPosix(path.relative(baseDir, full)));
    }
  }
  return results.sort();
}

export function validateEntityDepth(blueprint, label = 'blueprint') {
  const errors = [];
  for (const entity of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    const eid = getEntityId(entity) || 'unknown';
    const fields = Array.isArray(entity.fields) ? entity.fields : [];
    const meaningful = fields.filter((f) => {
      const fid = typeof f === 'string' ? f : (f && (f.name || f.id || f.key));
      return fid && fid !== 'id';
    });
    if (meaningful.length < 5) {
      errors.push(`${label}: clarify required — entity "${eid}" has ${meaningful.length} meaningful field(s) (<5 required)`);
    }
    const shortName = typeof entity.shortName === 'string' ? entity.shortName.trim() : '';
    if (!shortName) {
      errors.push(`${label}: clarify required — entity "${eid}" missing shortName (1..8 chars)`);
    } else if ([...shortName].length > 8) {
      errors.push(`${label}: clarify required — entity "${eid}" shortName "${shortName}" exceeds 8 chars`);
    }
  }
  return errors;
}

export function validateMobileTileParity(blueprint, label = 'blueprint') {
  const errors = [];
  const bindingRoutes = new Set();
  for (const b of Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : []) {
    for (const k of [b.route, b.path, b.moduleId, b.id]) {
      if (k) bindingRoutes.add(String(k).trim());
    }
  }
  for (const tile of Array.isArray(blueprint.mobileWorkbenchTiles) ? blueprint.mobileWorkbenchTiles : []) {
    const target = String(tile && (tile.targetRoute || tile.bindingId || tile.target || tile.route || tile.path) || '').trim();
    if (target && !bindingRoutes.has(target)) {
      errors.push(`${label}: H5 tile "${tile.label || tile.tileId || tile.id}" targets orphaned route "${target}"`);
    }
  }
  return errors;
}

export function compileBlueprintV2({ root, blueprintPath, outDir, checkOnly = false }) {
  const resolvedRoot = path.resolve(root);
  const resolvedBlueprintPath = path.isAbsolute(blueprintPath)
    ? blueprintPath
    : path.resolve(resolvedRoot, blueprintPath);
  const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(resolvedRoot, outDir);

  if (!fs.existsSync(resolvedBlueprintPath)) {
    throw new Error(`Blueprint file not found: ${resolvedBlueprintPath}`);
  }

  const blueprintRaw = fs.readFileSync(resolvedBlueprintPath, 'utf8');
  const blueprint = JSON.parse(blueprintRaw);

  const archPath = path.join(resolvedRoot, 'contracts', 'archetype-registry.json');
  const mobilePath = path.join(resolvedRoot, 'contracts', 'mobile-ui-registry.json');
  const archRaw = fs.readFileSync(archPath, 'utf8');
  const mobileRaw = fs.existsSync(mobilePath) ? fs.readFileSync(mobilePath, 'utf8') : '{}';
  const archData = JSON.parse(archRaw);
  const mobileData = JSON.parse(mobileRaw);

  const registries = loadRegistries(resolvedRoot);
  const violations = validateBlueprint(
    blueprint,
    path.basename(resolvedBlueprintPath),
    registries.archetypeIds,
    registries.capabilityIds,
    {
      mobileCapabilityIndex: registries.mobileCapabilityIndex,
      pcCapabilityIndex: registries.pcCapabilityIndex
    }
  );

  violations.push(...validateEntityDepth(blueprint, path.basename(resolvedBlueprintPath)));
  violations.push(...validateMobileTileParity(blueprint, path.basename(resolvedBlueprintPath)));
  if (violations.length > 0) {
    const err = new Error(`Blueprint validation failed with ${violations.length} violation(s)`);
    err.violations = violations;
    throw err;
  }

  const blueprintSha256 = sha256(blueprintRaw);
  const registrySha256 = {
    mobile: sha256(mobileRaw),
    pc: sha256(archRaw)
  };

  const pcArchetypesDir = path.join(resolvedRoot, 'apps', 'pc-admin', 'src', 'components', 'archetypes');
  const zone0Files = [];
  if (fs.existsSync(pcArchetypesDir)) {
    for (const rel of listFilesRecursive(pcArchetypesDir, resolvedRoot)) {
      const abs = path.join(resolvedRoot, rel);
      const buf = fs.readFileSync(abs);
      zone0Files.push({
        path: rel,
        surface: 'pc',
        sha256: sha256(buf),
        bytes: buf.byteLength
      });
    }
  }
  const h5Masters = Array.isArray(mobileData?.v3Architecture?.masters) ? mobileData.v3Architecture.masters : [];
  const h5CapMap = new Map();
  for (const m of h5Masters) {
    if (m && typeof m.templateCapability === 'string' && typeof m.componentFile === 'string') {
      h5CapMap.set(m.templateCapability.trim(), m.componentFile.trim());
    }
  }
  const seenH5Paths = new Set();
  for (const mb of Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : []) {
    const cap = typeof mb?.templateCapability === 'string' ? mb.templateCapability.trim() : '';
    const compFile = h5CapMap.get(cap);
    if (!compFile) {
      continue;
    }
    const rel = toPosix(path.join('apps', 'h5-mobile', 'src', 'views', compFile));
    if (seenH5Paths.has(rel)) {
      continue;
    }
    const abs = path.join(resolvedRoot, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      seenH5Paths.add(rel);
      const buf = fs.readFileSync(abs);
      zone0Files.push({
        path: rel,
        surface: 'h5',
        sha256: sha256(buf),
        bytes: buf.byteLength
      });
    }
  }
  zone0Files.sort((a, b) => a.path.localeCompare(b.path));

  const entityMap = new Map();
  for (const ent of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    if (ent && ent.id) {
      entityMap.set(ent.id, ent);
    }
  }
  const resolveShellPath = (binding, surface) => {
    const cap = String(binding?.templateCapability || '');
    if (surface === 'h5') {
      const compFile = h5CapMap.get(cap);
      return compFile ? `apps/h5-mobile/src/views/${compFile}` : 'apps/h5-mobile/src/views/V3ViewRouter.tsx';
    }
    const archList = Array.isArray(archData?.archetypes) ? archData.archetypes : [];
    const matched = archList.find((a) => a && (a.templateCapability === cap || a.id === cap));
    if (matched && typeof matched.componentFile === 'string' && matched.componentFile.trim()) {
      return `apps/pc-admin/src/components/archetypes/${matched.componentFile.trim()}`;
    }
    const primary = entityMap.get(binding?.primaryEntity);
    const topo = String(primary?.topology || '');
    if (topo === 'tree') return 'apps/pc-admin/src/components/archetypes/TreeTableShell.tsx';
    if (topo === '1:N' || topo === '1:N:M' || topo === 'batch-aggregation') {
      return 'apps/pc-admin/src/components/archetypes/DomainMasterDetailPage.tsx';
    }
    return 'apps/pc-admin/src/components/archetypes/DomainCrudPage.tsx';
  };
  const pcBindingsList = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const surfaceManifestEntries = [];
  for (const b of pcBindingsList) {
    const entId = b?.primaryEntity || (Array.isArray(b?.entities) ? b.entities[0] : '') || '';
    const ent = entityMap.get(entId) || {};
    const entFields = Array.isArray(ent.fields) ? ent.fields.map((f) => normalizeSurfaceField(f)) : [];
    const entityLabel = getEntityLabel(ent && ent.id ? ent : String(entId), pcBindingsList);
    surfaceManifestEntries.push({
      surface: 'pc',
      route: String(b?.route || ''),
      entityId: String(entId),
      entityLabel,
      createButtonLabel: buildCreateButtonLabel(String(b?.moduleName || b?.title || entityLabel)),
      topology: ent.topology || '1:1',
      temporalMode: ent.temporalMode || 'none',
      fields: entFields,
      subTables: normalizeSurfaceSubTables(ent.subTables),
      attachments: Array.isArray(ent.attachments) ? ent.attachments : [],
      when: ent.when || null,
      lockedShellPath: resolveShellPath(b, 'pc')
    });
  }
  for (const b of Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : []) {
    const entId = b?.primaryEntity || (Array.isArray(b?.entities) ? b.entities[0] : '') || '';
    const ent = entityMap.get(entId) || {};
    const entFields = Array.isArray(ent.fields) ? ent.fields.map((f) => normalizeSurfaceField(f)) : [];
    surfaceManifestEntries.push({
      surface: 'h5',
      route: String(b?.route || b?.targetRoute || ''),
      entityId: String(entId),
      entityLabel: getEntityLabel(ent && ent.id ? ent : String(entId), pcBindingsList),
      topology: ent.topology || '1:1',
      temporalMode: ent.temporalMode || 'none',
      fields: entFields,
      subTables: normalizeSurfaceSubTables(ent.subTables),
      attachments: Array.isArray(ent.attachments) ? ent.attachments : [],
      when: ent.when || null,
      lockedShellPath: resolveShellPath(b, 'h5')
    });
  }
  const surfaceManifestContent = [
    `export const SURFACE_MANIFEST = ${JSON.stringify(surfaceManifestEntries, null, 2)} as const;`,
    '',
    'export type SurfaceManifestEntry = (typeof SURFACE_MANIFEST)[number];',
    ''
  ].join('\n');

  const generatedEntries = [
    { relPath: 'src/generated/types.gen.ts', zone: 'zone1', content: generateTypesTs(blueprint) },
    { relPath: 'src/generated/enums.gen.ts', zone: 'zone1', content: generateEnumsTs(blueprint) },
    { relPath: 'src/generated/mockSeed.gen.ts', zone: 'zone1', content: generateMockSeedTs(blueprint) },
    { relPath: 'src/generated/stateMachine.gen.ts', zone: 'zone1', content: generateStateMachineTs(blueprint) },
    { relPath: 'src/generated/store.gen.ts', zone: 'zone1', content: generateStoreTs(blueprint) },
    { relPath: 'src/generated/pcRoutes.gen.ts', zone: 'zone1', content: generatePcRoutesTs(blueprint, archData) },
    { relPath: 'src/generated/h5Routes.gen.ts', zone: 'zone1', content: generateH5RoutesTs(blueprint, mobileData) },
    { relPath: 'src/generated/mobileWorkbenchTiles.gen.ts', zone: 'zone1', content: generateMobileWorkbenchTilesTs(blueprint) },
    { relPath: 'src/generated/surfaceManifest.gen.ts', zone: 'zone1', content: surfaceManifestContent },
    { relPath: 'src/generated/acceptance.gen.spec.mjs', zone: 'zone1', content: generateAcceptanceSpecMjs(blueprint) },
    { relPath: 'src/generated/permissions.config.gen.json', zone: 'zone2', content: stableJson(blueprint.rolesPermissions || []) },
    { relPath: 'src/generated/state-machines.config.gen.json', zone: 'zone2', content: stableJson(normalizeStateMachines(blueprint)) },
    { relPath: 'src/generated/demo-scripts.config.gen.json', zone: 'zone2', content: stableJson(blueprint.demoScripts || []) }
  ];

  const manifestFiles = generatedEntries
    .map((entry) => ({
      path: entry.relPath,
      sha256: sha256(entry.content),
      bytes: Buffer.byteLength(entry.content, 'utf8'),
      zone: entry.zone
    }))
    .sort((a, b) => a.path.localeCompare(b.path));

  const manifest = {
    generatorVersion: GENERATOR_VERSION,
    blueprintId: String(blueprint.id || ''),
    blueprintSchemaVersion: String(blueprint.schemaVersion || ''),
    blueprintSha256,
    registrySha256,
    zone0Files,
    files: manifestFiles
  };

  const allPlanned = [
    ...generatedEntries,
    {
      relPath: 'src/generated/manifest.gen.json',
      zone: 'zone2',
      content: stableJson(manifest)
    }
  ];

  const expectedGenRelPaths = new Set(allPlanned.map((e) => e.relPath));
  const genDir = path.join(resolvedOutDir, 'src', 'generated');
  const extDir = path.join(resolvedOutDir, 'src', 'extensions');

  const drift = [];
  const writtenFiles = [];
  const unchangedFiles = [];

  if (checkOnly) {
    for (const entry of allPlanned) {
      const fullPath = path.join(resolvedOutDir, entry.relPath);
      if (!fs.existsSync(fullPath)) {
        drift.push({ kind: 'missing', path: entry.relPath, expectedSha256: sha256(entry.content) });
        continue;
      }
      const actualContent = fs.readFileSync(fullPath, 'utf8');
      const actualHash = sha256(actualContent);
      const expectedHash = sha256(entry.content);
      if (actualHash !== expectedHash) {
        drift.push({ kind: 'modified', path: entry.relPath, expectedSha256: expectedHash, actualSha256: actualHash });
      } else {
        unchangedFiles.push(entry.relPath);
      }
    }

    const existingGenFiles = listFilesRecursive(genDir, resolvedOutDir);
    for (const relPath of existingGenFiles) {
      if (!expectedGenRelPaths.has(relPath)) {
        drift.push({ kind: 'orphaned', path: relPath });
      }
    }

    const preservedExtensions = listFilesRecursive(extDir, resolvedOutDir);
    return {
      ok: drift.length === 0,
      generatorVersion: GENERATOR_VERSION,
      blueprintId: manifest.blueprintId,
      blueprintSha256,
      registrySha256,
      outDir: resolvedOutDir,
      checkOnly: true,
      drift,
      writtenFiles,
      unchangedFiles,
      preservedExtensions,
      manifest
    };
  }

  fs.mkdirSync(genDir, { recursive: true });
  for (const entry of allPlanned) {
    const fullPath = path.join(resolvedOutDir, entry.relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    if (fs.existsSync(fullPath)) {
      const existing = fs.readFileSync(fullPath, 'utf8');
      if (sha256(existing) === sha256(entry.content)) {
        unchangedFiles.push(entry.relPath);
        continue;
      }
    }
    fs.writeFileSync(fullPath, entry.content, 'utf8');
    writtenFiles.push(entry.relPath);
  }

  const existingExtensionsBefore = listFilesRecursive(extDir, resolvedOutDir);
  const preservedExtensions = [];
  if (existingExtensionsBefore.length > 0) {
    preservedExtensions.push(...existingExtensionsBefore);
  } else {
    const extIndexPath = path.join(extDir, 'index.ts');
    fs.mkdirSync(extDir, { recursive: true });
    if (!fs.existsSync(extIndexPath)) {
      fs.writeFileSync(extIndexPath, generateExtensionStubTs(), 'utf8');
      writtenFiles.push('src/extensions/index.ts');
    } else {
      preservedExtensions.push('src/extensions/index.ts');
    }
  }

  return {
    ok: true,
    generatorVersion: GENERATOR_VERSION,
    blueprintId: manifest.blueprintId,
    blueprintSha256,
    registrySha256,
    outDir: resolvedOutDir,
    checkOnly: false,
    drift,
    writtenFiles,
    unchangedFiles,
    preservedExtensions,
    manifest
  };
}

function runLegacyV1Summary(root, blueprint) {
  const archRegistry = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'archetype-registry.json'), 'utf8'));
  const dualContract = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'dual-end-contract.json'), 'utf8'));
  const sharedPath = path.join(root, 'blueprints', 'shared-capabilities.json');
  const sharedRegistry = fs.existsSync(sharedPath) ? JSON.parse(fs.readFileSync(sharedPath, 'utf8')) : { capabilities: [] };

  const archetypeIds = new Set(
    (Array.isArray(archRegistry.archetypes) ? archRegistry.archetypes : [])
      .map((item) => item && item.id)
      .filter(Boolean)
  );
  const capabilityIds = new Set(
    (Array.isArray(dualContract.capabilities) ? dualContract.capabilities : [])
      .map((item) => (typeof item === 'string' ? item : item && item.id))
      .filter(Boolean)
  );

  const pcBindings = Array.isArray(blueprint.pcArchetypeBindings) ? blueprint.pcArchetypeBindings : [];
  const pcMatched = pcBindings.filter((b) => archetypeIds.has(b.archetypeId));
  const mobileBindings = Array.isArray(blueprint.mobileCapabilityBindings) ? blueprint.mobileCapabilityBindings : [];
  const mobileMatched = mobileBindings.filter((b) => capabilityIds.has(b.capabilityId));

  const usedCapIds = new Set(mobileMatched.map((b) => b.capabilityId));
  const usedArchIds = new Set(pcMatched.map((b) => b.archetypeId));
  const sharedCaps = Array.isArray(sharedRegistry.capabilities) ? sharedRegistry.capabilities : [];
  const sharedMatched = sharedCaps.filter((sc) => {
    const capHit = (sc.mappedScaffoldCapabilities || []).some((id) => usedCapIds.has(id));
    const archHit = (sc.mappedPcArchetypes || []).some((id) => usedArchIds.has(id));
    return capHit || archHit;
  });

  const pct = (num, den) => (den === 0 ? '0.0%' : `${((num / den) * 100).toFixed(1)}%`);

  return {
    blueprintId: blueprint.id,
    name: blueprint.name,
    version: blueprint.version,
    sourceProject: blueprint.sourceProject,
    entities: (blueprint.entities || []).length,
    relations: (blueprint.relations || []).length,
    commands: (blueprint.commands || []).length,
    stateMachines: (blueprint.stateMachines || []).length,
    businessRules: (blueprint.businessRules || []).length,
    forbiddenTerms: (blueprint.forbiddenTerms || []).length,
    pcArchetypeReuse: {
      matched: pcMatched.length,
      total: pcBindings.length,
      coverage: pct(pcMatched.length, pcBindings.length),
      distinctArchetypesUsed: usedArchIds.size
    },
    mobileCapabilityReuse: {
      matched: mobileMatched.length,
      total: mobileBindings.length,
      coverage: pct(mobileMatched.length, mobileBindings.length),
      distinctCapabilitiesUsed: usedCapIds.size
    },
    sharedCapabilityCoverage: {
      matched: sharedMatched.length,
      total: sharedCaps.length,
      coverage: pct(sharedMatched.length, sharedCaps.length),
      ids: sharedMatched.map((sc) => sc.id)
    },
    acceptanceScenarios: (blueprint.acceptanceScenarios || []).length
  };
}

function parseCliArgs(argv) {
  const args = argv.slice(2);
  let blueprintArg = null;
  let outDir = null;
  let checkOnly = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--check') {
      checkOnly = true;
    } else if (arg === '--out') {
      outDir = args[i + 1] || null;
      i += 1;
    } else if (arg.startsWith('--out=')) {
      outDir = arg.slice('--out='.length);
    } else if (!arg.startsWith('--') && !blueprintArg) {
      blueprintArg = arg;
    }
  }
  return { blueprintArg, outDir, checkOnly };
}

const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const { blueprintArg, outDir, checkOnly } = parseCliArgs(process.argv);
  if (!blueprintArg) {
    console.error('Usage: node scripts/compose-from-blueprint.mjs <path-to-blueprint.json> [--out <dir>] [--check]');
    process.exit(1);
  }

  const root = process.cwd();
  const blueprintPath = path.isAbsolute(blueprintArg) ? blueprintArg : path.resolve(root, blueprintArg);
  if (!fs.existsSync(blueprintPath)) {
    console.error(`Blueprint file not found: ${blueprintPath}`);
    process.exit(1);
  }

  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
  if (blueprint.schemaVersion === '2.0.0' || blueprint.schemaVersion === '2.1.0') {
    if (!outDir) {
      console.error('Usage for Blueprint v2: node scripts/compose-from-blueprint.mjs <blueprint.json> --out <dir> [--check]');
      process.exit(1);
    }
    try {
      const result = compileBlueprintV2({ root, blueprintPath, outDir, checkOnly });
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.ok ? 0 : 1);
    } catch (err) {
      const payload = {
        ok: false,
        error: err && err.message ? err.message : String(err),
        violations: err && Array.isArray(err.violations) ? err.violations : undefined
      };
      console.error(JSON.stringify(payload, null, 2));
      process.exit(1);
    }
  }

  const summary = runLegacyV1Summary(root, blueprint);
  console.log(JSON.stringify(summary, null, 2));
}
