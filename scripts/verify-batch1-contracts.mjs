import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const isSelfTest = process.argv.includes('--self-test');

const SYSTEM_MOBILE_ROUTES = new Set(['/', '/inbox', '/notifications', '/profile']);
const SYSTEM_MOBILE_CAPABILITIES = new Set([
  'app-launcher',
  'todo-task-list',
  'notification-center',
  'profile-center',
  'approval-decision',
  'operation-result',
  'entity-360'
]);
const SUBROUTE_SUFFIX_RE = /\/(?:new|detail|edit|photos|capture|evidence|scan|action)$/;
const GENERIC_APPROVAL_STATES = ['草稿', '待审批', '已通过', '已驳回'];

function validatePcRegistry(pc) {
  const errors = [];
  const archs = Array.isArray(pc?.archetypes) ? pc.archetypes : [];
  if (archs.length !== 37) {
    errors.push(`PC archetype count expected 37, got ${archs.length}`);
  }
  const byId = new Map(archs.map((a) => [a.id, a]));
  const adv = byId.get('advanced-detail');
  if (!adv) {
    errors.push('Missing PC advanced-detail archetype');
  } else {
    const wtuText = (adv.whenToUse || []).join(' ');
    if (/approve\/reject|with approve/i.test(wtuText)) {
      errors.push('PC advanced-detail whenToUse still recommends approve/reject actions');
    }
    if ((adv.selectionCriteria?.minTabs ?? 0) < 2) {
      errors.push('PC advanced-detail selectionCriteria.minTabs must be >= 2');
    }
    if (!adv.selectionCriteria?.headerTabExclusionRule) {
      errors.push('PC advanced-detail missing headerTabExclusionRule');
    }
  }
  const wiz = byId.get('step-wizard');
  if (!wiz) {
    errors.push('Missing PC step-wizard archetype');
  } else {
    if (wiz.selectionCriteria?.forbidOnEditMode !== true) {
      errors.push('PC step-wizard must set forbidOnEditMode=true');
    }
    if (wiz.selectionCriteria?.forbidNonSequential !== true) {
      errors.push('PC step-wizard must set forbidNonSequential=true');
    }
  }
  const gp = pc?.globalDisplayPolicies;
  if (!gp) {
    errors.push('Missing globalDisplayPolicies in archetype-registry.json');
  } else {
    if (gp.codeIdTypography?.fontFamily !== 'font-mono' || gp.codeIdTypography?.fontSizePx !== 12) {
      errors.push('codeIdTypography must lock font-mono 12px');
    }
    if (gp.listKpiStripPolicy?.defaultEnabled !== false || gp.listKpiStripPolicy?.forbidAutoRowCountCards !== true) {
      errors.push('listKpiStripPolicy must be opt-in default OFF');
    }
    if (gp.pageUniquenessContract?.enabled !== true) {
      errors.push('pageUniquenessContract must be enabled');
    }
    const cc = gp.crossCenterActionOwnership;
    if (!cc?.approvalCenter?.owns?.includes('approve') || !cc?.messageAlertCenter?.owns?.includes('notify')) {
      errors.push('crossCenterActionOwnership missing Approval or Message/Alert center ownership');
    }
    const sd = gp.sixDomainCapabilityDerivation;
    if (!Array.isArray(sd?.domains) || sd.domains.length !== 6) {
      errors.push('sixDomainCapabilityDerivation must define exactly 6 generic domains');
    }
  }
  return errors;
}

