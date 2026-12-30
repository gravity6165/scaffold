import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validatePrBody } from './verify-pr-evidence.mjs';

const SCRIPT_PATH = fileURLToPath(import.meta.url);

export function parseOpenPrArgs(argv) {
  const args = {
    title: '',
    bodyFile: '',
    inlineBody: null,
    editPr: '',
    watch: false,
    autoMerge: false,
    waitSeconds: 12,
    selfTest: false
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--self-test') {
      args.selfTest = true;
    } else if (token === '--watch') {
      args.watch = true;
    } else if (token === '--auto-merge') {
      args.autoMerge = true;
      args.watch = true;
    } else if (token === '--title' && argv[i + 1] !== undefined) {
      args.title = argv[i + 1];
      i += 1;
    } else if (token === '--body-file' && argv[i + 1] !== undefined) {
      args.bodyFile = argv[i + 1];
      i += 1;
    } else if (token === '--body' && argv[i + 1] !== undefined) {
      args.inlineBody = argv[i + 1];
      i += 1;
    } else if (token === '--edit' && argv[i + 1] !== undefined) {
      args.editPr = argv[i + 1];
      i += 1;
    } else if (token === '--wait-seconds' && argv[i + 1] !== undefined) {
      args.waitSeconds = Number(argv[i + 1]) || 12;
      i += 1;
    }
  }
  return args;
}

export function preflightOpenPr(args) {
  const errors = [];
  if (args.inlineBody !== null) {
    errors.push(
      'Inline --body is forbidden. Fill .github/pull_request_template.md into a file and pass --body-file <path>.'
    );
  }
  if (!args.editPr && !args.title.trim()) {
    errors.push('Missing --title "<pr title>" (or pass --edit <prNumber> to update an existing PR).');
  }
  if (!args.bodyFile.trim()) {
    errors.push(
      'Missing --body-file <path>. Copy .github/pull_request_template.md, fill the 证据交卷表, and validate with scripts/verify-pr-evidence.mjs.'
    );
    return { ok: false, errors };
  }
  const absPath = path.resolve(args.bodyFile);
  if (!fs.existsSync(absPath)) {
    errors.push(`PR body file not found: ${absPath}`);
    return { ok: false, errors };
  }
  const bodyText = fs.readFileSync(absPath, 'utf8');
  const verdict = validatePrBody(bodyText);
  if (!verdict.ok) {
    errors.push(
      `Local Evidence Gate rejected ${absPath} BEFORE calling gh:`,
      ...verdict.errors
    );
    return { ok: false, errors };
  }
  return { ok: true, errors: [], bodyFile: absPath, checkedRows: verdict.checkedRows };
}

function runGh(ghArgs, capture = false) {
  const res = spawnSync('gh', ghArgs, {
    encoding: 'utf8',
    stdio: capture ? 'pipe' : 'inherit'
  });
  if (res.status !== 0) {
    const detail = capture ? (res.stderr || res.stdout || '').trim() : '';
    throw new Error(`gh ${ghArgs.join(' ')} failed (exit ${res.status})${detail ? `: ${detail}` : ''}`);
  }
  return capture ? String(res.stdout || '').trim() : '';
}

function sleepSync(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  if (ms === 0) return;
  const buf = new SharedArrayBuffer(4);
  Atomics.wait(new Int32Array(buf), 0, 0, ms);
}

function waitForChecksRegistered(prRef, maxWaitSeconds) {
  const deadline = Date.now() + Math.max(10, maxWaitSeconds) * 1000;
  while (Date.now() < deadline) {
    const probe = spawnSync('gh', ['pr', 'checks', prRef], { encoding: 'utf8' });
    const combined = `${probe.stdout || ''}\n${probe.stderr || ''}`;
    if (!/no checks reported/i.test(combined)) {
      return;
    }
    sleepSync(3);
  }
}

