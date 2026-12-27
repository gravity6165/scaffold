import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const selfTest = process.argv.includes('--self-test');

function extractKeys(filePath, constName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const startIdx = src.indexOf(`export const ${constName}`);
  if (startIdx < 0) {
    throw new Error(`${filePath} missing export const ${constName}`);
  }
  const blockStart = src.indexOf('{', startIdx);
  const blockEnd = src.indexOf('};', blockStart);
  if (blockStart < 0 || blockEnd < 0) {
    throw new Error(`${filePath} malformed object literal for ${constName}`);
  }
  const body = src.slice(blockStart, blockEnd + 1);
  const keys = new Set();
  for (const m of body.matchAll(/'([^']+)'\s*:/g)) {
    keys.add(m[1]);
  }
  return keys;
}

function stripImportsAndExports(src) {
  return src
    .replace(/^\s*import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s*\{[^}]*\};?\s*$/gm, '');
}

function countCallSites(src, fnName) {
  const body = stripImportsAndExports(src);
  const re = new RegExp(`\\b${fnName}\\s*\\(`, 'g');
  const matches = body.match(re);
  return matches ? matches.length : 0;
}

export function checkArchetypeRuntimeParity({
  pcDeclaredIds,
  pcDispatchKeys,
  pcEngineSrc,
  h5DeclaredIds,
  h5DispatchKeys,
  h5EngineSrc
}) {
  const errors = [];
  const pcCalls = countCallSites(pcEngineSrc, 'lookupPcArchetypeDispatch');
  if (pcCalls < 3) {
    errors.push(`UniversalSurfaceEngine.tsx must call lookupPcArchetypeDispatch() at >=3 runtime sites (found ${pcCalls})`);
  }
  const h5TplCalls = countCallSites(h5EngineSrc, 'lookupH5TemplateDispatch');
  const h5CapCalls = countCallSites(h5EngineSrc, 'resolveH5ModeByCapability');
  if (h5TplCalls < 2) {
    errors.push(`UniversalMobileEngine.tsx must call lookupH5TemplateDispatch() at >=2 runtime sites (found ${h5TplCalls})`);
  }
  if (h5CapCalls < 1) {
    errors.push(`UniversalMobileEngine.tsx must call resolveH5ModeByCapability() at >=1 runtime site (found ${h5CapCalls})`);
  }
  for (const id of pcDeclaredIds) {
    if (!pcDispatchKeys.has(id)) {
      errors.push(`Unmapped PC archetype "${id}" in PC_ARCHETYPE_DISPATCH`);
    }
  }
  for (const id of h5DeclaredIds) {
    if (!h5DispatchKeys.has(id)) {
      errors.push(`Unmapped H5 template "${id}" in H5_TEMPLATE_DISPATCH`);
    }
  }
  const formErrors = checkFormContainerSingleSource(pcEngineSrc);
  errors.push(...formErrors);
  return errors;
}

export function checkFormContainerSingleSource(pcEngineSrc) {
  const errors = [];
  if (!pcEngineSrc.includes("'@contracts/form-container-thresholds.json'") && !pcEngineSrc.includes('"@contracts/form-container-thresholds.json"')) {
    errors.push('UniversalSurfaceEngine.tsx must import @contracts/form-container-thresholds.json');
  }
  const requiredRefs = [
    'modal.maxFields',
    'modal.singleColumnMaxFields',
    'drawer.minFields',
    'drawer.maxFields',
    'drawer.defaultColumns',
    'fullPageOrWizard.wizardMinFields'
  ];
  for (const ref of requiredRefs) {
    if (!pcEngineSrc.includes(ref)) {
      errors.push(`UniversalSurfaceEngine.tsx must reference ${ref} from formContainerThresholds`);
    }
  }
  const forbiddenHardcoded = [
    /fieldCount\s*<=\s*\d+/,
    /fieldCount\s*>=\s*\d+\s*&&\s*fieldCount\s*<=\s*\d+/,
    /fieldCount\s*>=\s*10\b/,
    /visibleFormFields\.length\s*<=\s*\d+/
  ];
  for (const re of forbiddenHardcoded) {
    if (re.test(pcEngineSrc)) {
      errors.push(`UniversalSurfaceEngine.tsx contains hardcoded form container threshold matching ${re}`);
    }
  }
  return errors;
}

