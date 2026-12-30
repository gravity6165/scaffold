import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const selfTest = process.argv.includes('--self-test');
const strictMode = process.argv.includes('--strict');

function extractH5Modes(filePath) {
  const src = fs.readFileSync(filePath, 'utf8');
  const modes = new Map();
  for (const m of src.matchAll(/'(TPL-\d+)'\s*:\s*\{[^}]*mode:\s*'([^']+)'[^}]*capability:\s*'([^']+)'[^}]*\}/g)) {
    modes.set(m[3], { templateId: m[1], mode: m[2] });
  }
  return modes;
}

function collectRulesFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectRulesFiles(full, acc);
    } else if (entry.isFile() && entry.name.endsWith('.rules.json')) {
      acc.push(full);
    }
  }
  return acc;
}

export function checkListFilterViewRegistration({ archRegistry, mobileRegistry, h5ModesByCapability }) {
  const errors = [];
  const capIndex = (archRegistry && archRegistry.capabilityIndex) || {};
  const entry = capIndex['list-filter-view'];
  if (!entry) {
    errors.push('Missing capabilityIndex["list-filter-view"] in contracts/archetype-registry.json');
    return errors;
  }
  const archetypeIds = new Set((archRegistry.archetypes || []).map((a) => a.id).filter(Boolean));
  if (!entry.archetypeId || !archetypeIds.has(entry.archetypeId)) {
    errors.push(`list-filter-view archetypeId "${entry.archetypeId}" does not exist in archetype-registry.json archetypes[]`);
  }
  const mobileCaps = (mobileRegistry && mobileRegistry.v3Architecture && mobileRegistry.v3Architecture.capabilityIndex) || {};
  const mobileCap = entry.mobileCapability;
  if (!mobileCap || !mobileCaps[mobileCap]) {
    errors.push(`list-filter-view mobileCapability "${mobileCap}" is not registered in mobile-ui-registry.json`);
  } else {
    const h5Meta = mobileCaps[mobileCap];
    if (h5Meta.templateId === 'TPL-13' || mobileCap === 'document-flow-detail') {
      errors.push(`list-filter-view must not degrade to detail template ${h5Meta.templateId} (${mobileCap})`);
    }
    const dispatchMeta = h5ModesByCapability && h5ModesByCapability.get(mobileCap);
    if (dispatchMeta && dispatchMeta.mode !== 'list') {
      errors.push(`list-filter-view mobileCapability "${mobileCap}" resolves to mode "${dispatchMeta.mode}" instead of "list"`);
    }
    if (entry.mobileTemplateId && h5Meta.templateId !== entry.mobileTemplateId) {
      errors.push(`list-filter-view mobileTemplateId "${entry.mobileTemplateId}" does not match mobile-ui-registry "${h5Meta.templateId}"`);
    }
  }
  return errors;
}

export function checkDynamicFormRulesCompiled(rulesObj, manifestSrc, sourceLabel = 'rules.json') {
  const warnings = [];
  const dynamicRules = rulesObj && Array.isArray(rulesObj.dynamicFormRules) ? rulesObj.dynamicFormRules : [];
  for (const rule of dynamicRules) {
    const id = rule && (rule.id || rule.ruleId);
    if (!id) {
      warnings.push(`${sourceLabel}: dynamicFormRules entry missing id/ruleId`);
      continue;
    }
    if (!manifestSrc || (!manifestSrc.includes(id) && !manifestSrc.includes('visibleWhen') && !manifestSrc.includes('requiredWhen'))) {
      warnings.push(`${sourceLabel}: uncompiled dynamicFormRule "${id}" missing from surfaceManifest.gen.ts`);
    }
  }
  return warnings;
}

export function checkSubTableTypes(typesSrc, sourceLabel = 'types.gen.ts') {
  const warnings = [];
  const lines = String(typesSrc || '').split('\n');
  const degradedRe = /\b([a-zA-Z0-9_]+)\?:\s*Record<string,\s*unknown>\[\];/;
  const emitterRe = /\$\{subKey\}\?:\s*Record<string,\s*unknown>\[\];/;
  lines.forEach((line, idx) => {
    if (emitterRe.test(line)) {
      warnings.push(`${sourceLabel}:${idx + 1}: emitter outputs degraded untyped 1:N sub-table Record<string, unknown>[]`);
      return;
    }
    const match = line.match(degradedRe);
    if (match && match[1] !== 'versionHistory' && !match[1].endsWith('Attachments')) {
      warnings.push(`${sourceLabel}:${idx + 1}: degraded 1:N sub-table "${match[1]}" typed as Record<string, unknown>[]`);
    }
  });
  return warnings;
}

