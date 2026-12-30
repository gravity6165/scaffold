import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REQUIRED_BLUEPRINT_KEYS_V1 = [
  'id',
  'name',
  'sourceProject',
  'entities',
  'commands',
  'stateMachines',
  'businessRules',
  'pcArchetypeBindings',
  'mobileCapabilityBindings',
  'acceptanceScenarios'
];

const REQUIRED_BLUEPRINT_KEYS_V2 = [
  'schemaVersion',
  'id',
  'name',
  'domain',
  'entities',
  'stateMachines',
  'rolesPermissions',
  'workflows',
  'pcBindings',
  'mobileBindings',
  'mockRelations',
  'demoScripts',
  'acceptanceScenarios',
  'businessRules',
  'terminology',
  'forbiddenTerms'
];

const SUPPORTED_V2_VERSIONS = new Set(['2.0.0', '2.1.0']);
const VALID_TOPOLOGIES = new Set(['1:1', '1:N', '1:N:M', 'tree', 'effective-dated', 'batch-aggregation']);
const VALID_TEMPORAL_MODES = new Set(['none', 'snapshot', 'effective-dated', 'versioned']);
const WHEN_LOGICAL_OPS = new Set(['all', 'any', 'not']);
const WHEN_COMPARISON_OPS = new Set(['eq', 'neq', 'in', 'nin', 'gt', 'gte', 'lt', 'lte', 'exists']);
const WHEN_ALLOWED_OPS = new Set([...WHEN_LOGICAL_OPS, ...WHEN_COMPARISON_OPS]);

const RAW_TEMPLATE_ID_PATTERN = /\bTPL-\d+\b/i;

export function validateWhenAst(node, nodePath, label, violations) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    violations.push({
      gate: 'B1-WHEN-AST',
      target: label,
      message: `invalid "when" AST node at "${nodePath}": expected plain object`
    });
    return;
  }
  const keys = Object.keys(node);
  if (keys.includes('eval') || keys.includes('expression') || keys.includes('code')) {
    violations.push({
      gate: 'B1-WHEN-AST',
      target: label,
      message: `forbidden dynamic evaluation key in "when" AST at "${nodePath}"`
    });
    return;
  }
  const op = node.op;
  if (typeof op === 'string') {
    if (!WHEN_ALLOWED_OPS.has(op)) {
      violations.push({
        gate: 'B1-WHEN-AST',
        target: label,
        message: `unknown "when" operator "${op}" at "${nodePath}"`
      });
      return;
    }
    if (op === 'all' || op === 'any') {
      const items = node.clauses ?? node.conditions ?? node.args;
      if (!Array.isArray(items) || items.length === 0) {
        violations.push({
          gate: 'B1-WHEN-AST',
          target: label,
          message: `"when" operator "${op}" at "${nodePath}" requires non-empty clauses/conditions array`
        });
        return;
      }
      items.forEach((child, idx) => validateWhenAst(child, `${nodePath}.${op}[${idx}]`, label, violations));
      return;
    }
    if (op === 'not') {
      const child = node.clause ?? node.condition ?? node.arg;
      if (!child || typeof child !== 'object') {
        violations.push({
          gate: 'B1-WHEN-AST',
          target: label,
          message: `"when" operator "not" at "${nodePath}" requires object clause/condition`
        });
        return;
      }
      validateWhenAst(child, `${nodePath}.not`, label, violations);
      return;
    }
    if (typeof node.field !== 'string' || node.field.trim().length === 0) {
      violations.push({
        gate: 'B1-WHEN-AST',
        target: label,
        message: `"when" operator "${op}" at "${nodePath}" requires non-empty string field`
      });
    }
    return;
  }

  for (const key of keys) {
    if (!WHEN_ALLOWED_OPS.has(key)) {
      violations.push({
        gate: 'B1-WHEN-AST',
        target: label,
        message: `unknown "when" operator key "${key}" at "${nodePath}"`
      });
      continue;
    }
    const val = node[key];
    if (key === 'all' || key === 'any') {
      if (!Array.isArray(val) || val.length === 0) {
        violations.push({
          gate: 'B1-WHEN-AST',
          target: label,
          message: `"when" operator "${key}" at "${nodePath}" requires non-empty array`
        });
        continue;
      }
      val.forEach((child, idx) => validateWhenAst(child, `${nodePath}.${key}[${idx}]`, label, violations));
    } else if (key === 'not') {
      validateWhenAst(val, `${nodePath}.not`, label, violations);
    } else {
      if (!val || typeof val !== 'object' || Array.isArray(val) || typeof val.field !== 'string' || val.field.trim().length === 0) {
        violations.push({
          gate: 'B1-WHEN-AST',
          target: label,
          message: `"when" comparison "${key}" at "${nodePath}" requires object with non-empty field`
        });
      }
    }
  }
}

function addIndexKeys(targetSet, source) {
  if (!source) {
    return;
  }
  if (Array.isArray(source)) {
    for (const item of source) {
      if (typeof item === 'string' && item.trim().length > 0) {
        targetSet.add(item.trim());
      } else if (item && typeof item === 'object') {
        const key = item.templateCapability || item.capability || item.id;
        if (typeof key === 'string' && key.trim().length > 0) {
          targetSet.add(key.trim());
        }
      }
    }
    return;
  }
  if (typeof source === 'object') {
    for (const key of Object.keys(source)) {
      if (typeof key === 'string' && key.trim().length > 0) {
        targetSet.add(key.trim());
      }
    }
  }
}

export function loadRegistries(root) {
  const archPath = path.join(root, 'contracts', 'archetype-registry.json');
  const dualPath = path.join(root, 'contracts', 'dual-end-contract.json');
  const mobilePath = path.join(root, 'contracts', 'mobile-ui-registry.json');
  const archData = JSON.parse(fs.readFileSync(archPath, 'utf8'));
  const dualData = JSON.parse(fs.readFileSync(dualPath, 'utf8'));
  const mobileData = fs.existsSync(mobilePath) ? JSON.parse(fs.readFileSync(mobilePath, 'utf8')) : {};

  const archetypes = Array.isArray(archData.archetypes) ? archData.archetypes : [];
  const archetypeIds = new Set(
    archetypes
      .map((item) => item && item.id)
      .filter((id) => typeof id === 'string' && id.length > 0)
  );
  const capabilityIds = new Set(
    (Array.isArray(dualData.capabilities) ? dualData.capabilities : [])
      .map((item) => (typeof item === 'string' ? item : item && item.id))
      .filter((id) => typeof id === 'string' && id.length > 0)
  );

  const mobileCapabilityIndex = new Set();
  const v3Arch = mobileData && mobileData.v3Architecture ? mobileData.v3Architecture : {};
  addIndexKeys(mobileCapabilityIndex, v3Arch.capabilityIndex);
  if (Array.isArray(v3Arch.masters)) {
    for (const master of v3Arch.masters) {
      if (master && typeof master.templateCapability === 'string' && master.templateCapability.trim().length > 0) {
        mobileCapabilityIndex.add(master.templateCapability.trim());
      }
    }
  }

  const pcCapabilityIndex = new Set();
  addIndexKeys(pcCapabilityIndex, archData.capabilityIndex);
  for (const item of archetypes) {
    if (item && typeof item.templateCapability === 'string' && item.templateCapability.trim().length > 0) {
      pcCapabilityIndex.add(item.templateCapability.trim());
    }
    if (item && typeof item.id === 'string' && item.id.trim().length > 0) {
      pcCapabilityIndex.add(item.id.trim());
    }
  }

  return { archetypeIds, capabilityIds, mobileCapabilityIndex, pcCapabilityIndex };
}

