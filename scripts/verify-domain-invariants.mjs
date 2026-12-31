import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

function normalizeStateId(s) {
  return typeof s === 'string' ? s.trim() : String((s && (s.id || s.value || s.key)) || '').trim();
}

export function checkBlueprintDomainInvariants(bp, fileLabel = 'blueprint') {
  const errors = [];
  if (!bp || typeof bp !== 'object') {
    return [`${fileLabel}: invalid blueprint JSON object`];
  }
  const requiredArrays = ['entities', 'pcBindings', 'mobileBindings', 'stateMachines'];
  for (const key of requiredArrays) {
    if (!Array.isArray(bp[key]) || bp[key].length === 0) {
      errors.push(`[INV-SCHEMA] ${fileLabel}: missing non-empty ${key}`);
    }
  }
  const hasActors = (Array.isArray(bp.rolesPermissions) && bp.rolesPermissions.length > 0) || (Array.isArray(bp.actors) && bp.actors.length > 0) || (Array.isArray(bp.roles) && bp.roles.length > 0);
  if (!hasActors) {
    errors.push(`[INV-SCHEMA] ${fileLabel}: missing non-empty actors/roles`);
  }
  if (!bp.id || typeof bp.id !== 'string') {
    errors.push(`[INV-SCHEMA] ${fileLabel}: missing string id`);
  }
  if (errors.length > 0) return errors;

  const smByEntity = new Map();
  let hasApprovalState = false;
  for (const sm of bp.stateMachines) {
    const entity = String(sm.entity || '').trim();
    const stateSet = new Set((sm.states || []).map(normalizeStateId).filter(Boolean));
    if (stateSet.has('pending_approval')) hasApprovalState = true;
    const transitions = Array.isArray(sm.transitions) ? sm.transitions : [];
    for (const tr of transitions) {
      if (!stateSet.has(tr.from) || !stateSet.has(tr.to)) {
        errors.push(`[INV-SM-REF] ${fileLabel}: stateMachine "${entity}" transition ${tr.from}->${tr.to} references unknown state`);
      }
    }
    smByEntity.set(entity, { stateSet, transitions });
  }

  const allTransitions = Array.from(smByEntity.values()).flatMap((entry) => entry.transitions);
  for (const wf of Array.isArray(bp.workflows) ? bp.workflows : []) {
    const matched = allTransitions.some(
      (tr) => tr.from === wf.sourceState && tr.to === wf.targetState && tr.action === wf.transitionAction
    );
    if (!matched && wf.sourceState && wf.targetState && wf.transitionAction) {
      errors.push(`[INV-SM-REF] ${fileLabel}: workflow "${wf.id || wf.name}" transition ${wf.sourceState}->${wf.targetState} (${wf.transitionAction}) not found in stateMachines`);
    }
  }

  const hasApprovalCenter = bp.pcBindings.some((b) => b.templateCapability === 'agent-approvals');
  if (hasApprovalState && !hasApprovalCenter) {
    errors.push(`[INV-APPROVAL-ISOLATION] ${fileLabel}: pending_approval state exists without dedicated agent-approvals PC binding`);
  }
  for (const b of bp.pcBindings) {
    const actions = Array.isArray(b.actions) ? b.actions : [];
    const leaksApproval = actions.some((a) => /^(approve|reject)$/i.test(String(a || '')));
    if (leaksApproval && b.templateCapability !== 'agent-approvals') {
      errors.push(`[INV-APPROVAL-ISOLATION] ${fileLabel}: PC binding "${b.moduleId}" leaks approve/reject outside agent-approvals`);
    }
  }

  const subtableEntities = new Set();
  const ledgerEntities = new Set();
  for (const e of bp.entities) {
    const eid = String(e.id || '').trim();
    if (e.hasLineItems === true || (Array.isArray(e.lineItemFields) && e.lineItemFields.length > 0) || Boolean(e.subTable)) {
      subtableEntities.add(eid);
    }
    if (e.kind === 'ledger' || e.layer === 'ledger') {
      ledgerEntities.add(eid);
    }
  }

  for (const b of bp.pcBindings) {
    if (subtableEntities.has(b.primaryEntity) && b.templateCapability === 'detail-drawer-preview') {
      errors.push(`[INV-1N-NO-DRAWER] ${fileLabel}: 1:N entity "${b.primaryEntity}" must not bind to drawer-only capability`);
    }
    if (ledgerEntities.has(b.primaryEntity) && b.mutationScope === 'manage_document') {
      errors.push(`[INV-LEDGER-IMMUTABLE] ${fileLabel}: ledger entity "${b.primaryEntity}" must not allow manage_document writes`);
    }
  }

  for (const tile of Array.isArray(bp.mobileWorkbenchTiles) ? bp.mobileWorkbenchTiles : []) {
    const label = String(tile.label || '').trim();
    const width = [...label].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 255 ? 1 : 0.5), 0);
    if (!label || width < 2 || width > 8) {
      errors.push(`[INV-H5-TILE-LEN] ${fileLabel}: mobile tile "${tile.tileId}" label "${label}" exceeds display width 2-8`);
    }
  }

  return errors;
}

