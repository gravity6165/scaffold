import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateHumanNaming } from './verify-human-naming.mjs';

const root = process.cwd();
const selfTest = process.argv.includes('--self-test');

function hasConfiguredPermissions(permissionsConfig) {
  if (Array.isArray(permissionsConfig)) return permissionsConfig.length > 0;
  if (permissionsConfig && typeof permissionsConfig === 'object') {
    return Object.keys(permissionsConfig).length > 0;
  }
  return false;
}

export function resolveRoleEntityActions(permissionsConfig, roleId, entityKey) {
  if (!hasConfiguredPermissions(permissionsConfig)) return ['*'];
  if (!roleId || !entityKey) return null;
  if (Array.isArray(permissionsConfig)) {
    const roleEntry = permissionsConfig.find(
      (item) => item && typeof item === 'object' && item.role === roleId
    );
    if (!roleEntry || !Array.isArray(roleEntry.permissions)) return null;
    const entityEntry = roleEntry.permissions.find(
      (perm) => perm && typeof perm === 'object' && perm.entity === entityKey
    );
    if (!entityEntry || !Array.isArray(entityEntry.actions)) return null;
    return entityEntry.actions.map((a) => String(a).trim().toLowerCase()).filter(Boolean);
  }
  if (typeof permissionsConfig === 'object') {
    const rawRole = permissionsConfig[roleId];
    if (!rawRole || typeof rawRole !== 'object') return null;
    if (rawRole.entities && typeof rawRole.entities === 'object' && !Array.isArray(rawRole.entities)) {
      const rawActions = rawRole.entities[entityKey];
      if (!Array.isArray(rawActions)) return null;
      return rawActions.map((a) => String(a).trim().toLowerCase()).filter(Boolean);
    }
    if (Array.isArray(rawRole.permissions)) {
      const entityEntry = rawRole.permissions.find(
        (perm) => perm && typeof perm === 'object' && perm.entity === entityKey
      );
      if (!entityEntry || !Array.isArray(entityEntry.actions)) return null;
      return entityEntry.actions.map((a) => String(a).trim().toLowerCase()).filter(Boolean);
    }
  }
  return null;
}

export function canRolePerformEntityAction(permissionsConfig, roleId, entityKey, action) {
  const actions = resolveRoleEntityActions(permissionsConfig, roleId, entityKey);
  if (!actions || actions.length === 0) return false;
  const set = new Set(actions);
  return set.has(action) || set.has('write') || set.has('*') || set.has('all');
}

export function canRoleViewEntity(permissionsConfig, roleId, entityKey) {
  const actions = resolveRoleEntityActions(permissionsConfig, roleId, entityKey);
  return Boolean(actions && actions.length > 0);
}

export function checkRbacInvariant(bp, label) {
  const errors = [];
  const rp = bp.rolesPermissions;
  if (!hasConfiguredPermissions(rp)) return errors;

  const entities = (bp.entities || []).map((e) => e.id).filter(Boolean);
  const sampleEntity = entities[0] || 'sample_entity';

  if (canRoleViewEntity(rp, '__unauthorized_role__', sampleEntity)) {
    errors.push(`${label}: RBAC allowed view for __unauthorized_role__ on ${sampleEntity}`);
  }
  if (canRolePerformEntityAction(rp, '__unauthorized_role__', sampleEntity, 'delete')) {
    errors.push(`${label}: RBAC allowed delete for __unauthorized_role__ on ${sampleEntity}`);
  }

  const roleIds = Array.isArray(rp)
    ? rp.map((r) => r.role).filter(Boolean)
    : Object.keys(rp);

  for (const roleId of roleIds) {
    if (canRoleViewEntity(rp, roleId, '__unauthorized_entity__')) {
      errors.push(`${label}: RBAC allowed view for ${roleId} on __unauthorized_entity__`);
    }
    if (canRolePerformEntityAction(rp, roleId, '__unauthorized_entity__', 'update')) {
      errors.push(`${label}: RBAC allowed update for ${roleId} on __unauthorized_entity__`);
    }
    for (const entityKey of entities) {
      const actions = resolveRoleEntityActions(rp, roleId, entityKey);
      if (actions && actions.length > 0 && !actions.includes('create') && !actions.includes('write') && !actions.includes('*') && !actions.includes('all')) {
        if (canRolePerformEntityAction(rp, roleId, entityKey, 'create')) {
          errors.push(`${label}: RBAC leaked create for ${roleId} on ${entityKey}`);
        }
      }
      if (actions && actions.length > 0 && !actions.includes('delete') && !actions.includes('write') && !actions.includes('*') && !actions.includes('all')) {
        if (canRolePerformEntityAction(rp, roleId, entityKey, 'delete')) {
          errors.push(`${label}: RBAC leaked delete for ${roleId} on ${entityKey}`);
        }
      }
    }
  }
  return errors;
}