function validateH5Registry(h5) {
  const errors = [];
  const masters = Array.isArray(h5?.v3Architecture?.masters) ? h5.v3Architecture.masters : [];
  if (masters.length !== 44) {
    errors.push(`H5 master template count expected 44, got ${masters.length}`);
  }
  if (!h5?.workbenchNavigationPolicy?.['grid-4col'] || !h5?.workbenchNavigationPolicy?.['left-rail-category']) {
    errors.push('H5 workbenchNavigationPolicy missing grid-4col or left-rail-category');
  }
  if (h5?.phoneFrameHygienePolicy?.forbidDemoControlsInsideFrame !== true) {
    errors.push('H5 phoneFrameHygienePolicy must set forbidDemoControlsInsideFrame=true');
  }
  const byId = new Map(masters.map((m) => [m.id, m]));
  for (const m of masters) {
    if (!m.description || !Array.isArray(m.whenToUse) || m.whenToUse.length === 0 || !Array.isArray(m.whenNotToUse) || m.whenNotToUse.length === 0 || !m.selectionCriteria || !m.requiredDecisionSlots) {
      errors.push(`H5 template ${m.id} missing required registry metadata fields`);
    }
  }
  const tpl14 = byId.get('TPL-14');
  const req14 = tpl14?.requiredDecisionSlots?.requiredSlots || [];
  for (const slot of ['requester', 'submittedAt', 'keyBusinessMetrics', 'reason', 'attachments']) {
    if (!req14.includes(slot)) {
      errors.push(`H5 TPL-14 missing required decision slot: ${slot}`);
    }
  }
  const tpl09 = byId.get('TPL-09');
  if (tpl09?.requiredDecisionSlots?.forbidRawConcatenatedStrings !== true) {
    errors.push('H5 TPL-09 must forbid raw concatenated strings');
  }
  return errors;
}

function validateBlueprintPageUniqueness(bp) {
  const errors = [];
  const bindings = Array.isArray(bp?.pcBindings) ? bp.pcBindings : [];
  const seen = new Map();
  for (const b of bindings) {
    const ents = Array.isArray(b.entities) ? [...b.entities].sort().join(',') : '';
    const arch = String(b.templateCapability || '');
    const cols = Array.isArray(b.columns) ? [...b.columns].sort().join(',') : '';
    const scope = String(b.statusScope || b.filterScope || '');
    const sig = `${ents}|${arch}|${cols}|${scope}`;
    if (ents && seen.has(sig)) {
      errors.push(`Duplicate PC menu route detected: ${b.route} duplicates ${seen.get(sig)} (${sig})`);
    } else if (ents) {
      seen.set(sig, b.route);
    }
  }
  return errors;
}

export function validateMobileWorkbenchBindingParity(bp) {
  const errors = [];
  const bindings = Array.isArray(bp?.mobileBindings) ? bp.mobileBindings : [];
  const tiles = Array.isArray(bp?.mobileWorkbenchTiles) ? bp.mobileWorkbenchTiles : [];
  if (bindings.length === 0 && tiles.length === 0) {
    return errors;
  }

  const bottomTabRoutes = new Set(
    (Array.isArray(bp?.mobileBottomTabs) ? bp.mobileBottomTabs : [])
      .map((tab) => String(tab?.route || '').trim())
      .filter(Boolean)
  );

  const mobileBindingRegistry = new Map();
  for (const b of bindings) {
    const route = String(b?.route || b?.path || '').trim();
    if (!route) continue;
    mobileBindingRegistry.set(route, b);
  }

  const tileRoutes = new Set();
  for (const tile of tiles) {
    const targetRoute = String(tile?.targetRoute || tile?.route || tile?.path || '').trim();
    const tileLabel = String(tile?.label || tile?.tileId || tile?.id || 'unknown').trim();
    if (!targetRoute) {
      errors.push(`H5 tile "${tileLabel}" missing targetRoute`);
      continue;
    }
    tileRoutes.add(targetRoute);
    if (!mobileBindingRegistry.has(targetRoute)) {
      errors.push(`H5 tile "${tileLabel}" targets unbound route "${targetRoute}" missing from mobileBindings`);
    }
  }

  for (const [route, binding] of mobileBindingRegistry.entries()) {
    const capability = String(binding?.templateCapability || '').trim();
    if (
      binding?.hiddenFromWorkbench === true ||
      SYSTEM_MOBILE_ROUTES.has(route) ||
      bottomTabRoutes.has(route) ||
      SYSTEM_MOBILE_CAPABILITIES.has(capability) ||
      SUBROUTE_SUFFIX_RE.test(route)
    ) {
      continue;
    }
    const baseRoute = route.replace(SUBROUTE_SUFFIX_RE, '');
    const isCovered = tileRoutes.has(route) || (baseRoute && tileRoutes.has(baseRoute));
    if (!isCovered) {
      errors.push(`H5 binding route "${route}" (${capability || 'unknown'}) has no matching mobileWorkbenchTiles entry`);
    }
  }

  return errors;
}

