import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);

const PLACEHOLDER_RE = new RegExp(
  '(?:<[^<>]{2,}>|\\b(?:TBD|TODO|FIXME|PLACEHOLDER)\\b|待补充|待填写|待验证|填写此处|示例命令)',
  'i'
);

const BARE_CLAIM_RE = new RegExp(
  '^(?:已通过|通过|全绿|正常|无问题|没问题|ok|pass|passed|done|lgtm|yes|true|n/a|-|—|\\.+)$',
  'i'
);

const LINK_OR_PATH_RE = new RegExp(
  '(?:https?://\\S+|(?:[a-zA-Z0-9._-]+/)+[a-zA-Z0-9._-]+\\.(?:html|md|json|png|jpg|webp)|[a-zA-Z0-9._-]+\\.(?:html|md))',
  'i'
);

function stripInlineCode(text) {
  return String(text || '').trim().replace(/^`+|`+$/g, '').trim();
}

function isPlaceholderOrEmpty(raw) {
  const val = stripInlineCode(raw);
  if (!val) return true;
  if (PLACEHOLDER_RE.test(val)) return true;
  return false;
}

function isBareOralClaim(raw) {
  const val = stripInlineCode(raw);
  if (!val) return true;
  return BARE_CLAIM_RE.test(val);
}

function parseMarkdownTableRows(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const rows = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line.startsWith('|') || !line.endsWith('|')) continue;
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());
    if (cells.length < 4) continue;
    const isSeparator = cells.every((c) => /^:?-{3,}:?$/.test(c));
    if (isSeparator) continue;
    const isHeader =
      /检查项|check/i.test(cells[0]) &&
      /命令|command/i.test(cells[1]) &&
      /退出码|exit/i.test(cells[2]);
    if (isHeader) continue;
    rows.push({
      item: cells[0],
      command: cells[1],
      exitCode: cells[2],
      summary: cells.slice(3).join(' | ')
    });
  }
  return rows;
}

function hasZeroExitCode(raw) {
  const val = stripInlineCode(raw);
  return /(?:^|[^0-9])0(?=$|[^0-9])/.test(val);
}

function hasRedToGreenExit(raw) {
  const val = stripInlineCode(raw);
  const hasNonZero = /(?:^|[^0-9])[1-9][0-9]*(?=$|[^0-9])/.test(val);
  const hasZero = hasZeroExitCode(val);
  const hasRedGreenWords = /red/i.test(val) && /green/i.test(val);
  return (hasNonZero && hasZero) || (hasRedGreenWords && hasZero);
}