export function checkEntityDepth(bp, label) {
  const errors = [...validateHumanNaming(bp, label)];
  const bpShortName = typeof bp.shortName === 'string' ? bp.shortName.trim() : '';
  if (!bpShortName) {
    errors.push(`${label}: blueprint missing shortName (must be non-empty, <=6 CJK chars and <=8 total chars)`);
  } else {
    const cjkCount = (bpShortName.match(/[\u4e00-\u9fff]/g) || []).length;
    if (cjkCount > 6) {
      errors.push(`${label}: blueprint shortName "${bp.shortName}" exceeds 6 CJK chars (${cjkCount})`);
    }
    if ([...bpShortName].length > 8) {
      errors.push(`${label}: blueprint shortName "${bp.shortName}" exceeds 8 chars (${[...bpShortName].length})`);
    }
  }
  for (const e of bp.entities || []) {
    const eid = e.id || 'unknown';
    const fields = Array.isArray(e.fields) ? e.fields : [];
    const meaningful = fields.filter((f) => {
      const fid = typeof f === 'string' ? f : (f && (f.name || f.id || f.key));
      return fid && fid !== 'id';
    });
    if (meaningful.length < 5) {
      errors.push(
        `${label}: entity "${eid}" has only ${meaningful.length} meaningful field(s) (<5 required; clarify domain attributes before compiling)`
      );
    }
    const shortName = typeof e.shortName === 'string' ? e.shortName.trim() : '';
    if (!shortName) {
      errors.push(`${label}: entity "${eid}" missing shortName (must be 1..8 chars)`);
    } else if ([...shortName].length > 8) {
      errors.push(`${label}: entity "${eid}" shortName "${shortName}" exceeds 8 chars (${[...shortName].length})`);
    }
  }
  return errors;
}

export function checkStateMachineReachability(bp, label) {
  const errors = [];
  const sms = Array.isArray(bp.stateMachines)
    ? bp.stateMachines
    : Object.values(bp.stateMachines || {});

  for (const sm of sms) {
    const smName = sm.entity || sm.entityKey || 'unknown';
    const states = (sm.states || [])
      .map((s) => (typeof s === 'string' ? s : s.id || s.value || s.key))
      .filter(Boolean);
    const stateSet = new Set(states);
    if (states.length === 0) {
      errors.push(`${label}: stateMachine ${smName} has empty states`);
      continue;
    }
    const initial = sm.initialState || sm.initial || states[0];
    if (!stateSet.has(initial)) {
      errors.push(`${label}: stateMachine ${smName} initial "${initial}" not in states`);
      continue;
    }
    if (states.join(',') === 'draft,pending_approval,approved,rejected') {
      errors.push(`${label}: stateMachine ${smName} uses generic cloned draft->pending_approval->approved->rejected states`);
    }
    const adj = new Map(states.map((s) => [s, []]));
    for (const tr of sm.transitions || []) {
      const froms = Array.isArray(tr.from) ? tr.from : [tr.from];
      for (const fr of froms) {
        if (fr === '*') {
          if (!stateSet.has(tr.to)) {
            errors.push(`${label}: stateMachine ${smName} transition to unknown state "${tr.to}"`);
          }
          continue;
        }
        if (!stateSet.has(fr)) {
          errors.push(`${label}: stateMachine ${smName} transition from unknown state "${fr}"`);
        }
        if (!stateSet.has(tr.to)) {
          errors.push(`${label}: stateMachine ${smName} transition to unknown state "${tr.to}"`);
        }
        if (adj.has(fr)) adj.get(fr).push(tr.to);
      }
    }
    const seen = new Set([initial]);
    const queue = [initial];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nx of adj.get(cur) || []) {
        if (!seen.has(nx)) {
          seen.add(nx);
          queue.push(nx);
        }
      }
    }
    const unreachable = states.filter((s) => !seen.has(s));
    if (unreachable.length > 0) {
      errors.push(`${label}: stateMachine ${smName} unreachable states: ${unreachable.join(', ')}`);
    }
  }
  return errors;
}

