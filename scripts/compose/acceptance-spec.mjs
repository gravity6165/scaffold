import { generateSeedData } from '../lib/compose-seed-compiler.mjs';
import { getStateId } from '../lib/compose-field-labels.mjs';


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

export function normalizeStateMachines(blueprint) {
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

function getRoleId(role) {
  return typeof role === 'string' ? role.trim() : String(role.id || role.role || role.name || '').trim();
}


export function generateAcceptanceSpecMjs(blueprint) {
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

export function generateExtensionStubTs() {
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

