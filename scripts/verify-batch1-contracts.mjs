import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const isSelfTest = process.argv.includes('--self-test');

function validatePcRegistry(pc) {
  const errors = [];
  const archs = Array.isArray(pc?.archetypes) ? pc.archetypes : [];
  if (archs.length !== 38) {
    errors.push(`PC archetype count expected 38, got ${archs.length}`);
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
  if (validatePcRegistry(badPc).length === 0) process.exit(1);
  if (validateH5Registry(badH5).length === 0) process.exit(1);
  if (validateBlueprintPageUniqueness(badBp).length === 0) process.exit(1);

  const realPc = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
  const realH5 = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
  const goodBp = {
    pcBindings: [
      { route: '/a', entities: ['orders'], templateCapability: 'list-crud' },
      { route: '/b', entities: ['invoices'], templateCapability: 'list-crud' }
    ]
  };
  const greenErrs = [
    ...validatePcRegistry(realPc),
    ...validateH5Registry(realH5),
    ...validateBlueprintPageUniqueness(goodBp)
  ];
  if (greenErrs.length > 0) {
    console.error('SELF-TEST GREEN FAILED:', greenErrs.join('; '));
    process.exit(1);
  }
  console.log('PASS verify-batch1-contracts (self-test: 3 red caught, 3 green passed)');
  process.exit(0);
}

const pc = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
const h5 = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
const errors = [
  ...validatePcRegistry(pc),
  ...validateH5Registry(h5)
];

const bpDirs = [path.join(root, 'blueprints'), path.join(root, 'overnight-lab/blueprints')];
let bpChecked = 0;
for (const dir of bpDirs) {
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.blueprint.json')) continue;
    const bp = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
    bpChecked += 1;
    for (const e of validateBlueprintPageUniqueness(bp)) {
      errors.push(`${file}: ${e}`);
    }
  }
}

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-batch1-contracts: ${err}`);
  }
  process.exit(1);
}

console.log(`PASS verify-batch1-contracts (38 PC archetypes, 44 H5 templates, 6 generic domains, cross-center ownership, ${bpChecked} blueprints uniqueness clean)`);