function isMissingRequiredValue(val) {
  if (val === undefined || val === null) {
    return true;
  }
  if (typeof val === 'string') {
    return val.trim().length === 0;
  }
  if (Array.isArray(val)) {
    return val.length === 0;
  }
  if (typeof val === 'object') {
    return Object.keys(val).length === 0;
  }
  return false;
}

function scanStrings(node, currentPath, skipTopKeys, visitor) {
  if (typeof node === 'string') {
    visitor(node, currentPath);
    return;
  }
  if (Array.isArray(node)) {
    for (let i = 0; i < node.length; i += 1) {
      scanStrings(node[i], `${currentPath}[${i}]`, null, visitor);
    }
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (skipTopKeys && skipTopKeys.has(key)) {
        continue;
      }
      const nextPath = currentPath ? `${currentPath}.${key}` : key;
      scanStrings(value, nextPath, null, visitor);
    }
  }
}

function collectEntityIds(entities) {
  const ids = new Set();
  if (!Array.isArray(entities)) {
    return ids;
  }
  for (const entity of entities) {
    if (typeof entity === 'string' && entity.trim().length > 0) {
      ids.add(entity.trim());
    } else if (entity && typeof entity === 'object') {
      const id = entity.id || entity.name;
      if (typeof id === 'string' && id.trim().length > 0) {
        ids.add(id.trim());
      }
    }
  }
  return ids;
}

function collectDomainRoles(domain) {
  const roles = new Set();
  const list = domain && Array.isArray(domain.roles) ? domain.roles : [];
  for (const role of list) {
    if (typeof role === 'string' && role.trim().length > 0) {
      roles.add(role.trim());
    } else if (role && typeof role === 'object') {
      const id = role.id || role.role || role.name;
      if (typeof id === 'string' && id.trim().length > 0) {
        roles.add(id.trim());
      }
    }
  }
  return roles;
}

