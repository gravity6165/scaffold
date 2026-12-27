import fs from 'node:fs';
import path from 'node:path';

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

export function checkArchetypeRuntimeParity({
  pcDeclaredIds,
  pcDispatchKeys,
  pcEngineSrc,
  h5DeclaredIds,
  h5DispatchKeys,
  h5EngineSrc
}) {
  const errors = [];
  if (!pcEngineSrc.includes('PC_ARCHETYPE_DISPATCH') || !pcEngineSrc.includes('lookupPcArchetypeDispatch')) {
    errors.push('UniversalSurfaceEngine.tsx does not wire PC_ARCHETYPE_DISPATCH / lookupPcArchetypeDispatch');
  }
  if (!h5EngineSrc.includes('H5_TEMPLATE_DISPATCH') || !h5EngineSrc.includes('lookupH5TemplateDispatch')) {
    errors.push('UniversalMobileEngine.tsx does not wire H5_TEMPLATE_DISPATCH / lookupH5TemplateDispatch');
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

  if (failures.length > 0) {
    console.error(`verify-archetype-runtime-parity SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-archetype-runtime-parity SELF-TEST OK (2/2 red caught, 1/1 green passed)');
}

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
console.log(
  `PASS verify-archetype-runtime-parity (PC ${data.pcDeclaredIds.length}/${data.pcDeclaredIds.length} mapped, H5 ${data.h5DeclaredIds.length}/${data.h5DeclaredIds.length} mapped)`
);
