import fs from 'node:fs';
import path from 'node:path';

const argPath = process.argv[2];
if (!argPath) {
  console.error('Usage: node scripts/generate-instance-plan.mjs <path-to-blueprint.json>');
  process.exit(1);
}

const root = process.cwd();
const blueprintPath = path.isAbsolute(argPath) ? argPath : path.resolve(root, argPath);
if (!fs.existsSync(blueprintPath)) {
  console.error(`Blueprint file not found: ${blueprintPath}`);
  process.exit(1);
}

const archRegistry = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'archetype-registry.json'), 'utf8'));
const dualContract = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'dual-end-contract.json'), 'utf8'));
const sharedPath = path.join(root, 'blueprints', 'shared-capabilities.json');
const sharedRegistry = fs.existsSync(sharedPath) ? JSON.parse(fs.readFileSync(sharedPath, 'utf8')) : { capabilities: [] };
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

if (!blueprint || typeof blueprint !== 'object' || !blueprint.id) {
  console.error('Invalid blueprint: missing required "id" field');
  process.exit(1);
}

const archetypeMap = new Map(
  (Array.isArray(archRegistry.archetypes) ? archRegistry.archetypes : [])
    .filter((item) => item && typeof item.id === 'string' && item.id.length > 0)
    .map((item) => [item.id, item])
);

const capabilityMap = new Map(
  (Array.isArray(dualContract.capabilities) ? dualContract.capabilities : [])
    .filter((item) => item && typeof item.id === 'string' && item.id.length > 0)
    .map((item) => [item.id, item])
);

const unresolved = [];

const pcBindings = Array.isArray(blueprint.pcArchetypeBindings) ? blueprint.pcArchetypeBindings : [];
const menus = pcBindings.map((binding, index) => {
  const aid = binding && binding.archetypeId;
  const archetype = archetypeMap.get(aid);
  if (!archetype) {
    unresolved.push(`PC archetypeId "${String(aid)}" for module "${String(binding && binding.moduleName)}"`);
    return null;
  }
  return {
    id: `${blueprint.id}-menu-${String(index + 1).padStart(2, '0')}`,
    moduleName: binding.moduleName,
    route: binding.route,
    archetypeId: archetype.id,
    archetypeName: archetype.name,
    shellComponent: archetype.shellComponent,
    blueprintRoute: archetype.blueprintRoute,
    h5ParityMode: archetype.h5ParityMode,
    requiresFullPage: Boolean(archetype.requiresFullPage)
  };
}).filter(Boolean);

const mobileBindings = Array.isArray(blueprint.mobileCapabilityBindings) ? blueprint.mobileCapabilityBindings : [];
const mobileCapabilities = mobileBindings.map((binding) => {
  const cid = binding && binding.capabilityId;
  const capability = capabilityMap.get(cid);
  if (!capability) {
    unresolved.push(`Mobile capabilityId "${String(cid)}"`);
    return null;
  }
  const mobileSurface = capability.surfaces && capability.surfaces.mobile ? capability.surfaces.mobile : {};
  const pcSurface = capability.surfaces && capability.surfaces.pc ? capability.surfaces.pc : {};
  return {
    capabilityId: capability.id,
    name: capability.name,
    domain: capability.domain,
    scenario: binding.scenario,
    actions: Array.isArray(capability.actions) ? capability.actions : [],
    riskLevel: capability.riskLevel,
    agentTier: capability.agentTier,
    mobileAvailable: Boolean(mobileSurface.available),
    mobileView: mobileSurface.view || null,
    priority: mobileSurface.priority || null,
    pcReferenceRoute: pcSurface.route || null
  };
}).filter(Boolean);

if (unresolved.length > 0) {
  for (const item of unresolved) {
    console.error(`UNRESOLVED BINDING: ${item}`);
  }
  process.exit(1);
}

const usedArchIds = new Set(menus.map((m) => m.archetypeId));
const usedCapIds = new Set(mobileCapabilities.map((c) => c.capabilityId));
const sharedCaps = Array.isArray(sharedRegistry.capabilities) ? sharedRegistry.capabilities : [];

const sharedCapabilitiesMatched = sharedCaps.filter((sc) => {
  const capHit = (sc.mappedScaffoldCapabilities || []).some((id) => usedCapIds.has(id));
  const archHit = (sc.mappedPcArchetypes || []).some((id) => usedArchIds.has(id));
  return capHit || archHit;
}).map((sc) => ({
  id: sc.id,
  name: sc.name,
  verifiedInProjects: sc.verifiedInProjects || [],
  matchedScaffoldCapabilities: (sc.mappedScaffoldCapabilities || []).filter((id) => usedCapIds.has(id)),
  matchedPcArchetypes: (sc.mappedPcArchetypes || []).filter((id) => usedArchIds.has(id))
}));

const roundPct = (num, den) => (den === 0 ? 0 : Number(((num / den) * 100).toFixed(1)));
const pcTotal = pcBindings.length;
const pcMatched = menus.length;
const mobileTotal = mobileBindings.length;
const mobileMatched = mobileCapabilities.length;
const netNewDomainModules = pcTotal - pcMatched + (mobileTotal - mobileMatched);
const estimatedNetNewFiles = (Array.isArray(blueprint.entities) ? blueprint.entities.length : 0) > 0
  ? netNewDomainModules + 2
  : netNewDomainModules;

const plan = {
  planVersion: '1.0.0',
  blueprintId: blueprint.id,
  name: blueprint.name,
  version: blueprint.version,
  sourceProject: blueprint.sourceProject,
  menus,
  mobileCapabilities,
  sharedCapabilitiesMatched,
  reuseReport: {
    pcMatched,
    pcTotal,
    pcReusePercent: roundPct(pcMatched, pcTotal),
    distinctPcArchetypesUsed: usedArchIds.size,
    totalPcArchetypesInRegistry: archetypeMap.size,
    mobileMatched,
    mobileTotal,
    mobileReusePercent: roundPct(mobileMatched, mobileTotal),
    distinctMobileCapabilitiesUsed: usedCapIds.size,
    totalMobileCapabilitiesInRegistry: capabilityMap.size,
    reusedArchetypeBindings: pcMatched,
    reusedArchetypeCount: usedArchIds.size,
    netNewDomainModules,
    estimatedNetNewFiles,
    sharedCapabilitiesMatchedCount: sharedCapabilitiesMatched.length,
    sharedCapabilitiesTotalCount: sharedCaps.length
  },
  acceptanceScenarios: Array.isArray(blueprint.acceptanceScenarios) ? blueprint.acceptanceScenarios : []
};

const outDir = path.join(root, 'blueprints', 'generated-plans');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, `${blueprint.id}.plan.json`);
fs.writeFileSync(outPath, `${JSON.stringify(plan, null, 2)}\n`, 'utf8');

console.log(`GENERATED PLAN: ${path.relative(root, outPath)}`);
console.log(JSON.stringify(plan.reuseReport, null, 2));
