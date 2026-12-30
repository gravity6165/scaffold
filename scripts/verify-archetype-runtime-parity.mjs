import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const selfTest = process.argv.includes('--self-test');

function extractDispatchEntries(filePath, constName) {
  const src = fs.readFileSync(filePath, 'utf8');
  const startIdx = src.indexOf(`export const ${constName}`);
  if (startIdx < 0) {
    throw new Error(`${filePath} missing export const ${constName}`);
  }
  const blockStart = src.indexOf('{', startIdx);
  const blockEnd = src.indexOf('};', blockStart);
  if (blockStart < 0 || blockEnd < 0) {
    throw new Error(`${filePath} malformed object literal for ${constName}`);
  }
  const body = src.slice(blockStart, blockEnd + 1);
  const entries = new Map();
  for (const m of body.matchAll(/'([^']+)'\s*:\s*\{([^}]+)\}/g)) {
    const key = m[1];
    const props = m[2];
    const tierMatch = props.match(/tier:\s*'([^']+)'/);
    const rendererMatch = props.match(/renderer:\s*'([^']+)'/);
    const capabilityMatch = props.match(/capability:\s*'([^']+)'/);
    const kindMatch = props.match(/kind:\s*'([^']+)'/);
    const modeMatch = props.match(/mode:\s*'([^']+)'/);
    entries.set(key, {
      key,
      tier: tierMatch ? tierMatch[1] : 'unknown',
      renderer: rendererMatch ? rendererMatch[1] : null,
      capability: capabilityMatch ? capabilityMatch[1] : null,
      kind: kindMatch ? kindMatch[1] : (modeMatch ? modeMatch[1] : null)
    });
  }
  return entries;
}

function summarizeTiers(entriesMap) {
  const canonical = [];
  const aliases = [];
  for (const entry of entriesMap.values()) {
    if (entry.tier === 'canonical') {
      canonical.push(entry);
    } else {
      aliases.push(entry);
    }
  }
  return { canonical, aliases };
}

function stripImportsAndExports(src) {
  return src
    .replace(/^\s*import[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^\s*export\s*\{[^}]*\};?\s*$/gm, '');
}

function countCallSites(src, fnName) {
  const body = stripImportsAndExports(src);
  const re = new RegExp(`\\b${fnName}\\s*\\(`, 'g');
  const matches = body.match(re);
  return matches ? matches.length : 0;
}

export function checkArchetypeRuntimeParity({
  pcDeclaredIds,
  pcDispatchEntries,
  pcDeclaredAliases,
  pcEngineSrc,
  h5DeclaredIds,
  h5DispatchEntries,
  h5EngineSrc
}) {
  const errors = [];
  const pcCalls = countCallSites(pcEngineSrc, 'lookupPcArchetypeDispatch');
  if (pcCalls < 3) {
    errors.push(`UniversalSurfaceEngine.tsx must call lookupPcArchetypeDispatch() at >=3 runtime sites (found ${pcCalls})`);
  }
  const h5TplCalls = countCallSites(h5EngineSrc, 'lookupH5TemplateDispatch');
  const h5CapCalls = countCallSites(h5EngineSrc, 'resolveH5ModeByCapability');
  if (h5TplCalls < 2) {
    errors.push(`UniversalMobileEngine.tsx must call lookupH5TemplateDispatch() at >=2 runtime sites (found ${h5TplCalls})`);
  }
  if (h5CapCalls < 1) {
    errors.push(`UniversalMobileEngine.tsx must call resolveH5ModeByCapability() at >=1 runtime site (found ${h5CapCalls})`);
  }
  for (const id of pcDeclaredIds) {
    if (!pcDispatchEntries.has(id)) {
      errors.push(`Unmapped PC archetype "${id}" in PC_ARCHETYPE_DISPATCH`);
    }
  }
  for (const id of h5DeclaredIds) {
    if (!h5DispatchEntries.has(id)) {
      errors.push(`Unmapped H5 template "${id}" in H5_TEMPLATE_DISPATCH`);
    }
  }
  const aliasMap = pcDeclaredAliases || {};
  for (const [id, entry] of pcDispatchEntries.entries()) {
    if (entry.tier !== 'canonical' && entry.tier !== 'alias') {
      errors.push(`PC archetype "${id}" has invalid dispatch tier "${entry.tier}"`);
      continue;
    }
    if (entry.tier === 'alias') {
      const declared = aliasMap[id];
      if (!declared) {
        errors.push(`Unregistered PC alias fallback "${id}" -> "${entry.renderer || entry.kind}" (must declare in contracts/archetype-registry.json declaredRuntimeAliases.pc)`);
      } else if (declared.renderer && entry.renderer && declared.renderer !== entry.renderer) {
        errors.push(`PC alias "${id}" renderer mismatch: runtime="${entry.renderer}" vs declared="${declared.renderer}"`);
      }
    }
  }
  for (const declaredId of Object.keys(aliasMap)) {
    const entry = pcDispatchEntries.get(declaredId);
    if (!entry) {
      errors.push(`Stale declaredRuntimeAliases.pc entry "${declaredId}" (missing from PC_ARCHETYPE_DISPATCH)`);
    } else if (entry.tier === 'canonical') {
      errors.push(`Stale declaredRuntimeAliases.pc entry "${declaredId}" (now canonical in PC_ARCHETYPE_DISPATCH; remove from alias list)`);
    }
  }
  const formErrors = checkFormContainerSingleSource(pcEngineSrc);
  errors.push(...formErrors);
  const h5FormErrors = checkH5FormConditionParity(h5EngineSrc);
  errors.push(...h5FormErrors);
  const detailErrors = checkDetailTemplateParity(pcEngineSrc, h5EngineSrc);
  errors.push(...detailErrors);
  return errors;
}