export function validatePrBody(bodyText) {
  const errors = [];
  const text = String(bodyText || '').trim();
  if (!text) {
    return {
      ok: false,
      errors: ['PR body is empty; Evidence Receipt table (证据交卷表) is required']
    };
  }

  if (!/证据交卷表|Evidence Receipt/i.test(text)) {
    errors.push('Missing section heading "证据交卷表" (or "Evidence Receipt")');
  }

  const rows = parseMarkdownTableRows(text);
  if (rows.length === 0) {
    errors.push(
      'Missing 4-column Markdown Evidence Receipt table (检查项 | 真实命令 | 退出码 | 关键结果摘要)'
    );
    return { ok: false, errors };
  }

  const findRow = (matcher) =>
    rows.find((r) => matcher(`${r.item} ${r.command} ${r.exitCode} ${r.summary}`, r));

  const ciRow = findRow(
    (full, r) => /ci:local|统一硬门禁|统一门禁|本地门禁/i.test(r.item) || /ci:local|run-ci-local/i.test(r.command)
  );
  if (!ciRow) {
    errors.push('Missing required row for unified local/CI gate (npm run ci:local)');
  } else {
    if (
      isPlaceholderOrEmpty(ciRow.command) ||
      isBareOralClaim(ciRow.command) ||
      !/ci:local|run-ci-local/i.test(ciRow.command)
    ) {
      errors.push('Unified gate row must include the real command (npm run ci:local)');
    }
    if (isPlaceholderOrEmpty(ciRow.exitCode) || !hasZeroExitCode(ciRow.exitCode)) {
      errors.push(`Unified gate row must report exit code 0 (got "${ciRow.exitCode}")`);
    }
    if (
      isPlaceholderOrEmpty(ciRow.summary) ||
      isBareOralClaim(ciRow.summary) ||
      stripInlineCode(ciRow.summary).length < 6
    ) {
      errors.push('Unified gate row summary cannot be empty or a bare "已通过" claim');
    }
  }

  const redGreenRow = findRow((full) => /先红后绿|red\s*(?:->|→|\/)\s*green/i.test(full));
  if (!redGreenRow) {
    errors.push('Missing required row for RED->GREEN proof (先红后绿证明)');
  } else {
    if (isPlaceholderOrEmpty(redGreenRow.command) || isBareOralClaim(redGreenRow.command)) {
      errors.push('RED->GREEN row must include the real verification command');
    }
    if (isPlaceholderOrEmpty(redGreenRow.exitCode) || !hasRedToGreenExit(redGreenRow.exitCode)) {
      errors.push(
        `RED->GREEN row must show non-zero -> 0 exit transition (e.g. "RED: 1 -> GREEN: 0", got "${redGreenRow.exitCode}")`
      );
    }
    if (
      isPlaceholderOrEmpty(redGreenRow.summary) ||
      isBareOralClaim(redGreenRow.summary) ||
      stripInlineCode(redGreenRow.summary).length < 6
    ) {
      errors.push('RED->GREEN row summary must describe the failing case and passing result');
    }
  }

  const browserRow =
    findRow((full, r) => r !== ciRow && /pc|1440/i.test(full) && /390\s*[x×]\s*844/i.test(full)) ||
    findRow((full, r) => r !== ciRow && /pc|1440/i.test(full) && /390\s*[x×]\s*844|h5/i.test(full)) ||
    findRow((full) => /pc|1440/i.test(full) && /390\s*[x×]\s*844|h5/i.test(full));
  if (!browserRow) {
    errors.push('Missing required row for dual-end browser pre-audit (PC + H5 390x844)');
  } else {
    const full = `${browserRow.item} ${browserRow.command} ${browserRow.summary}`;
    if (!/390\s*[x×]\s*844/i.test(full)) {
      errors.push('Dual-end browser row must explicitly cover H5 390x844 viewport');
    }
    if (isPlaceholderOrEmpty(browserRow.command) || isBareOralClaim(browserRow.command)) {
      errors.push('Dual-end browser row must include the real command or verification method');
    }
    if (isPlaceholderOrEmpty(browserRow.exitCode) || !hasZeroExitCode(browserRow.exitCode)) {
      errors.push(`Dual-end browser row must report exit code 0 (got "${browserRow.exitCode}")`);
    }
    if (
      isPlaceholderOrEmpty(browserRow.summary) ||
      isBareOralClaim(browserRow.summary) ||
      stripInlineCode(browserRow.summary).length < 6
    ) {
      errors.push('Dual-end browser row summary cannot be empty or a bare "已通过" claim');
    }
  }

  const tasteRow = findRow((full) => /审美|设计取舍|取舍清单|taste/i.test(full));
  if (!tasteRow) {
    errors.push('Missing required row for Taste & Design Trade-off Log link (审美与设计取舍清单)');
  } else {
    const combinedLinkField = `${tasteRow.command} ${tasteRow.summary}`;
    if (isPlaceholderOrEmpty(tasteRow.command) && isPlaceholderOrEmpty(tasteRow.summary)) {
      errors.push('Taste & Design Trade-off Log row cannot be empty or placeholder');
    } else if (!LINK_OR_PATH_RE.test(combinedLinkField)) {
      errors.push(
        'Taste & Design Trade-off Log row must include a concrete URL or repo file path (e.g. https://... or docs/.../*.html)'
      );
    }
    if (
      isPlaceholderOrEmpty(tasteRow.summary) ||
      isBareOralClaim(tasteRow.summary) ||
      stripInlineCode(tasteRow.summary).length < 4
    ) {
      errors.push('Taste & Design Trade-off Log row must include a concise rationale summary');
    }
  }

  return { ok: errors.length === 0, errors, checkedRows: rows.length };
}

function runCliExpectExit(bodyPath) {
  try {
    execFileSync(process.execPath, [SCRIPT_PATH, '--body-file', bodyPath], { stdio: 'pipe' });
    return 0;
  } catch (err) {
    return typeof err.status === 'number' ? err.status : 1;
  }
}