function validateBlueprintV2(blueprint, label, options) {
  const violations = [];
  const mobileCapIndex = options && options.mobileCapabilityIndex instanceof Set
    ? options.mobileCapabilityIndex
    : new Set();
  const pcCapIndex = options && options.pcCapabilityIndex instanceof Set
    ? options.pcCapabilityIndex
    : new Set();

  for (const key of REQUIRED_BLUEPRINT_KEYS_V2) {
    if (isMissingRequiredValue(blueprint[key])) {
      violations.push({ gate: 'B1', target: label, message: `missing or empty required v2 key "${key}"` });
    }
  }

  scanStrings(blueprint, '', null, (value, valuePath) => {
    if (RAW_TEMPLATE_ID_PATTERN.test(value)) {
      violations.push({
        gate: 'B1-DECOUPLE',
        target: label,
        message: `raw template ID leak at "${valuePath}": "${value}"`
      });
    }
  });

  const declaredForbiddenTerms = Array.isArray(blueprint.forbiddenTerms)
    ? Array.from(
        new Set(
          blueprint.forbiddenTerms
            .filter((term) => typeof term === 'string')
            .map((term) => term.trim())
            .filter((term) => term.length > 0)
        )
      )
    : [];

  scanStrings(blueprint, '', new Set(['forbiddenTerms']), (value, valuePath) => {
    const lowerValue = value.toLowerCase();
    for (const declaredTerm of declaredForbiddenTerms) {
      if (declaredTerm.length > 0 && lowerValue.includes(declaredTerm.toLowerCase())) {
        violations.push({
          gate: 'B1-COPY',
          target: label,
          message: `declared forbidden term "${declaredTerm}" at "${valuePath}"`
        });
      }
    }
  });

  if (Array.isArray(blueprint.entities)) {
    blueprint.entities.forEach((entity, eIdx) => {
      if (!entity || typeof entity !== 'object') {
        return;
      }
      const entName = entity.id || entity.name || `entities[${eIdx}]`;
      if (entity.topology !== undefined && !VALID_TOPOLOGIES.has(entity.topology)) {
        violations.push({
          gate: 'B1-V21-SCHEMA',
          target: label,
          message: `entity "${entName}" has invalid topology "${String(entity.topology)}"`
        });
      }
      if (entity.temporalMode !== undefined && !VALID_TEMPORAL_MODES.has(entity.temporalMode)) {
        violations.push({
          gate: 'B1-V21-SCHEMA',
          target: label,
          message: `entity "${entName}" has invalid temporalMode "${String(entity.temporalMode)}"`
        });
      }
      if (entity.subTables !== undefined && !Array.isArray(entity.subTables)) {
        violations.push({
          gate: 'B1-V21-SCHEMA',
          target: label,
          message: `entity "${entName}" subTables must be an array`
        });
      }
      if (entity.attachments !== undefined && !Array.isArray(entity.attachments)) {
        violations.push({
          gate: 'B1-V21-SCHEMA',
          target: label,
          message: `entity "${entName}" attachments must be an array`
        });
      }
      if (entity.when !== undefined) {
        validateWhenAst(entity.when, `entities[${eIdx}].when`, label, violations);
      }
      if (Array.isArray(entity.fields)) {
        entity.fields.forEach((field, fIdx) => {
          if (field && typeof field === 'object' && field.when !== undefined) {
            validateWhenAst(field.when, `entities[${eIdx}].fields[${fIdx}].when`, label, violations);
          }
        });
      }
      if (Array.isArray(entity.subTables)) {
        entity.subTables.forEach((sub, sIdx) => {
          if (sub && typeof sub === 'object' && sub.when !== undefined) {
            validateWhenAst(sub.when, `entities[${eIdx}].subTables[${sIdx}].when`, label, violations);
          }
        });
      }
      if (Array.isArray(entity.attachments)) {
        entity.attachments.forEach((att, aIdx) => {
          if (att && typeof att === 'object' && att.when !== undefined) {
            validateWhenAst(att.when, `entities[${eIdx}].attachments[${aIdx}].when`, label, violations);
          }
        });
      }
    });
  }

  const mobileBindings = Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : [];
  for (const binding of mobileBindings) {
    const cap = binding && binding.templateCapability;
    if (typeof cap !== 'string' || cap.trim().length === 0 || !mobileCapIndex.has(cap.trim())) {
      violations.push({
        gate: 'B1-MOBILE-CAP',
        target: label,
        message: `unresolved mobile templateCapability "${String(cap)}"`
      });
    }
  }

  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  for (const binding of pcBindings) {
    const cap = binding && binding.templateCapability;
    if (typeof cap !== 'string' || cap.trim().length === 0 || !pcCapIndex.has(cap.trim())) {
      violations.push({
        gate: 'B1-PC-CAP',
        target: label,
        message: `unresolved PC templateCapability "${String(cap)}"`
      });
    }
  }

  const entityIds = collectEntityIds(blueprint.entities);
  const seenEntityIds = new Set();
  const duplicateEntityIds = new Set();
  if (Array.isArray(blueprint.entities)) {
    for (const entity of blueprint.entities) {
      let eid = null;
      if (typeof entity === 'string' && entity.trim().length > 0) {
        eid = entity.trim();
      } else if (entity && typeof entity === 'object') {
        const candidate = entity.id || entity.name;
        if (typeof candidate === 'string' && candidate.trim().length > 0) {
          eid = candidate.trim();
        }
      }
      if (eid) {
        if (seenEntityIds.has(eid) && !duplicateEntityIds.has(eid)) {
          duplicateEntityIds.add(eid);
          violations.push({
            gate: 'B1-REF',
            target: label,
            message: `duplicate entity id "${eid}" in entities`
          });
        }
        seenEntityIds.add(eid);
      }
    }
  }
  const domainRoles = collectDomainRoles(blueprint.domain);

  if (Array.isArray(blueprint.rolesPermissions)) {
    for (const entry of blueprint.rolesPermissions) {
      const roleId = entry && (entry.role || entry.roleId || entry.id);
      if (typeof roleId !== 'string' || !domainRoles.has(roleId.trim())) {
        violations.push({
          gate: 'B1',
          target: label,
          message: `rolesPermissions references unknown domain role "${String(roleId)}"`
        });
      }
      const perms = Array.isArray(entry && entry.permissions) ? entry.permissions : [];
      for (const perm of perms) {
        if (perm && typeof perm === 'object' && perm.entity !== undefined && perm.entity !== null) {
          const permEntity = typeof perm.entity === 'string' ? perm.entity.trim() : '';
          if (!permEntity || !entityIds.has(permEntity)) {
            violations.push({
              gate: 'B1-REF',
              target: label,
              message: `rolesPermissions "${String(roleId)}" permissions references unknown entity "${String(perm.entity)}"`
            });
          }
        }
      }
    }
  } else if (blueprint.rolesPermissions && typeof blueprint.rolesPermissions === 'object') {
    for (const roleId of Object.keys(blueprint.rolesPermissions)) {
      if (!domainRoles.has(roleId.trim())) {
        violations.push({
          gate: 'B1',
          target: label,
          message: `rolesPermissions references unknown domain role "${roleId}"`
        });
      }
    }
  }

  const mockRelations = Array.isArray(blueprint.mockRelations) ? blueprint.mockRelations : [];
  for (const rel of mockRelations) {
    const fromEntity = rel && rel.from;
    const toEntity = rel && rel.to;
    if (typeof fromEntity !== 'string' || !entityIds.has(fromEntity.trim())) {
      violations.push({
        gate: 'B1',
        target: label,
        message: `mockRelations references unknown "from" entity "${String(fromEntity)}"`
      });
    }
    if (typeof toEntity !== 'string' || !entityIds.has(toEntity.trim())) {
      violations.push({
        gate: 'B1',
        target: label,
        message: `mockRelations references unknown "to" entity "${String(toEntity)}"`
      });
    }
  }

  const terminalFallbackNames = new Set(['completed', 'cancelled', 'closed', 'converted']);
  const terminalCategories = new Set(['terminal', 'completed', 'rejected', 'cancelled', 'closed', 'archived']);
  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  const stateMachineStatesByEntity = new Map();
  const allTransitions = [];
  for (const sm of stateMachines) {
    const entity = sm && sm.entity;
    const smLabel = typeof entity === 'string' && entity.trim().length > 0 ? entity.trim() : String(entity);
    if (typeof entity !== 'string' || !entityIds.has(entity.trim())) {
      violations.push({
        gate: 'B1',
        target: label,
        message: `stateMachines references unknown entity "${String(entity)}"`
      });
    }

    const rawStates = Array.isArray(sm && sm.states) ? sm.states : [];
    const stateIds = new Set();
    const duplicateStateIds = new Set();
    const stateEntries = [];
    for (const state of rawStates) {
      let id = null;
      let category;
      if (typeof state === 'string' && state.trim().length > 0) {
        id = state.trim();
      } else if (state && typeof state === 'object') {
        const rawId = state.id || state.name;
        if (typeof rawId === 'string' && rawId.trim().length > 0) {
          id = rawId.trim();
          category = typeof state.category === 'string' ? state.category.trim() : undefined;
        }
      }
      if (id) {
        if (stateIds.has(id) && !duplicateStateIds.has(id)) {
          duplicateStateIds.add(id);
          violations.push({
            gate: 'B1-REF',
            target: label,
            message: `stateMachine "${smLabel}" has duplicate state id "${id}"`
          });
        }
        stateIds.add(id);
        stateEntries.push({ id, category });
      }
    }

    if (typeof entity === 'string' && entity.trim().length > 0) {
      stateMachineStatesByEntity.set(entity.trim(), stateIds);
    }

    const initialState = sm && sm.initialState;
    const hasValidInitial = typeof initialState === 'string' && stateIds.has(initialState.trim());
    if (!hasValidInitial) {
      violations.push({
        gate: 'B1-SM',
        target: label,
        message: `stateMachine "${smLabel}" initialState "${String(initialState)}" not found in states`
      });
    }

    const outDegree = new Map();
    const forwardAdj = new Map();
    const reverseAdj = new Map();
    for (const id of stateIds) {
      outDegree.set(id, 0);
      forwardAdj.set(id, []);
      reverseAdj.set(id, []);
    }

    const transitions = Array.isArray(sm && sm.transitions) ? sm.transitions : [];
    for (const tr of transitions) {
      const from = tr && tr.from;
      const to = tr && tr.to;
      const action = tr && tr.action;
      const validFrom = typeof from === 'string' && stateIds.has(from.trim());
      const validTo = typeof to === 'string' && stateIds.has(to.trim());
      if (!validFrom) {
        violations.push({
          gate: 'B1-SM',
          target: label,
          message: `stateMachine "${smLabel}" transition "from" state "${String(from)}" not found in states`
        });
      } else {
        const trimmedFrom = from.trim();
        outDegree.set(trimmedFrom, (outDegree.get(trimmedFrom) || 0) + 1);
      }

      if (!validTo) {
        violations.push({
          gate: 'B1-SM',
          target: label,
          message: `stateMachine "${smLabel}" transition "to" state "${String(to)}" not found in states`
        });
      }

      if (validFrom && validTo) {
        const trimmedFrom = from.trim();
        const trimmedTo = to.trim();
        forwardAdj.get(trimmedFrom).push(trimmedTo);
        reverseAdj.get(trimmedTo).push(trimmedFrom);
        allTransitions.push({
          entity: smLabel,
          from: trimmedFrom,
          to: trimmedTo,
          action: typeof action === 'string' ? action.trim() : ''
        });
      }

      const allowedRoles = Array.isArray(tr && tr.allowedRoles) ? tr.allowedRoles : [];
      if (allowedRoles.length === 0) {
        violations.push({
          gate: 'B1-SM',
          target: label,
          message: `stateMachine "${smLabel}" transition "${String(from)}->${String(to)}" has empty allowedRoles`
        });
      }
      for (const role of allowedRoles) {
        if (typeof role !== 'string' || !domainRoles.has(role.trim())) {
          violations.push({
            gate: 'B1-SM',
            target: label,
            message: `stateMachine "${smLabel}" transition "${String(from)}->${String(to)}" references unknown role "${String(role)}"`
          });
        }
      }
    }

    const terminalStates = new Set();
    const seenStateForDeadEnd = new Set();
    for (const entry of stateEntries) {
      const isTerminal =
        terminalCategories.has(entry.category) ||
        (!entry.category && terminalFallbackNames.has(entry.id));
      if (isTerminal) {
        terminalStates.add(entry.id);
      } else if (!seenStateForDeadEnd.has(entry.id) && (outDegree.get(entry.id) || 0) < 1) {
        seenStateForDeadEnd.add(entry.id);
        violations.push({
          gate: 'B1-SM',
          target: label,
          message: `stateMachine "${smLabel}" non-terminal state "${entry.id}" has no outgoing transitions (outDegree=0)`
        });
      }
    }

    if (hasValidInitial) {
      const reachable = new Set();
      const queue = [initialState.trim()];
      reachable.add(initialState.trim());
      while (queue.length > 0) {
        const current = queue.shift();
        const neighbors = forwardAdj.get(current) || [];
        for (const next of neighbors) {
          if (!reachable.has(next)) {
            reachable.add(next);
            queue.push(next);
          }
        }
      }
      for (const id of stateIds) {
        if (!reachable.has(id)) {
          violations.push({
            gate: 'B1-SM',
            target: label,
            message: `stateMachine "${smLabel}" state "${id}" is unreachable from initialState "${initialState.trim()}"`
          });
        }
      }
    }

    const canReachTerminal = new Set();
    const revQueue = [];
    for (const termId of terminalStates) {
      canReachTerminal.add(termId);
      revQueue.push(termId);
    }
    while (revQueue.length > 0) {
      const current = revQueue.shift();
      const prevs = reverseAdj.get(current) || [];
      for (const prev of prevs) {
        if (!canReachTerminal.has(prev)) {
          canReachTerminal.add(prev);
          revQueue.push(prev);
        }
      }
    }
    for (const id of stateIds) {
      if (!terminalStates.has(id) && !canReachTerminal.has(id)) {
        violations.push({
          gate: 'B1-SM',
          target: label,
          message: `stateMachine "${smLabel}" non-terminal state "${id}" cannot reach any terminal state`
        });
      }
    }
  }

  const workflows = Array.isArray(blueprint.workflows) ? blueprint.workflows : [];
  for (const wf of workflows) {
    const wfId = wf && wf.id ? wf.id : '<unnamed>';
    const actors = Array.isArray(wf && wf.actors) ? wf.actors : [];
    for (const actor of actors) {
      if (typeof actor !== 'string' || !domainRoles.has(actor.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `workflows "${wfId}" actors references unknown domain role "${String(actor)}"`
        });
      }
    }
    const wfEntities = Array.isArray(wf && wf.entities) ? wf.entities : [];
    for (const ent of wfEntities) {
      if (typeof ent !== 'string' || !entityIds.has(ent.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `workflows "${wfId}" entities references unknown entity "${String(ent)}"`
        });
      }
    }
    const hasSource = wf && wf.sourceState !== undefined && wf.sourceState !== null;
    const hasTarget = wf && wf.targetState !== undefined && wf.targetState !== null;
    const hasAction = wf && wf.transitionAction !== undefined && wf.transitionAction !== null;
    if (hasSource || hasTarget || hasAction) {
      const wantFrom = hasSource && typeof wf.sourceState === 'string' ? wf.sourceState.trim() : null;
      const wantTo = hasTarget && typeof wf.targetState === 'string' ? wf.targetState.trim() : null;
      const wantAction = hasAction && typeof wf.transitionAction === 'string' ? wf.transitionAction.trim() : null;
      const matched = allTransitions.some((tr) => {
        if (hasSource && tr.from !== wantFrom) {
          return false;
        }
        if (hasTarget && tr.to !== wantTo) {
          return false;
        }
        if (hasAction && tr.action !== wantAction) {
          return false;
        }
        return true;
      });
      if (!matched) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `workflows "${wfId}" transition (${String(wf.sourceState)}->${String(wf.targetState)} via ${String(wf.transitionAction)}) not found in stateMachines`
        });
      }
    }
  }

  const acceptanceScenarios = Array.isArray(blueprint.acceptanceScenarios) ? blueprint.acceptanceScenarios : [];
  for (const ac of acceptanceScenarios) {
    const acId = ac && ac.id ? ac.id : '<unnamed>';
    const roles = Array.isArray(ac && ac.roles) ? ac.roles : [];
    for (const role of roles) {
      if (typeof role !== 'string' || !domainRoles.has(role.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `acceptanceScenarios "${acId}" roles references unknown domain role "${String(role)}"`
        });
      }
    }
  }

  for (const binding of pcBindings) {
    const modName = (binding && (binding.moduleId || binding.moduleName)) || '<unnamed>';
    const bRoles = Array.isArray(binding && binding.roles) ? binding.roles : [];
    for (const role of bRoles) {
      if (typeof role !== 'string' || !domainRoles.has(role.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `pcBindings "${modName}" roles references unknown domain role "${String(role)}"`
        });
      }
    }
    const bEntities = Array.isArray(binding && binding.entities) ? binding.entities : [];
    for (const ent of bEntities) {
      if (typeof ent !== 'string' || !entityIds.has(ent.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `pcBindings "${modName}" entities references unknown entity "${String(ent)}"`
        });
      }
    }
  }

  for (const binding of mobileBindings) {
    const modName = (binding && (binding.moduleId || binding.moduleName || binding.scenario)) || '<unnamed>';
    const bRoles = Array.isArray(binding && binding.roles) ? binding.roles : [];
    for (const role of bRoles) {
      if (typeof role !== 'string' || !domainRoles.has(role.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `mobileBindings "${modName}" roles references unknown domain role "${String(role)}"`
        });
      }
    }
    const bEntities = Array.isArray(binding && binding.entities) ? binding.entities : [];
    for (const ent of bEntities) {
      if (typeof ent !== 'string' || !entityIds.has(ent.trim())) {
        violations.push({
          gate: 'B1-REF',
          target: label,
          message: `mobileBindings "${modName}" entities references unknown entity "${String(ent)}"`
        });
      }
    }
  }

  const statePresetPattern = /^\s*([A-Za-z0-9_]+)\.(?:status|state|stage)\s*=\s*([A-Za-z0-9_]+)\s*$/;
  const demoScripts = Array.isArray(blueprint.demoScripts) ? blueprint.demoScripts : [];
  for (const script of demoScripts) {
    const scriptId = script && script.id ? script.id : '<unnamed>';
    if (!Array.isArray(script && script.steps) || script.steps.length === 0) {
      violations.push({
        gate: 'B1',
        target: label,
        message: `demoScripts entry "${scriptId}" must have non-empty steps`
      });
    } else {
      for (const step of script.steps) {
        const stepId = step && step.stepId ? step.stepId : '<unnamed>';
        if (step && typeof step === 'object' && typeof step.role === 'string' && !domainRoles.has(step.role.trim())) {
          violations.push({
            gate: 'B1-REF',
            target: label,
            message: `demoScripts "${scriptId}" step "${stepId}" references unknown domain role "${step.role}"`
          });
        }
        if (step && typeof step === 'object' && typeof step.statePreset === 'string') {
          const match = statePresetPattern.exec(step.statePreset);
          if (match) {
            const presetEntity = match[1];
            const presetState = match[2];
            const smStates = stateMachineStatesByEntity.get(presetEntity);
            if (!smStates) {
              violations.push({
                gate: 'B1-REF',
                target: label,
                message: `demoScripts "${scriptId}" step "${stepId}" statePreset references unknown stateMachine entity "${presetEntity}"`
              });
            } else if (!smStates.has(presetState)) {
              violations.push({
                gate: 'B1-REF',
                target: label,
                message: `demoScripts "${scriptId}" step "${stepId}" statePreset references unknown state "${presetState}" for entity "${presetEntity}"`
              });
            }
          }
        }
      }
    }
  }

  return violations;
}

