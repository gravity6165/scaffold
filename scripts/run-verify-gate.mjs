import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildGapReport,
  createGapEntry,
  parseJsonCliFlags,
  writeGapReport
} from './lib/gate-gap-report.mjs';

const __filename = fileURLToPath(import.meta.url);
const root = process.cwd();
const argv = process.argv.slice(2);
const selfTest = argv.includes('--self-test');
const fullMode = argv.includes('--full');
const { jsonStdout, jsonOut } = parseJsonCliFlags(argv);

function parseSinceFlag(argsList) {
  if (fullMode) return null;
  for (let i = 0; i < argsList.length; i += 1) {
    const a = argsList[i];
    if (a === '--since') {
      const next = argsList[i + 1];
      return next && !next.startsWith('--') ? next : 'origin/main';
    }
    if (a.startsWith('--since=')) {
      return a.slice('--since='.length) || 'origin/main';
    }
  }
  return null;
}

const sinceRef = parseSinceFlag(argv);

const PURE_STATIC_GATES = {
  'scripts/verify-no-comments.mjs': ['apps', 'scripts'],
  'scripts/verify-copy-wall.mjs': ['apps'],
  'scripts/verify-pc-ui-hygiene.mjs': ['apps/pc-admin'],
  'scripts/verify-h5-ui-hygiene.mjs': ['apps/h5-mobile'],
  'scripts/verify-menu-srp.mjs': ['apps/pc-admin', 'contracts'],
  'scripts/verify-screen-srp.mjs': ['apps/h5-mobile', 'contracts'],
  'scripts/verify-domain-model.mjs': ['blueprints', 'contracts'],
  'scripts/verify-data-integrity.mjs': ['blueprints', 'contracts'],
  'scripts/verify-spec-sync.mjs': ['contracts', 'docs'],
  'scripts/verify-qa-hud-parity.mjs': ['apps/pc-admin', 'apps/h5-mobile'],
  'scripts/verify-retired-slug-guard.mjs': ['scripts', 'blueprints', 'overnight-lab', '.github'],
  'scripts/verify-visual-qa-redlines.mjs': ['apps/pc-admin', 'apps/h5-mobile', 'scripts'],
  'scripts/verify-batch1-contracts.mjs': ['contracts'],
  'scripts/verify-batch2-pc.mjs': ['apps/pc-admin', 'contracts'],
  'scripts/verify-batch3-h5.mjs': ['apps/h5-mobile', 'contracts'],
  'scripts/verify-seed-domain-purity.mjs': ['blueprints', 'overnight-lab/blind-tests', 'scripts/lib'],
  'scripts/verify-core-mutations.mjs': ['scripts/lib'],
  'scripts/verify-monolith-boundaries.mjs': ['scripts/compose', 'scripts/compose-from-blueprint.mjs', 'apps/pc-admin/src/components/runtime'],
  'scripts/verify-template-freeze.mjs': ['apps/pc-admin/src/app/(admin)/templates', 'apps/h5-mobile/src/views/runtime', 'contracts']
};

export function normalizePluginGates(parsed = {}) {
  const merged = [];
  const rawList = [
    ...(Array.isArray(parsed.plugins) ? parsed.plugins : []),
    ...(Array.isArray(parsed.extraGates) ? parsed.extraGates : [])
  ];
  for (const item of rawList) {
    if (typeof item === 'string' && item.trim().length > 0) {
      const cleaned = item.trim();
      if (!merged.includes(cleaned)) {
        merged.push(cleaned);
      }
    }
  }
  return merged;
}

function loadConfig() {
  const cfgPath = path.join(root, 'scaffold.config.json');
  if (!fs.existsSync(cfgPath)) {
    return {
      surfaces: { pc: true, h5: true },
      plugins: []
    };
  }
  const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  return {
    surfaces: { pc: true, h5: true, ...(parsed.surfaces || {}) },
    plugins: normalizePluginGates(parsed)
  };
}