function loadLiveData() {
  const pcReg = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
  const pcDeclaredIds = (pcReg.archetypes || []).map((a) => a.id || a.archetypeId).filter(Boolean);
  const pcDispatchKeys = extractKeys(
    path.join(root, 'apps/pc-admin/src/components/runtime/archetypeDispatch.ts'),
    'PC_ARCHETYPE_DISPATCH'
  );
  const pcEngineSrc = fs.readFileSync(
    path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'),
    'utf8'
  );

  const mReg = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
  const capIdx = (mReg.v3Architecture && mReg.v3Architecture.capabilityIndex) || {};
  const h5DeclaredIds = [...new Set(Object.values(capIdx).map((c) => c && c.templateId).filter(Boolean))].sort();
  const h5DispatchKeys = extractKeys(
    path.join(root, 'apps/h5-mobile/src/views/runtime/templateDispatch.ts'),
    'H5_TEMPLATE_DISPATCH'
  );
  const h5EngineSrc = fs.readFileSync(
    path.join(root, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx'),
    'utf8'
  );

  return { pcDeclaredIds, pcDispatchKeys, pcEngineSrc, h5DeclaredIds, h5DispatchKeys, h5EngineSrc };
}

function runSelfTest() {
  const data = loadLiveData();
  const failures = [];

  const cleanErrs = checkArchetypeRuntimeParity(data);
  if (cleanErrs.length > 0) {
    failures.push(`Clean baseline failed: ${cleanErrs.join('; ')}`);
  }

  const redPcErrs = checkArchetypeRuntimeParity({
    ...data,
    pcDeclaredIds: [...data.pcDeclaredIds, 'synthetic-unmapped-pc']
  });
  if (!redPcErrs.some((e) => e.includes('synthetic-unmapped-pc'))) {
    failures.push('Unmapped PC archetype negative fixture was NOT caught');
  }

  const redH5Errs = checkArchetypeRuntimeParity({
    ...data,
    h5DeclaredIds: [...data.h5DeclaredIds, 'TPL-99']
  });
  if (!redH5Errs.some((e) => e.includes('TPL-99'))) {
    failures.push('Unmapped H5 template negative fixture was NOT caught');
  }

  const deadImportOnlyH5 = [
    "import { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability } from './templateDispatch';",
    'export function UniversalMobileEngine() { return null; }',
    'export { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability };'
  ].join('\n');
  const deadErrs = checkArchetypeRuntimeParity({
    ...data,
    h5EngineSrc: deadImportOnlyH5
  });
  if (deadErrs.length < 2) {
    failures.push(`Import-only/re-export-only H5 engine negative fixture was NOT caught (got ${deadErrs.length} errors)`);
  }

  const hardcodedErrs = checkFormContainerSingleSource(
    data.pcEngineSrc.replace('fieldCount <= modal.maxFields', 'fieldCount <= 4')
  );
  if (!hardcodedErrs.some((e) => e.includes('hardcoded form container threshold'))) {
    failures.push('Hardcoded form container threshold negative fixture was NOT caught');
  }

  if (failures.length > 0) {
    console.error(`verify-archetype-runtime-parity SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-archetype-runtime-parity SELF-TEST OK (4/4 red caught including dead import-only and hardcoded thresholds, 1/1 green passed)');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (selfTest) {
    runSelfTest();
    process.exit(0);
  }
  const data = loadLiveData();
  const errors = checkArchetypeRuntimeParity(data);
  if (errors.length > 0) {
    console.error(`verify-archetype-runtime-parity FAILED (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  const pcCalls = countCallSites(data.pcEngineSrc, 'lookupPcArchetypeDispatch');
  const h5TplCalls = countCallSites(data.h5EngineSrc, 'lookupH5TemplateDispatch');
  const h5CapCalls = countCallSites(data.h5EngineSrc, 'resolveH5ModeByCapability');
  console.log(
    `PASS verify-archetype-runtime-parity (PC ${data.pcDeclaredIds.length}/${data.pcDeclaredIds.length} mapped & ${pcCalls} call sites, H5 ${data.h5DeclaredIds.length}/${data.h5DeclaredIds.length} mapped & ${h5TplCalls}+${h5CapCalls} call sites)`
  );
}
