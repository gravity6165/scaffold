import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const MIN_SCREENSHOT_BYTES = 1024;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function readJsonFile(filePath, label) {
  if (!isNonEmptyString(filePath) || !fs.existsSync(filePath)) {
    return { error: `${label} not found: ${filePath || '(empty)'}` };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { error: `${label} must be a JSON object: ${filePath}` };
    }
    return { data: parsed };
  } catch (err) {
    return { error: `${label} failed to parse JSON: ${err.message}` };
  }
}

function validateReceipt(receiptPath) {
  const errors = [];
  const receiptResult = readJsonFile(receiptPath, 'receipt');
  if (receiptResult.error) {
    return { ok: false, errors: [receiptResult.error] };
  }
  const receipt = receiptResult.data;

  const genId = isNonEmptyString(receipt.generatorId) ? receipt.generatorId.trim() : '';
  const evalId = isNonEmptyString(receipt.evaluatorId) ? receipt.evaluatorId.trim() : '';
  if (!genId || !evalId) {
    errors.push('generatorId and evaluatorId must both be non-empty strings');
  } else if (genId === evalId) {
    errors.push(`generatorId and evaluatorId must differ (both were "${genId}")`);
  }

  const reportResult = readJsonFile(receipt.e2eReportPath, 'e2eReportPath');
  if (reportResult.error) {
    errors.push(reportResult.error);
  } else {
    const { passed, failed, dynamicActions } = reportResult.data;
    if (typeof failed !== 'number' || typeof passed !== 'number') {
      errors.push('e2eReportPath must contain numeric passed and failed fields');
    } else if (failed !== 0 || passed <= 0) {
      errors.push(`e2e report invalid (expected passed > 0 and failed === 0, got passed=${passed}, failed=${failed})`);
    }
    if (!dynamicActions || typeof dynamicActions !== 'object' || Array.isArray(dynamicActions)) {
      errors.push('e2eReportPath must include dynamicActions object (filter, formSubmit, workflowTransition, reloadPersistence)');
    } else {
      for (const key of ['filter', 'formSubmit', 'workflowTransition']) {
        if (typeof dynamicActions[key] !== 'boolean') {
          errors.push(`e2eReportPath dynamicActions.${key} must be a boolean`);
        }
      }
      if (dynamicActions.reloadPersistence !== 'PERSISTED' && dynamicActions.reloadPersistence !== 'RESET_IN_MEMORY') {
        errors.push(`e2eReportPath dynamicActions.reloadPersistence must be "PERSISTED" or "RESET_IN_MEMORY" (got ${String(dynamicActions.reloadPersistence)})`);
      }
    }
  }

  if (!Array.isArray(receipt.screenshots) || receipt.screenshots.length === 0) {
    errors.push('screenshots must be a non-empty array of file paths');
  } else {
    for (const shot of receipt.screenshots) {
      if (!isNonEmptyString(shot) || !fs.existsSync(shot)) {
        errors.push(`screenshot missing: ${shot || '(empty)'}`);
        continue;
      }
      const size = fs.statSync(shot).size;
      if (size <= MIN_SCREENSHOT_BYTES) {
        errors.push(`screenshot too small (${size} bytes <= ${MIN_SCREENSHOT_BYTES}): ${shot}`);
      }
    }
  }

  if (receipt.visualReviewed !== true) {
    errors.push('visualReviewed must be true');
  }

  return { ok: errors.length === 0, errors };
}

function runCliExpectExit(receiptPath) {
  try {
    execFileSync(process.execPath, [SCRIPT_PATH, '--receipt', receiptPath], { stdio: 'pipe' });
    return 0;
  } catch (err) {
    return typeof err.status === 'number' ? err.status : 1;
  }
}