function runSelfTest() {
  const failures = [];
  const bareInline = preflightOpenPr(
    parseOpenPrArgs(['--title', 'fix(runtime): PR 110 mistake', '--body', 'Fixes PC/H5 detail template bypass.'])
  );
  if (bareInline.ok || !bareInline.errors.some((e) => e.includes('Inline --body is forbidden'))) {
    failures.push('Expected inline --body (PR #110 mistake) to be rejected before gh call');
  }

  const tmpBad = path.join(path.dirname(SCRIPT_PATH), '.tmp-pr110-bad-body.md');
  const tmpGood = path.join(path.dirname(SCRIPT_PATH), '.tmp-pr110-good-body.md');
  try {
    fs.writeFileSync(tmpBad, 'Fixes PC/H5 detail template bypass without evidence table.\n', 'utf8');
    const badFileRes = preflightOpenPr(parseOpenPrArgs(['--title', 'fix: test', '--body-file', tmpBad]));
    if (badFileRes.ok || !badFileRes.errors.some((e) => e.includes('Local Evidence Gate rejected'))) {
      failures.push('Expected bare body-file without 证据交卷表 to fail preflight');
    }

    fs.writeFileSync(
      tmpGood,
      [
        '## 证据交卷表 (Evidence Receipt)',
        '| 检查项 | 真实命令 | 退出码 | 关键结果摘要 |',
        '| --- | --- | --- | --- |',
        '| 统一本地与 PR 硬门禁 | `npm run ci:local` | `0` | 全部 20 项门禁通过 |',
        '| 先红后绿证明 (RED→GREEN) | `node scripts/open-pr.mjs --self-test` | `RED: 1 -> GREEN: 0` | 拦截裸 --body 与缺表文件，放行完整交卷表 |',
        '| 双端实机预审 (PC + H5 390x844) | `node scripts/verify-batch3-h5.mjs` | `0` | PC 1440x900 与 H5 390x844 通过 |',
        '| 审美与设计取舍清单 | `TESTING_SURFACES.md` | `0` | 门禁与模板契约一致 |'
      ].join('\n'),
      'utf8'
    );
    const goodFileRes = preflightOpenPr(parseOpenPrArgs(['--title', 'fix: test', '--body-file', tmpGood]));
    if (!goodFileRes.ok) {
      failures.push(`Expected valid body-file to pass preflight, got: ${goodFileRes.errors.join('; ')}`);
    }
  } finally {
    if (fs.existsSync(tmpBad)) fs.unlinkSync(tmpBad);
    if (fs.existsSync(tmpGood)) fs.unlinkSync(tmpGood);
  }

  if (failures.length > 0) {
    process.stderr.write(`FAIL open-pr --self-test\n${failures.map((f) => `- ${f}`).join('\n')}\n`);
    process.exit(1);
  }
  console.log('PASS open-pr --self-test (blocked inline --body & missing-table file; passed valid Evidence Receipt)');
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  const args = parseOpenPrArgs(process.argv.slice(2));
  if (args.selfTest) {
    runSelfTest();
    process.exit(0);
  }
  const check = preflightOpenPr(args);
  if (!check.ok) {
    process.stderr.write(`FAIL open-pr preflight\n${check.errors.map((e) => `- ${e}`).join('\n')}\n`);
    process.exit(1);
  }
  console.log(`PASS open-pr preflight (${check.checkedRows} evidence rows verified locally)`);
  const prRef = args.editPr
    ? (runGh(['pr', 'edit', args.editPr, '--body-file', check.bodyFile]), args.editPr)
    : runGh(['pr', 'create', '--title', args.title, '--body-file', check.bodyFile], true);
  console.log(`PR ready: ${prRef}`);
  if (args.watch) {
    waitForChecksRegistered(prRef, args.waitSeconds);
    runGh(['pr', 'checks', prRef, '--watch']);
    if (args.autoMerge) {
      runGh(['pr', 'merge', prRef, '--squash', '--delete-branch']);
    }
  }
}
