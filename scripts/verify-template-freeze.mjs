import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const selfTest = process.argv.includes('--self-test');

const CANONICAL_SIDEBAR_TEMPLATES = new Set([
  'agent-chat/page.tsx',
  'detail-vertical-nav/page.tsx',
  'form-grouped-anchor/page.tsx',
  'form-settings-tabs/page.tsx',
  'list-filter-sidebar/page.tsx'
]);

const FORBIDDEN_PC_SHELL_MUTATIONS = [
  { name: 'inline <aside> shell override', re: /<aside\b/, allowCanonicalSidebar: true },
  { name: 'inline <nav> shell override', re: /<nav\b/, allowCanonicalSidebar: true },
  { name: 'unapproved animated badge/tag', re: /animate-bounce|animate-pulse/, allowCanonicalSidebar: false },
  { name: 'unapproved inline <Badge> with rainbow override', re: /<Badge[^>]*className=["'][^"']*(?:bg-purple-\d+|bg-pink-\d+|bg-fuchsia-\d+)/, allowCanonicalSidebar: false }
];

function extractConditionRefs(expr, acc = new Set()) {
  if (!expr || typeof expr !== 'object') {
    return acc;
  }
  if (Array.isArray(expr.all)) {
    for (const child of expr.all) {
      extractConditionRefs(child, acc);
    }
    return acc;
  }
  if (Array.isArray(expr.any)) {
    for (const child of expr.any) {
      extractConditionRefs(child, acc);
    }
    return acc;
  }
  if (expr.not && typeof expr.not === 'object') {
    extractConditionRefs(expr.not, acc);
    return acc;
  }
  if (typeof expr.field === 'string' && expr.field.trim()) {
    acc.add(expr.field.trim());
  }
  return acc;
}

export function hasConditionalBranch(fields) {
  if (!Array.isArray(fields) || fields.length === 0) {
    return false;
  }
  for (const field of fields) {
    const selfName = String(field?.name ?? field?.key ?? '').trim();
    const refs = new Set();
    extractConditionRefs(field?.visibleWhen ?? field?.when, refs);
    extractConditionRefs(field?.requiredWhen, refs);
    for (const ref of refs) {
      if (ref !== selfName) {
        return true;
      }
    }
    if (field?.stepGroup !== undefined && field?.stepGroup !== null && String(field.stepGroup).trim() !== '') {
      return true;
    }
    if (typeof field?.conditionalSubTable === 'string' && field.conditionalSubTable.trim() !== '') {
      return true;
    }
  }
  return false;
}

export function evaluateConditionExpr(expr, context, depth = 0) {
  if (expr === undefined || expr === null) {
    return true;
  }
  if (depth > 8) {
    return false;
  }
  if (Array.isArray(expr.all)) {
    return expr.all.every((child) => evaluateConditionExpr(child, context, depth + 1));
  }
  if (Array.isArray(expr.any)) {
    return expr.any.some((child) => evaluateConditionExpr(child, context, depth + 1));
  }
  if (expr.not && typeof expr.not === 'object') {
    return !evaluateConditionExpr(expr.not, context, depth + 1);
  }
  const actual = context ? context[expr.field] : undefined;
  switch (expr.op) {
    case 'exists':
      return actual !== undefined && actual !== null && actual !== '';
    case 'eq':
      return actual === expr.value;
    case 'neq':
      return actual !== expr.value;
    case 'in':
      return Array.isArray(expr.value) ? expr.value.includes(actual) : false;
    case 'nin':
      return Array.isArray(expr.value) ? !expr.value.includes(actual) : true;
    default:
      return false;
  }
}

export function classifyH5FormRoute(fields, contract) {
  const branchRule = contract?.h5ConditionalBranch ?? 'step-wizard';
  const longFormRule = contract?.h5LongFormBranchless ?? 'same-page-collapsible';
  if (hasConditionalBranch(fields)) {
    return branchRule;
  }
  if (Array.isArray(fields) && fields.length >= 6) {
    return longFormRule;
  }
  return 'standard-form';
}

export function checkH5RoutingDecision({ fields, assignedRoute, usesEvaluateCondition, contract }) {
  const errors = [];
  const branched = hasConditionalBranch(fields);
  const expected = classifyH5FormRoute(fields, contract);
  if (assignedRoute !== expected) {
    errors.push(`H5 field-expansion mismatch: expected "${expected}" (branched=${branched}, fields=${fields.length}) but got "${assignedRoute}"`);
  }
  if (branched && !usesEvaluateCondition) {
    errors.push('Conditional-branch form MUST evaluate visibleWhen/requiredWhen via evaluateCondition');
  }
  return errors;
}

export function checkPcTemplateSkeletonFreeze(pages, contract) {
  const errors = [];
  if (contract?.pcTemplateSkeletonFreeze !== true) {
    errors.push(`contracts/form-container-thresholds.json must set pcTemplateSkeletonFreeze === true (got ${contract?.pcTemplateSkeletonFreeze})`);
  }
  for (const page of pages) {
    const normalized = String(page.file ?? '').replace(/\\/g, '/');
    const isCanonicalSidebar = Array.from(CANONICAL_SIDEBAR_TEMPLATES).some((suffix) => normalized.endsWith(suffix));
    const content = String(page.content ?? '');
    for (const rule of FORBIDDEN_PC_SHELL_MUTATIONS) {
      if (rule.allowCanonicalSidebar && isCanonicalSidebar) {
        continue;
      }
      if (rule.re.test(content)) {
        errors.push(`PC template freeze violation in ${page.file}: ${rule.name}`);
      }
    }
  }
  return errors;
}

function collectPcTemplatePages(baseDir) {
  const pages = [];
  if (!fs.existsSync(baseDir)) {
    return pages;
  }
  for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
    const full = path.join(baseDir, entry.name);
    if (entry.isDirectory()) {
      pages.push(...collectPcTemplatePages(full));
    } else if (entry.name === 'page.tsx') {
      pages.push({
        file: path.relative(root, full),
        content: fs.readFileSync(full, 'utf8')
      });
    }
  }
  return pages;
}

function loadContract() {
  return JSON.parse(fs.readFileSync(path.join(root, 'contracts/form-container-thresholds.json'), 'utf8'));
}

function runSelfTest() {
  const contract = loadContract();
  const failures = [];

  const probeAFields = Array.from({ length: 12 }, (_, idx) => ({
    name: `field_${idx + 1}`,
    label: `字段${idx + 1}`,
    type: 'text',
    required: idx < 2
  }));
  const probeARoute = classifyH5FormRoute(probeAFields, contract);
  if (probeARoute !== 'same-page-collapsible') {
    failures.push(`Probe A green failed: expected same-page-collapsible, got ${probeARoute}`);
  }
  const probeAGreenErrs = checkH5RoutingDecision({
    fields: probeAFields,
    assignedRoute: 'same-page-collapsible',
    usesEvaluateCondition: true,
    contract
  });
  if (probeAGreenErrs.length > 0) {
    failures.push(`Probe A green validation failed: ${probeAGreenErrs.join('; ')}`);
  }
  const probeARedErrs = checkH5RoutingDecision({
    fields: probeAFields,
    assignedRoute: 'step-wizard',
    usesEvaluateCondition: true,
    contract
  });
  if (probeARedErrs.length === 0) {
    failures.push('Probe A red failed: routing 12 branchless fields to step-wizard was NOT rejected');
  }

  const probeBFields = [
    { name: 'contractType', label: '合同类型', type: 'select', required: true, options: ['type_a', 'type_b'] },
    { name: 'groupB_rate', label: '固定单价', type: 'number', visibleWhen: { field: 'contractType', op: 'eq', value: 'type_a' } },
    { name: 'groupB_qty', label: '固定数量', type: 'number', visibleWhen: { field: 'contractType', op: 'eq', value: 'type_a' } },
    { name: 'groupC_cap', label: '封顶金额', type: 'number', visibleWhen: { field: 'contractType', op: 'eq', value: 'type_b' } },
    { name: 'groupC_formula', label: '计费说明', type: 'text', visibleWhen: { field: 'contractType', op: 'eq', value: 'type_b' } }
  ];
  const probeBRoute = classifyH5FormRoute(probeBFields, contract);
  if (probeBRoute !== 'step-wizard') {
    failures.push(`Probe B green failed: expected step-wizard, got ${probeBRoute}`);
  }
  const branchAVisible = probeBFields.filter((f) => evaluateConditionExpr(f.visibleWhen, { contractType: 'type_a' })).map((f) => f.name);
  const branchBVisible = probeBFields.filter((f) => evaluateConditionExpr(f.visibleWhen, { contractType: 'type_b' })).map((f) => f.name);
  const resetVisible = probeBFields.filter((f) => evaluateConditionExpr(f.visibleWhen, { contractType: '' })).map((f) => f.name);
  if (!branchAVisible.includes('groupB_rate') || branchAVisible.includes('groupC_cap')) {
    failures.push(`Probe B branch A evaluation failed: ${branchAVisible.join(',')}`);
  }
  if (!branchBVisible.includes('groupC_cap') || branchBVisible.includes('groupB_rate')) {
    failures.push(`Probe B branch B evaluation failed: ${branchBVisible.join(',')}`);
  }
  if (resetVisible.includes('groupB_rate') || resetVisible.includes('groupC_cap')) {
    failures.push(`Probe B reset evaluation failed: ${resetVisible.join(',')}`);
  }
  const probeBRedErrs = checkH5RoutingDecision({
    fields: probeBFields,
    assignedRoute: 'single-page',
    usesEvaluateCondition: false,
    contract
  });
  if (probeBRedErrs.length < 2) {
    failures.push(`Probe B red failed: flat form without evaluateCondition was NOT rejected (got ${probeBRedErrs.length} errors)`);
  }

  const pcRedErrs = checkPcTemplateSkeletonFreeze(
    [{ file: 'synthetic-mutated/page.tsx', content: 'export default function Page() { return <aside><Badge className="bg-purple-500">bad</Badge></aside>; }' }],
    contract
  );
  if (pcRedErrs.length < 2) {
    failures.push('PC template skeleton freeze red probe was NOT caught');
  }
  const pcGreenErrs = checkPcTemplateSkeletonFreeze(
    [{ file: 'synthetic-slot-only/page.tsx', content: 'export default function Page() { return <section>{fields}</section>; }' }],
    contract
  );
  if (pcGreenErrs.length > 0) {
    failures.push(`PC template skeleton freeze green probe failed: ${pcGreenErrs.join('; ')}`);
  }

  if (failures.length > 0) {
    console.error(`verify-template-freeze SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-template-freeze SELF-TEST OK (Probe A 12-field branchless -> same-page-collapsible RED->GREEN; Probe B conditional branch -> step-wizard + branch/reset RED->GREEN; PC skeleton freeze RED->GREEN)');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (selfTest) {
    runSelfTest();
    process.exit(0);
  }
  const contract = loadContract();
  const pages = collectPcTemplatePages(path.join(root, 'apps/pc-admin/src/app/(admin)/templates'));
  const errors = checkPcTemplateSkeletonFreeze(pages, contract);

  const h5EngineSrc = fs.readFileSync(
    path.join(root, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx'),
    'utf8'
  );
  if (!h5EngineSrc.includes('hasConditionalBranch')) {
    errors.push('UniversalMobileEngine.tsx missing hasConditionalBranch classifier');
  }
  if (!h5EngineSrc.includes('data-progressive-disclosure="collapsible"')) {
    errors.push('UniversalMobileEngine.tsx missing collapsible progressive disclosure for branchless long forms');
  }
  if (!h5EngineSrc.includes("'step-wizard'")) {
    errors.push('UniversalMobileEngine.tsx missing step-wizard (TPL-30) renderer');
  }

  if (errors.length > 0) {
    console.error(`verify-template-freeze FAILED (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`PASS verify-template-freeze (PC ${pages.length} template pages frozen clean; H5 branchless collapsible + TPL-30 conditional wizard active)`);
}