export function validateBlueprint(blueprint, label, archetypeIds, capabilityIds, options = {}) {
  const violations = [];
  if (!blueprint || typeof blueprint !== 'object') {
    violations.push({ gate: 'B1', target: label, message: 'blueprint must be a JSON object' });
    return violations;
  }

  if (SUPPORTED_V2_VERSIONS.has(blueprint.schemaVersion)) {
    return validateBlueprintV2(blueprint, label, options);
  }

  for (const key of REQUIRED_BLUEPRINT_KEYS_V1) {
    const val = blueprint[key];
    const missing = val === undefined || val === null || val === '' || (Array.isArray(val) && val.length === 0);
    if (missing) {
      violations.push({ gate: 'B1', target: label, message: `missing or empty required key "${key}"` });
    }
  }

  const pcBindings = Array.isArray(blueprint.pcArchetypeBindings) ? blueprint.pcArchetypeBindings : [];
  for (const binding of pcBindings) {
    const aid = binding && binding.archetypeId;
    if (!aid || !archetypeIds.has(aid)) {
      violations.push({
        gate: 'B2',
        target: label,
        message: `dangling PC archetypeId "${String(aid)}" for module "${String(binding && binding.moduleName)}"`
      });
    }
  }

  const mobileBindings = Array.isArray(blueprint.mobileCapabilityBindings) ? blueprint.mobileCapabilityBindings : [];
  for (const binding of mobileBindings) {
    const cid = binding && binding.capabilityId;
    if (!cid || !capabilityIds.has(cid)) {
      violations.push({
        gate: 'B3',
        target: label,
        message: `dangling mobile capabilityId "${String(cid)}"`
      });
    }
  }

  return violations;
}

