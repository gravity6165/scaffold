import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const require = createRequire(import.meta.url);
let fc;
try {
  fc = require('fast-check');
} catch {
  fc = require('/tmp/fc-pilot/node_modules/fast-check');
}

function loadTranspiledStores() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pbt-stores-'));
  const compile = (srcRel, outName) => {
    const raw = fs.readFileSync(path.join(ROOT, srcRel), 'utf8');
    const js = ts.transpileModule(raw, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
    }).outputText;
    const outPath = path.join(tmpDir, outName);
    fs.writeFileSync(outPath, js, 'utf8');
    return outPath;
  };
  compile('apps/pc-admin/src/components/runtime/evaluateCondition.ts', 'evaluateCondition.js');
  const pcPath = compile('apps/pc-admin/src/components/runtime/blueprintRuntimeStore.ts', 'pcStore.js');
  const h5Path = compile('apps/h5-mobile/src/views/runtime/blueprintRuntimeStore.ts', 'h5Store.js');
  const routingPath = compile('apps/h5-mobile/src/views/runtime/h5Routing.ts', 'h5Routing.js');
  const origLoad = require('node:module')._load;
  require('node:module')._load = function patchedLoad(req, parent, isMain) {
    if (req === 'react') return { useSyncExternalStore: () => null };
    if (req === './evaluateCondition') return origLoad.call(this, path.join(tmpDir, 'evaluateCondition.js'), parent, isMain);
    return origLoad.call(this, req, parent, isMain);
  };
  try {
    const pcMod = require(pcPath);
    const h5Mod = require(h5Path);
    const h5Routing = require(routingPath);
    return { pcMod, h5Mod, h5Routing, cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }) };
  } finally {
    require('node:module')._load = origLoad;
  }
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => { map.clear(); },
    size: () => map.size
  };
}

function makeBundle(slug = 'pbt-demo') {
  return {
    slug,
    roles: [
      { id: 'staff', label: '专员' },
      { id: 'manager', label: '主管' },
      { id: 'super_admin', label: '管理员' }
    ],
    departments: [
      { id: 'dept-a', label: 'A部门' },
      { id: 'dept-b', label: 'B部门' }
    ],
    entities: [
      {
        key: 'order',
        label: '工单',
        initialStatus: 'draft',
        fields: [
          { key: 'title', label: '标题', type: 'text', required: true },
          { key: 'amount', label: '金额', type: 'number' }
        ]
      }
    ],
    stateMachines: [
      {
        entity: 'order',
        initialState: 'draft',
        states: [
          { id: 'draft', label: '草稿' },
          { id: 'pending_approval', label: '待审批' },
          { id: 'approved', label: '已通过' },
          { id: 'rejected', label: '已驳回' }
        ],
        transitions: [
          { from: 'draft', to: 'pending_approval', action: '提交审批', allowedRoles: ['staff', 'manager'] },
          { from: 'pending_approval', to: 'approved', action: '审批通过', allowedRoles: ['manager'] },
          { from: 'pending_approval', to: 'rejected', action: '驳回', allowedRoles: ['manager'] }
        ]
      }
    ],
    seed: {
      order: [
        { id: 'ORD-001', title: '初始工单1', status: 'draft', amount: 100, dept: 'dept-a' },
        { id: 'ORD-002', title: '初始工单2', status: 'pending_approval', amount: 500, dept: 'dept-a' }
      ]
    }
  };
}

const CMD_ARB = fc.oneof(
  fc.record({ type: fc.constant('create'), title: fc.string({ minLength: 1, maxLength: 10 }), amount: fc.integer({ min: 0, max: 5000 }) }),
  fc.record({ type: fc.constant('update'), id: fc.constantFrom('ORD-001', 'ORD-002'), amount: fc.integer({ min: 0, max: 5000 }) }),
  fc.record({ type: fc.constant('delete'), id: fc.constantFrom('ORD-001', 'ORD-002', 'MISSING') }),
  fc.record({ type: fc.constant('role'), role: fc.constantFrom('staff', 'manager', 'super_admin') }),
  fc.record({ type: fc.constant('dept'), dept: fc.constantFrom('dept-a', 'dept-b') }),
  fc.record({ type: fc.constant('decide'), id: fc.constantFrom('ORD-001', 'ORD-002'), decision: fc.constantFrom('approved', 'rejected') })
);

