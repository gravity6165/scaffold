import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileBlueprintV2 } from './compose-from-blueprint.mjs';

const SHELL_IMPORT_RE = /(@\/components\/archetypes|components\/archetypes|UniversalSurfaceEngine)/;

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function listCodeFilesRecursive(dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listCodeFilesRecursive(full));
    } else if (entry.isFile() && /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results.sort();
}

export function verifyZone0Integrity(rootDir, manifest) {
  const violations = [];
  const entries = Array.isArray(manifest?.zone0Files) ? manifest.zone0Files : [];
  if (entries.length === 0) {
    violations.push({
      code: 'B6-ZONE0-TAMPER',
      path: 'src/generated/manifest.gen.json#zone0Files',
      message: 'manifest.gen.json is missing non-empty zone0Files[] SHA-256 lock.'
    });
    return violations;
  }

  for (const item of entries) {
    if (!item || typeof item.path !== 'string' || typeof item.sha256 !== 'string') {
      violations.push({
        code: 'B6-ZONE0-TAMPER',
        path: 'src/generated/manifest.gen.json#zone0Files',
        message: 'zone0Files entry is missing path or sha256.'
      });
      continue;
    }
    const abs = path.join(rootDir, item.path);
    if (!fs.existsSync(abs)) {
      violations.push({
        code: 'B6-ZONE0-TAMPER',
        path: item.path,
        message: `Locked Zone-0 file missing on disk: ${item.path}`
      });
      continue;
    }
    const actualHash = sha256Buffer(fs.readFileSync(abs));
    if (actualHash !== item.sha256) {
      violations.push({
        code: 'B6-ZONE0-TAMPER',
        path: item.path,
        message: `Zone-0 SHA-256 mismatch for ${item.path} (expected ${item.sha256.slice(0, 12)}, got ${actualHash.slice(0, 12)}).`
      });
    }
  }

  return violations;
}

export function verifyCompiledRouteImports(compiledDir) {
  const violations = [];
  const routesDir = path.join(compiledDir, 'src', 'routes');
  const routeFiles = listCodeFilesRecursive(routesDir);
  for (const file of routeFiles) {
    const rel = path.relative(compiledDir, file).replace(/\\/g, '/');
    const src = fs.readFileSync(file, 'utf8');
    if (!SHELL_IMPORT_RE.test(src)) {
      violations.push({
        code: 'B6-NO-SHELL-IMPORT',
        path: rel,
        message: `Compiled route "${rel}" must import from @/components/archetypes or UniversalSurfaceEngine.`
      });
    }
  }
  return violations;
}

export function verifyTemplateReuse({ rootDir, compiledDir }) {
  const manifestPath = path.join(compiledDir, 'src', 'generated', 'manifest.gen.json');
  if (!fs.existsSync(manifestPath)) {
    return {
      ok: false,
      violations: [
        {
          code: 'B6-ZONE0-TAMPER',
          path: path.relative(rootDir, manifestPath).replace(/\\/g, '/'),
          message: 'manifest.gen.json not found in compiled output.'
        }
      ]
    };
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const violations = [
    ...verifyZone0Integrity(rootDir, manifest),
    ...verifyCompiledRouteImports(compiledDir)
  ];
  return {
    ok: violations.length === 0,
    zone0Count: Array.isArray(manifest.zone0Files) ? manifest.zone0Files.length : 0,
    violations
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

function runSelfTest(root) {
  const blueprints = discoverV2Blueprints(root);
  if (blueprints.length === 0) {
    console.error('SELF-TEST FAILED: no v2/v2.1 blueprints found for verify-template-reuse');
    process.exit(1);
  }
  const bp = blueprints[0];
  const tmpDir = path.join(os.tmpdir(), `verify-template-reuse-selftest-${process.pid}`);
  try {
    compileBlueprintV2({ root, blueprintPath: bp.fullPath, outDir: tmpDir });

    const clean = verifyTemplateReuse({ rootDir: root, compiledDir: tmpDir });
    if (!clean.ok) {
      console.error('SELF-TEST FAILED (clean probe):', JSON.stringify(clean.violations, null, 2));
      process.exit(1);
    }

    const manifestPath = path.join(tmpDir, 'src', 'generated', 'manifest.gen.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const tamperedManifest = {
      ...manifest,
      zone0Files: manifest.zone0Files.map((item, idx) =>
        idx === 0 ? { ...item, sha256: '0'.repeat(64) } : item
      )
    };
    fs.writeFileSync(manifestPath, JSON.stringify(tamperedManifest, null, 2), 'utf8');
    const tamperRes = verifyTemplateReuse({ rootDir: root, compiledDir: tmpDir });
    if (!tamperRes.violations.some((v) => v.code === 'B6-ZONE0-TAMPER')) {
      console.error('SELF-TEST FAILED: expected B6-ZONE0-TAMPER on tampered zone0 sha256');
      process.exit(1);
    }
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');

    const badRouteDir = path.join(tmpDir, 'src', 'routes');
    fs.mkdirSync(badRouteDir, { recursive: true });
    fs.writeFileSync(
      path.join(badRouteDir, 'KnockoffPage.tsx'),
      'export function KnockoffPage() { return <div>custom</div>; }\n',
      'utf8'
    );
    const importRes = verifyTemplateReuse({ rootDir: root, compiledDir: tmpDir });
    if (!importRes.violations.some((v) => v.code === 'B6-NO-SHELL-IMPORT')) {
      console.error('SELF-TEST FAILED: expected B6-NO-SHELL-IMPORT on raw route without shell import');
      process.exit(1);
    }

    console.log(
      `SELF-TEST PASSED: verify-template-reuse clean (${clean.zone0Count} zone0 files) and caught B6-ZONE0-TAMPER + B6-NO-SHELL-IMPORT`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function runNormal(root) {
  const blueprints = discoverV2Blueprints(root);
  let totalZone0 = 0;
  const allViolations = [];

  for (const bp of blueprints) {
    const tmpDir = path.join(os.tmpdir(), `verify-template-reuse-${process.pid}-${bp.id}`);
    try {
      compileBlueprintV2({ root, blueprintPath: bp.fullPath, outDir: tmpDir });
      const res = verifyTemplateReuse({ rootDir: root, compiledDir: tmpDir });
      totalZone0 += res.zone0Count;
      allViolations.push(...res.violations);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  const artifactsRoot = path.join(root, 'artifacts', 'compiled-blueprints');
  if (fs.existsSync(artifactsRoot)) {
    for (const entry of fs.readdirSync(artifactsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) {
        continue;
      }
      const artifactDir = path.join(artifactsRoot, entry.name);
      const res = verifyTemplateReuse({ rootDir: root, compiledDir: artifactDir });
      allViolations.push(...res.violations);
    }
  }

  if (allViolations.length > 0) {
    for (const v of allViolations) {
      console.error(`[${v.code}] ${v.path} | ${v.message}`);
    }
    process.exit(1);
  }

  console.log(
    `PASS verify-template-reuse (${blueprints.length} blueprint(s), ${totalZone0} zone0 SHA-256 locks verified)`
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const root = process.cwd();
  if (process.argv.includes('--self-test')) {
    runSelfTest(root);
  } else {
    runNormal(root);
  }
}
