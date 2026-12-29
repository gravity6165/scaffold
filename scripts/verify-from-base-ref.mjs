import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DEFAULT_GATES = [
  'scripts/verify-no-comments.mjs',
  'scripts/verify-copy-wall.mjs',
  'scripts/verify-domain-blueprints.mjs',
  'scripts/verify-formal-invariants.mjs'
];

const DEFAULT_RULES = ['docs/design-principles.md', 'AGENTS.md'];

function parseArgs(argv) {
  const opts = {
    baseRef: '',
    gates: DEFAULT_GATES,
    rulesOnly: false,
    selfTest: false,
    cwd: process.cwd()
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--base-ref' && argv[i + 1]) {
      opts.baseRef = argv[++i];
    } else if (arg === '--gates' && argv[i + 1]) {
      opts.gates = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg === '--rules-only') {
      opts.rulesOnly = true;
    } else if (arg === '--self-test') {
      opts.selfTest = true;
    } else if (arg === '--cwd' && argv[i + 1]) {
      opts.cwd = path.resolve(argv[++i]);
    }
  }
  return opts;
}

function readBaseRefFromProgress(cwd) {
  const progressPath = path.join(cwd, 'overnight-lab', 'progress.json');
  if (!fs.existsSync(progressPath)) {
    return '';
  }
  const parsed = JSON.parse(fs.readFileSync(progressPath, 'utf8'));
  return typeof parsed.baseRef === 'string' ? parsed.baseRef.trim() : '';
}

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

function existsInRef(cwd, ref, relPath) {
  const res = spawnSync('git', ['cat-file', '-e', `${ref}:${relPath}`], { cwd });
  return res.status === 0;
}

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 12);
}

function extractReadOnly(cwd, ref, relPath, tempRoot) {
  if (!existsInRef(cwd, ref, relPath)) {
    return null;
  }
  const content = git(cwd, ['show', `${ref}:${relPath}`]);
  const outPath = path.join(tempRoot, relPath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content, { encoding: 'utf8', mode: 0o444 });
  fs.chmodSync(outPath, 0o444);
  return { relPath, outPath, hash: sha256(content) };
}

function restoreWritable(dir) {
  if (!fs.existsSync(dir)) {
    return;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      fs.chmodSync(full, 0o755);
      restoreWritable(full);
    } else if (!entry.isSymbolicLink()) {
      fs.chmodSync(full, 0o644);
    }
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const targetRef = opts.baseRef || readBaseRefFromProgress(opts.cwd);
  if (!targetRef) {
    console.error('FAIL verify-from-base-ref: missing --base-ref and overnight-lab/progress.json baseRef');
    process.exit(2);
  }
  const resolvedSha = git(opts.cwd, ['rev-parse', '--verify', `${targetRef}^{commit}`]).trim();
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rsi-base-eval-'));
  try {
    const extractedRules = [];
    for (const ruleRel of DEFAULT_RULES) {
      const info = extractReadOnly(opts.cwd, resolvedSha, ruleRel, tempRoot);
      if (info) {
        extractedRules.push(info);
      }
    }
    const missingRules = DEFAULT_RULES.filter((r) => !extractedRules.some((e) => e.relPath === r));
    if (opts.rulesOnly) {
      const ruleSummary = extractedRules.map((r) => `${r.relPath}:${r.hash}`).join(', ');
      const missingNote = missingRules.length > 0 ? ` missing=[${missingRules.join(',')}]` : '';
      console.log(`PASS verify-from-base-ref rules-only base=${resolvedSha.slice(0, 7)} extracted=[${ruleSummary}]${missingNote}`);
      process.exit(0);
    }

    const extractedGates = [];
    const failed = [];
    for (const gateRel of opts.gates) {
      const info = extractReadOnly(opts.cwd, resolvedSha, gateRel, tempRoot);
      if (!info) {
        failed.push({ gateRel, code: 127, output: `missing in baseRef ${resolvedSha.slice(0, 7)}` });
        continue;
      }
      extractedGates.push(info);
      const gateArgs = [info.outPath];
      if (opts.selfTest) {
        gateArgs.push('--self-test');
      }
      const res = spawnSync(process.execPath, gateArgs, {
        cwd: opts.cwd,
        encoding: 'utf8',
        env: process.env
      });
      if ((res.status ?? 1) !== 0) {
        failed.push({
          gateRel,
          code: res.status ?? 1,
          output: `${res.stdout || ''}\n${res.stderr || ''}`.trim()
        });
      }
    }

    if (failed.length > 0) {
      process.stderr.write(`FAIL verify-from-base-ref base=${resolvedSha.slice(0, 7)} (${failed.length}/${opts.gates.length} failed)\n`);
      for (const item of failed) {
        process.stderr.write(`--- ${item.gateRel} (exit ${item.code}) ---\n${item.output}\n`);
      }
      process.exit(1);
    }

    const ruleSummary = extractedRules.map((r) => `${r.relPath}:${r.hash}`).join(',');
    const missingNote = missingRules.length > 0 ? ` rulesMissing=${missingRules.join(',')}` : '';
    console.log(`PASS verify-from-base-ref base=${resolvedSha.slice(0, 7)} (${extractedGates.length}/${opts.gates.length} gates, rules=${ruleSummary}${missingNote})`);
  } finally {
    restoreWritable(tempRoot);
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

main();