export function getGateScripts(config = loadConfig()) {
  const scripts = [
    'scripts/verify-no-comments.mjs',
    'scripts/verify-copy-wall.mjs',
    'scripts/verify-menu-srp.mjs',
    'scripts/verify-domain-model.mjs',
    'scripts/verify-data-integrity.mjs',
    'scripts/verify-spec-sync.mjs',
    'scripts/verify-qa-hud-parity.mjs',
    'scripts/verify-domain-modeling-srp.mjs',
    'scripts/verify-domain-blueprints.mjs',
    'scripts/verify-business-invariants.mjs',
    'scripts/verify-blueprint-compiler.mjs',
    'scripts/verify-template-reuse.mjs',
    'scripts/verify-archetype-intelligence.mjs',
    'scripts/verify-p2-polish-gates.mjs',
    'scripts/verify-batch1-contracts.mjs',
    'scripts/verify-batch2-pc.mjs',
    'scripts/verify-batch3-h5.mjs',
    'scripts/verify-round-a-rsi.mjs',
    'scripts/verify-formal-invariants.mjs',
    'scripts/verify-runtime-safety.mjs',
    'scripts/verify-seed-hygiene.mjs --self-test',
    'scripts/verify-seed-domain-purity.mjs',
    'scripts/verify-critic-calibration.mjs',
    'scripts/verify-archetype-runtime-parity.mjs',
    'scripts/verify-form-and-alias-gaps.mjs',
    'scripts/verify-visual-qa-redlines.mjs',
    'scripts/verify-interaction-keyframes.mjs',
    'scripts/run-autonomous-critic.mjs',
    'scripts/verify-retired-slug-guard.mjs',
    'scripts/verify-blind-tests-compile.mjs',
    'scripts/verify-gate-integrity.mjs',
    'scripts/verify-core-mutations.mjs',
    'scripts/verify-monolith-boundaries.mjs',
    'scripts/verify-template-freeze.mjs'
  ];

  if (config.surfaces.pc) {
    scripts.splice(2, 0, 'scripts/verify-pc-ui-hygiene.mjs');
  }
  if (config.surfaces.h5) {
    scripts.push('scripts/verify-h5-ui-hygiene.mjs');
    scripts.push('scripts/verify-screen-srp.mjs');
    scripts.push('scripts/verify-demo-os.mjs');
  }

  for (const gate of config.plugins) {
    if (!scripts.includes(gate)) {
      scripts.push(gate);
    }
  }
  return scripts;
}

function getChangedFilesSince(ref) {
  const changed = new Set();
  try {
    const diffOut = execFileSync('git', ['diff', '--name-only', `${ref}...HEAD`], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    for (const line of diffOut.split(/\r?\n/)) {
      if (line.trim()) changed.add(line.trim());
    }
  } catch {
    return null;
  }
  try {
    const statusOut = execFileSync('git', ['status', '--porcelain'], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    });
    for (const line of statusOut.split(/\r?\n/)) {
      const file = line.slice(3).trim();
      if (file) changed.add(file);
    }
  } catch {
    return changed;
  }
  return changed;
}

function collectFilesForHash(relPaths) {
  const files = [];
  const walk = (rel) => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) return;
    const st = fs.statSync(abs);
    if (st.isFile()) {
      files.push(rel);
      return;
    }
    if (st.isDirectory()) {
      for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === '.next' || entry.name === 'dist' || entry.name === 'out' || entry.name === '.git') {
          continue;
        }
        walk(path.join(rel, entry.name));
      }
    }
  };
  for (const p of relPaths) walk(p);
  return files.sort();
}

function computeStaticGateHash(scriptRel, watchedPaths) {
  const hash = crypto.createHash('sha256');
  const inputs = collectFilesForHash([scriptRel, ...watchedPaths]);
  for (const rel of inputs) {
    const abs = path.join(root, rel);
    const st = fs.statSync(abs);
    hash.update(`${rel}:${st.size}:${Math.floor(st.mtimeMs)}\n`);
  }
  return hash.digest('hex');
}

function getCachePath() {
  const repoHash = crypto.createHash('sha256').update(root).digest('hex').slice(0, 12);
  return path.join(os.tmpdir(), `demo-factory-verify-gate-cache-${repoHash}.json`);
}

