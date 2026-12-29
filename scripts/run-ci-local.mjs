import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const IS_WIN = process.platform === 'win32';
const NPM_BIN = IS_WIN ? 'npm.cmd' : 'npm';
const NPX_BIN = IS_WIN ? 'npx.cmd' : 'npx';

export const CI_LOCAL_STEPS = [
  { name: 'kernel-gates', bin: NPM_BIN, args: ['run', 'verify:kernel'], label: 'npm run verify:kernel' },
  { name: 'pr-evidence-self-test', bin: process.execPath, args: ['scripts/verify-pr-evidence.mjs', '--self-test'], label: 'node scripts/verify-pr-evidence.mjs --self-test' },
  { name: 'workflow-lock-self-test', bin: process.execPath, args: ['scripts/verify-workflow-lock.mjs', '--self-test'], label: 'node scripts/verify-workflow-lock.mjs --self-test' },
  { name: 'archetype-parity-self-test', bin: process.execPath, args: ['scripts/verify-archetype-runtime-parity.mjs', '--self-test'], label: 'node scripts/verify-archetype-runtime-parity.mjs --self-test' },
  { name: 'archetype-parity', bin: process.execPath, args: ['scripts/verify-archetype-runtime-parity.mjs'], label: 'node scripts/verify-archetype-runtime-parity.mjs' },
  { name: 'copy-wall', bin: process.execPath, args: ['scripts/verify-copy-wall.mjs'], label: 'node scripts/verify-copy-wall.mjs' },
  { name: 'visual-qa-redlines-self-test', bin: process.execPath, args: ['scripts/verify-visual-qa-redlines.mjs', '--self-test'], label: 'node scripts/verify-visual-qa-redlines.mjs --self-test' },
  { name: 'visual-qa-redlines', bin: process.execPath, args: ['scripts/verify-visual-qa-redlines.mjs'], label: 'node scripts/verify-visual-qa-redlines.mjs' },
  { name: 'retired-slug-guard-self-test', bin: process.execPath, args: ['scripts/verify-retired-slug-guard.mjs', '--self-test'], label: 'node scripts/verify-retired-slug-guard.mjs --self-test' },
  { name: 'retired-slug-guard', bin: process.execPath, args: ['scripts/verify-retired-slug-guard.mjs'], label: 'node scripts/verify-retired-slug-guard.mjs' },
  { name: 'blind-tests-compile', bin: process.execPath, args: ['scripts/verify-blind-tests-compile.mjs'], label: 'node scripts/verify-blind-tests-compile.mjs' },
  { name: 'h5-ui-hygiene', bin: process.execPath, args: ['scripts/verify-h5-ui-hygiene.mjs'], label: 'node scripts/verify-h5-ui-hygiene.mjs' },
  { name: 'batch3-h5', bin: process.execPath, args: ['scripts/verify-batch3-h5.mjs'], label: 'node scripts/verify-batch3-h5.mjs' },
  { name: 'seed-domain-purity-self-test', bin: process.execPath, args: ['scripts/verify-seed-domain-purity.mjs', '--self-test'], label: 'node scripts/verify-seed-domain-purity.mjs --self-test' },
  { name: 'eval-e2e-self-test', bin: NPM_BIN, args: ['run', 'eval:e2e:self-test'], label: 'npm run eval:e2e:self-test' },
  { name: 'tsc-pc', bin: NPX_BIN, args: ['--workspace=apps/pc-admin', 'tsc', '--noEmit'], label: 'npx --workspace=apps/pc-admin tsc --noEmit' },
  { name: 'tsc-h5', bin: NPX_BIN, args: ['--workspace=apps/h5-mobile', 'tsc', '--noEmit'], label: 'npx --workspace=apps/h5-mobile tsc --noEmit' },
  { name: 'build-pc', bin: NPM_BIN, args: ['run', 'build:pc'], label: 'npm run build:pc' },
  { name: 'build-h5', bin: NPM_BIN, args: ['run', 'build:h5'], label: 'npm run build:h5' }
];

function runAll() {
  const startedAt = Date.now();
  const total = CI_LOCAL_STEPS.length;
  for (let i = 0; i < total; i += 1) {
    const step = CI_LOCAL_STEPS[i];
    const stepStart = Date.now();
    console.log(`[ci:local ${i + 1}/${total}] ${step.label}`);
    const useShell = IS_WIN && (step.bin.endsWith('.cmd') || step.bin.endsWith('.bat'));
    const res = spawnSync(step.bin, step.args, {
      stdio: 'inherit',
      shell: useShell
    });
    const code = typeof res.status === 'number' ? res.status : 1;
    const elapsed = Date.now() - stepStart;
    if (code !== 0) {
      console.error(`FAIL [ci:local ${i + 1}/${total}] ${step.name} exited with code ${code} (${elapsed}ms)`);
      process.exit(code);
    }
    console.log(`PASS [ci:local ${i + 1}/${total}] ${step.name} (${elapsed}ms)`);
  }
  console.log(`ALL ${total}/${total} CI:LOCAL CHECKS PASSED (${Date.now() - startedAt}ms)`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  runAll();
}