function runSelfTest() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'workflow-lock-test-'));
  try {
    const validReport = path.join(tmpDir, 'report-ok.json');
    const failingReport = path.join(tmpDir, 'report-fail.json');
    const missingReport = path.join(tmpDir, 'does-not-exist.json');
    const validShot = path.join(tmpDir, 'shot-ok.png');
    const emptyShot = path.join(tmpDir, 'shot-empty.png');

    const validDynamic = { filter: true, formSubmit: true, workflowTransition: true, reloadPersistence: 'RESET_IN_MEMORY' };
    const noDynamicReport = path.join(tmpDir, 'report-no-dynamic.json');
    const badReloadReport = path.join(tmpDir, 'report-bad-reload.json');
    fs.writeFileSync(validReport, JSON.stringify({ passed: 6, failed: 0, dynamicActions: validDynamic }));
    fs.writeFileSync(failingReport, JSON.stringify({ passed: 5, failed: 1, dynamicActions: validDynamic }));
    fs.writeFileSync(noDynamicReport, JSON.stringify({ passed: 6, failed: 0 }));
    fs.writeFileSync(badReloadReport, JSON.stringify({ passed: 6, failed: 0, dynamicActions: { ...validDynamic, reloadPersistence: 'NOT_RUN' } }));
    fs.writeFileSync(validShot, Buffer.alloc(2048, 1));
    fs.writeFileSync(emptyShot, Buffer.alloc(0));

    const baseGreen = {
      generatorId: 'gen-worker-1',
      evaluatorId: 'eval-worker-2',
      e2eReportPath: validReport,
      screenshots: [validShot],
      visualReviewed: true,
    };

    const cases = [
      {
        name: 'RED missing e2e report',
        expectExit: 'nonzero',
        data: { ...baseGreen, e2eReportPath: missingReport },
      },
      {
        name: 'RED generatorId === evaluatorId',
        expectExit: 'nonzero',
        data: { ...baseGreen, evaluatorId: baseGreen.generatorId },
      },
      {
        name: 'RED 0-byte screenshot',
        expectExit: 'nonzero',
        data: { ...baseGreen, screenshots: [emptyShot] },
      },
      {
        name: 'RED failed > 0 in e2e report',
        expectExit: 'nonzero',
        data: { ...baseGreen, e2eReportPath: failingReport },
      },
      {
        name: 'RED missing dynamicActions in e2e report',
        expectExit: 'nonzero',
        data: { ...baseGreen, e2eReportPath: noDynamicReport },
      },
      {
        name: 'RED invalid reloadPersistence in e2e report',
        expectExit: 'nonzero',
        data: { ...baseGreen, e2eReportPath: badReloadReport },
      },
      {
        name: 'GREEN valid receipt',
        expectExit: 'zero',
        data: baseGreen,
      },
    ];

    let failedCount = 0;
    for (let i = 0; i < cases.length; i++) {
      const c = cases[i];
      const rPath = path.join(tmpDir, `case-${i}.json`);
      fs.writeFileSync(rPath, JSON.stringify(c.data));
      const code = runCliExpectExit(rPath);
      const ok = c.expectExit === 'zero' ? code === 0 : code !== 0;
      console.log(`${ok ? 'PASS' : 'FAIL'} ${c.name} (exit=${code})`);
      if (!ok) {
        failedCount += 1;
      }
    }

    if (failedCount > 0) {
      process.stderr.write(`workflow-lock self-test failed: ${failedCount}/${cases.length}\n`);
      process.exit(1);
    }
    console.log(`workflow-lock self-test passed: ${cases.length}/${cases.length}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
} else {
  const receiptIdx = args.indexOf('--receipt');
  const receiptPath = receiptIdx >= 0 ? args[receiptIdx + 1] : '';
  if (!receiptPath) {
    process.stderr.write('Usage: node scripts/verify-workflow-lock.mjs --receipt <path> | --self-test\n');
    process.exit(1);
  }
  const result = validateReceipt(receiptPath);
  if (!result.ok) {
    process.stderr.write(`FAIL verify-workflow-lock\n${result.errors.map((e) => `- ${e}`).join('\n')}\n`);
    process.exit(1);
  }
  console.log(`PASS verify-workflow-lock (${receiptPath})`);
}