export function validateStateMachineDomainDiversity(bp) {
  const errors = [];
  const sms = Array.isArray(bp?.stateMachines) ? bp.stateMachines : [];
  if (sms.length < 2) {
    return errors;
  }
  const genericClones = sms.filter((sm) => {
    const states = (Array.isArray(sm?.states) ? sm.states : []).map((s) =>
      String(typeof s === 'string' ? s : s?.label || s?.id || s?.key || '').trim()
    );
    return (
      states.length === GENERIC_APPROVAL_STATES.length &&
      GENERIC_APPROVAL_STATES.every((label, idx) => states[idx] === label)
    );
  });
  if (genericClones.length >= 2) {
    errors.push(
      `Blueprint clones generic 4-state approval machine (${GENERIC_APPROVAL_STATES.join('→')}) across ${genericClones.length} entities`
    );
  }
  return errors;
}

const GENERIC_FILLER_FIELDS = new Set(['ownerName', 'updatedAt', 'createdAt', 'remark', 'note', 'description', 'status']);
const MIN_MASTER_TOTAL_FIELDS = 5;
const MIN_MASTER_SUBSTANTIVE_FIELDS = 4;

export function validateMasterEntityFieldDepth(bp) {
  const errors = [];
  const entities = Array.isArray(bp?.entities) ? bp.entities : [];
  for (const ent of entities) {
    if (ent?.entityKind !== 'master') continue;
    const rawFields = Array.isArray(ent?.fields) ? ent.fields : [];
    const uniqueNames = new Set();
    for (const f of rawFields) {
      const name = String(typeof f === 'string' ? f : f?.name || f?.key || '').trim();
      if (name) uniqueNames.add(name);
    }
    const allNames = [...uniqueNames];
    const substantive = allNames.filter((n) => !GENERIC_FILLER_FIELDS.has(n));
    if (allNames.length < MIN_MASTER_TOTAL_FIELDS || substantive.length < MIN_MASTER_SUBSTANTIVE_FIELDS) {
      errors.push(
        `Master entity "${ent.id || ent.name || 'unknown'}" is too thin (total=${allNames.length} < ${MIN_MASTER_TOTAL_FIELDS} or substantive=${substantive.length} < ${MIN_MASTER_SUBSTANTIVE_FIELDS}); clarify required domain fields before generation`
      );
    }
  }
  return errors;
}

