import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const selfTest = process.argv.includes('--self-test');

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

const config = loadConfig();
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
  'scripts/verify-archetype-runtime-parity.mjs',
  'scripts/verify-form-and-alias-gaps.mjs',
  'scripts/verify-visual-qa-redlines.mjs',
  'scripts/verify-interaction-keyframes.mjs',
  'scripts/run-autonomous-critic.mjs',
  'scripts/verify-retired-slug-guard.mjs',
  'scripts/verify-blind-tests-compile.mjs'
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

function runOne(scriptEntry) {
  return new Promise((resolve) => {
    const [scriptRel, ...fixedArgs] = scriptEntry.trim().split(/\s+/);
    const args = [path.join(root, scriptRel), ...fixedArgs];
    if (selfTest && !fixedArgs.includes('--self-test')) {
      args.push('--self-test');
    }
    const child = spawn(process.execPath, args, { stdio: 'inherit' });
    child.on('exit', (code) => resolve({ scriptRel: scriptEntry, code: code ?? 1 }));
  });
}

const results = await Promise.all(scripts.map(runOne));
const failed = results.filter((r) => r.code !== 0);

if (failed.length > 0) {
  console.error(`GATE FAILED (${failed.length}/${results.length}): ${failed.map((f) => f.scriptRel).join(', ')}`);
  process.exit(1);
}

console.log(`ALL ${results.length} GATES PASSED${selfTest ? ' (SELF-TEST MODE)' : ''}`);