export function checkDetailTemplateParity(pcEngineSrc, h5EngineSrc) {
  const errors = [];
  if (/meta=\{\{\s*id:\s*['"]advanced-detail['"]/.test(pcEngineSrc)) {
    errors.push("UniversalSurfaceEngine.tsx must not hardcode meta={{ id: 'advanced-detail' }} on detail views; resolve via lookupPcArchetypeDispatch()");
  }
  if (/key:\s*['"]__basic_detail['"]/.test(pcEngineSrc)) {
    errors.push("UniversalSurfaceEngine.tsx must not render duplicate '__basic_detail' tab that repeats headerMeta");
  }
  if (!/data-template-id=\{detailTemplateId\}/.test(h5EngineSrc)) {
    errors.push("UniversalMobileEngine.tsx BlueprintDetailScreen must attach data-template-id={detailTemplateId} resolved via lookupH5TemplateDispatch()");
  }
  if (!/resolveH5DetailTemplateId\s*\(/.test(h5EngineSrc)) {
    errors.push("UniversalMobileEngine.tsx must define and use resolveH5DetailTemplateId() for TPL-13/TPL-15/TPL-43 detail dispatch");
  }
  return errors;
}

export function checkH5FormConditionParity(h5EngineSrc) {
  const errors = [];
  const hasValueImport = /import\s*\{[^}]*\bevaluateCondition\b[^}]*\}\s*from\s*['"]\.\/evaluateCondition['"]/.test(h5EngineSrc);
  if (!hasValueImport) {
    errors.push('UniversalMobileEngine.tsx must import evaluateCondition as a runtime value from ./evaluateCondition');
  }
  const evalCalls = countCallSites(h5EngineSrc, 'evaluateCondition');
  if (evalCalls < 3) {
    errors.push(`UniversalMobileEngine.tsx must call evaluateCondition() at >=3 sites for visibleWhen/requiredWhen/readOnlyWhen (found ${evalCalls})`);
  }
  for (const token of ['visibleWhen', 'requiredWhen', 'readOnlyWhen']) {
    if (!h5EngineSrc.includes(token)) {
      errors.push(`UniversalMobileEngine.tsx missing dynamic condition handling for "${token}"`);
    }
  }
  if (!h5EngineSrc.includes('function hasConditionalBranch')) {
    errors.push('UniversalMobileEngine.tsx missing hasConditionalBranch() helper');
  }
  if (!h5EngineSrc.includes("'step-wizard'") && !h5EngineSrc.includes('"step-wizard"')) {
    errors.push('UniversalMobileEngine.tsx missing data-form-archetype="step-wizard" TPL-30 renderer');
  }
  if (!h5EngineSrc.includes('data-progressive-disclosure="collapsible"')) {
    errors.push('UniversalMobileEngine.tsx missing data-progressive-disclosure="collapsible" for branchless long forms');
  }
  return errors;
}

export function checkFormContainerSingleSource(pcEngineSrc, thresholds) {
  const errors = [];
  const contract = thresholds ?? JSON.parse(fs.readFileSync(path.join(root, 'contracts/form-container-thresholds.json'), 'utf8'));
  if (!contract?.modal || contract.modal.defaultColumns !== 1) {
    errors.push(`contracts/form-container-thresholds.json must enforce modal.defaultColumns === 1 (got ${contract?.modal?.defaultColumns})`);
  }
  if (!contract?.drawer || contract.drawer.defaultColumns !== 1) {
    errors.push(`contracts/form-container-thresholds.json must enforce drawer.defaultColumns === 1 (got ${contract?.drawer?.defaultColumns})`);
  }
  if ('twoColumnMinFields' in (contract?.modal || {}) || 'twoColumnMaxFields' in (contract?.modal || {}) || 'maxWidthTwoColPx' in (contract?.modal || {})) {
    errors.push('contracts/form-container-thresholds.json must not declare multi-column modal thresholds');
  }
  if (contract?.fullPageOrWizard?.wizardSwitchRule !== 'hasConditionalBranch') {
    errors.push(`contracts/form-container-thresholds.json must set fullPageOrWizard.wizardSwitchRule === "hasConditionalBranch" (got ${contract?.fullPageOrWizard?.wizardSwitchRule})`);
  }
  if (contract?.h5LongFormBranchless !== 'same-page-collapsible') {
    errors.push(`contracts/form-container-thresholds.json must set h5LongFormBranchless === "same-page-collapsible" (got ${contract?.h5LongFormBranchless})`);
  }
  if (contract?.h5ConditionalBranch !== 'step-wizard') {
    errors.push(`contracts/form-container-thresholds.json must set h5ConditionalBranch === "step-wizard" (got ${contract?.h5ConditionalBranch})`);
  }
  if (contract?.pcTemplateSkeletonFreeze !== true) {
    errors.push(`contracts/form-container-thresholds.json must set pcTemplateSkeletonFreeze === true (got ${contract?.pcTemplateSkeletonFreeze})`);
  }
  if (!pcEngineSrc.includes("'@contracts/form-container-thresholds.json'") && !pcEngineSrc.includes('"@contracts/form-container-thresholds.json"')) {
    errors.push('UniversalSurfaceEngine.tsx must import @contracts/form-container-thresholds.json');
  }
  const requiredRefs = [
    'modal.maxFields',
    'modal.defaultColumns',
    'drawer.minFields',
    'drawer.maxFields',
    'drawer.defaultColumns',
    'fullPageOrWizard.wizardMinFields'
  ];
  for (const ref of requiredRefs) {
    if (!pcEngineSrc.includes(ref)) {
      errors.push(`UniversalSurfaceEngine.tsx must reference ${ref} from formContainerThresholds`);
    }
  }
  const forbiddenHardcoded = [
    /fieldCount\s*<=\s*\d+/,
    /fieldCount\s*>=\s*\d+\s*&&\s*fieldCount\s*<=\s*\d+/,
    /fieldCount\s*>=\s*10\b/,
    /visibleFormFields\.length\s*<=\s*\d+/
  ];
  for (const re of forbiddenHardcoded) {
    if (re.test(pcEngineSrc)) {
      errors.push(`UniversalSurfaceEngine.tsx contains hardcoded form container threshold matching ${re}`);
    }
  }
  return errors;
}

function loadLiveData() {
  const pcReg = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
  const pcDeclaredIds = (pcReg.archetypes || []).map((a) => a.id || a.archetypeId).filter(Boolean);
  const pcDeclaredAliases = (pcReg.declaredRuntimeAliases && pcReg.declaredRuntimeAliases.pc) || {};
  const pcDispatchEntries = extractDispatchEntries(
    path.join(root, 'apps/pc-admin/src/components/runtime/archetypeDispatch.ts'),
    'PC_ARCHETYPE_DISPATCH'
  );
  const pcEngineSrc = fs.readFileSync(
    path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'),
    'utf8'
  );

  const mReg = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
  const capIdx = (mReg.v3Architecture && mReg.v3Architecture.capabilityIndex) || {};
  const h5DeclaredIds = [...new Set(Object.values(capIdx).map((c) => c && c.templateId).filter(Boolean))].sort();
  const h5DispatchEntries = extractDispatchEntries(
    path.join(root, 'apps/h5-mobile/src/views/runtime/templateDispatch.ts'),
    'H5_TEMPLATE_DISPATCH'
  );
  const h5EngineSrc = fs.readFileSync(
    path.join(root, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx'),
    'utf8'
  );

  return {
    pcDeclaredIds,
    pcDispatchEntries,
    pcDeclaredAliases,
    pcEngineSrc,
    h5DeclaredIds,
    h5DispatchEntries,
    h5EngineSrc
  };
}

function runSelfTest() {
  const data = loadLiveData();
  const failures = [];

  const cleanErrs = checkArchetypeRuntimeParity(data);
  if (cleanErrs.length > 0) {
    failures.push(`Clean baseline failed: ${cleanErrs.join('; ')}`);
  }

  const redPcErrs = checkArchetypeRuntimeParity({
    ...data,
    pcDeclaredIds: [...data.pcDeclaredIds, 'synthetic-unmapped-pc']
  });
  if (!redPcErrs.some((e) => e.includes('synthetic-unmapped-pc'))) {
    failures.push('Unmapped PC archetype negative fixture was NOT caught');
  }

  const redH5Errs = checkArchetypeRuntimeParity({
    ...data,
    h5DeclaredIds: [...data.h5DeclaredIds, 'TPL-99']
  });
  if (!redH5Errs.some((e) => e.includes('TPL-99'))) {
    failures.push('Unmapped H5 template negative fixture was NOT caught');
  }

  const fakeAliasEntries = new Map(data.pcDispatchEntries);
  fakeAliasEntries.set('synthetic-fake-alias', {
    key: 'synthetic-fake-alias',
    tier: 'alias',
    renderer: 'DataTable',
    capability: null,
    kind: 'table'
  });
  const redAliasErrs = checkArchetypeRuntimeParity({
    ...data,
    pcDispatchEntries: fakeAliasEntries
  });
  if (!redAliasErrs.some((e) => e.includes('Unregistered PC alias fallback "synthetic-fake-alias"'))) {
    failures.push('Unregistered fake PC alias negative fixture was NOT caught');
  }

  const greenAliasErrs = checkArchetypeRuntimeParity({
    ...data,
    pcDispatchEntries: fakeAliasEntries,
    pcDeclaredAliases: {
      ...data.pcDeclaredAliases,
      'synthetic-fake-alias': { renderer: 'DataTable', kind: 'table', severity: 'alias' }
    }
  });
  if (greenAliasErrs.length > 0) {
    failures.push(`Declared fake PC alias positive fixture failed: ${greenAliasErrs.join('; ')}`);
  }

  const mismatchAliasErrs = checkArchetypeRuntimeParity({
    ...data,
    pcDispatchEntries: fakeAliasEntries,
    pcDeclaredAliases: {
      ...data.pcDeclaredAliases,
      'synthetic-fake-alias': { renderer: 'KanbanBoard', kind: 'table', severity: 'alias' }
    }
  });
  if (!mismatchAliasErrs.some((e) => e.includes('renderer mismatch'))) {
    failures.push('PC alias renderer mismatch negative fixture was NOT caught');
  }

  const deadImportOnlyH5 = [
    "import { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability } from './templateDispatch';",
    'export function UniversalMobileEngine() { return null; }',
    'export { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability };'
  ].join('\n');
  const deadErrs = checkArchetypeRuntimeParity({
    ...data,
    h5EngineSrc: deadImportOnlyH5
  });
  if (deadErrs.length < 2) {
    failures.push(`Import-only/re-export-only H5 engine negative fixture was NOT caught (got ${deadErrs.length} errors)`);
  }

  const hardcodedErrs = checkFormContainerSingleSource(
    data.pcEngineSrc.replace('fieldCount <= modal.maxFields', 'fieldCount <= 4')
  );
  if (!hardcodedErrs.some((e) => e.includes('hardcoded form container threshold'))) {
    failures.push('Hardcoded form container threshold negative fixture was NOT caught');
  }

  const twoColModalErrs = checkFormContainerSingleSource(data.pcEngineSrc, {
    modal: { maxFields: 4, defaultColumns: 2 },
    drawer: { minFields: 5, maxFields: 6, defaultColumns: 1 }
  });
  if (!twoColModalErrs.some((e) => e.includes('modal.defaultColumns === 1'))) {
    failures.push('Multi-column modal contract negative fixture was NOT caught');
  }

  const missingWizardRuleErrs = checkFormContainerSingleSource(data.pcEngineSrc, {
    modal: { maxFields: 4, defaultColumns: 1 },
    drawer: { minFields: 5, maxFields: 6, defaultColumns: 1 },
    fullPageOrWizard: { minFields: 7, wizardMinFields: 10 }
  });
  if (!missingWizardRuleErrs.some((e) => e.includes('wizardSwitchRule'))) {
    failures.push('Missing wizardSwitchRule negative fixture was NOT caught');
  }

  const missingEvalH5Errs = checkH5FormConditionParity(
    "import type { ConditionExpr } from './evaluateCondition'; export function X() { return null; }"
  );
  if (!missingEvalH5Errs.some((e) => e.includes('runtime value')) || !missingEvalH5Errs.some((e) => e.includes('step-wizard'))) {
    failures.push('Type-only evaluateCondition / missing wizard H5 negative fixture was NOT caught');
  }

  const detailRedErrs = checkDetailTemplateParity(
    "return <AdvancedDetailShell meta={{ id: 'advanced-detail', entity: 'x', surface: 'page' }} />; tabs.unshift({ key: '__basic_detail' });",
    "<div data-testid='blueprint-detail-screen' />"
  );
  if (detailRedErrs.length < 4) {
    failures.push(`Detail template parity negative fixture was NOT caught (got ${detailRedErrs.length}/4 errors)`);
  }
  const detailGreenErrs = checkDetailTemplateParity(
    "return <AdvancedDetailShell meta={{ id: detailArchetypeId, entity: 'x', surface: 'page' }} />;",
    "const id = resolveH5DetailTemplateId(entity); return <div data-testid='blueprint-detail-screen' data-template-id={detailTemplateId} />;"
  );
  if (detailGreenErrs.length > 0) {
    failures.push(`Detail template parity positive fixture failed: ${detailGreenErrs.join('; ')}`);
  }

  if (failures.length > 0) {
    console.error(`verify-archetype-runtime-parity SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-archetype-runtime-parity SELF-TEST OK (9/9 red caught including multi-column modal & H5 condition/wizard parity, 2/2 green passed including declared alias)');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (selfTest) {
    runSelfTest();
    process.exit(0);
  }
  const data = loadLiveData();
  const errors = checkArchetypeRuntimeParity(data);
  if (errors.length > 0) {
    console.error(`verify-archetype-runtime-parity FAILED (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  const pcCalls = countCallSites(data.pcEngineSrc, 'lookupPcArchetypeDispatch');
  const h5TplCalls = countCallSites(data.h5EngineSrc, 'lookupH5TemplateDispatch');
  const h5CapCalls = countCallSites(data.h5EngineSrc, 'resolveH5ModeByCapability');
  const pcTiers = summarizeTiers(data.pcDispatchEntries);
  const h5Tiers = summarizeTiers(data.h5DispatchEntries);
  const degradedList = Object.entries(data.pcDeclaredAliases)
    .filter(([, meta]) => meta && meta.severity === 'degraded')
    .map(([id, meta]) => `${id} -> ${meta.renderer}${meta.issueRef ? ` (${meta.issueRef})` : ''}`);

  console.log(
    `PASS verify-archetype-runtime-parity (PC ${pcTiers.canonical.length} canonical + ${pcTiers.aliases.length} declared alias = ${data.pcDeclaredIds.length} mapped & ${pcCalls} call sites; H5 ${h5Tiers.canonical.length} canonical + ${h5Tiers.aliases.length} alias = ${data.h5DeclaredIds.length} mapped & ${h5TplCalls}+${h5CapCalls} call sites)`
  );
  if (degradedList.length > 0) {
    console.log(`WARN degraded PC aliases (${degradedList.length}): ${degradedList.join(', ')}`);
  }
}
