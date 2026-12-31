import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GENERATOR_VERSION, sha256, compileBlueprintV2 } from './compose-from-blueprint.mjs';

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function listFilesRecursive(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, baseDir));
    } else if (entry.isFile()) {
      results.push(toPosix(path.relative(baseDir, full)));
    }
  }
  return results.sort();
}

function extractAssignedJson(sourceText, marker) {
  const markerIdx = sourceText.indexOf(marker);
  if (markerIdx < 0) {
    return { ok: false, error: `marker not found: ${marker}` };
  }
  let startIdx = -1;
  for (let i = markerIdx + marker.length; i < sourceText.length; i += 1) {
    const ch = sourceText[i];
    if (ch === '[' || ch === '{') {
      startIdx = i;
      break;
    }
  }
  if (startIdx < 0) {
    return { ok: false, error: `JSON literal start not found after marker: ${marker}` };
  }
  const openCh = sourceText[startIdx];
  const closeCh = openCh === '[' ? ']' : '}';
  let depth = 0;
  let inString = false;
  let escaped = false;
  let endIdx = -1;
  for (let i = startIdx; i < sourceText.length; i += 1) {
    const ch = sourceText[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
      continue;
    }
    if (ch === openCh) {
      depth += 1;
    } else if (ch === closeCh) {
      depth -= 1;
      if (depth === 0) {
        endIdx = i;
        break;
      }
    }
  }
  if (endIdx < 0) {
    return { ok: false, error: `unterminated JSON literal after marker: ${marker}` };
  }
  try {
    return { ok: true, value: JSON.parse(sourceText.slice(startIdx, endIdx + 1)) };
  } catch (err) {
    return { ok: false, error: `invalid JSON after marker ${marker}: ${err.message}` };
  }
}