export function validateSharedCapabilities(sharedData, archetypeIds, capabilityIds) {
  const violations = [];
  const entries = Array.isArray(sharedData && sharedData.capabilities) ? sharedData.capabilities : [];
  if (entries.length === 0) {
    violations.push({ gate: 'B4', target: 'shared-capabilities.json', message: 'capabilities array must be non-empty' });
    return violations;
  }

  for (const entry of entries) {
    const id = entry && entry.id ? entry.id : '<unnamed>';
    const projects = Array.isArray(entry && entry.verifiedInProjects)
      ? Array.from(new Set(entry.verifiedInProjects.filter((p) => typeof p === 'string' && p.trim().length > 0)))
      : [];
    if (projects.length < 2) {
      violations.push({
        gate: 'B4',
        target: 'shared-capabilities.json',
        message: `Rule-of-Two violation for "${id}": verifiedInProjects has ${projects.length} distinct project(s), requires >= 2`
      });
    }

    const mappedCaps = Array.isArray(entry && entry.mappedScaffoldCapabilities) ? entry.mappedScaffoldCapabilities : [];
    for (const cid of mappedCaps) {
      if (!capabilityIds.has(cid)) {
        violations.push({
          gate: 'B4',
          target: 'shared-capabilities.json',
          message: `shared capability "${id}" references unknown scaffold capability "${cid}"`
        });
      }
    }

    const mappedArchs = Array.isArray(entry && entry.mappedPcArchetypes) ? entry.mappedPcArchetypes : [];
    for (const aid of mappedArchs) {
      if (!archetypeIds.has(aid)) {
        violations.push({
          gate: 'B4',
          target: 'shared-capabilities.json',
          message: `shared capability "${id}" references unknown PC archetype "${aid}"`
        });
      }
    }
  }

  return violations;
}