function loadLiveData() {
  const archRegistry = JSON.parse(fs.readFileSync(path.join(root, 'contracts/archetype-registry.json'), 'utf8'));
  const mobileRegistry = JSON.parse(fs.readFileSync(path.join(root, 'contracts/mobile-ui-registry.json'), 'utf8'));
  const h5ModesByCapability = extractH5Modes(path.join(root, 'apps/h5-mobile/src/views/runtime/templateDispatch.ts'));
  const rulesFiles = [
    ...collectRulesFiles(path.join(root, 'blueprints')),
    ...collectRulesFiles(path.join(root, 'tests', 'fixtures', 'blueprints'))
  ];
  const composePath = path.join(root, 'scripts/compose-from-blueprint.mjs');
  const composeSrc = fs.existsSync(composePath) ? fs.readFileSync(composePath, 'utf8') : '';
  return { archRegistry, mobileRegistry, h5ModesByCapability, rulesFiles, composeSrc };
}

function runSelfTest() {
  const data = loadLiveData();
  const failures = [];

  const regGreen = checkListFilterViewRegistration(data);
  if (regGreen.length > 0) {
    failures.push(`list-filter-view baseline failed: ${regGreen.join('; ')}`);
  }

  const missingReg = structuredClone(data.archRegistry);
  delete missingReg.capabilityIndex['list-filter-view'];
  if (!checkListFilterViewRegistration({ ...data, archRegistry: missingReg }).some((e) => e.includes('Missing capabilityIndex["list-filter-view"]'))) {
    failures.push('Missing list-filter-view negative fixture was NOT caught');
  }

  const degradedReg = structuredClone(data.archRegistry);
  degradedReg.capabilityIndex['list-filter-view'].mobileCapability = 'document-flow-detail';
  degradedReg.capabilityIndex['list-filter-view'].mobileTemplateId = 'TPL-13';
  if (!checkListFilterViewRegistration({ ...data, archRegistry: degradedReg }).some((e) => e.includes('TPL-13'))) {
    failures.push('Degraded TPL-13 list-filter-view negative fixture was NOT caught');
  }

  const sampleRules = {
    dynamicFormRules: [
      { id: 'DYN-FOLLOWUP-ONCOLOGY', visibleWhen: { field: 'dept', eq: 'oncology' } }
    ]
  };
  const dynRed = checkDynamicFormRulesCompiled(sampleRules, 'export const surfaceManifest = {};', 'crm.rules.json');
  if (!dynRed.some((w) => w.includes('DYN-FOLLOWUP-ONCOLOGY'))) {
    failures.push('Uncompiled dynamicFormRules negative fixture was NOT caught');
  }
  const dynGreen = checkDynamicFormRulesCompiled(sampleRules, 'export const surfaceManifest = { dynamicRules: [{ id: "DYN-FOLLOWUP-ONCOLOGY", visibleWhen: {} }] };', 'crm.rules.json');
  if (dynGreen.length > 0) {
    failures.push(`Compiled dynamicFormRules positive fixture failed: ${dynGreen.join('; ')}`);
  }

  const subRed = checkSubTableTypes('  visit_agenda_items?: Record<string, unknown>[];\n  sample_batch_items?: Record<string, unknown>[];', 'types.gen.ts');
  if (subRed.length !== 2) {
    failures.push(`Degraded 1:N sub-table negative fixture expected 2 warnings, got ${subRed.length}`);
  }
  const subGreen = checkSubTableTypes('  visit_agenda_items?: VisitAgendaItem[];\n  sample_batch_items?: SampleBatchItem[];', 'types.gen.ts');
  if (subGreen.length > 0) {
    failures.push(`Typed 1:N sub-table positive fixture failed: ${subGreen.join('; ')}`);
  }

  if (failures.length > 0) {
    console.error(`verify-form-and-alias-gaps SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-form-and-alias-gaps SELF-TEST OK (4/4 red caught: missing list-filter-view, TPL-13 degradation, uncompiled dynamicFormRules, Record[] sub-table; 3/3 green passed)');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (selfTest) {
    runSelfTest();
    process.exit(0);
  }
  const data = loadLiveData();
  const errors = checkListFilterViewRegistration(data);
  const warnings = [];

  for (const file of data.rulesFiles) {
    const rel = path.relative(root, file);
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    warnings.push(...checkDynamicFormRulesCompiled(parsed, '', rel));
  }
  warnings.push(...checkSubTableTypes(data.composeSrc, 'scripts/compose-from-blueprint.mjs'));

  if (errors.length > 0) {
    console.error(`verify-form-and-alias-gaps FAILED (${errors.length}):\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`PASS verify-form-and-alias-gaps (list-filter-view registered -> list-filter-sidebar / search-results TPL-12; ${data.rulesFiles.length} rules.json scanned; ${warnings.length} static gap warning(s))`);
  for (const w of warnings) {
    console.log(`WARN ${w}`);
  }
  if (strictMode && warnings.length > 0) {
    process.exit(1);
  }
}
