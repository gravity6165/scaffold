import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const isSelfTest = process.argv.includes('--self-test');

function checkPcEngine(src) {
  const errors = [];
  if (!src.includes('data-testid="approval-split-workbench"')) {
    errors.push('Approval Center missing split-master-detail continuous workbench');
  }
  for (const token of ['待我审批', '我发起的', '已办理', '抄送我的', '99+', '提交后自动进入下一单', '加签', '转发']) {
    if (!src.includes(token)) {
      errors.push(`Approval Center missing required token: ${token}`);
    }
  }
  if (!src.includes('去审批中心处理')) {
    errors.push('Business AdvancedDetailShell must route pending approval decisions to /approvals');
  }
  if (!src.includes('tabs.length <= 1 ? [] : tabs')) {
    errors.push('AdvancedDetailShell missing single-tab auto-flatten guard');
  }
  if (!src.includes("formArchetype === 'wizard' && viewMode === 'create'")) {
    errors.push('StepWizardShell must be restricted to create mode only');
  }
  if (!src.includes('errorBanner={undefined}')) {
    errors.push('StepWizardShell must not duplicate errorBanner above inline field errors');
  }
  return errors;
}

function checkInstantiateMeta(src) {
  const errors = [];
  if (!src.includes('function writeBlueprintLayoutMetadata')) {
    errors.push('instantiate-demo.mjs missing writeBlueprintLayoutMetadata');
  }
  if (src.includes("icon: '/favicon.svg'")) {
    errors.push('instantiate-demo.mjs hardcodes root-relative /favicon.svg (breaks NEXT_PUBLIC_BASE_PATH)');
  }
  if (!src.includes('NEXT_PUBLIC_BASE_PATH')) {
    errors.push('instantiate-demo.mjs must resolve favicon path using NEXT_PUBLIC_BASE_PATH');
  }
  if (!src.includes('favicon.svg') || !src.includes('pickBrandColor')) {
    errors.push('instantiate-demo.mjs missing dynamic brand-colored favicon generation');
  }
  return errors;
}

if (isSelfTest) {
  if (checkPcEngine('function BlueprintApprovalCenterPage() {}').length === 0) process.exit(1);
  if (checkInstantiateMeta('function instantiate() {}').length === 0) process.exit(1);
  if (checkInstantiateMeta("function writeBlueprintLayoutMetadata(){} function pickBrandColor(){} icon: '/favicon.svg'").length === 0) process.exit(1);
  const realPc = fs.readFileSync(path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'apps/pc-admin/src/components/runtime/BlueprintApprovalCenterPage.tsx'), 'utf8');
  const realInst = fs.readFileSync(path.join(root, 'scripts/instantiate-demo.mjs'), 'utf8');
  const errs = [...checkPcEngine(realPc), ...checkInstantiateMeta(realInst)];
  if (errs.length > 0) {
    console.error('SELF-TEST GREEN FAILED:', errs.join('; '));
    process.exit(1);
  }
  console.log('PASS verify-batch2-pc (self-test: 2 red caught, 2 green passed)');
  process.exit(0);
}

const realPc = fs.readFileSync(path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'apps/pc-admin/src/components/runtime/BlueprintApprovalCenterPage.tsx'), 'utf8');
const realInst = fs.readFileSync(path.join(root, 'scripts/instantiate-demo.mjs'), 'utf8');
const errors = [...checkPcEngine(realPc), ...checkInstantiateMeta(realInst)];
if (errors.length > 0) {
  for (const e of errors) console.error(`FAIL verify-batch2-pc: ${e}`);
  process.exit(1);
}
console.log('PASS verify-batch2-pc (4-tab split Approval Center, detail routing & flatten, create-only wizard, dynamic layout/favicon)');
