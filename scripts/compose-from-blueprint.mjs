import { buildCreateButtonLabel, generatePcRoutesTs, generateH5RoutesTs, normalizeBottomTabs, normalizeWorkbenchTiles, generateMobileWorkbenchTilesTs } from './compose/routes-and-tiles.mjs';
import { generateAcceptanceSpecMjs, generateExtensionStubTs, normalizeStateMachines } from './compose/acceptance-spec.mjs';
import { collectEntityUniqueFields, collectAppendOnlyEntities, compileRowScopeRules, compileDeclarativeOrchestrations, normalizeStateMachinesWithGuards } from './compose/orchestration-compiler.mjs';
import { compileInvariantRules, emitStoreInvariantLines } from './compose/invariants-compiler.mjs';
import { CHINESE_FIELD_LABELS, FIELD_TOKEN_ZH_MAP, MASTER_STATUS_LABELS, getEntityId, getStateId, hasCjk, resolveStatusEnumLabel, resolveEnumFieldValueLabel, validateStatusEnumChineseLabels, tokenizeAndTranslateFieldKey, resolveFieldLabel } from './lib/compose-field-labels.mjs';
import { deterministicHash, inferFieldTypeFromName, normalizeFieldDef, buildUniqueEntityPrefixMap, shortEntityPrefix, formatBusinessCode, generateSeedData, generateMockSeedTs } from './lib/compose-seed-compiler.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistries, validateBlueprint } from './verify-domain-blueprints.mjs';
import { validateHumanNaming } from './verify-human-naming.mjs';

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

function resolveEntitySubTables(entity) {
  if (!entity || typeof entity !== 'object') {
    return [];
  }
  if (Array.isArray(entity.subTables) && entity.subTables.length > 0) {
    return entity.subTables;
  }
  const li = entity.lineItems;
  if (Array.isArray(li)) {
    return li;
  }
  if (li && typeof li === 'object') {
    return [{ id: li.id || li.entity || li.name || 'line_items', name: li.name || li.entity || '明细行', label: li.label || li.title || '明细行', fields: li.fields || li.columns || [] }];
  }
  return [];
}

function normalizeSurfaceSubTables(subTables, lineItems) {
  const list = Array.isArray(subTables) && subTables.length > 0
    ? subTables
    : (Array.isArray(lineItems)
      ? lineItems
      : (lineItems && typeof lineItems === 'object'
        ? [{ id: lineItems.id || lineItems.entity || lineItems.name || 'line_items', name: lineItems.name || lineItems.entity || '明细行', label: lineItems.label || lineItems.title || '明细行', fields: lineItems.fields || lineItems.columns || [] }]
        : []));
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map((st) => {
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
    const subTables = resolveEntitySubTables(entity);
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
        .map((v) => resolveStatusEnumLabel(v, statusField))
        .filter((entry) => Boolean(entry.id))
        .map(({ id: val, label }) => ({
          id: val,
          label,
          category: val === 'active' ? 'active' : 'normal'
        }));
    }
  }

  const entityLabels = {};
  const entityFieldLabels = {};
  const entityFieldValueLabels = {};
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    entityLabels[entityId] = getEntityLabel(entity, pcBindings);

    const fieldMap = {};
    const fieldValueMap = {};
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    for (const field of fields) {
      const norm = normalizeFieldDef(field);
      const key = norm.name;
      if (key) {
        fieldMap[key] = resolveFieldLabel(field, key);
        if (key !== 'status' && field && typeof field === 'object' && Array.isArray(field.values)) {
          const valMap = {};
          for (const rawVal of field.values) {
            const { id: vid, label: vlabel } = resolveEnumFieldValueLabel(rawVal, field);
            if (vid && vlabel && vlabel !== vid) {
              valMap[vid] = vlabel;
            }
          }
          if (Object.keys(valMap).length > 0) {
            fieldValueMap[key] = valMap;
          }
        }
      }
    }
    const subTables = resolveEntitySubTables(entity);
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
    if (Object.keys(fieldValueMap).length > 0) {
      entityFieldValueLabels[entityId] = fieldValueMap;
    }
  }

  const lines = [
    `export const ROLE_ENUM = ${JSON.stringify(roles, null, 2)} as const;`,
    '',
    `export const STATUS_ENUMS = ${JSON.stringify(statusEnums, null, 2)} as const;`,
    '',
    `export const ENTITY_LABELS = ${JSON.stringify(entityLabels, null, 2)} as const;`,
    '',
    `export const ENTITY_FIELD_LABELS = ${JSON.stringify(entityFieldLabels, null, 2)} as const;`,
    '',
    `export const ENTITY_FIELD_VALUE_LABELS = ${JSON.stringify(entityFieldValueLabels, null, 2)} as const;`,
    ''
  ];

  return lines.join('\n');
}