function applyCmd(store, cmd) {
  if (cmd.type === 'create') return store.createRecord('order', { title: cmd.title, amount: cmd.amount });
  if (cmd.type === 'update') return store.updateRecord('order', cmd.id, { amount: cmd.amount });
  if (cmd.type === 'delete') return store.deleteRecord('order', cmd.id);
  if (cmd.type === 'role') return store.setActiveRole(cmd.role);
  if (cmd.type === 'dept') return store.setActiveDept(cmd.dept);
  if (cmd.type === 'decide') return store.decideApproval('order', cmd.id, cmd.decision);
  return null;
}

const SEED = 42;

function runSuite() {
  const t0 = Date.now();
  const storage = makeMemoryStorage();
  globalThis.window = { localStorage: storage };
  const { pcMod, h5Mod, h5Routing, cleanup } = loadTranspiledStores();
  const results = [];

  const check = (name, prop, numRuns = 300) => {
    try {
      fc.assert(prop, { seed: SEED, numRuns });
      results.push({ name, ok: true });
      console.log(`PASS ${name} (seed=${SEED} numRuns=${numRuns})`);
    } catch (err) {
      results.push({ name, ok: false, error: err.message.split('\n').slice(0, 4).join(' | ') });
      console.error(`FAIL ${name}: ${err.message.split('\n').slice(0, 4).join(' | ')}`);
    }
  };

  try {
    check('S1_pc_h5_parity_and_reset_idempotency', fc.property(fc.array(CMD_ARB, { minLength: 1, maxLength: 12 }), (cmds) => {
      storage.clear();
      const pc = pcMod.createBlueprintRuntimeStore(makeBundle('parity-pc'));
      const h5 = h5Mod.createBlueprintRuntimeStore(makeBundle('parity-h5'));
      const initPc = JSON.stringify(pc.getSnapshot());
      const initH5 = JSON.stringify(h5.getSnapshot());
      const initH5SeedLogs = h5.getSnapshot().auditLogs.length;
      const pcParity = pcMod.createBlueprintRuntimeStore({ ...makeBundle('parity-pc-role'), initialRole: h5.activeRole });
      for (const cmd of cmds) {
        applyCmd(pcParity, cmd);
        applyCmd(h5, cmd);
      }
      const snapPc = pcParity.getSnapshot();
      const snapH5 = h5.getSnapshot();
      const sameAfterCmds =
        snapPc.revision === snapH5.revision &&
        snapPc.activeRole === snapH5.activeRole &&
        snapPc.activeDept === snapH5.activeDept &&
        snapPc.simulatedClock === snapH5.simulatedClock &&
        JSON.stringify(snapPc.records) === JSON.stringify(snapH5.records) &&
        snapH5.auditLogs.length === snapPc.auditLogs.length + initH5SeedLogs;
      pc.resetAll();
      h5.resetAll();
      const restored = JSON.stringify(pc.getSnapshot()) === initPc && JSON.stringify(h5.getSnapshot()) === initH5;
      pc.resetData();
      pcParity.resetData();
      h5.resetData();
      const idempotent =
        JSON.stringify(pc.getSnapshot()) === initPc &&
        JSON.stringify(h5.getSnapshot()) === initH5 &&
        storage.size() === 0;
      return sameAfterCmds && restored && idempotent;
    }), 300);

    check('S2_duplicate_id_rejected_and_seed_preserved', fc.property(fc.string({ minLength: 1, maxLength: 8 }), (title) => {
      const store = pcMod.createBlueprintRuntimeStore(makeBundle('dup'));
      const res = store.createRecord('order', { id: 'ORD-001', title });
      return res.ok === false && res.blockedBy === 'duplicate_id' && store.listRecords('order').length === 2;
    }), 300);

    check('S3_draft_cannot_be_approved_via_pending_approval_regex', fc.property(fc.constantFrom('manager', 'super_admin'), (role) => {
      const pc = pcMod.createBlueprintRuntimeStore(makeBundle('draft-pc'));
      const h5 = h5Mod.createBlueprintRuntimeStore(makeBundle('draft-h5'));
      pc.setActiveRole(role);
      h5.setActiveRole(role);
      const rPc = pc.decideApproval('order', 'ORD-001', 'approved');
      const rH5 = h5.decideApproval('order', 'ORD-001', 'approved');
      return rPc.ok === false && rH5.ok === false;
    }), 200);

    check('S4_empty_role_fail_closed', fc.property(fc.constant(''), (emptyRole) => {
      const b = makeBundle('empty-role');
      b.roles = [{ id: emptyRole, label: '空角色' }];
      const pc = pcMod.createBlueprintRuntimeStore(b);
      const h5 = h5Mod.createBlueprintRuntimeStore(b);
      const rPc = pc.transitionRecord('order', 'ORD-001', 'pending_approval');
      const rH5 = h5.transitionRecord('order', 'ORD-001', 'pending_approval');
      return rPc.ok === false && rH5.ok === false;
    }), 100);

    check('S5_seed_and_listRecords_immutability', fc.property(fc.string({ minLength: 1, maxLength: 8 }), (mutated) => {
      const bundle = makeBundle('immut');
      const store = pcMod.createBlueprintRuntimeStore(bundle);
      bundle.seed.order[0].title = mutated;
      const list = store.listRecords('order');
      list.pop();
      store.resetAll();
      return store.listRecords('order').length === 2 && store.listRecords('order')[0].title === '初始工单1';
    }), 300);

    check('S6_h5_initial_audit_logs_and_actionable_default_role', fc.property(fc.array(CMD_ARB, { minLength: 0, maxLength: 6 }), (cmds) => {
      storage.clear();
      const bundle = makeBundle('h5-seed-logs');
      const validRoles = new Set(bundle.roles.map((r) => r.id));
      const h5 = h5Mod.createBlueprintRuntimeStore(bundle);
      const initLogs = h5.getSnapshot().auditLogs;
      const initOk =
        initLogs.length > 0 &&
        initLogs.every((l) => Boolean(l.summary && l.timestamp && l.action && validRoles.has(l.role))) &&
        h5.activeRole === 'manager' &&
        h5.listPendingApprovals().length > 0 &&
        h5.canRoleDecideApproval('order', 'ORD-002') === true;
      const initLogsJson = JSON.stringify(initLogs);
      for (const cmd of cmds) applyCmd(h5, cmd);
      h5.resetAll();
      const afterResetLogs = h5.getSnapshot().auditLogs;
      const resetOk =
        afterResetLogs.length > 0 &&
        JSON.stringify(afterResetLogs) === initLogsJson &&
        h5.activeRole === 'manager';
      const ticketBundle = {
        slug: 'h5-ticket',
        roles: [{ id: 'requester', label: '申请人' }, { id: 'agent', label: '处理人' }],
        departments: [{ id: 'dept-a', label: 'A部门' }],
        entities: [{ key: 'ticket', label: '异常工单', initialStatus: 'draft', fields: [{ key: 'title', label: '标题', type: 'text' }] }],
        stateMachines: [{
          entity: 'ticket',
          initialState: 'draft',
          transitions: [
            { from: 'draft', to: 'pending_approval', action: '提交', allowedRoles: ['requester'] },
            { from: 'pending_approval', to: 'resolved', action: '闭环', allowedRoles: ['agent'] }
          ]
        }],
        seed: {
          ticket: [
            { id: 'TKT-001', title: '设备异常', status: 'pending_approval' }
          ]
        }
      };
      const ticketStore = h5Mod.createBlueprintRuntimeStore(ticketBundle);
      const edgeOk =
        ticketStore.activeRole === 'agent' &&
        ticketStore.listPendingApprovals().length === 1 &&
        ticketStore.getSnapshot().auditLogs.length === 1;
      return initOk && resetOk && edgeOk;
    }), 100);

    const slugArb = fc.stringMatching(/^[a-z][a-z0-9-]{2,18}$/);
    check('S7_h5_routing_mount_prefix_and_detail_reset', fc.property(slugArb, (slug) => {
      const tiles = [{ entityKey: 'work_order', route: '/work-orders/new' }];
      const entities = [{ key: 'work_order', label: '生产工单' }];
      const rootA = h5Routing.parseH5Location(`/${slug}/h5/`, '', tiles, entities);
      const rootB = h5Routing.parseH5Location(`/${slug}/h5/index.html`, '', tiles, entities);
      const rootC = h5Routing.parseH5Location('/h5/', '', tiles, entities);
      const hashRoot = h5Routing.parseH5Location(`/${slug}/h5/`, '#/', tiles, entities);
      const detail = h5Routing.parseH5Location(`/${slug}/h5/`, '#/work-order/WO-01', tiles, entities);
      const useHashA = h5Routing.shouldUseHashRouting(`/${slug}/h5/`, '', '/');
      const useHashB = h5Routing.shouldUseHashRouting(`/${slug}/h5`, '', '/todo');
      return (
        rootA?.tab === 'workspace' && rootA?.l2View === null &&
        rootB?.tab === 'workspace' && rootB?.l2View === null &&
        rootC?.tab === 'workspace' && rootC?.l2View === null &&
        hashRoot?.tab === 'workspace' && hashRoot?.l2View === null &&
        detail?.l2View?.kind === 'entity-detail' && detail?.l2View?.recordId === 'WO-01' &&
        useHashA && useHashB
      );
    }), 200);

    check('S8_h5_routing_notifications_and_plural_actions', fc.property(slugArb, (slug) => {
      const tiles = [
        { entityKey: 'shift_report', route: '/shift-reports/new' },
        { entityKey: 'site_visa_evidence', route: '/site-visas/capture' },
        { entityKey: 'fault_repair_workorder', route: '/fault-repair-workorders/evidence' },
        { entityKey: 'station_asset_node', route: '/station-asset-nodes/scan' },
        { entityKey: 'monthly_payroll_batch', route: '/monthly-payroll-batches/new' }
      ];
      const entities = tiles.map((t) => ({ key: t.entityKey, label: t.entityKey }));
      const ntf = h5Routing.parseH5Location(`/${slug}/h5/notifications`, '', tiles, entities);
      const inbox = h5Routing.parseH5Location(`/${slug}/h5/inbox`, '', tiles, entities);
      const profile = h5Routing.parseH5Location(`/${slug}/h5/profile`, '', tiles, entities);
      const sr = h5Routing.parseH5Location(`/${slug}/h5/shift-reports/new`, '', tiles, entities);
      const sv = h5Routing.parseH5Location(`/${slug}/h5/site-visas/capture`, '', tiles, entities);
      const fr = h5Routing.parseH5Location(`/${slug}/h5/fault-repair-workorders/evidence`, '', tiles, entities);
      const sa = h5Routing.parseH5Location(`/${slug}/h5/station-asset-nodes/scan`, '', tiles, entities);
      const mp = h5Routing.parseH5Location(`/${slug}/h5/monthly-payroll-batches/new`, '', tiles, entities);
      const ap = h5Routing.parseH5Location(`/${slug}/h5/approvals/action`, '', tiles, entities);
      return (
        ntf?.tab === 'messages' && ntf?.l2View === null &&
        inbox?.tab === 'todo' && inbox?.l2View === null &&
        profile?.tab === 'profile' && profile?.l2View === null &&
        sr?.l2View?.kind === 'entity-form' && sr?.l2View?.entityKey === 'shift_report' &&
        sv?.l2View?.kind === 'entity-form' && sv?.l2View?.entityKey === 'site_visa_evidence' &&
        fr?.l2View?.kind === 'entity-form' && fr?.l2View?.entityKey === 'fault_repair_workorder' &&
        sa?.l2View?.kind === 'entity-form' && sa?.l2View?.entityKey === 'station_asset_node' &&
        mp?.l2View?.kind === 'entity-form' && mp?.l2View?.entityKey === 'monthly_payroll_batch' &&
        ap?.tab === 'todo' && ap?.l2View?.kind === 'approval-action' &&
        h5Routing.buildH5Path('todo', { kind: 'approval-action' }) === '/approvals/action'
      );
    }), 100);

    let shrunk = null;
    try {
      fc.assert(
        fc.property(fc.array(CMD_ARB, { minLength: 1, maxLength: 12 }), (cmds) => {
          storage.clear();
          const store = pcMod.createBlueprintRuntimeStore(makeBundle('mut'));
          for (const cmd of cmds) applyCmd(store, cmd);
          const logsCount = store.getSnapshot().auditLogs.length;
          if (logsCount < 2) {
            store.resetAll();
          }
          return storage.size() === 0;
        }),
        { seed: SEED, numRuns: 300 }
      );
    } catch (err) {
      const m = err.message.match(/Counterexample:\s*(\[[^\n]+\])/);
      shrunk = m ? m[1] : 'caught';
    }
    const mOk = shrunk !== null;
    results.push({ name: 'M1_reset_storage_leak_mutation_shrink', ok: mOk });
    console.log(`${mOk ? 'PASS' : 'FAIL'} M1_reset_storage_leak_mutation_shrink (counterexample=${shrunk})`);
  } finally {
    cleanup();
  }

  const elapsedMs = Date.now() - t0;
  const failed = results.filter((r) => !r.ok);
  console.log(`Store PBT summary: ${results.length - failed.length}/${results.length} passed in ${elapsedMs}ms (budget <= 5000ms)`);
  if (failed.length > 0 || elapsedMs > 5000) process.exit(1);
}

runSuite();
