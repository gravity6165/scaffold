import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const INSTANTIATE_SCRIPT = path.join(ROOT, 'scripts', 'instantiate-demo.mjs');

export function listBlindTestBlueprints(rootDir = ROOT) {
  const dir = path.join(rootDir, 'tests', 'fixtures', 'blueprints');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.blueprint.json'))
    .sort()
    .map((f) => path.join(dir, f));
}

function resolveTscBin(rootDir, instDir, appRel) {
  const candidates = [
    path.join(instDir, appRel, 'node_modules', 'typescript', 'bin', 'tsc'),
    path.join(rootDir, appRel, 'node_modules', 'typescript', 'bin', 'tsc'),
    path.join(rootDir, 'node_modules', 'typescript', 'bin', 'tsc'),
    path.join(instDir, appRel, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc'),
    path.join(rootDir, appRel, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc'),
    path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc')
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

async function checkBlueprintInstantiateAsync(blueprintPath, outDir) {
  await execFileAsync(process.execPath, [INSTANTIATE_SCRIPT, '--blueprint', blueprintPath, '--out', outDir], {
    cwd: ROOT,
    env: process.env,
    maxBuffer: 10 * 1024 * 1024
  });
  return {
    pcGenerated: fs.existsSync(path.join(outDir, 'apps', 'pc-admin', 'src', 'generated', 'mockSeed.gen.ts')),
    h5Generated: fs.existsSync(path.join(outDir, 'apps', 'h5-mobile', 'src', 'generated', 'mockSeed.gen.ts'))
  };
}

async function runAppTypecheckAsync(tscBin, appDir, rootDir, instDir, appRel) {
  let tmpCfg = null;
  const extraArgs = [];
  if (!fs.existsSync(path.join(instDir, 'node_modules'))) {
    const rootNm = path.join(rootDir, 'node_modules').replace(/\\/g, '/');
    const appNm = path.join(rootDir, appRel, 'node_modules').replace(/\\/g, '/');
    const baseCfg = JSON.parse(fs.readFileSync(path.join(appDir, 'tsconfig.json'), 'utf8'));
    tmpCfg = path.join(appDir, '.tsconfig.ci-fallback.json');
    const merged = {
      extends: './tsconfig.json',
      compilerOptions: {
        baseUrl: '.',
        typeRoots: [`${appNm}/@types`, `${rootNm}/@types`],
        paths: {
          ...(baseCfg.compilerOptions?.paths || {}),
          '*': [`${appNm}/@types/*`, `${appNm}/*`, `${rootNm}/@types/*`, `${rootNm}/*`]
        }
      }
    };
    fs.writeFileSync(tmpCfg, JSON.stringify(merged, null, 2), 'utf8');
    extraArgs.push('-p', tmpCfg);
  }
  try {
    if (tscBin.endsWith(path.join('typescript', 'bin', 'tsc'))) {
      await execFileAsync(process.execPath, [tscBin, '--noEmit', ...extraArgs], {
        cwd: appDir,
        env: process.env,
        maxBuffer: 10 * 1024 * 1024
      });
      return;
    }
    await execFileAsync(tscBin, ['--noEmit', ...extraArgs], {
      cwd: appDir,
      env: process.env,
      shell: process.platform === 'win32' && tscBin.endsWith('.cmd'),
      maxBuffer: 10 * 1024 * 1024
    });
  } finally {
    if (tmpCfg && fs.existsSync(tmpCfg)) {
      fs.rmSync(tmpCfg, { force: true });
    }
  }
}

async function checkOneBlueprint(bp, { rootDir, requireTsc, skipTsc }) {
  const slug = path.basename(bp, '.blueprint.json');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `bt-compile-${slug}-`));
  const entry = { slug, instantiate: false, pcTsc: 'skipped', h5Tsc: 'skipped' };
  let error = null;
  try {
    const gen = await checkBlueprintInstantiateAsync(bp, tmpDir);
    if (!gen.pcGenerated || !gen.h5Generated) {
      throw new Error(`Missing generated mockSeed.gen.ts (pc=${gen.pcGenerated} h5=${gen.h5Generated})`);
    }
    entry.instantiate = true;
    if (!skipTsc) {
      await Promise.all([['pcTsc', 'apps/pc-admin'], ['h5Tsc', 'apps/h5-mobile']].map(async ([key, appRel]) => {
        const appDir = path.join(tmpDir, appRel);
        if (!fs.existsSync(path.join(appDir, 'tsconfig.json'))) {
          entry[key] = 'no-tsconfig';
          return;
        }
        const tscBin = resolveTscBin(rootDir, tmpDir, appRel);
        if (!tscBin) {
          if (requireTsc) {
            throw new Error(`tsc binary not found for ${appRel}`);
          }
          entry[key] = 'skipped-no-tsc';
          return;
        }
        await runAppTypecheckAsync(tscBin, appDir, rootDir, tmpDir, appRel);
        entry[key] = 'pass';
      }));
    }
  } catch (err) {
    error = `${slug}: ${err.message}`;
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      void 0;
    }
  }
  return { entry, error };
}

export async function runAllBlindTestsCheck(options = {}) {
  const rootDir = options.rootDir || ROOT;
  const requireTsc = Boolean(options.requireTsc);
  const skipTsc = Boolean(options.skipTsc);
  const concurrency = Math.max(1, Number(options.concurrency) || Math.max(1, Math.floor(os.cpus().length / 2)));
  const blueprints = listBlindTestBlueprints(rootDir);
  if (blueprints.length === 0) {
    return { ok: false, results: [], errors: ['No synthetic fixture blueprints found in tests/fixtures/blueprints/'] };
  }
  const results = new Array(blueprints.length);
  const errors = [];
  let cursor = 0;
  async function worker() {
    while (cursor < blueprints.length) {
      const idx = cursor;
      cursor += 1;
      const out = await checkOneBlueprint(blueprints[idx], { rootDir, requireTsc, skipTsc });
      results[idx] = out.entry;
      if (out.error) errors.push(out.error);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, blueprints.length) }, () => worker()));
  return { ok: errors.length === 0, results, errors };
}

async function runSelfTest() {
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
  const greenResult = await runAllBlindTestsCheck({ rootDir: ROOT, skipTsc: true });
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
    runSelfTest().catch((e) => { console.error(e); process.exit(1); });
  } else {
    const requireTsc = process.argv.includes('--require-tsc');
    const concFlag = process.argv.find((a) => a.startsWith('--concurrency='));
    const concurrency = concFlag ? Number(concFlag.split('=')[1]) : undefined;
    runAllBlindTestsCheck({ rootDir: ROOT, requireTsc, concurrency }).then((result) => {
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
    }).catch((e) => { console.error(e); process.exit(1); });
  }
}