function readJsonFile(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function getBindingId(binding) {
  return String((binding && (binding.moduleId || binding.id)) || '').trim();
}

function getPermissionRoleId(entry) {
  if (!entry || typeof entry !== 'object') {
    return '';
  }
  return String(entry.roleId || entry.role || entry.id || '').trim();
}

export function verifyCompiledBlueprint({ root, blueprintPath, outDir }) {
  const resolvedRoot = path.resolve(root);
  const resolvedBlueprintPath = path.isAbsolute(blueprintPath)
    ? blueprintPath
    : path.resolve(resolvedRoot, blueprintPath);
  const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(resolvedRoot, outDir);

  const violations = [];
  const pushViolation = (code, file, message) => {
    violations.push({ code, file, message });
  };

  if (!fs.existsSync(resolvedBlueprintPath)) {
    pushViolation('B4-MISSING', toPosix(resolvedBlueprintPath), `blueprint not found: ${resolvedBlueprintPath}`);
    return { violations, summary: { pcRoutes: 0, h5Routes: 0, statusEntities: 0, roles: 0, manifestFiles: 0 } };
  }

  const blueprintRaw = fs.readFileSync(resolvedBlueprintPath, 'utf8');
  const blueprint = JSON.parse(blueprintRaw);

  const archPath = path.join(resolvedRoot, 'contracts', 'archetype-registry.json');
  const mobilePath = path.join(resolvedRoot, 'contracts', 'mobile-ui-registry.json');
  const archRaw = fs.existsSync(archPath) ? fs.readFileSync(archPath, 'utf8') : '{}';
  const mobileRaw = fs.existsSync(mobilePath) ? fs.readFileSync(mobilePath, 'utf8') : '{}';
  const archData = JSON.parse(archRaw);
  const mobileData = JSON.parse(mobileRaw);

  const pcCapIndex = archData && archData.capabilityIndex && typeof archData.capabilityIndex === 'object'
    ? archData.capabilityIndex
    : {};
  const mobileCapIndex = mobileData && mobileData.v3Architecture && mobileData.v3Architecture.capabilityIndex && typeof mobileData.v3Architecture.capabilityIndex === 'object'
    ? mobileData.v3Architecture.capabilityIndex
    : {};

  const genDir = path.join(resolvedOutDir, 'src', 'generated');
  const pcRoutesPath = path.join(genDir, 'pcRoutes.gen.ts');
  const h5RoutesPath = path.join(genDir, 'h5Routes.gen.ts');
  const enumsPath = path.join(genDir, 'enums.gen.ts');
  const stateMachinesPath = path.join(genDir, 'state-machines.config.gen.json');
  const permissionsPath = path.join(genDir, 'permissions.config.gen.json');
  const manifestPath = path.join(genDir, 'manifest.gen.json');

  let pcRoutes = [];
  if (!fs.existsSync(pcRoutesPath)) {
    pushViolation('B2', 'src/generated/pcRoutes.gen.ts', 'missing generated pcRoutes.gen.ts');
  } else {
    const parsed = extractAssignedJson(fs.readFileSync(pcRoutesPath, 'utf8'), 'export const PC_ROUTES: PcRouteEntry[] =');
    if (!parsed.ok || !Array.isArray(parsed.value)) {
      pushViolation('B2', 'src/generated/pcRoutes.gen.ts', parsed.error || 'PC_ROUTES must be an array');
    } else {
      pcRoutes = parsed.value;
    }
  }

  let h5Routes = [];
  if (!fs.existsSync(h5RoutesPath)) {
    pushViolation('B2', 'src/generated/h5Routes.gen.ts', 'missing generated h5Routes.gen.ts');
  } else {
    const parsed = extractAssignedJson(fs.readFileSync(h5RoutesPath, 'utf8'), 'export const H5_ROUTES: H5RouteEntry[] =');
    if (!parsed.ok || !Array.isArray(parsed.value)) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', parsed.error || 'H5_ROUTES must be an array');
    } else {
      h5Routes = parsed.value;
    }
  }

  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const pcRouteById = new Map();
  for (const r of pcRoutes) {
    const id = String(r && r.id ? r.id : '').trim();
    if (pcRouteById.has(id)) {
      pushViolation('B2', 'src/generated/pcRoutes.gen.ts', `duplicate PC route id: ${id}`);
    }
    pcRouteById.set(id, r);
  }
  const pcBindingIds = new Set();
  for (const binding of pcBindings) {
    const id = getBindingId(binding);
    pcBindingIds.add(id);
    const cap = String(binding.templateCapability || '').trim();
    const resolved = pcCapIndex[cap];
    if (!resolved) {
      pushViolation('B2', 'contracts/archetype-registry.json', `PC binding ${id} capability not found in capabilityIndex: ${cap}`);
      continue;
    }
    const route = pcRouteById.get(id);
    if (!route) {
      pushViolation('B2', 'src/generated/pcRoutes.gen.ts', `missing compiled PC route for binding: ${id}`);
      continue;
    }
    const expectedArchetypeId = String(resolved.archetypeId || cap).trim();
    if (String(route.templateCapability || '').trim() !== cap) {
      pushViolation('B2', 'src/generated/pcRoutes.gen.ts', `PC route ${id} templateCapability mismatch: expected ${cap}, got ${route.templateCapability}`);
    }
    if (String(route.archetypeId || '').trim() !== expectedArchetypeId) {
      pushViolation('B2', 'src/generated/pcRoutes.gen.ts', `PC route ${id} archetypeId mismatch: expected ${expectedArchetypeId}, got ${route.archetypeId}`);
    }
  }
  for (const routeId of pcRouteById.keys()) {
    if (!pcBindingIds.has(routeId)) {
      pushViolation('B2', 'src/generated/pcRoutes.gen.ts', `extra undocumented PC route in pcRoutes.gen.ts: ${routeId}`);
    }
  }

  const mobileBindings = Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : [];
  const h5RouteById = new Map();
  for (const r of h5Routes) {
    const id = String(r && r.id ? r.id : '').trim();
    if (h5RouteById.has(id)) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', `duplicate H5 route id: ${id}`);
    }
    h5RouteById.set(id, r);
  }
  const mobileBindingIds = new Set();
  for (const binding of mobileBindings) {
    const id = getBindingId(binding);
    mobileBindingIds.add(id);
    const cap = String(binding.templateCapability || '').trim();
    const resolved = mobileCapIndex[cap];
    if (!resolved) {
      pushViolation('B2', 'contracts/mobile-ui-registry.json', `mobile binding ${id} capability not found in v3Architecture.capabilityIndex: ${cap}`);
      continue;
    }
    const route = h5RouteById.get(id);
    if (!route) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', `missing compiled H5 route for binding: ${id}`);
      continue;
    }
    const expectedTemplateId = String(resolved.templateId || '').trim();
    const expectedComponentFile = String(resolved.componentFile || '').trim();
    if (String(route.templateCapability || '').trim() !== cap) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', `H5 route ${id} templateCapability mismatch: expected ${cap}, got ${route.templateCapability}`);
    }
    if (String(route.templateId || '').trim() !== expectedTemplateId) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', `H5 route ${id} templateId mismatch: expected ${expectedTemplateId}, got ${route.templateId}`);
    }
    if (String(route.componentFile || '').trim() !== expectedComponentFile) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', `H5 route ${id} componentFile mismatch: expected ${expectedComponentFile}, got ${route.componentFile}`);
    }
  }
  for (const routeId of h5RouteById.keys()) {
    if (!mobileBindingIds.has(routeId)) {
      pushViolation('B2', 'src/generated/h5Routes.gen.ts', `extra undocumented H5 route in h5Routes.gen.ts: ${routeId}`);
    }
  }

  let roleEnumIds = new Set();
  let statusEnums = {};
  let enumsLoaded = false;
  if (!fs.existsSync(enumsPath)) {
    pushViolation('B3', 'src/generated/enums.gen.ts', 'missing generated enums.gen.ts');
  } else {
    const enumsRaw = fs.readFileSync(enumsPath, 'utf8');
    const parsedRoles = extractAssignedJson(enumsRaw, 'export const ROLE_ENUM =');
    const parsedStatuses = extractAssignedJson(enumsRaw, 'export const STATUS_ENUMS =');
    if (!parsedRoles.ok || !Array.isArray(parsedRoles.value)) {
      pushViolation('B3', 'src/generated/enums.gen.ts', parsedRoles.error || 'ROLE_ENUM must be an array');
    } else {
      roleEnumIds = new Set(parsedRoles.value.map((r) => String(r && r.id ? r.id : '').trim()).filter(Boolean));
    }
    if (!parsedStatuses.ok || !parsedStatuses.value || typeof parsedStatuses.value !== 'object' || Array.isArray(parsedStatuses.value)) {
      pushViolation('B3', 'src/generated/enums.gen.ts', parsedStatuses.error || 'STATUS_ENUMS must be an object');
    } else {
      statusEnums = parsedStatuses.value;
      enumsLoaded = true;
    }
  }

  let stateMachines = [];
  if (!fs.existsSync(stateMachinesPath)) {
    pushViolation('B3', 'src/generated/state-machines.config.gen.json', 'missing state-machines.config.gen.json');
  } else {
    try {
      const parsed = readJsonFile(stateMachinesPath);
      if (!Array.isArray(parsed)) {
        pushViolation('B3', 'src/generated/state-machines.config.gen.json', 'state-machines.config.gen.json must be an array');
      } else {
        stateMachines = parsed;
      }
    } catch (err) {
      pushViolation('B3', 'src/generated/state-machines.config.gen.json', `invalid JSON: ${err.message}`);
    }
  }

  if (enumsLoaded) {
    const smEntitySet = new Set();
    for (const sm of stateMachines) {
      const entity = String(sm && sm.entity ? sm.entity : '').trim();
      smEntitySet.add(entity);
      const smStates = new Set(
        (Array.isArray(sm.states) ? sm.states : [])
          .map((s) => (typeof s === 'string' ? s.trim() : String(s && s.id ? s.id : '').trim()))
          .filter(Boolean)
      );
      const enumList = statusEnums[entity];
      if (!Array.isArray(enumList)) {
        pushViolation('B3', 'src/generated/enums.gen.ts', `missing STATUS_ENUMS entry for state machine entity: ${entity}`);
        continue;
      }
      const enumStates = new Set(
        enumList
          .map((s) => (typeof s === 'string' ? s.trim() : String(s && s.id ? s.id : '').trim()))
          .filter(Boolean)
      );
      for (const st of smStates) {
        if (!enumStates.has(st)) {
          pushViolation('B3', 'src/generated/enums.gen.ts', `missing status "${st}" for entity "${entity}" in STATUS_ENUMS`);
        }
      }
      for (const st of enumStates) {
        if (!smStates.has(st)) {
          pushViolation('B3', 'src/generated/enums.gen.ts', `extra status "${st}" for entity "${entity}" in STATUS_ENUMS`);
        }
      }
    }
    for (const entity of Object.keys(statusEnums)) {
      if (!smEntitySet.has(entity)) {
        pushViolation('B3', 'src/generated/enums.gen.ts', `extra STATUS_ENUMS entity not in state-machines.config.gen.json: ${entity}`);
      }
    }
  }

  let permissions = [];
  if (!fs.existsSync(permissionsPath)) {
    pushViolation('B3', 'src/generated/permissions.config.gen.json', 'missing permissions.config.gen.json');
  } else {
    try {
      const parsed = readJsonFile(permissionsPath);
      if (!Array.isArray(parsed)) {
        pushViolation('B3', 'src/generated/permissions.config.gen.json', 'permissions.config.gen.json must be an array');
      } else {
        permissions = parsed;
      }
    } catch (err) {
      pushViolation('B3', 'src/generated/permissions.config.gen.json', `invalid JSON: ${err.message}`);
    }
  }

  if (roleEnumIds.size > 0 || fs.existsSync(enumsPath)) {
    for (const route of pcRoutes) {
      for (const role of Array.isArray(route.roles) ? route.roles : []) {
        if (!roleEnumIds.has(role)) {
          pushViolation('B3', 'src/generated/pcRoutes.gen.ts', `PC route ${route.id} references unknown role: ${role}`);
        }
      }
    }
    for (const route of h5Routes) {
      for (const role of Array.isArray(route.roles) ? route.roles : []) {
        if (!roleEnumIds.has(role)) {
          pushViolation('B3', 'src/generated/h5Routes.gen.ts', `H5 route ${route.id} references unknown role: ${role}`);
        }
      }
    }
    for (const perm of permissions) {
      const roleId = getPermissionRoleId(perm);
      if (roleId && !roleEnumIds.has(roleId)) {
        pushViolation('B3', 'src/generated/permissions.config.gen.json', `permissions.config.gen.json references unknown role: ${roleId}`);
      }
    }
  }

  let manifestFileCount = 0;
  if (!fs.existsSync(manifestPath)) {
    pushViolation('B4-MISSING', 'src/generated/manifest.gen.json', 'missing manifest.gen.json');
  } else {
    let manifest;
    try {
      manifest = readJsonFile(manifestPath);
    } catch (err) {
      pushViolation('B4-TAMPER', 'src/generated/manifest.gen.json', `invalid manifest JSON: ${err.message}`);
      manifest = null;
    }

    if (manifest) {
      if (manifest.generatorVersion !== GENERATOR_VERSION) {
        pushViolation(
          'B4-VERSION',
          'src/generated/manifest.gen.json',
          `generatorVersion mismatch: expected ${GENERATOR_VERSION}, got ${manifest.generatorVersion}`
        );
      }

      const expectedBlueprintHash = sha256(blueprintRaw);
      if (manifest.blueprintSha256 !== expectedBlueprintHash) {
        pushViolation(
          'B4-HASH',
          'src/generated/manifest.gen.json',
          `blueprintSha256 mismatch: expected ${expectedBlueprintHash}, got ${manifest.blueprintSha256}`
        );
      }

      const expectedMobileHash = sha256(mobileRaw);
      const expectedPcHash = sha256(archRaw);
      const regHashes = manifest.registrySha256 && typeof manifest.registrySha256 === 'object' ? manifest.registrySha256 : {};
      if (regHashes.mobile !== expectedMobileHash) {
        pushViolation(
          'B4-HASH',
          'src/generated/manifest.gen.json',
          `registrySha256.mobile mismatch: expected ${expectedMobileHash}, got ${regHashes.mobile}`
        );
      }
      if (regHashes.pc !== expectedPcHash) {
        pushViolation(
          'B4-HASH',
          'src/generated/manifest.gen.json',
          `registrySha256.pc mismatch: expected ${expectedPcHash}, got ${regHashes.pc}`
        );
      }

      const listedFiles = Array.isArray(manifest.files) ? manifest.files : [];
      manifestFileCount = listedFiles.length;
      const listedRelPaths = new Set();
      for (const entry of listedFiles) {
        const relPath = String(entry && entry.path ? entry.path : '').trim();
        if (!relPath) {
          pushViolation('B4-TAMPER', 'src/generated/manifest.gen.json', 'manifest entry missing path');
          continue;
        }
        listedRelPaths.add(toPosix(relPath));
        const fullPath = path.join(resolvedOutDir, relPath);
        if (!fs.existsSync(fullPath)) {
          pushViolation('B4-MISSING', relPath, `manifest file missing on disk: ${relPath}`);
          continue;
        }
        const liveHash = sha256(fs.readFileSync(fullPath, 'utf8'));
        if (liveHash !== entry.sha256) {
          pushViolation('B4-TAMPER', relPath, `sha256 mismatch for ${relPath}: expected ${entry.sha256}, got ${liveHash}`);
        }
      }

      const diskGenFiles = listFilesRecursive(genDir, resolvedOutDir);
      for (const relPath of diskGenFiles) {
        if (relPath === 'src/generated/manifest.gen.json') {
          continue;
        }
        if (!listedRelPaths.has(relPath)) {
          pushViolation('B4-ORPHAN', relPath, `orphan file in src/generated not listed in manifest: ${relPath}`);
        }
      }
    }
  }

  return {
    violations,
    summary: {
      pcRoutes: pcRoutes.length,
      h5Routes: h5Routes.length,
      statusEntities: Object.keys(statusEnums).length,
      roles: roleEnumIds.size,
      manifestFiles: manifestFileCount
    }
  };
}