if (isSelfTest) {
  const badPc = {
    archetypes: [
      { id: 'advanced-detail', whenToUse: ['with approve/reject/transition actions'], selectionCriteria: {} },
      { id: 'step-wizard', selectionCriteria: {} }
    ]
  };
  const badH5 = {
    workbenchNavigationPolicy: {},
    v3Architecture: { masters: [{ id: 'TPL-14', name: 'Approval' }] }
  };
  const badBp = {
    pcBindings: [
      { route: '/a', entities: ['orders'], templateCapability: 'list-crud' },
      { route: '/b', entities: ['orders'], templateCapability: 'list-crud' }
    ]
  };
  const badTileToBindingBp = {
    mobileBindings: [{ route: '/', templateCapability: 'app-launcher' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '报修工单', targetRoute: '/repair-workorder' }]
  };
  const badBindingToTileBp = {
    mobileBindings: [
      { route: '/', templateCapability: 'app-launcher' },
      { route: '/orphan-list', templateCapability: 'list-filter-view' }
    ],
    mobileWorkbenchTiles: []
  };
  const badGenericSmBp = {
    stateMachines: [
      { entity: 'order', states: ['草稿', '待审批', '已通过', '已驳回'] },
      { entity: 'asset', states: ['草稿', '待审批', '已通过', '已驳回'] }
    ]
  };
  const badThinMasterBp = {
    entities: [
      { id: 'legal_client', entityKind: 'master', fields: [{ name: 'clientCode' }, { name: 'clientName' }, { name: 'contactName' }] }
    ]
  };
  const badPaddedMasterBp = {
    entities: [
      { id: 'pet_profile', entityKind: 'master', fields: [{ name: 'petCode' }, { name: 'petName' }, { name: 'ownerName' }, { name: 'updatedAt' }, { name: 'remark' }] }
    ]
  };

  if (validatePcRegistry(badPc).length === 0) process.exit(1);
  if (validateH5Registry(badH5).length === 0) process.exit(1);
  if (validateBlueprintPageUniqueness(badBp).length === 0) process.exit(1);
  if (validateMobileWorkbenchBindingParity(badTileToBindingBp).length === 0) process.exit(1);
  if (validateMobileWorkbenchBindingParity(badBindingToTileBp).length === 0) process.exit(1);
  if (validateStateMachineDomainDiversity(badGenericSmBp).length === 0) process.exit(1);
  if (validateMasterEntityFieldDepth(badThinMasterBp).length === 0) process.exit(1);
  if (validateMasterEntityFieldDepth(badPaddedMasterBp).length === 0) process.exit(1);

  const realPc = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
  const realH5 = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
  const goodBp = {
    pcBindings: [
      { route: '/a', entities: ['orders'], templateCapability: 'list-crud' },
      { route: '/b', entities: ['invoices'], templateCapability: 'list-crud' }
    ],
    mobileBindings: [
      { route: '/', templateCapability: 'app-launcher' },
      { route: '/inbox', templateCapability: 'todo-task-list' },
      { route: '/repair-workorder', templateCapability: 'basic-entry-form' }
    ],
    mobileWorkbenchTiles: [
      { tileId: 't1', label: '报修工单', targetRoute: '/repair-workorder' }
    ],
    stateMachines: [
      { entity: 'repair_workorder', states: ['已报修待派', '维修处理中', '已验收完工', '已关闭无效'] },
      { entity: 'property_bill', states: ['已出账待缴', '部分已缴', '已结清', '已冲红作废'] }
    ],
    entities: [
      {
        id: 'legal_client',
        entityKind: 'master',
        fields: [
          { name: 'clientCode' },
          { name: 'clientName' },
          { name: 'clientType' },
          { name: 'contactName' },
          { name: 'contactPhone' },
          { name: 'status' }
        ]
      }
    ]
  };
  const greenErrs = [
    ...validatePcRegistry(realPc),
    ...validateH5Registry(realH5),
    ...validateBlueprintPageUniqueness(goodBp),
    ...validateMobileWorkbenchBindingParity(goodBp),
    ...validateStateMachineDomainDiversity(goodBp),
    ...validateMasterEntityFieldDepth(goodBp)
  ];
  if (greenErrs.length > 0) {
    console.error('SELF-TEST GREEN FAILED:', greenErrs.join('; '));
    process.exit(1);
  }
  console.log('PASS verify-batch1-contracts (self-test: 8 red caught, 6 green passed)');
  process.exit(0);
}

const pc = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
const h5 = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
const errors = [
  ...validatePcRegistry(pc),
  ...validateH5Registry(h5)
];

const bpDirs = [
  path.join(root, 'blueprints'),
  path.join(root, 'overnight-lab/blind-tests'),
  path.join(root, 'overnight-lab/blueprints')
];
let bpChecked = 0;
for (const dir of bpDirs) {
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.blueprint.json')) continue;
    const bp = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    bpChecked += 1;
    for (const e of validateBlueprintPageUniqueness(bp)) {
      errors.push(`${path.relative(root, dir)}/${file}: ${e}`);
    }
    for (const e of validateMobileWorkbenchBindingParity(bp)) {
      errors.push(`${path.relative(root, dir)}/${file}: ${e}`);
    }
    for (const e of validateStateMachineDomainDiversity(bp)) {
      errors.push(`${path.relative(root, dir)}/${file}: ${e}`);
    }
    for (const e of validateMasterEntityFieldDepth(bp)) {
      errors.push(`${path.relative(root, dir)}/${file}: ${e}`);
    }
  }
}

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-batch1-contracts: ${err}`);
  }
  process.exit(1);
}

console.log(`PASS verify-batch1-contracts (37 PC archetypes, 44 H5 templates, 6 generic domains, cross-center ownership, ${bpChecked} blueprints uniqueness + H5 bidirectional parity + SM diversity + master field depth clean)`);