function loadCache() {
  const cachePath = getCachePath();
  if (!fs.existsSync(cachePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  } catch {
    return {};
  }
}

function saveCache(cacheObj) {
  const cachePath = getCachePath();
  fs.writeFileSync(cachePath, JSON.stringify(cacheObj, null, 2) + '\n', 'utf8');
}

function isGateAffected(scriptRel, changedFiles) {
  if (!changedFiles) return true;
  if (changedFiles.has(scriptRel) || changedFiles.has('scripts/run-verify-gate.mjs') || changedFiles.has('scaffold.config.json')) {
    return true;
  }
  const watched = PURE_STATIC_GATES[scriptRel];
  if (!watched) return true;
  for (const file of changedFiles) {
    if (watched.some((prefix) => file === prefix || file.startsWith(`${prefix}/`))) {
      return true;
    }
  }
  return false;
}

function runOne(scriptEntry, captureOutput) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const [scriptRel, ...fixedArgs] = scriptEntry.trim().split(/\s+/);
    const args = [path.join(root, scriptRel), ...fixedArgs];
    if (selfTest && !fixedArgs.includes('--self-test')) {
      args.push('--self-test');
    }
    const child = spawn(process.execPath, args, {
      stdio: captureOutput ? ['ignore', 'pipe', 'pipe'] : 'inherit'
    });
    let stdout = '';
    let stderr = '';
    if (captureOutput) {
      child.stdout.on('data', (d) => {
        stdout += d.toString('utf8');
      });
      child.stderr.on('data', (d) => {
        stderr += d.toString('utf8');
      });
    }
    child.on('exit', (code) => {
      resolve({
        scriptEntry,
        scriptRel,
        code: code ?? 1,
        durationMs: Date.now() - startedAt,
        stdout,
        stderr
      });
    });
  });
}

async function main() {
  const scripts = getGateScripts();
  const useIncremental = Boolean(sinceRef) && !fullMode && !selfTest;
  const changedFiles = useIncremental ? getChangedFilesSince(sinceRef) : null;
  const cache = !selfTest ? loadCache() : {};
  const captureOutput = jsonStdout;

  const prioritized = useIncremental && changedFiles
    ? [
        ...scripts.filter((entry) => isGateAffected(entry.trim().split(/\s+/)[0], changedFiles)),
        ...scripts.filter((entry) => !isGateAffected(entry.trim().split(/\s+/)[0], changedFiles))
      ]
    : scripts;

  const runPromises = prioritized.map(async (entry) => {
    const scriptRel = entry.trim().split(/\s+/)[0];
    const watched = PURE_STATIC_GATES[scriptRel];
    const affected = isGateAffected(scriptRel, changedFiles);
    if (useIncremental && !affected && watched) {
      const currentHash = computeStaticGateHash(scriptRel, watched);
      if (cache[scriptRel] && cache[scriptRel].hash === currentHash && cache[scriptRel].status === 'passed') {
        return {
          scriptEntry: entry,
          scriptRel,
          code: 0,
          cached: true,
          durationMs: 0,
          stdout: '',
          stderr: ''
        };
      }
    }
    const res = await runOne(entry, captureOutput);
    if (!selfTest && res.code === 0 && watched) {
      cache[scriptRel] = {
        hash: computeStaticGateHash(scriptRel, watched),
        status: 'passed',
        updatedAt: new Date().toISOString()
      };
    }
    return { ...res, cached: false };
  });

  const results = await Promise.all(runPromises);
  if (!selfTest) {
    saveCache(cache);
  }

  const failed = results.filter((r) => r.code !== 0);
  const cachedCount = results.filter((r) => r.cached).length;
  const gaps = failed.map((f) => {
    const rawDetail = `${f.stderr || ''}\n${f.stdout || ''}`.trim().split(/\r?\n/).slice(-4).join(' | ');
    return createGapEntry({
      gate: path.basename(f.scriptRel, '.mjs'),
      type: 'failed',
      location: f.scriptRel,
      check: f.scriptEntry,
      status: 'suspected_bug',
      detail: rawDetail || `Gate exited with code ${f.code}`
    });
  });

  const report = buildGapReport({
    tool: 'run-verify-gate',
    mode: selfTest ? 'self-test' : useIncremental ? 'incremental' : 'full',
    sinceRef: useIncremental ? sinceRef : null,
    results: results.map((r) => ({
      gate: r.scriptEntry,
      location: r.scriptRel,
      status: r.cached ? 'cached' : r.code === 0 ? 'passed' : 'failed',
      exitCode: r.code,
      durationMs: r.durationMs
    })),
    gaps,
    meta: {
      changedFilesCount: changedFiles ? changedFiles.size : null,
      cachedCount
    }
  });

  const jsonPayload = writeGapReport(report, jsonOut);
  if (jsonStdout) {
    process.stdout.write(jsonPayload);
    if (failed.length > 0) process.exit(1);
    return;
  }

  if (failed.length > 0) {
    console.error(`GATE FAILED (${failed.length}/${results.length}): ${failed.map((f) => f.scriptEntry).join(', ')}`);
    process.exit(1);
  }

  const modeSuffix = selfTest
    ? ' (SELF-TEST MODE)'
    : useIncremental
      ? ` (INCREMENTAL since ${sinceRef}, cached=${cachedCount})`
      : '';
  console.log(`ALL ${results.length} GATES PASSED${modeSuffix}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  await main();
}
