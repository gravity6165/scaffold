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
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const FORBIDDEN_PATTERNS = [
  {
    id: 'test-skip',
    type: 'skipped',
    re: /\b(?:test|it|describe)\s*\.\s*skip\s*\(/,
    label: 'Contains skipped test call (.skip)'
  },
  {
    id: 'test-todo',
    type: 'skipped',
    re: /\b(?:test|it|describe)\s*\.\s*todo\s*\(/,
    label: 'Contains todo placeholder test (.todo)'
  },
  {
    id: 'empty-assert-true',
    type: 'blind_spot',
    re: /\bassert\s*\.\s*(?:ok|equal|strictEqual)\s*\(\s*true\s*(?:,\s*true\s*)?\)/,
    label: 'Contains tautological empty assertion (assert.*(true))'
  },
  {
    id: 'empty-expect-true',
    type: 'blind_spot',
    re: /\bexpect\s*\(\s*true\s*\)\s*\.\s*toBe\s*\(\s*true\s*\)/,
    label: 'Contains tautological empty assertion (expect(true).toBe(true))'
  },
  {
    id: 'dead-if-false-skip',
    type: 'skipped',
    re: /\bif\s*\(\s*false\s*\)\s*\{/,
    label: 'Contains disabled if (false) check block'
  }
];

function extractCollectedScriptsFromRunner(runnerSource) {
  const matches = new Set();
  const re = /['"`](scripts\/verify-[a-z0-9-]+\.mjs)(?:\s+[^'"`]*)?['"`]/gi;
  let m;
  while ((m = re.exec(runnerSource)) !== null) {
    matches.add(m[1]);
  }
  return matches;
}

function scanScriptForFalseGreen(absPath, relPath) {
  const gaps = [];
  const src = fs.readFileSync(absPath, 'utf8');
  const lines = src.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.re.test(line)) {
        gaps.push(
          createGapEntry({
            gate: 'verify-gate-integrity',
            type: rule.type,
            location: `${relPath}:${i + 1}`,
            check: rule.id,
            status: 'suspected_bug',
            detail: `${rule.label}: ${line.trim().slice(0, 120)}`
          })
        );
      }
    }
  }
  return gaps;
}

export function auditGateIntegrity({
  rootDir = REPO_ROOT,
  runnerRelPath = 'scripts/run-verify-gate.mjs',
  ledgerRelPath = 'scripts/gate-accepted.json'
} = {}) {
  const gaps = [];
  const scriptsDir = path.join(rootDir, 'scripts');
  const runnerAbs = path.join(rootDir, runnerRelPath);
  const ledgerAbs = path.join(rootDir, ledgerRelPath);

  if (!fs.existsSync(runnerAbs)) {
    gaps.push(
      createGapEntry({
        gate: 'verify-gate-integrity',
        type: 'failed',
        location: runnerRelPath,
        check: 'runner-exists',
        status: 'suspected_bug',
        detail: `Gate runner not found at ${runnerRelPath}`
      })
    );
    return { gaps, stats: { totalVerifyScripts: 0, collected: 0, accepted: 0 } };
  }

  const runnerSrc = fs.readFileSync(runnerAbs, 'utf8');
  const registryAbs = path.join(rootDir, 'scripts/lib/gate-registry.mjs');
  const registrySrc = fs.existsSync(registryAbs) ? fs.readFileSync(registryAbs, 'utf8') : '';
  const collected = extractCollectedScriptsFromRunner(runnerSrc + '\n' + registrySrc);

  let acceptedEntries = [];
  if (!fs.existsSync(ledgerAbs)) {
    gaps.push(
      createGapEntry({
        gate: 'verify-gate-integrity',
        type: 'blind_spot',
        location: ledgerRelPath,
        check: 'waiver-ledger-exists',
        status: 'suspected_bug',
        detail: `Explicit waiver ledger ${ledgerRelPath} is missing`
      })
    );
  } else {
    try {
      const parsed = JSON.parse(fs.readFileSync(ledgerAbs, 'utf8'));
      acceptedEntries = Array.isArray(parsed.uncollected) ? parsed.uncollected : [];
    } catch (err) {
      gaps.push(
        createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'failed',
          location: ledgerRelPath,
          check: 'waiver-ledger-json',
          status: 'suspected_bug',
          detail: `Invalid JSON in ${ledgerRelPath}: ${err.message}`
        })
      );
    }
  }

  const verifyFiles = fs.existsSync(scriptsDir)
    ? fs
        .readdirSync(scriptsDir)
        .filter((name) => /^verify-.*\.mjs$/.test(name))
        .sort()
        .map((name) => `scripts/${name}`)
    : [];
  const verifyFileSet = new Set(verifyFiles);

  const validWaivers = new Map();
  for (let idx = 0; idx < acceptedEntries.length; idx += 1) {
    const entry = acceptedEntries[idx];
    const scriptPath = typeof entry?.script === 'string' ? entry.script.trim() : '';
    const reason = typeof entry?.reason === 'string' ? entry.reason.trim() : '';
    const entryStatus = typeof entry?.status === 'string' ? entry.status.trim() : '';
    const loc = `${ledgerRelPath}#uncollected[${idx}]`;

    if (!scriptPath) {
      gaps.push(
        createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: loc,
          check: 'waiver-script-required',
          status: 'suspected_bug',
          detail: 'Waiver entry is missing script path'
        })
      );
      continue;
    }
    if (entryStatus !== 'accepted') {
      gaps.push(
        createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: loc,
          check: 'waiver-status-accepted',
          status: 'suspected_bug',
          detail: `Waiver for ${scriptPath} must have status="accepted", got "${entryStatus}"`
        })
      );
    }
    if (reason.length < 10 || /^(?:tbd|todo|none|skip|n\/a)$/i.test(reason)) {
      gaps.push(
        createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: loc,
          check: 'waiver-reason-required',
          status: 'suspected_bug',
          detail: `Waiver for ${scriptPath} requires a concrete non-empty reason (>=10 chars)`
        })
      );
      continue;
    }
    if (!verifyFileSet.has(scriptPath)) {
      gaps.push(
        createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: loc,
          check: 'waiver-target-exists',
          status: 'suspected_bug',
          detail: `Waiver references non-existent verify script: ${scriptPath}`
        })
      );
      continue;
    }
    if (collected.has(scriptPath)) {
      gaps.push(
        createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: loc,
          check: 'waiver-not-stale',
          status: 'suspected_bug',
          detail: `Stale waiver: ${scriptPath} is already collected in ${runnerRelPath}`
        })
      );
      continue;
    }
    validWaivers.set(scriptPath, entry);
  }

  for (const relPath of verifyFiles) {
    const absPath = path.join(rootDir, relPath);
    if (!collected.has(relPath)) {
      const waiver = validWaivers.get(relPath);
      if (waiver) {
        gaps.push(
          createGapEntry({
            gate: 'verify-gate-integrity',
            type: 'uncollected',
            location: relPath,
            check: waiver.linkedCheck || 'gate-accepted-waiver',
            status: 'accepted',
            detail: waiver.reason
          })
        );
      } else {
        gaps.push(
          createGapEntry({
            gate: 'verify-gate-integrity',
            type: 'uncollected',
            location: relPath,
            check: 'orphan-verify-script',
            status: 'suspected_bug',
            detail: `${relPath} is not collected in ${runnerRelPath} and has no valid waiver in ${ledgerRelPath}`
          })
        );
      }
    }

    if (relPath !== 'scripts/verify-gate-integrity.mjs') {
      const staticGaps = scanScriptForFalseGreen(absPath, relPath);
      gaps.push(...staticGaps);
    }
  }


  const OVERSIZED_LIMIT_BYTES = 40 * 1024;
  let parsedLedger = {};
  if (fs.existsSync(ledgerAbs)) {
    try { parsedLedger = JSON.parse(fs.readFileSync(ledgerAbs, 'utf8')); } catch {}
  }
  const oversizedAllow = new Map(
    (Array.isArray(parsedLedger.oversizedAllowlist) ? parsedLedger.oversizedAllowlist : [])
      .filter((e) => e && typeof e.script === 'string')
      .map((e) => [e.script.trim(), Number(e.maxBytes) || OVERSIZED_LIMIT_BYTES])
  );
  const tierTaggedInRegistry = new Set();
  const tierRe = /script:\s*['"`](scripts\/verify-[a-z0-9-]+\.mjs)[^'"`]*['"`][^}]*tier:\s*['"`]([a-z0-9-]+)['"`]/gi;
  let tm;
  while ((tm = tierRe.exec(registrySrc)) !== null) {
    tierTaggedInRegistry.add(tm[1]);
  }
  const playwrightScripts = [];
  const allScripts = fs.existsSync(scriptsDir)
    ? fs.readdirSync(scriptsDir).filter((n) => /^(?:verify|run)-.*\.mjs$/.test(n)).sort().map((n) => `scripts/${n}`)
    : [];

  for (const relPath of allScripts) {
    const absPath = path.join(rootDir, relPath);
    const src = fs.readFileSync(absPath, 'utf8');
    const normalizedSize = Buffer.byteLength(src.replace(/\r\n/g, '\n'), 'utf8');
    if (/\bplaywright(?:-core)?\b/.test(src) && /\b(?:chromium|launch)\b/.test(src) && relPath !== 'scripts/verify-gate-integrity.mjs') {
      playwrightScripts.push(relPath);
    }
    if (normalizedSize > OVERSIZED_LIMIT_BYTES) {
      const cap = oversizedAllow.get(relPath);
      if (!cap) {
        gaps.push(createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: relPath,
          check: 'oversized-script-registered',
          status: 'suspected_bug',
          detail: `${relPath} is ${normalizedSize} B (> 40 KiB) and is not registered in ${ledgerRelPath} oversizedAllowlist`
        }));
      } else if (normalizedSize > cap) {
        gaps.push(createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: relPath,
          check: 'oversized-script-ceiling',
          status: 'suspected_bug',
          detail: `${relPath} grew to ${normalizedSize} B, exceeding registered ceiling ${cap} B`
        }));
      }
    }
  }

  const allowedPlaywright = new Set([
    'scripts/run-pwcli-proofshot-eval.mjs',
    'scripts/verify-live-smoke.mjs',
    ...(Array.isArray(parsedLedger.playwrightAllowlist) ? parsedLedger.playwrightAllowlist.map((e) => String(e?.script || '').trim()).filter(Boolean) : [])
  ]);
  for (const pwScript of playwrightScripts) {
    if (!allowedPlaywright.has(pwScript)) {
      gaps.push(createGapEntry({
        gate: 'verify-gate-integrity',
        type: 'blind_spot',
        location: pwScript,
        check: 'single-playwright-script',
        status: 'suspected_bug',
        detail: `Unauthorized Playwright verification script ${pwScript}; consolidate into run-pwcli-proofshot-eval.mjs or verify-live-smoke.mjs`
      }));
    }
  }

  if (registrySrc.length > 0) {
    for (const relPath of verifyFiles) {
      const waiver = validWaivers.get(relPath);
      const hasWaiverTier = Boolean(waiver && typeof waiver.tier === 'string' && waiver.tier.trim().length > 0);
      if (!tierTaggedInRegistry.has(relPath) && !hasWaiverTier) {
        gaps.push(createGapEntry({
          gate: 'verify-gate-integrity',
          type: 'blind_spot',
          location: relPath,
          check: 'tier-required',
          status: 'suspected_bug',
          detail: `${relPath} has no explicit tier label in gate-registry.mjs or gate-accepted.json`
        }));
      }
    }
  }

  return {
    gaps,
    stats: {
      totalVerifyScripts: verifyFiles.length,
      collected: verifyFiles.filter((f) => collected.has(f)).length,
      accepted: validWaivers.size
    }
  };
}