export function checkGlobalUniqueness(bp, label) {
  const errors = [];
  const entityIds = new Set();
  const prefixes = new Map();
  for (const e of bp.entities || []) {
    if (!e.id) continue;
    if (entityIds.has(e.id)) {
      errors.push(`${label}: duplicate entity id "${e.id}"`);
    }
    entityIds.add(e.id);
    const pfx = e.idPrefix || e.prefix;
    if (pfx) {
      if (prefixes.has(pfx)) {
        errors.push(`${label}: colliding entity idPrefix "${pfx}" (${prefixes.get(pfx)} vs ${e.id})`);
      } else {
        prefixes.set(pfx, e.id);
      }
    }
  }

  const bindingSet = new Set();
  for (const b of bp.mobileBindings || []) {
    for (const k of [b.route, b.path, b.moduleId, b.id, b.key]) {
      if (k) bindingSet.add(String(k).trim());
    }
  }
  for (const tile of bp.mobileWorkbenchTiles || []) {
    const target = tile.targetRoute || tile.bindingId || tile.target || tile.route || tile.path;
    if (target && !bindingSet.has(String(target).trim())) {
      errors.push(`${label}: H5 tile "${tile.label || tile.tileId || tile.id}" targets unbound "${target}"`);
    }
  }
  return errors;
}