function discoverV2Blueprints(root) {
  const dir = path.join(root, 'tests', 'fixtures', 'blueprints');
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (!name.endsWith('.blueprint.json')) {
      continue;
    }
    const fullPath = path.join(dir, name);
    const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
    if (parsed && (parsed.schemaVersion === '2.0.0' || parsed.schemaVersion === '2.1.0')) {
      results.push({ name, id: String(parsed.id || path.basename(name, '.blueprint.json')), fullPath });
    }
  }
  return results;
}

function assertCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function runNormalMode(root) {
  const blueprints = discoverV2Blueprints(root);
  let checkedArtifacts = 0;

  for (const bp of blueprints) {
    const tmpDir = path.join(os.tmpdir(), `verify-bp-compiler-${process.pid}-${bp.id}`);
    try {
      compileBlueprintV2({ root, blueprintPath: bp.fullPath, outDir: tmpDir });
      const firstCheck = verifyCompiledBlueprint({ root, blueprintPath: bp.fullPath, outDir: tmpDir });
      assertCondition(
        firstCheck.violations.length === 0,
        `${bp.name} failed B2/B3/B4: ${JSON.stringify(firstCheck.violations)}`
      );

      const secondCompile = compileBlueprintV2({ root, blueprintPath: bp.fullPath, outDir: tmpDir });
      const expectedUnchanged = secondCompile.manifest.files.length + 1;
      assertCondition(
        secondCompile.writtenFiles.length === 0 && secondCompile.unchangedFiles.length === expectedUnchanged,
        `${bp.name} idempotency failed: written=${secondCompile.writtenFiles.length}, unchanged=${secondCompile.unchangedFiles.length}, expected=${expectedUnchanged}`
      );

      const dryRun = compileBlueprintV2({ root, blueprintPath: bp.fullPath, outDir: tmpDir, checkOnly: true });
      assertCondition(
        dryRun.drift.length === 0,
        `${bp.name} --check drift detected: ${JSON.stringify(dryRun.drift)}`
      );

      const extFile = path.join(tmpDir, 'src', 'extensions', 'index.ts');
      const sentinel = '\nexport const VERIFY_COMPILER_SENTINEL = true;\n';
      fs.appendFileSync(extFile, sentinel, 'utf8');
      const thirdCompile = compileBlueprintV2({ root, blueprintPath: bp.fullPath, outDir: tmpDir });
      const extAfter = fs.readFileSync(extFile, 'utf8');
      assertCondition(
        extAfter.includes('VERIFY_COMPILER_SENTINEL = true') &&
          thirdCompile.preservedExtensions.includes('src/extensions/index.ts'),
        `${bp.name} extension preservation failed`
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  const artifactsRoot = path.join(root, 'artifacts', 'compiled-blueprints');
  if (fs.existsSync(artifactsRoot)) {
    const bpById = new Map(blueprints.map((b) => [b.id, b]));
    for (const entry of fs.readdirSync(artifactsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        continue;
      }
      const match = bpById.get(entry.name);
      if (!match) {
        continue;
      }
      const artifactDir = path.join(artifactsRoot, entry.name);
      const res = verifyCompiledBlueprint({ root, blueprintPath: match.fullPath, outDir: artifactDir });
      assertCondition(
        res.violations.length === 0,
        `artifacts/compiled-blueprints/${entry.name} failed: ${JSON.stringify(res.violations)}`
      );
      checkedArtifacts += 1;
    }
  }

  console.log(
    `PASS verify-blueprint-compiler (${blueprints.length} v2/v2.1 blueprint(s), B2+B3+B4, idempotent+check+ext, artifacts=${checkedArtifacts})`
  );
}

function runSelfTest(root) {
  const bpPath = path.join(root, 'tests', 'fixtures', 'blueprints', 'fixture-standard.blueprint.json');
  const tmpDir = path.join(os.tmpdir(), `verify-bp-compiler-selftest-${process.pid}`);

  try {
    compileBlueprintV2({ root, blueprintPath: bpPath, outDir: tmpDir });

    const positive = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    assertCondition(
      positive.violations.length === 0,
      `positive probe failed: ${JSON.stringify(positive.violations)}`
    );

    const second = compileBlueprintV2({ root, blueprintPath: bpPath, outDir: tmpDir });
    const expectedUnchanged = second.manifest.files.length + 1;
    assertCondition(
      second.writtenFiles.length === 0 && second.unchangedFiles.length === expectedUnchanged,
      `idempotency probe failed: written=${second.writtenFiles.length}, unchanged=${second.unchangedFiles.length}, expected=${expectedUnchanged}`
    );

    const extFile = path.join(tmpDir, 'src', 'extensions', 'index.ts');
    fs.appendFileSync(extFile, '\nexport const SELF_TEST_SENTINEL = 1;\n', 'utf8');
    const afterExt = compileBlueprintV2({ root, blueprintPath: bpPath, outDir: tmpDir });
    assertCondition(
      fs.readFileSync(extFile, 'utf8').includes('SELF_TEST_SENTINEL = 1') &&
        afterExt.preservedExtensions.includes('src/extensions/index.ts'),
      'extension preservation probe failed'
    );

    const h5RoutesPath = path.join(tmpDir, 'src', 'generated', 'h5Routes.gen.ts');
    const h5Orig = fs.readFileSync(h5RoutesPath, 'utf8');
    fs.writeFileSync(h5RoutesPath, h5Orig.replace(/"templateId":\s*"[^"]+"/, '"templateId": "TPL-999"'), 'utf8');
    const b2Probe = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    fs.writeFileSync(h5RoutesPath, h5Orig, 'utf8');
    assertCondition(
      b2Probe.violations.some((v) => v.code === 'B2'),
      `B2 negative probe did not emit B2: ${JSON.stringify(b2Probe.violations)}`
    );

    const enumsPath = path.join(tmpDir, 'src', 'generated', 'enums.gen.ts');
    const enumsOrig = fs.readFileSync(enumsPath, 'utf8');
    fs.writeFileSync(enumsPath, enumsOrig.replace('"pending_approval"', '"tampered_state"'), 'utf8');
    const b3Probe = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    fs.writeFileSync(enumsPath, enumsOrig, 'utf8');
    assertCondition(
      b3Probe.violations.some((v) => v.code === 'B3'),
      `B3 negative probe did not emit B3: ${JSON.stringify(b3Probe.violations)}`
    );

    const typesPath = path.join(tmpDir, 'src', 'generated', 'types.gen.ts');
    const typesOrig = fs.readFileSync(typesPath, 'utf8');
    fs.writeFileSync(typesPath, `${typesOrig}\nexport type TamperedType = string;\n`, 'utf8');
    const b4TamperProbe = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    fs.writeFileSync(typesPath, typesOrig, 'utf8');
    assertCondition(
      b4TamperProbe.violations.some((v) => v.code === 'B4-TAMPER'),
      `B4-TAMPER negative probe did not emit B4-TAMPER: ${JSON.stringify(b4TamperProbe.violations)}`
    );

    const orphanPath = path.join(tmpDir, 'src', 'generated', 'orphan.gen.ts');
    fs.writeFileSync(orphanPath, 'export const ORPHAN = true;\n', 'utf8');
    const b4OrphanProbe = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    fs.rmSync(orphanPath, { force: true });
    assertCondition(
      b4OrphanProbe.violations.some((v) => v.code === 'B4-ORPHAN'),
      `B4-ORPHAN negative probe did not emit B4-ORPHAN: ${JSON.stringify(b4OrphanProbe.violations)}`
    );

    const sneakyPath = path.join(tmpDir, 'src', 'generated', 'sneaky.ts');
    fs.writeFileSync(sneakyPath, 'export const SNEAKY = true;\n', 'utf8');
    const sneakyVerify = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    const sneakyCheck = compileBlueprintV2({ root, blueprintPath: bpPath, outDir: tmpDir, checkOnly: true });
    const sneakyStillExists = fs.existsSync(sneakyPath);
    fs.rmSync(sneakyPath, { force: true });
    assertCondition(
      sneakyVerify.violations.some((v) => v.code === 'B4-ORPHAN' && v.file === 'src/generated/sneaky.ts'),
      `sneaky.ts negative probe did not emit B4-ORPHAN: ${JSON.stringify(sneakyVerify.violations)}`
    );
    assertCondition(
      sneakyCheck.ok === false &&
        sneakyCheck.drift.some((d) => d.kind === 'orphaned' && d.path === 'src/generated/sneaky.ts'),
      `sneaky.ts --check probe did not report orphaned drift: ${JSON.stringify(sneakyCheck.drift)}`
    );
    assertCondition(
      sneakyStillExists,
      'sneaky.ts --check probe must remain read-only and must not delete orphaned files'
    );

    const acceptancePath = path.join(tmpDir, 'src', 'generated', 'acceptance.gen.spec.mjs');
    const acceptanceRaw = execFileSync(process.execPath, [acceptancePath], { encoding: 'utf8' });
    const acceptanceSummary = JSON.parse(acceptanceRaw.trim());
    assertCondition(
      acceptanceSummary.ok === true &&
        acceptanceSummary.runtimeTransitionsTested > 0 &&
        acceptanceSummary.negativeRoleAssertions > 0 &&
        acceptanceSummary.negativeTransitionAssertions > 0,
      `acceptance runtime probe failed: ${acceptanceRaw}`
    );

    const manifestPath = path.join(tmpDir, 'src', 'generated', 'manifest.gen.json');
    const manifestOrig = fs.readFileSync(manifestPath, 'utf8');
    const manifestObj = JSON.parse(manifestOrig);
    manifestObj.blueprintSha256 = '0'.repeat(64);
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifestObj, null, 2)}\n`, 'utf8');
    const b4HashProbe = verifyCompiledBlueprint({ root, blueprintPath: bpPath, outDir: tmpDir });
    fs.writeFileSync(manifestPath, manifestOrig, 'utf8');
    assertCondition(
      b4HashProbe.violations.some((v) => v.code === 'B4-HASH'),
      `B4-HASH negative probe did not emit B4-HASH: ${JSON.stringify(b4HashProbe.violations)}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('SELF-TEST PASSED: verify-blueprint-compiler (pos+B2+B3+B4-TAMPER+B4-ORPHAN+SNEAKY-ORPHAN+ACCEPTANCE+B4-HASH)');
}

const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const root = process.cwd();
  const selfTest = process.argv.includes('--self-test');
  try {
    if (selfTest) {
      runSelfTest(root);
    } else {
      runNormalMode(root);
    }
  } catch (err) {
    console.error(`FAIL verify-blueprint-compiler: ${err && err.message ? err.message : String(err)}`);
    process.exit(1);
  }
}