function runSelfTest({ jsonStdout, jsonOut }) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-gate-integrity-st-'));
  const cases = [];
  try {
    const mkFixture = (name, files) => {
      const dir = path.join(tmpDir, name);
      fs.mkdirSync(path.join(dir, 'scripts'), { recursive: true });
      for (const [rel, content] of Object.entries(files)) {
        const full = path.join(dir, rel);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content, 'utf8');
      }
      return dir;
    };

    const redOrphan = mkFixture('red-orphan', {
      'scripts/run-verify-gate.mjs': `const scripts = ['scripts/verify-a.mjs'];\n`,
      'scripts/gate-accepted.json': JSON.stringify({ schemaVersion: '1.0', uncollected: [] }),
      'scripts/verify-a.mjs': `console.log('ok');\n`,
      'scripts/verify-orphan.mjs': `console.log('never wired');\n`
    });
    const r1 = auditGateIntegrity({ rootDir: redOrphan });
    cases.push({
      name: 'RED detects uncollected orphan verify script',
      ok: r1.gaps.some((g) => g.type === 'uncollected' && g.status === 'suspected_bug' && g.location === 'scripts/verify-orphan.mjs')
    });

    const redNoReason = mkFixture('red-no-reason', {
      'scripts/run-verify-gate.mjs': `const scripts = ['scripts/verify-a.mjs'];\n`,
      'scripts/gate-accepted.json': JSON.stringify({
        schemaVersion: '1.0',
        uncollected: [{ script: 'scripts/verify-b.mjs', status: 'accepted', reason: '' }]
      }),
      'scripts/verify-a.mjs': `console.log('ok');\n`,
      'scripts/verify-b.mjs': `console.log('waived without reason');\n`
    });
    const r2 = auditGateIntegrity({ rootDir: redNoReason });
    cases.push({
      name: 'RED rejects waiver missing reason',
      ok: r2.gaps.some((g) => g.check === 'waiver-reason-required' && g.status === 'suspected_bug')
    });

    const redSkipAndEmpty = mkFixture('red-skip', {
      'scripts/run-verify-gate.mjs': `const scripts = ['scripts/verify-bad.mjs'];\n`,
      'scripts/gate-accepted.json': JSON.stringify({ schemaVersion: '1.0', uncollected: [] }),
      'scripts/verify-bad.mjs': `test.skip('hidden', () => {});\nassert.ok(true);\n`
    });
    const r3 = auditGateIntegrity({ rootDir: redSkipAndEmpty });
    cases.push({
      name: 'RED detects .skip() and empty assert.ok(true)',
      ok:
        r3.gaps.some((g) => g.type === 'skipped' && g.check === 'test-skip') &&
        r3.gaps.some((g) => g.type === 'blind_spot' && g.check === 'empty-assert-true')
    });

    const greenClean = mkFixture('green-clean', {
      'scripts/run-verify-gate.mjs': `const scripts = ['scripts/verify-a.mjs'];\n`,
      'scripts/gate-accepted.json': JSON.stringify({
        schemaVersion: '1.0',
        uncollected: [
          {
            script: 'scripts/verify-b.mjs',
            status: 'accepted',
            reason: 'Standalone interactive tool executed in separate CI job.',
            linkedCheck: 'npm run verify:b'
          }
        ]
      }),
      'scripts/verify-a.mjs': `if (1 !== 1) process.exit(1);\n`,
      'scripts/verify-b.mjs': `if (2 !== 2) process.exit(1);\n`
    });
    const r4 = auditGateIntegrity({ rootDir: greenClean });
    const r4Blocking = r4.gaps.filter((g) => g.status === 'suspected_bug' || g.status === 'could_not_kill');
    cases.push({
      name: 'GREEN passes clean collected + explicitly waived fixture',
      ok: r4Blocking.length === 0 && r4.gaps.some((g) => g.type === 'uncollected' && g.status === 'accepted')
    });

    const redRatchets = mkFixture('red-ratchets', {
      'scripts/run-verify-gate.mjs': `const scripts = ['scripts/verify-pw2.mjs', 'scripts/verify-huge.mjs'];\n`,
      'scripts/lib/gate-registry.mjs': `export const KERNEL_GATES = [{ id: 'pw2', script: 'scripts/verify-pw2.mjs' }];\n`,
      'scripts/gate-accepted.json': JSON.stringify({ schemaVersion: '1.0', uncollected: [], oversizedAllowlist: [] }),
      'scripts/verify-pw2.mjs': `import { chromium } from 'playwright-core';\nchromium.launch();\n`,
      'scripts/verify-huge.mjs': 'const pad = "' + 'x'.repeat(42000) + '";\n'
    });
    const r5 = auditGateIntegrity({ rootDir: redRatchets });
    cases.push({
      name: 'RED ratchets block 2nd Playwright script, unregistered >40KB script, and untiered script',
      ok:
        r5.gaps.some((g) => g.check === 'single-playwright-script' && g.location === 'scripts/verify-pw2.mjs') &&
        r5.gaps.some((g) => g.check === 'oversized-script-registered' && g.location === 'scripts/verify-huge.mjs') &&
        r5.gaps.some((g) => g.check === 'tier-required' && g.location === 'scripts/verify-pw2.mjs')
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const failedCases = cases.filter((c) => !c.ok);
  const report = buildGapReport({
    tool: 'verify-gate-integrity',
    mode: 'self-test',
    results: cases.map((c) => ({ gate: c.name, status: c.ok ? 'passed' : 'failed' })),
    gaps: failedCases.map((c) =>
      createGapEntry({
        gate: 'verify-gate-integrity',
        type: 'failed',
        location: 'scripts/verify-gate-integrity.mjs',
        check: c.name,
        status: 'suspected_bug',
        detail: 'Self-test assertion failed'
      })
    )
  });

  const jsonPayload = writeGapReport(report, jsonOut);
  if (jsonStdout) {
    process.stdout.write(jsonPayload);
  } else {
    for (const c of cases) {
      console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}`);
    }
    console.log(`verify-gate-integrity self-test: ${cases.length - failedCases.length}/${cases.length}`);
  }
  if (failedCases.length > 0) process.exit(1);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const argv = process.argv.slice(2);
  const flags = parseJsonCliFlags(argv);
  if (argv.includes('--self-test')) {
    runSelfTest(flags);
  } else {
    const { gaps, stats } = auditGateIntegrity();
    const blocking = gaps.filter((g) => g.status === 'suspected_bug' || g.status === 'could_not_kill');
    const report = buildGapReport({
      tool: 'verify-gate-integrity',
      mode: 'full',
      results: [
        {
          gate: 'scripts/verify-gate-integrity.mjs',
          status: blocking.length === 0 ? 'passed' : 'failed',
          ...stats
        }
      ],
      gaps,
      meta: stats
    });
    const jsonPayload = writeGapReport(report, flags.jsonOut);
    if (flags.jsonStdout) {
      process.stdout.write(jsonPayload);
    } else if (blocking.length > 0) {
      console.error(`FAIL verify-gate-integrity (${blocking.length} blocking gaps)`);
      for (const g of blocking) {
        console.error(`  [${g.type}/${g.status}] ${g.location} (${g.check}): ${g.detail}`);
      }
    } else {
      console.log(
        `PASS verify-gate-integrity (total=${stats.totalVerifyScripts}, collected=${stats.collected}, accepted=${stats.accepted})`
      );
    }
    if (blocking.length > 0) process.exit(1);
  }
}