function runSelfTest() {
  const validBp = {
    id: 'sample-ok',
    roles: [{ id: 'agent', label: '坐席' }],
    entities: [
      { id: 'order', hasLineItems: true, lineItemFields: ['itemName'] },
      { id: 'audit_ledger', layer: 'ledger' }
    ],
    stateMachines: [
      {
        entity: 'order',
        states: [{ id: 'draft' }, { id: 'pending_approval' }, { id: 'approved' }],
        transitions: [
          { from: 'draft', to: 'pending_approval', action: 'submit' },
          { from: 'pending_approval', to: 'approved', action: 'approve' }
        ]
      }
    ],
    workflows: [
      { id: 'WF-1', entities: ['order'], sourceState: 'pending_approval', targetState: 'approved', transitionAction: 'approve' }
    ],
    pcBindings: [
      { moduleId: 'orders', primaryEntity: 'order', templateCapability: 'form-master-detail', mutationScope: 'manage_document' },
      { moduleId: 'approvals', primaryEntity: 'order', templateCapability: 'agent-approvals' },
      { moduleId: 'ledger', primaryEntity: 'audit_ledger', templateCapability: 'list-crud', mutationScope: 'read_only' }
    ],
    mobileBindings: [{ moduleId: 'm-home', route: '/', templateCapability: 'app-launcher' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '快捷建单' }]
  };

  const greenErrs = checkBlueprintDomainInvariants(validBp, 'green');
  const redSchema = checkBlueprintDomainInvariants({ id: '' }, 'red-schema');
  const redSm = checkBlueprintDomainInvariants({
    ...validBp,
    workflows: [{ id: 'WF-BAD', entities: ['order'], sourceState: 'draft', targetState: 'ghost', transitionAction: 'magic' }]
  }, 'red-sm');
  const redApproval = checkBlueprintDomainInvariants({
    ...validBp,
    pcBindings: [{ moduleId: 'orders', primaryEntity: 'order', templateCapability: 'list-crud', actions: ['approve'] }]
  }, 'red-approval');
  const redDrawer = checkBlueprintDomainInvariants({
    ...validBp,
    pcBindings: [
      { moduleId: 'orders', primaryEntity: 'order', templateCapability: 'detail-drawer-preview' },
      { moduleId: 'approvals', primaryEntity: 'order', templateCapability: 'agent-approvals' }
    ]
  }, 'red-drawer');
  const redTile = checkBlueprintDomainInvariants({
    ...validBp,
    mobileWorkbenchTiles: [{ tileId: 't1', label: '超长九个字移动端瓷砖' }]
  }, 'red-tile');
  const redLedger = checkBlueprintDomainInvariants({
    ...validBp,
    pcBindings: [
      ...validBp.pcBindings.slice(0, 2),
      { moduleId: 'ledger', primaryEntity: 'audit_ledger', templateCapability: 'list-crud', mutationScope: 'manage_document' }
    ]
  }, 'red-ledger');

  const ok = greenErrs.length === 0
    && redSchema.some((e) => e.includes('[INV-SCHEMA]'))
    && redSm.some((e) => e.includes('[INV-SM-REF]'))
    && redApproval.some((e) => e.includes('[INV-APPROVAL-ISOLATION]'))
    && redDrawer.some((e) => e.includes('[INV-1N-NO-DRAWER]'))
    && redTile.some((e) => e.includes('[INV-H5-TILE-LEN]'))
    && redLedger.some((e) => e.includes('[INV-LEDGER-IMMUTABLE]'));

  if (!ok) {
    console.error('verify-domain-invariants SELF-TEST FAILED', { greenErrs, redSchema, redSm, redApproval, redDrawer, redTile, redLedger });
    process.exit(1);
  }
  console.log('verify-domain-invariants SELF-TEST OK (6/6 RED probes caught: schema, sm-ref, approval-isolation, 1n-no-drawer, h5-tile-len, ledger-immutable; GREEN passed)');
  process.exit(0);
}

function main() {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    return;
  }
  const bpDir = path.join(REPO_ROOT, 'tests', 'fixtures', 'blueprints');
  const files = fs.readdirSync(bpDir).filter((f) => f.endsWith('.blueprint.json')).sort();
  const allErrors = [];
  for (const f of files) {
    const bp = JSON.parse(fs.readFileSync(path.join(bpDir, f), 'utf8'));
    allErrors.push(...checkBlueprintDomainInvariants(bp, f));
  }
  if (allErrors.length > 0) {
    for (const err of allErrors) console.error(err);
    process.exit(1);
  }
  console.log(`PASS verify-domain-invariants (${files.length} blueprints verified across 6 core business invariants)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