function runSelfTest() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pr-evidence-test-'));
  try {
    const validPrBody = [
      '## 变更目标 (Why)',
      '',
      '对齐本地与远程 PR 门禁入口并强制 PR 正文提交实测证据。',
      '',
      '## 证据交卷表 (Evidence Receipt)',
      '',
      '| 检查项 | 真实命令 | 退出码 | 关键结果摘要 |',
      '| --- | --- | --- | --- |',
      '| 本地统一硬门禁 | `npm run ci:local` | `0` | 19/19 门禁与双端构建全部通过 |',
      '| 先红后绿证明 (RED→GREEN) | `node scripts/verify-pr-evidence.mjs --self-test` | `RED: 1 -> GREEN: 0` | 6 个缺证据反例全部退出码 1 拦截，完整交卷表退出码 0 放行 |',
      '| 双端实机预审 (PC 1440x900 + H5 390x844) | `npm run eval:e2e:self-test` | `0` | PC 1440x900 与 H5 390x844 探针自测通过，无控制台报错 |',
      '| 审美与设计取舍清单 | `artifacts/taste-tradeoff-log.html` | `N/A` | 记录门禁分层、PR 交卷表列结构与审查上限 3 项取舍 |'
    ].join('\n');

    const cases = [
      {
        name: 'RED empty PR body',
        expectExit: 'nonzero',
        body: ''
      },
      {
        name: 'RED oral-only pass claim without table',
        expectExit: 'nonzero',
        body: '本次改动全部已通过，本地和双端 390x844 都没问题，可以合并。'
      },
      {
        name: 'RED missing RED->GREEN row',
        expectExit: 'nonzero',
        body: validPrBody.split('\n').filter((l) => !l.includes('先红后绿')).join('\n')
      },
      {
        name: 'RED missing PC + 390x844 browser pre-audit row',
        expectExit: 'nonzero',
        body: validPrBody.split('\n').filter((l) => !l.includes('390x844')).join('\n')
      },
      {
        name: 'RED missing Taste & Design Trade-off Log link',
        expectExit: 'nonzero',
        body: validPrBody.replace('artifacts/taste-tradeoff-log.html', '<链接>')
      },
      {
        name: 'RED bare "已通过" in summary without real detail',
        expectExit: 'nonzero',
        body: validPrBody.replace('19/19 门禁与双端构建全部通过', '已通过')
      },
      {
        name: 'GREEN complete PR evidence receipt',
        expectExit: 'zero',
        body: validPrBody
      },
      {
        name: 'GREEN ciRow mentioning build-pc/build-h5 does not shadow browserRow',
        expectExit: 'zero',
        body: validPrBody.replace('19/19 门禁与双端构建全部通过', '20/20 通过，含 build-pc 与 build-h5')
      }
    ];

    let failedCount = 0;
    for (let i = 0; i < cases.length; i += 1) {
      const c = cases[i];
      const fPath = path.join(tmpDir, `pr-${i}.md`);
      fs.writeFileSync(fPath, c.body, 'utf8');
      const code = runCliExpectExit(fPath);
      const ok = c.expectExit === 'zero' ? code === 0 : code !== 0;
      console.log(`${ok ? 'PASS' : 'FAIL'} ${c.name} (exit=${code})`);
      if (!ok) failedCount += 1;
    }

    if (failedCount > 0) {
      process.stderr.write(`pr-evidence self-test failed: ${failedCount}/${cases.length}\n`);
      process.exit(1);
    }
    console.log(`pr-evidence self-test passed: ${cases.length}/${cases.length}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function readBodyFromArgs(args) {
  const fileIdx = args.indexOf('--body-file');
  if (fileIdx >= 0 && args[fileIdx + 1]) {
    return fs.readFileSync(args[fileIdx + 1], 'utf8');
  }
  const bodyIdx = args.indexOf('--body');
  if (bodyIdx >= 0 && typeof args[bodyIdx + 1] === 'string') {
    return args[bodyIdx + 1];
  }
  if (args.includes('--stdin')) {
    return fs.readFileSync(0, 'utf8');
  }
  if (typeof process.env.PR_BODY === 'string') {
    return process.env.PR_BODY;
  }
  return null;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH;
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    runSelfTest();
  } else {
    const body = readBodyFromArgs(args);
    if (body === null) {
      process.stderr.write(
        'Usage: node scripts/verify-pr-evidence.mjs --body-file <path> | --body <text> | --stdin | --self-test (or PR_BODY env)\n'
      );
      process.exit(1);
    }
    const result = validatePrBody(body);
    if (!result.ok) {
      process.stderr.write(
        `FAIL verify-pr-evidence (${result.errors.length} missing/invalid items)\n${result.errors.map((e) => `- ${e}`).join('\n')}\n`
      );
      process.exit(1);
    }
    console.log(`PASS verify-pr-evidence (${result.checkedRows} evidence rows verified)`);
  }
}