const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  if (process.argv.includes('--self-test')) {
    const sampleArch = new Set(['list-crud', 'voucher-verify', 'calendar-month-day']);
    const sampleCap = new Set(['voucher.verify', 'client.service']);
    const sampleV2Opts = {
      mobileCapabilityIndex: new Set(['scan.single', 'approval.action']),
      pcCapabilityIndex: new Set(['list.crud', 'voucher.verify'])
    };

    const goodBlueprint = {
      id: 'sample-ok',
      name: 'Sample Domain',
      sourceProject: 'proj-a',
      entities: [{ id: 'Order' }],
      commands: [{ id: 'order.verify' }],
      stateMachines: [{ entity: 'Order' }],
      businessRules: [{ id: 'R1' }],
      pcArchetypeBindings: [{ moduleName: 'Orders', route: '/orders', archetypeId: 'list-crud' }],
      mobileCapabilityBindings: [{ capabilityId: 'voucher.verify', scenario: 'scan' }],
      acceptanceScenarios: [{ id: 'AC-1' }]
    };

    const missingKeyBlueprint = { ...goodBlueprint };
    delete missingKeyBlueprint.entities;

    const danglingArchBlueprint = {
      ...goodBlueprint,
      pcArchetypeBindings: [{ moduleName: 'Orders', route: '/orders', archetypeId: 'nonexistent-archetype' }]
    };

    const danglingCapBlueprint = {
      ...goodBlueprint,
      mobileCapabilityBindings: [{ capabilityId: 'nonexistent.capability', scenario: 'scan' }]
    };

    const goodV2Blueprint = {
      schemaVersion: '2.0.0',
      id: 'sample-v2-ok',
      name: 'Sample Domain v2',
      domain: { key: 'sample', roles: [{ id: 'admin', label: 'Admin' }, { id: 'operator', label: 'Operator' }] },
      entities: [{ id: 'Order' }, { id: 'Voucher' }],
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'verified', category: 'active' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'draft', to: 'verified', action: 'verify', allowedRoles: ['operator'] },
            { from: 'verified', to: 'completed', action: 'complete', allowedRoles: ['admin'] }
          ]
        }
      ],
      rolesPermissions: [{ role: 'admin', actions: ['read', 'write'] }, { role: 'operator', actions: ['read'] }],
      workflows: [{ id: 'WF-1', name: 'Verify Order', actors: ['operator'], entities: ['Order', 'Voucher'] }],
      pcBindings: [{ moduleName: 'Orders', route: '/orders', templateCapability: 'list.crud', entities: ['Order'] }],
      mobileBindings: [{ scenario: 'scan', templateCapability: 'scan.single', roles: ['operator'] }],
      mockRelations: [{ from: 'Order', to: 'Voucher', type: '1:N' }],
      demoScripts: [{ id: 'DS-1', steps: [{ stepId: 'S-1', role: 'operator', action: 'Open orders' }] }],
      acceptanceScenarios: [{ id: 'AC-1', summary: 'Order verified', roles: ['operator'] }],
      businessRules: [{ id: 'R1', description: 'Unique voucher payload' }],
      terminology: { order: 'Order', voucher: 'Voucher' },
      forbiddenTerms: ['SLA', '核销码', '核销链接', '手工输码']
    };

    const v2TplLeakBlueprint = {
      ...goodV2Blueprint,
      mobileBindings: [{ scenario: 'scan', templateCapability: 'scan.single', note: 'copied from TPL-36' }]
    };

    const v2TplLeakLowerBlueprint = {
      ...goodV2Blueprint,
      mobileBindings: [{ scenario: 'scan', templateCapability: 'scan.single', note: 'copied from tpl-36' }]
    };

    const v2TplLeakThreeDigitBlueprint = {
      ...goodV2Blueprint,
      mobileBindings: [{ scenario: 'scan', templateCapability: 'scan.single', note: 'copied from TPL-100' }]
    };

    const v2UnknownMobileCapBlueprint = {
      ...goodV2Blueprint,
      mobileBindings: [{ scenario: 'scan', templateCapability: 'unknown.mobile.cap' }]
    };

    const v2UnknownPcCapBlueprint = {
      ...goodV2Blueprint,
      pcBindings: [{ moduleName: 'Orders', route: '/orders', templateCapability: 'unknown.pc.cap' }]
    };

    const v2ForbiddenTermBlueprint = {
      ...goodV2Blueprint,
      forbiddenTerms: [...goodV2Blueprint.forbiddenTerms, 'SLA'],
      businessRules: [{ id: 'R1', description: 'Respond within SLA window' }]
    };

    const v2DeclaredForbiddenBlueprint = {
      ...goodV2Blueprint,
      businessRules: [{ id: 'R1', description: '禁止使用手工输码流程' }]
    };

    const v2DeclaredForbiddenCaseBlueprint = {
      ...goodV2Blueprint,
      forbiddenTerms: [...goodV2Blueprint.forbiddenTerms, 'BadWord'],
      businessRules: [{ id: 'R1', description: 'Avoid badword in copy' }]
    };

    const v2MissingKeyAndBrokenRelBlueprint = {
      ...goodV2Blueprint,
      mockRelations: [{ from: 'Order', to: 'MissingEntity', type: '1:N' }]
    };
    delete v2MissingKeyAndBrokenRelBlueprint.workflows;

    const v2SmBadFromToBlueprint = {
      ...goodV2Blueprint,
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'ghost_from', to: 'ghost_to', action: 'bad_jump', allowedRoles: ['admin'] },
            { from: 'draft', to: 'completed', action: 'complete', allowedRoles: ['admin'] }
          ]
        }
      ]
    };

    const v2SmBadRoleBlueprint = {
      ...goodV2Blueprint,
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'draft', to: 'completed', action: 'complete', allowedRoles: ['ghost_role'] }
          ]
        }
      ]
    };

    const v2SmDeadEndBlueprint = {
      ...goodV2Blueprint,
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'stuck_active', category: 'active' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'draft', to: 'stuck_active', action: 'advance', allowedRoles: ['operator'] }
          ]
        }
      ]
    };

    const v2RefBadWorkflowBlueprint = {
      ...goodV2Blueprint,
      workflows: [{ id: 'WF-BAD', name: 'Bad Workflow', actors: ['unknown_actor'], entities: ['UnknownEntity'] }]
    };

    const v2RefBadScenarioRoleBlueprint = {
      ...goodV2Blueprint,
      acceptanceScenarios: [{ id: 'AC-BAD', summary: 'Bad role', roles: ['unknown_scenario_role'] }]
    };

    const v2RefBadDemoStepRoleBlueprint = {
      ...goodV2Blueprint,
      demoScripts: [{ id: 'DS-BAD', steps: [{ stepId: 'S-BAD', role: 'unknown_step_role', action: 'Click' }] }]
    };

    const v2RefBadMobileRoleBlueprint = {
      ...goodV2Blueprint,
      mobileBindings: [{ scenario: 'scan', templateCapability: 'scan.single', roles: ['unknown_mobile_role'] }]
    };

    const v2RefBadPcEntityBlueprint = {
      ...goodV2Blueprint,
      pcBindings: [{ moduleName: 'Orders', route: '/orders', templateCapability: 'list.crud', entities: ['UnknownPcEntity'] }]
    };

    const v2SmUnreachableIslandBlueprint = {
      ...goodV2Blueprint,
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'orphan_island', category: 'active' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'draft', to: 'completed', action: 'complete', allowedRoles: ['admin'] },
            { from: 'orphan_island', to: 'completed', action: 'recover', allowedRoles: ['admin'] }
          ]
        }
      ]
    };

    const v2SmTrapCycleBlueprint = {
      ...goodV2Blueprint,
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'trap_a', category: 'active' },
            { id: 'trap_b', category: 'active' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'draft', to: 'trap_a', action: 'enter_trap', allowedRoles: ['operator'] },
            { from: 'trap_a', to: 'trap_b', action: 'loop_ab', allowedRoles: ['operator'] },
            { from: 'trap_b', to: 'trap_a', action: 'loop_ba', allowedRoles: ['operator'] },
            { from: 'draft', to: 'completed', action: 'complete', allowedRoles: ['admin'] }
          ]
        }
      ]
    };

    const v2SmEmptyAllowedRolesBlueprint = {
      ...goodV2Blueprint,
      stateMachines: [
        {
          entity: 'Order',
          initialState: 'draft',
          states: [
            { id: 'draft', category: 'initial' },
            { id: 'completed', category: 'terminal' }
          ],
          transitions: [
            { from: 'draft', to: 'completed', action: 'complete', allowedRoles: [] }
          ]
        }
      ]
    };

    const v2RefBadWorkflowTransitionBlueprint = {
      ...goodV2Blueprint,
      workflows: [
        {
          id: 'WF-BAD-TR',
          name: 'Bad Transition Workflow',
          actors: ['operator'],
          entities: ['Order'],
          sourceState: 'draft',
          targetState: 'completed',
          transitionAction: 'nonexistent_action'
        }
      ]
    };

    const v2RefBadDemoPresetBlueprint = {
      ...goodV2Blueprint,
      demoScripts: [
        {
          id: 'DS-BAD-PRESET',
          steps: [
            {
              stepId: 'S-BAD-PRESET',
              role: 'operator',
              action: 'Load bad state',
              statePreset: 'Order.status = nonexistent_state'
            }
          ]
        }
      ]
    };

    const v2RefBadRolePermEntityBlueprint = {
      ...goodV2Blueprint,
      rolesPermissions: [
        {
          role: 'admin',
          permissions: [{ entity: 'GhostEntity', actions: ['read'] }]
        }
      ]
    };

    const v2RefDuplicateEntityBlueprint = {
      ...goodV2Blueprint,
      entities: [{ id: 'Order' }, { id: 'Order' }, { id: 'Voucher' }]
    };

    const v2ForbiddenLowerSlaBlueprint = {
      ...goodV2Blueprint,
      forbiddenTerms: [...goodV2Blueprint.forbiddenTerms, 'SLA'],
      businessRules: [{ id: 'R1', description: 'Meet response sla target' }]
    };

    const badShared = {
      capabilities: [
        {
          id: 'single.project',
          verifiedInProjects: ['only-one'],
          mappedScaffoldCapabilities: ['voucher.verify'],
          mappedPcArchetypes: ['voucher-verify']
        }
      ]
    };

    const goodShared = {
      capabilities: [
        {
          id: 'voucher.verify',
          verifiedInProjects: ['proj-a', 'proj-b'],
          mappedScaffoldCapabilities: ['voucher.verify'],
          mappedPcArchetypes: ['voucher-verify']
        }
      ]
    };

    const resGood = validateBlueprint(goodBlueprint, 'good', sampleArch, sampleCap);
    const resMissing = validateBlueprint(missingKeyBlueprint, 'missing', sampleArch, sampleCap);
    const resDanglingArch = validateBlueprint(danglingArchBlueprint, 'dangling-arch', sampleArch, sampleCap);
    const resDanglingCap = validateBlueprint(danglingCapBlueprint, 'dangling-cap', sampleArch, sampleCap);
    const resBadShared = validateSharedCapabilities(badShared, sampleArch, sampleCap);
    const resGoodShared = validateSharedCapabilities(goodShared, sampleArch, sampleCap);

    const resGoodV2 = validateBlueprint(goodV2Blueprint, 'good-v2', sampleArch, sampleCap, sampleV2Opts);
    const resV2TplLeak = validateBlueprint(v2TplLeakBlueprint, 'v2-tpl-leak', sampleArch, sampleCap, sampleV2Opts);
    const resV2TplLeakLower = validateBlueprint(v2TplLeakLowerBlueprint, 'v2-tpl-leak-lower', sampleArch, sampleCap, sampleV2Opts);
    const resV2TplLeakThreeDigit = validateBlueprint(v2TplLeakThreeDigitBlueprint, 'v2-tpl-leak-3digit', sampleArch, sampleCap, sampleV2Opts);
    const resV2BadMobileCap = validateBlueprint(v2UnknownMobileCapBlueprint, 'v2-bad-mobile-cap', sampleArch, sampleCap, sampleV2Opts);
    const resV2BadPcCap = validateBlueprint(v2UnknownPcCapBlueprint, 'v2-bad-pc-cap', sampleArch, sampleCap, sampleV2Opts);
    const resV2Forbidden = validateBlueprint(v2ForbiddenTermBlueprint, 'v2-forbidden', sampleArch, sampleCap, sampleV2Opts);
    const resV2ForbiddenLowerSla = validateBlueprint(v2ForbiddenLowerSlaBlueprint, 'v2-forbidden-lower-sla', sampleArch, sampleCap, sampleV2Opts);
    const resV2DeclaredForbidden = validateBlueprint(v2DeclaredForbiddenBlueprint, 'v2-declared-forbidden', sampleArch, sampleCap, sampleV2Opts);
    const resV2DeclaredForbiddenCase = validateBlueprint(v2DeclaredForbiddenCaseBlueprint, 'v2-declared-forbidden-case', sampleArch, sampleCap, sampleV2Opts);
    const resV2MissingRel = validateBlueprint(v2MissingKeyAndBrokenRelBlueprint, 'v2-missing-rel', sampleArch, sampleCap, sampleV2Opts);

    const resV2SmBadFromTo = validateBlueprint(v2SmBadFromToBlueprint, 'v2-sm-from-to', sampleArch, sampleCap, sampleV2Opts);
    const resV2SmBadRole = validateBlueprint(v2SmBadRoleBlueprint, 'v2-sm-role', sampleArch, sampleCap, sampleV2Opts);
    const resV2SmDeadEnd = validateBlueprint(v2SmDeadEndBlueprint, 'v2-sm-dead-end', sampleArch, sampleCap, sampleV2Opts);
    const v2SmCompletedTerminalBlueprint = JSON.parse(JSON.stringify(goodV2Blueprint));
    v2SmCompletedTerminalBlueprint.stateMachines = [{
      ...v2SmCompletedTerminalBlueprint.stateMachines[0],
      states: v2SmCompletedTerminalBlueprint.stateMachines[0].states.map((st, idx, arr) =>
        idx === arr.length - 1 ? { ...st, category: 'completed' } : st
      )
    }];
    const resV2SmCompletedTerminal = validateBlueprint(v2SmCompletedTerminalBlueprint, 'v2-sm-completed-terminal', sampleArch, sampleCap, sampleV2Opts);
    const resV2SmUnreachable = validateBlueprint(v2SmUnreachableIslandBlueprint, 'v2-sm-unreachable', sampleArch, sampleCap, sampleV2Opts);
    const resV2SmTrapCycle = validateBlueprint(v2SmTrapCycleBlueprint, 'v2-sm-trap-cycle', sampleArch, sampleCap, sampleV2Opts);
    const resV2SmEmptyRoles = validateBlueprint(v2SmEmptyAllowedRolesBlueprint, 'v2-sm-empty-roles', sampleArch, sampleCap, sampleV2Opts);

    const resV2RefBadWorkflow = validateBlueprint(v2RefBadWorkflowBlueprint, 'v2-ref-wf', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadWorkflowTransition = validateBlueprint(v2RefBadWorkflowTransitionBlueprint, 'v2-ref-wf-tr', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadScenarioRole = validateBlueprint(v2RefBadScenarioRoleBlueprint, 'v2-ref-ac', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadDemoStepRole = validateBlueprint(v2RefBadDemoStepRoleBlueprint, 'v2-ref-ds', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadDemoPreset = validateBlueprint(v2RefBadDemoPresetBlueprint, 'v2-ref-ds-preset', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadMobileRole = validateBlueprint(v2RefBadMobileRoleBlueprint, 'v2-ref-mob-role', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadPcEntity = validateBlueprint(v2RefBadPcEntityBlueprint, 'v2-ref-pc-ent', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefBadRolePermEntity = validateBlueprint(v2RefBadRolePermEntityBlueprint, 'v2-ref-rp-ent', sampleArch, sampleCap, sampleV2Opts);
    const resV2RefDupEntity = validateBlueprint(v2RefDuplicateEntityBlueprint, 'v2-ref-dup-ent', sampleArch, sampleCap, sampleV2Opts);

    const ok =
      resGood.length === 0 &&
      resMissing.some((v) => v.gate === 'B1') &&
      resDanglingArch.some((v) => v.gate === 'B2') &&
      resDanglingCap.some((v) => v.gate === 'B3') &&
      resBadShared.some((v) => v.gate === 'B4') &&
      resGoodShared.length === 0 &&
      resGoodV2.length === 0 &&
      resV2TplLeak.some((v) => v.gate === 'B1-DECOUPLE') &&
      resV2TplLeakLower.some((v) => v.gate === 'B1-DECOUPLE' && v.message.includes('tpl-36')) &&
      resV2TplLeakThreeDigit.some((v) => v.gate === 'B1-DECOUPLE' && v.message.includes('TPL-100')) &&
      resV2BadMobileCap.some((v) => v.gate === 'B1-MOBILE-CAP') &&
      resV2BadPcCap.some((v) => v.gate === 'B1-PC-CAP') &&
      resV2Forbidden.some((v) => v.gate === 'B1-COPY') &&
      resV2ForbiddenLowerSla.some((v) => v.gate === 'B1-COPY' && v.message.includes('SLA')) &&
      resV2DeclaredForbidden.some((v) => v.gate === 'B1-COPY' && v.message.includes('手工输码')) &&
      resV2DeclaredForbiddenCase.some((v) => v.gate === 'B1-COPY' && v.message.includes('BadWord')) &&
      resV2MissingRel.some((v) => v.gate === 'B1' && v.message.includes('workflows')) &&
      resV2MissingRel.some((v) => v.gate === 'B1' && v.message.includes('MissingEntity')) &&
      resV2SmBadFromTo.some((v) => v.gate === 'B1-SM' && v.message.includes('ghost_from')) &&
      resV2SmBadFromTo.some((v) => v.gate === 'B1-SM' && v.message.includes('ghost_to')) &&
      resV2SmBadRole.some((v) => v.gate === 'B1-SM' && v.message.includes('ghost_role')) &&
      resV2SmDeadEnd.some((v) => v.gate === 'B1-SM' && v.message.includes('stuck_active') && v.message.includes('outDegree=0')) &&
      !resV2SmCompletedTerminal.some((v) => v.gate === 'B1-SM' && v.message.includes('outDegree=0')) &&
      resV2SmUnreachable.some((v) => v.gate === 'B1-SM' && v.message.includes('orphan_island') && v.message.includes('unreachable')) &&
      resV2SmTrapCycle.some((v) => v.gate === 'B1-SM' && v.message.includes('trap_a') && v.message.includes('cannot reach any terminal state')) &&
      resV2SmTrapCycle.some((v) => v.gate === 'B1-SM' && v.message.includes('trap_b') && v.message.includes('cannot reach any terminal state')) &&
      resV2SmEmptyRoles.some((v) => v.gate === 'B1-SM' && v.message.includes('empty allowedRoles')) &&
      resV2RefBadWorkflow.some((v) => v.gate === 'B1-REF' && v.message.includes('unknown_actor')) &&
      resV2RefBadWorkflow.some((v) => v.gate === 'B1-REF' && v.message.includes('UnknownEntity')) &&
      resV2RefBadWorkflowTransition.some((v) => v.gate === 'B1-REF' && v.message.includes('nonexistent_action')) &&
      resV2RefBadScenarioRole.some((v) => v.gate === 'B1-REF' && v.message.includes('unknown_scenario_role')) &&
      resV2RefBadDemoStepRole.some((v) => v.gate === 'B1-REF' && v.message.includes('unknown_step_role')) &&
      resV2RefBadDemoPreset.some((v) => v.gate === 'B1-REF' && v.message.includes('nonexistent_state')) &&
      resV2RefBadMobileRole.some((v) => v.gate === 'B1-REF' && v.message.includes('unknown_mobile_role')) &&
      resV2RefBadPcEntity.some((v) => v.gate === 'B1-REF' && v.message.includes('UnknownPcEntity')) &&
      resV2RefBadRolePermEntity.some((v) => v.gate === 'B1-REF' && v.message.includes('GhostEntity')) &&
      resV2RefDupEntity.some((v) => v.gate === 'B1-REF' && v.message.includes('duplicate entity id'));

    if (!ok) {
      console.error('SELF-TEST FAILED: verify-domain-blueprints probe mismatch', {
        resGood,
        resMissing,
        resDanglingArch,
        resDanglingCap,
        resBadShared,
        resGoodShared,
        resGoodV2,
        resV2TplLeak,
        resV2TplLeakLower,
        resV2TplLeakThreeDigit,
        resV2BadMobileCap,
        resV2BadPcCap,
        resV2Forbidden,
        resV2ForbiddenLowerSla,
        resV2DeclaredForbidden,
        resV2DeclaredForbiddenCase,
        resV2MissingRel,
        resV2SmBadFromTo,
        resV2SmBadRole,
        resV2SmDeadEnd,
        resV2SmUnreachable,
        resV2SmTrapCycle,
        resV2SmEmptyRoles,
        resV2RefBadWorkflow,
        resV2RefBadWorkflowTransition,
        resV2RefBadScenarioRole,
        resV2RefBadDemoStepRole,
        resV2RefBadDemoPreset,
        resV2RefBadMobileRole,
        resV2RefBadPcEntity,
        resV2RefBadRolePermEntity,
        resV2RefDupEntity
      });
      process.exit(1);
    }
    console.log('SELF-TEST PASSED: verify-domain-blueprints passed v1/v2 positive probes and caught B1/B1-SM/B1-REF/B1-DECOUPLE/B1-MOBILE-CAP/B1-PC-CAP/B1-COPY/B2/B3/B4 negative probes');
    process.exit(0);
  }

  const root = process.cwd();
  const { archetypeIds, capabilityIds, mobileCapabilityIndex, pcCapabilityIndex } = loadRegistries(root);
  const fixturesDir = path.join(root, 'tests', 'fixtures', 'blueprints');
  const blueprintsDir = path.join(root, 'blueprints');

  if (!fs.existsSync(fixturesDir)) {
    console.error('BLUEPRINT VIOLATION [B1] tests/fixtures/blueprints directory not found');
    process.exit(1);
  }

  const blueprintFiles = fs
    .readdirSync(fixturesDir)
    .filter((name) => name.endsWith('.blueprint.json'))
    .sort();

  const violations = [];
  if (blueprintFiles.length === 0) {
    violations.push({ gate: 'B1', target: 'tests/fixtures/blueprints/', message: 'no *.blueprint.json files found' });
  }

  for (const file of blueprintFiles) {
    const fullPath = path.join(fixturesDir, file);
    const data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    violations.push(
      ...validateBlueprint(data, file, archetypeIds, capabilityIds, {
        mobileCapabilityIndex,
        pcCapabilityIndex
      })
    );
  }

  const sharedPath = path.join(blueprintsDir, 'shared-capabilities.json');
  if (!fs.existsSync(sharedPath)) {
    violations.push({ gate: 'B4', target: 'shared-capabilities.json', message: 'file not found' });
  } else {
    const sharedData = JSON.parse(fs.readFileSync(sharedPath, 'utf8'));
    violations.push(...validateSharedCapabilities(sharedData, archetypeIds, capabilityIds));
  }

  if (violations.length > 0) {
    for (const v of violations) {
      console.error(`BLUEPRINT VIOLATION [${v.gate}] ${v.target} - ${v.message}`);
    }
    process.exit(1);
  }

  console.log(`PASS verify-domain-blueprints (${blueprintFiles.length} blueprints + shared-capabilities.json verified against ${archetypeIds.size} archetypes, ${capabilityIds.size} dual-end capabilities, ${mobileCapabilityIndex.size} mobile capabilities & ${pcCapabilityIndex.size} PC capabilities)`);
}