function generateStateMachineTs(blueprint) {
  const machines = normalizeStateMachinesWithGuards(blueprint);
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

function generateStoreTs(blueprint) {
  const rawKey = String((blueprint && (blueprint.slug || blueprint.id)) || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  const storageKey = `demo_blueprint_store_v1:${rawKey}`;
  const uniqueFieldsMap = collectEntityUniqueFields(blueprint);
  const appendOnlyEntities = collectAppendOnlyEntities(blueprint);
  const compiledRowScopeRules = compileRowScopeRules(blueprint);
  const compiledOrchs = compileDeclarativeOrchestrations(blueprint);
  const compiledInvariants = compileInvariantRules(blueprint);
  const lines = [
    `import { createInitialSeed } from './mockSeed.gen';`,
    `import { applyTransition, findStateMachine } from './stateMachine.gen';`,
    `import type { BlueprintSeedState, EntityId, RoleId, TransitionAction } from './types.gen';`,
    '',
    `export const DEFAULT_STORE_STORAGE_KEY = ${JSON.stringify(storageKey)};`,
    `export const ENTITY_UNIQUE_FIELDS: Record<string, string[]> = ${JSON.stringify(uniqueFieldsMap, null, 2)};`,
    `export const APPEND_ONLY_ENTITIES: string[] = ${JSON.stringify(appendOnlyEntities, null, 2)};`,
    `export interface CompiledRowScopeRule { id: string; role: string; entity: string; scope: string; unrestricted: boolean; filterField: string; }`,
    `export const ROW_SCOPE_RULES: CompiledRowScopeRule[] = ${JSON.stringify(compiledRowScopeRules, null, 2)};`,
    `export interface CompiledOrchestration { id: string; sourceEntity: string; triggerEvent: string; targetEntity: string; kind: 'deduct_field' | 'increase_field' | 'sync_status' | 'create_entity'; mode: string; sourceField: string; targetField: string; targetStatus: string; targetValue: unknown; fkField: string; copyFields?: string[]; extraFields?: Record<string, unknown>; }`,
    `export const COMPILED_ORCHESTRATIONS: CompiledOrchestration[] = ${JSON.stringify(compiledOrchs, null, 2)};`,
    ...emitStoreInvariantLines(compiledInvariants),
    `export interface StoreSnapshot { revision: number; entities: BlueprintSeedState; }`,
    `export interface CreateStoreOptions { storageKey?: string; persist?: boolean; }`,
    `export interface RowScopeContext { role?: RoleId | string; context?: Record<string, unknown>; }`,
    'function isRecordLocked(record: Record<string, unknown>): boolean { return record.isLocked === true || String(record.status || "").toLowerCase() === "locked"; }',
    'function readPersistedSnapshot(storageKey: string): StoreSnapshot | null {',
    '  if (typeof window === "undefined" || !window.localStorage) return null;',
    '  try { const raw = window.localStorage.getItem(storageKey); if (!raw) return null; const parsed = JSON.parse(raw) as StoreSnapshot; return (!parsed || typeof parsed !== "object" || typeof parsed.revision !== "number" || !parsed.entities) ? null : parsed; } catch { return null; }',
    '}',
    'function writePersistedSnapshot(storageKey: string, snapshot: StoreSnapshot): void {',
    '  if (typeof window === "undefined" || !window.localStorage) return;',
    '  try { window.localStorage.setItem(storageKey, JSON.stringify(snapshot)); } catch { return; }',
    '}',
    'export function clearPersistedStore(storageKey: string = DEFAULT_STORE_STORAGE_KEY): void {',
    '  if (typeof window === "undefined" || !window.localStorage) return;',
    '  try { window.localStorage.removeItem(storageKey); } catch { return; }',
    '}',
    'export function matchesRowScope(entity: string, row: Record<string, unknown>, role?: string, context?: Record<string, unknown>): boolean {',
    '  if (!role || ROW_SCOPE_RULES.length === 0) return true;',
    '  const rules = ROW_SCOPE_RULES.filter((r) => (r.role === "*" || r.role === role) && (r.entity === "*" || r.entity === entity));',
    '  if (rules.length === 0) return true;',
    '  return rules.some((rule) => {',
    '    if (rule.unrestricted) return true;',
    '    if (rule.filterField && context && context[rule.filterField] !== undefined) return String(row[rule.filterField]) === String(context[rule.filterField]);',
    '    if (rule.filterField && row[rule.filterField] !== undefined && role) return String(row[rule.filterField]) === role;',
    '    return true;',
    '  });',
    '}',
    'export function filterRowsByScope(entity: string, rows: Record<string, unknown>[], scope?: RowScopeContext): Record<string, unknown>[] {',
    '  if (!scope || !scope.role) return rows;',
    '  return rows.filter((row) => matchesRowScope(entity, row, String(scope.role), scope.context));',
    '}',
    'export function createBlueprintStore(initial?: BlueprintSeedState, options?: CreateStoreOptions) {',
    '  const storageKey = options?.storageKey || DEFAULT_STORE_STORAGE_KEY;',
    '  const shouldPersist = options?.persist !== false;',
    '  const hydrated = (!initial && shouldPersist) ? readPersistedSnapshot(storageKey) : null;',
    '  let lastError: string | null = null;',
    '  let state: StoreSnapshot = hydrated || { revision: 1, entities: initial ? (JSON.parse(JSON.stringify(initial)) as BlueprintSeedState) : createInitialSeed() };',
    '  const channel = (typeof BroadcastChannel !== "undefined" && shouldPersist) ? new BroadcastChannel(storageKey) : null;',
    '  function commit(): void {',
    '    if (shouldPersist) { writePersistedSnapshot(storageKey, state); if (channel) { try { channel.postMessage({ revision: state.revision }); } catch { return; } } }',
    '  }',
    '  function getState(): StoreSnapshot { return JSON.parse(JSON.stringify(state)) as StoreSnapshot; }',
    '  function getLastError(): string | null { return lastError; }',
    '  function listEntities(entity: EntityId, scope?: RowScopeContext): Record<string, unknown>[] {',
    '    const rows = (state.entities[entity] as unknown as Record<string, unknown>[]) || [];',
    '    const scoped = filterRowsByScope(String(entity), rows, scope);',
    '    return JSON.parse(JSON.stringify(scoped)) as Record<string, unknown>[];',
    '  }',
    '  function createEntity(entity: EntityId, record: Record<string, unknown>): Record<string, unknown> {',
    '    lastError = null;',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const nextRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;',
    '    const rawId = typeof nextRecord.id === "string" ? nextRecord.id.trim() : (nextRecord.id != null ? String(nextRecord.id) : "");',
    '    if (!rawId) {',
    '      const prefix = String(entity || "REC").replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase() || "REC";',
    '      let seq = rows.length + 1;',
    '      let candidate = `${prefix}-${Date.now()}-${seq}`;',
    '      while (rows.some((r) => String(r.id) === candidate)) { seq += 1; candidate = `${prefix}-${Date.now()}-${seq}`; }',
    '      nextRecord.id = candidate;',
    '    }',
    '    const uniqueKeys = ENTITY_UNIQUE_FIELDS[entity] || [];',
    '    for (const uKey of uniqueKeys) {',
    '      const val = nextRecord[uKey];',
    '      if (val === undefined || val === null || String(val).trim() === "") continue;',
    '      if (rows.some((r) => r && String(r[uKey]) === String(val))) { lastError = `Duplicate ${entity}.${uKey}: ${String(val)}`; throw new Error(lastError); }',
    '    }',
    '    rows.push(nextRecord);',
    '    state.revision += 1;',
    '    commit();',
    '    return JSON.parse(JSON.stringify(nextRecord)) as Record<string, unknown>;',
    '  }',
    '  function updateEntity(entity: EntityId, id: string, patch: Record<string, unknown>, expectedRevision?: number): Record<string, unknown> | null {',
    '    lastError = null;',
    '    const effectiveExpected = expectedRevision !== undefined ? expectedRevision : (typeof patch.expectedRevision === "number" ? patch.expectedRevision : undefined);',
    '    if (effectiveExpected !== undefined && effectiveExpected !== state.revision) {',
    '      lastError = `Revision conflict on ${entity}:${id}: expected ${effectiveExpected}, current ${state.revision}`;',
    '      throw new Error(lastError);',
    '    }',
    '    if (APPEND_ONLY_ENTITIES.includes(String(entity))) { lastError = `Append-only entity cannot be updated: ${entity}:${id}`; return null; }',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const idx = rows.findIndex((row) => String(row.id) === id);',
    '    if (idx < 0) { lastError = `Entity not found: ${entity}:${id}`; return null; }',
    '    if (isRecordLocked(rows[idx])) { lastError = `Record is locked and cannot be edited: ${entity}:${id}`; return null; }',
    '    if (Object.prototype.hasOwnProperty.call(patch, "status") && findStateMachine(String(entity)) && patch.status !== rows[idx].status) {',
    '      lastError = `Direct status mutation denied: use transitionEntity for ${entity}:${id}`;',
    '      return null;',
    '    }',
    '    const cleanPatch = { ...patch };',
    '    delete cleanPatch.expectedRevision;',
    '    const merged = { ...rows[idx], ...cleanPatch };',
    '    rows[idx] = merged;',
    '    state.revision += 1;',
    '    commit();',
    '    return JSON.parse(JSON.stringify(merged)) as Record<string, unknown>;',
    '  }',
    '  function findTargetRow(targetRows: Record<string, unknown>[], sourceRecord: Record<string, unknown>, fkField: string): Record<string, unknown> | undefined {',
    '    if (fkField && sourceRecord[fkField] !== undefined) { const direct = targetRows.find((r) => String(r.id) === String(sourceRecord[fkField])); if (direct) return direct; }',
    '    const targetIds = new Set(targetRows.map((r) => String(r.id)));',
    '    for (const [k, v] of Object.entries(sourceRecord)) { if (k !== "id" && k.endsWith("Id") && typeof v === "string" && targetIds.has(v)) return targetRows.find((r) => String(r.id) === v); }',
    '    return undefined;',
    '  }',
    '  function runOrchestrations(sourceEntity: string, action: string, nextState: string, sourceRecord: Record<string, unknown>): { ok: true } | { ok: false; reason: string } {',
    '    for (const orch of COMPILED_ORCHESTRATIONS) {',
    '      if (orch.sourceEntity !== sourceEntity) continue;',
    '      if (orch.triggerEvent !== action && orch.triggerEvent !== nextState) continue;',
    '      const targetRows = (state.entities as unknown as Record<string, Record<string, unknown>[]>)[orch.targetEntity];',
    '      if (!Array.isArray(targetRows)) continue;',
    '      if (orch.kind === "deduct_field" || orch.kind === "increase_field") {',
    '        const target = findTargetRow(targetRows, sourceRecord, orch.fkField);',
    '        if (!target) continue;',
    '        const amountKeys = orch.sourceField ? [orch.sourceField] : ["requestedQty", "qty", "requestedAmount", "varianceAmount", "deltaAmount", "amount"];',
    '        const amountKey = amountKeys.find((k) => typeof sourceRecord[k] === "number" && Number.isFinite(sourceRecord[k] as number));',
    '        if (!amountKey) continue;',
    '        const delta = Number(sourceRecord[amountKey]);',
    '        const destKey = orch.targetField || (typeof target.availableQty === "number" ? "availableQty" : (typeof target.remainingBudgetAmount === "number" ? "remainingBudgetAmount" : ""));',
    '        if (!destKey) continue;',
    '        const currentVal = typeof target[destKey] === "number" ? Number(target[destKey]) : 0;',
    '        if (orch.kind === "deduct_field" && currentVal - delta < 0) {',
    '          return { ok: false, reason: `Insufficient ${orch.targetEntity}.${destKey}: ${currentVal} - ${delta} < 0` };',
    '        }',
    '        target[destKey] = orch.kind === "deduct_field" ? currentVal - delta : currentVal + delta;',
    '      } else if (orch.kind === "sync_status") {',
    '        const target = findTargetRow(targetRows, sourceRecord, orch.fkField);',
    '        if (!target) continue;',
    '        if (orch.targetField) target[orch.targetField] = orch.targetValue !== null ? orch.targetValue : true;',
    '        else if (Object.prototype.hasOwnProperty.call(target, "settledFlag") && action === "settle") target.settledFlag = true;',
    '        else target.status = orch.targetStatus || nextState;',
    '      } else if (orch.kind === "create_entity") {',
    '        const draft: Record<string, unknown> = { status: orch.targetStatus || "draft", sourceId: sourceRecord.id, createdAt: new Date().toISOString(), ...(orch.extraFields || {}) };',
    '        if (orch.fkField && sourceRecord[orch.fkField] !== undefined) draft[orch.fkField] = sourceRecord[orch.fkField];',
    '        if (Array.isArray(orch.copyFields)) { for (const cf of orch.copyFields) { if (sourceRecord[cf] !== undefined) draft[cf] = sourceRecord[cf]; } }',
    '        try { createEntity(orch.targetEntity as EntityId, draft); } catch { return { ok: true }; }',
    '      }',
    '    }',
    '    return { ok: true };',
    '  }',
    '  function transitionEntity(entity: EntityId, id: string, action: TransitionAction | string, role: RoleId | string, payload?: Record<string, unknown>, expectedRevision?: number): { ok: true; revision: number; nextState: string; record: Record<string, unknown> } | { ok: false; reason: string } {',
    '    lastError = null;',
    '    const effectiveExpected = expectedRevision !== undefined ? expectedRevision : (payload && typeof payload.expectedRevision === "number" ? payload.expectedRevision : undefined);',
    '    if (effectiveExpected !== undefined && effectiveExpected !== state.revision) {',
    '      lastError = `Revision conflict on ${entity}:${id}: expected ${effectiveExpected}, current ${state.revision}`;',
    '      return { ok: false, reason: lastError };',
    '    }',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const idx = rows.findIndex((row) => String(row.id) === id);',
    '    if (idx < 0) { lastError = `Entity not found: ${entity}:${id}`; return { ok: false, reason: lastError }; }',
    '    const current = rows[idx];',
    '    const fromState = String(current.status || "");',
    '    const guardContext = payload ? { ...current, ...payload } : current;',
    '    for (const rule of INVARIANT_RULES) {',
    '      if (rule.type !== "prerequisite_line_cleared") continue;',
    '      if (String(rule.sourceEntity || "") !== String(entity)) continue;',
    '      const triggers = Array.isArray(rule.triggerActions) ? rule.triggerActions : [];',
    '      if (triggers.length > 0 && !triggers.includes(String(action))) continue;',
    '      const targetLineTypeField = String(rule.targetLineTypeField || "lineType");',
    '      const targetLineTypeValue = String(rule.targetLineTypeValue || "");',
    '      if (targetLineTypeValue && String(guardContext[targetLineTypeField] || "") !== targetLineTypeValue) continue;',
    '      const parentKey = String(guardContext[String(rule.parentFkField || "")] || "");',
    '      const siblingRows = (state.entities as unknown as Record<string, Record<string, unknown>[]>)[String(rule.siblingEntity || "")] || [];',
    '      const siblingParentFk = String(rule.siblingParentFkField || rule.parentFkField || "");',
    '      const siblingLineTypeField = String(rule.siblingLineTypeField || "lineType");',
    '      const prereqVal = String(rule.prerequisiteLineTypeValue || "");',
    '      const remField = String(rule.remainingAmountField || "unpaidAmount");',
    '      const clearedStatus = String(rule.clearedStatus || "settled");',
    '      const blocking = siblingRows.find((r) => String(r[siblingParentFk] || "") === parentKey && String(r[siblingLineTypeField] || "") === prereqVal && Number(r[remField] ?? 0) > 0 && String(r.status || "") !== clearedStatus);',
    '      if (blocking) {',
    '        lastError = `Prerequisite invariant blocked (${String(rule.id || "rule")}): ${prereqVal} still has ${String(blocking[remField])} unpaid`;',
    '        return { ok: false, reason: lastError };',
    '      }',
    '    }',
    '    const result = applyTransition(entity, fromState, action, role, guardContext);',
    '    if (!result.ok) { lastError = result.reason; return result; }',
    '    const cleanPayload = payload ? { ...payload } : {};',
    '    delete cleanPayload.expectedRevision;',
    '    const nextRecord: Record<string, unknown> = { ...current, ...cleanPayload, status: result.nextState };',
    '    if (typeof current.revision === "number") nextRecord.revision = current.revision + 1;',
    '    rows[idx] = nextRecord;',
    '    const orchResult = runOrchestrations(String(entity), String(action), result.nextState, nextRecord);',
    '    if (!orchResult.ok) { rows[idx] = current; lastError = orchResult.reason; return orchResult; }',
    '    state.revision += 1;',
    '    commit();',
    '    return { ok: true, revision: state.revision, nextState: result.nextState, record: JSON.parse(JSON.stringify(nextRecord)) as Record<string, unknown> };',
    '  }',
    '  function resetData(): StoreSnapshot {',
    '    lastError = null;',
    '    if (shouldPersist) clearPersistedStore(storageKey);',
    '    state = { revision: 1, entities: createInitialSeed() };',
    '    return getState();',
    '  }',
    '  return { storageKey, getLastError, getState, listEntities, createEntity, updateEntity, transitionEntity, resetData, matchesRowScope, filterRowsByScope, applyLineLossAllocation, evaluateDeadlineExemption };',
    '}',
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
  const errors = [...validateHumanNaming(blueprint, label), ...validateStatusEnumChineseLabels(blueprint, label)];
  const bpShortName = typeof blueprint.shortName === 'string' ? blueprint.shortName.trim() : '';
  if (!bpShortName) {
    errors.push(`${label}: clarify required — blueprint missing shortName (non-empty, <=6 CJK chars and <=8 total chars)`);
  } else {
    const cjkCount = (bpShortName.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjkCount > 6) {
      errors.push(`${label}: clarify required — blueprint shortName "${blueprint.shortName}" exceeds 6 CJK chars (${cjkCount})`);
    }
    if ([...bpShortName].length > 8) {
      errors.push(`${label}: clarify required — blueprint shortName "${blueprint.shortName}" exceeds 8 chars (${[...bpShortName].length})`);
    }
  }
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
      hasConditionalBranch: ent.hasConditionalBranch === true,
      formArchetype: ent.formArchetype || (ent.hasConditionalBranch === true || String(b?.templateCapability || '') === 'step-wizard' ? 'step-wizard' : undefined),
      subTables: normalizeSurfaceSubTables(ent.subTables, ent.lineItems),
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
      hasConditionalBranch: ent.hasConditionalBranch === true,
      formArchetype: ent.formArchetype || (ent.hasConditionalBranch === true || String(b?.templateCapability || '') === 'step-wizard' ? 'step-wizard' : undefined),
      subTables: normalizeSurfaceSubTables(ent.subTables, ent.lineItems),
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
    { relPath: 'src/generated/state-machines.config.gen.json', zone: 'zone2', content: stableJson(normalizeStateMachinesWithGuards(blueprint)) },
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