export function checkRuntimeRbacSource(enginePath) {
  const errors = [];
  const src = fs.readFileSync(enginePath, 'utf8');
  if (!src.includes('resolveRoleEntityActions') || !src.includes('RolePermissionsObjectEntry')) {
    errors.push('UniversalSurfaceEngine.tsx missing dual-schema RBAC resolver (object + array)');
  }
  if (/function canRolePerformEntityAction[\s\S]{0,240}if \(!Array\.isArray\(permissionsConfig\)/.test(src)) {
    errors.push('UniversalSurfaceEngine.tsx still bypasses RBAC for non-array permissionsConfig');
  }
  if (/function canRoleViewEntity[\s\S]{0,240}if \(!Array\.isArray\(permissionsConfig\)/.test(src)) {
    errors.push('UniversalSurfaceEngine.tsx canRoleViewEntity still bypasses RBAC for non-array permissionsConfig');
  }
  return errors;
}

export function checkSpecRuntimeDeadRoutes(repoRoot) {
  const errors = [];
  const useSrc = fs.readFileSync(
    path.join(repoRoot, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'),
    'utf8'
  );
  for (const marker of ['resolveListArchetype', 'resolveFormArchetype']) {
    if (!useSrc.includes(`function ${marker}`)) {
      errors.push(`UniversalSurfaceEngine.tsx missing ${marker}`);
    }
  }
  const adminShell = fs.readFileSync(
    path.join(repoRoot, 'apps/pc-admin/src/components/AdminShell.tsx'),
    'utf8'
  );
  if (adminShell.includes("name: '总览'") && !adminShell.includes('hasDashboard')) {
    errors.push('AdminShell.tsx still emits static 总览 without checking dashboard deduplication');
  }
  return errors;
}

function loadBlueprints() {
  const items = [];
  for (const relDir of ['blueprints', 'overnight-lab/blind-tests', 'overnight-lab/blueprints']) {
    const absDir = path.join(root, relDir);
    if (!fs.existsSync(absDir)) continue;
    for (const f of fs.readdirSync(absDir).filter((x) => x.endsWith('.blueprint.json')).sort()) {
      items.push({
        label: `${relDir}/${f}`,
        bp: JSON.parse(fs.readFileSync(path.join(absDir, f), 'utf8'))
      });
    }
  }
  return items;
}

function runSelfTest() {
  const failures = [];

  const brokenRbacBp = {
    entities: [{ id: 'order' }],
    rolesPermissions: { viewer: { entities: { order: ['read'] } } }
  };
  if (canRoleViewEntity(brokenRbacBp.rolesPermissions, 'stranger', 'order') !== false) {
    failures.push('RBAC fail-closed self-test did not deny stranger role');
  }
  if (canRolePerformEntityAction(brokenRbacBp.rolesPermissions, 'viewer', 'order', 'delete') !== false) {
    failures.push('RBAC fail-closed self-test did not deny viewer delete');
  }
  if (canRoleViewEntity(brokenRbacBp.rolesPermissions, 'viewer', 'secret_table') !== false) {
    failures.push('RBAC fail-closed self-test did not deny unknown entity');
  }

  const brokenSmBp = {
    stateMachines: [
      {
        entity: 'bad_doc',
        initialState: 'draft',
        states: ['draft', 'approved', 'orphan_state'],
        transitions: [{ from: 'draft', to: 'approved' }]
      }
    ]
  };
  if (checkStateMachineReachability(brokenSmBp, 'fixture').length === 0) {
    failures.push('State-machine reachability negative fixture was NOT caught');
  }

  const clonedSmBp = {
    stateMachines: [
      {
        entity: 'order_doc',
        initialState: 'draft',
        states: ['draft', 'pending_approval', 'approved', 'rejected'],
        transitions: [
          { from: 'draft', to: 'pending_approval' },
          { from: 'pending_approval', to: 'approved' },
          { from: 'pending_approval', to: 'rejected' }
        ]
      }
    ]
  };
  if (checkStateMachineReachability(clonedSmBp, 'fixture').length === 0) {
    failures.push('Generic cloned state-machine negative fixture was NOT caught');
  }

  const brokenUniqBp = {
    entities: [
      { id: 'item_a', idPrefix: 'ITM' },
      { id: 'item_b', idPrefix: 'ITM' }
    ],
    mobileBindings: [{ id: 'home', route: '/' }],
    mobileWorkbenchTiles: [
      { tileId: 't1', label: 'Ghost', targetRoute: '/missing-route' }
    ]
  };
  const uniqErrs = checkGlobalUniqueness(brokenUniqBp, 'fixture');
  if (uniqErrs.length < 2) {
    failures.push(`Global uniqueness + H5 tile targetRoute negative fixture expected >=2 errors, got ${uniqErrs.length}`);
  }

  const missingBpShortName = {
    entities: [
      {
        id: 'ok_entity',
        shortName: '测试实体',
        fields: [{ name: 'a' }, { name: 'b' }, { name: 'c' }, { name: 'd' }, { name: 'e' }]
      }
    ]
  };
  if (checkEntityDepth(missingBpShortName, 'fixture').length === 0) {
    failures.push('Missing top-level shortName negative fixture was NOT caught');
  }

  const shallowBp = {
    shortName: '浅实体测试',
    entities: [
      {
        id: 'stub_entity',
        shortName: '超长实体简称超过八个字',
        fields: [{ name: 'id' }, { name: 'code' }, { name: 'title' }]
      }
    ]
  };
  const depthErrs = checkEntityDepth(shallowBp, 'fixture');
  if (depthErrs.length < 2) {
    failures.push(`Entity depth negative fixture expected >=2 errors, got ${depthErrs.length}`);
  }

  if (failures.length > 0) {
    console.error(`verify-formal-invariants SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-formal-invariants SELF-TEST OK (6/6 negative fixtures caught)');
}

const isMainModule = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMainModule) {
  if (selfTest) {
    runSelfTest();
    process.exit(0);
  }
  const errors = [];
  const enginePath = path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx');
  errors.push(...checkRuntimeRbacSource(enginePath));
  errors.push(...checkSpecRuntimeDeadRoutes(root));

  const blueprints = loadBlueprints();
  for (const { label, bp } of blueprints) {
    errors.push(...checkEntityDepth(bp, label));
    errors.push(...checkRbacInvariant(bp, label));
    errors.push(...checkStateMachineReachability(bp, label));
    errors.push(...checkGlobalUniqueness(bp, label));
  }

  if (errors.length > 0) {
    console.error(`verify-formal-invariants FAILED (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }

  console.log(`verify-formal-invariants OK (${blueprints.length} blueprints, depth + RBAC fail-closed + SM reachability/domain + tile parity + uniqueness)`);
}
