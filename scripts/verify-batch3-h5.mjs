import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function runChecks(source) {
  const errors = [];

  if (source.includes('profile-role-btn-') || source.includes('profile-reset-btn')) {
    errors.push('Pure phone frame violation: demo role switcher or reset button found inside H5 profile screen');
  }
  if (/重置演示数据/.test(source)) {
    errors.push('Pure phone frame violation: reset demo data copy found inside H5 phone frame');
  }
  if (!source.includes('发起人：') || !source.includes('提交时间：') || !source.includes('申请事由：')) {
    errors.push('TPL-14 missing required decision slots (requester, submittedAt, reason)');
  }
  if (!source.includes('approval-addsign-btn') || !source.includes('approval-forward-btn')) {
    errors.push('TPL-14 missing add-sign or forward action controls');
  }
  if (!source.includes('notification-item-structured')) {
    errors.push('TPL-09 missing structured notification item layout');
  }
  if (!source.includes('data-workbench-nav-mode={workbenchNavMode}')) {
    errors.push('Workbench missing strict 2-mode navigation policy attribute');
  }
  if (!source.includes('break-words text-right font-medium leading-snug')) {
    errors.push('Profile screen missing Chinese subtitle/org wrapping fix');
  }

  return errors;
}

function runSelfTest() {
  const badSample = `
    <div data-testid="profile-role-btn-admin">切换角色</div>
    <button data-testid="profile-reset-btn">重置演示数据</button>
    <div>{log.summary}</div>
  `;
  const redErrors = runChecks(badSample);
  if (redErrors.length < 4) {
    console.error(`SELF-TEST FAILED: expected red sample to trigger >=4 errors, got ${redErrors.length}`);
    process.exit(1);
  }

  const goodSample = `
    <div>发起人：{owner}</div>
    <div>提交时间：{createdAt}</div>
    <div>申请事由：{reason}</div>
    <button data-testid="approval-addsign-btn">加签</button>
    <button data-testid="approval-forward-btn">转发</button>
    <div data-testid="notification-item-structured"></div>
    <section data-workbench-nav-mode={workbenchNavMode}></section>
    <span className="max-w-[65%] break-words text-right font-medium leading-snug">{title}</span>
  `;
  const greenErrors = runChecks(goodSample);
  if (greenErrors.length > 0) {
    console.error(`SELF-TEST FAILED: expected green sample to pass, got: ${greenErrors.join('; ')}`);
    process.exit(1);
  }

  console.log(`SELF-TEST PASSED verify-batch3-h5 (red=${redErrors.length} caught, green=0)`);
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const targetPath = path.join(ROOT, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx');
const source = fs.readFileSync(targetPath, 'utf8');
const errors = runChecks(source);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-batch3-h5: ${err}`);
  }
  process.exit(1);
}

console.log('PASS verify-batch3-h5 (pure phone frame, TPL-14 decision slots, TPL-09 structured notifications, 2-mode workbench, Chinese wrapping)');
