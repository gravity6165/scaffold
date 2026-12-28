import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const INSTANTIATE_SCRIPT = path.join(ROOT, 'scripts', 'instantiate-demo.mjs');

export function listBlindTestBlueprints(rootDir = ROOT) {
  const dir = path.join(rootDir, 'overnight-lab', 'blind-tests');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.blueprint.json'))
    .sort()
    .map((f) => path.join(dir, f));
}

function resolveTscBin(rootDir, instDir, appRel) {
  const candidates = [
    path.join(instDir, appRel, 'node_modules', '.bin', 'tsc'),
    path.join(rootDir, appRel, 'node_modules', '.bin', 'tsc'),
    path.join(rootDir, 'node_modules', '.bin', 'tsc')
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

export function checkBlueprintInstantiate(blueprintPath, outDir) {
  execFileSync(process.execPath, [INSTANTIATE_SCRIPT, '--blueprint', blueprintPath, '--out', outDir], {
    cwd: ROOT,
    stdio: 'pipe',
    env: process.env
  });
  return {
    pcGenerated: fs.existsSync(path.join(outDir, 'apps', 'pc-admin', 'src', 'generated', 'mockSeed.gen.ts')),
    h5Generated: fs.existsSync(path.join(outDir, 'apps', 'h5-mobile', 'src', 'generated', 'mockSeed.gen.ts'))
  };
}

function runAppTypecheck(tscBin, appDir) {
  execFileSync(tscBin, ['--noEmit'], {
    cwd: appDir,
    stdio: 'pipe',
    env: process.env
  });
}

export function runAllBlindTestsCheck(options = {}) {
  const rootDir = options.rootDir || ROOT;
  const requireTsc = Boolean(options.requireTsc);
  const skipTsc = Boolean(options.skipTsc);
  const blueprints = listBlindTestBlueprints(rootDir);
  if (blueprints.length === 0) {
    return { ok: false, results: [], errors: ['No blueprints found in overnight-lab/blind-tests/'] };
  }
  const results = [];
  const errors = [];
  for (const bp of blueprints) {
    const slug = path.basename(bp, '.blueprint.json');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `bt-compile-${slug}-`));
    const entry = { slug, instantiate: false, pcTsc: 'skipped', h5Tsc: 'skipped' };
    try {
      const gen = checkBlueprintInstantiate(bp, tmpDir);
      if (!gen.pcGenerated || !gen.h5Generated) {
        throw new Error(`Missing generated mockSeed.gen.ts (pc=${gen.pcGenerated} h5=${gen.h5Generated})`);
      }
      entry.instantiate = true;
      if (!skipTsc) {
        for (const [key, appRel] of [['pcTsc', 'apps/pc-admin'], ['h5Tsc', 'apps/h5-mobile']]) {
          const appDir = path.join(tmpDir, appRel);
          if (!fs.existsSync(path.join(appDir, 'tsconfig.json'))) {
            entry[key] = 'no-tsconfig';
            continue;
          }
          const tscBin = resolveTscBin(rootDir, tmpDir, appRel);
          if (!tscBin) {
            if (requireTsc) {
              throw new Error(`tsc binary not found for ${appRel}`);
            }
            entry[key] = 'skipped-no-tsc';
            continue;
          }
          runAppTypecheck(tscBin, appDir);
          entry[key] = 'pass';
        }
      }
    } catch (err) {
      errors.push(`${slug}: ${err.message}`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
    results.push(entry);
  }
  return { ok: errors.length === 0, results, errors };
}

function runSelfTest() {
  const badDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-compile-red-'));
  let redFailedAsExpected = false;
  try {
    const badBp = path.join(badDir, 'broken.blueprint.json');
    const badOut = path.join(badDir, 'out');
    fs.writeFileSync(badBp, JSON.stringify({ slug: 'broken', entities: 'invalid' }));
    try {
      checkBlueprintInstantiate(badBp, badOut);
    } catch {
      redFailedAsExpected = true;
    }
  } finally {
    fs.rmSync(badDir, { recursive: true, force: true });
  }
  const greenResult = runAllBlindTestsCheck({ rootDir: ROOT, skipTsc: true });
  const ok = redFailedAsExpected && greenResult.ok;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} verify-blind-tests-compile self-test (redBroken=${redFailedAsExpected} greenCount=${greenResult.results.length} greenOk=${greenResult.ok})`
  );
  if (!greenResult.ok) {
    for (const err of greenResult.errors) {
      console.error(`  ${err}`);
    }
  }
  process.exit(ok ? 0 : 1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
  }
  const requireTsc = process.argv.includes('--require-tsc');
  const result = runAllBlindTestsCheck({ rootDir: ROOT, requireTsc });
  for (const r of result.results) {
    console.log(`${r.instantiate ? 'PASS' : 'FAIL'} ${r.slug} (instantiate=${r.instantiate} pcTsc=${r.pcTsc} h5Tsc=${r.h5Tsc})`);
  }
  if (!result.ok) {
    for (const err of result.errors) {
      console.error(`FAIL ${err}`);
    }
    process.exit(1);
  }
  console.log(`PASS verify-blind-tests-compile (${result.results.length}/${result.results.length} blueprints clean)`);
}
