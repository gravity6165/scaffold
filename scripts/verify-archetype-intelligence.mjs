import fs from 'node:fs';
import path from 'node:path';

const CJK_RE = /[\u4e00-\u9fff]/;
const CAMEL_CASE_ENGLISH_RE = /^[a-z][a-zA-Z0-9]*[A-Z][a-zA-Z0-9]*$/;
const FAKE_ID_VALUE_RE = /['"`]([a-z][a-zA-Z0-9]*Id-\d{2,})['"`]/g;
const CREATE_BTN_RE = /createButtonLabel["']?\s*:\s*["'`]([^"'`]+)["'`]/g;
const FIELD_LABEL_RE = /label["']?\s*:\s*["'`]([^"'`]+)["'`]/g;

export function checkCopyBudget(registry, targetFiles = null, strict = false) {
  const violations = [];
  const warnings = [];
  const budget = registry && typeof registry === 'object' ? registry.copyBudget : null;

  if (!budget || typeof budget !== 'object') {
    const msg = 'ARCH-COPY-BUDGET: archetype-registry.json missing copyBudget';
    if (strict) {
      violations.push(msg);
    } else {
      warnings.push(msg);
    }
  } else {
    if (typeof budget.pcCreateButtonMaxChars !== 'number' || budget.pcCreateButtonMaxChars > 8) {
      violations.push(`ARCH-COPY-BUDGET: pcCreateButtonMaxChars must be <= 8 (got ${String(budget.pcCreateButtonMaxChars)})`);
    }
    if (typeof budget.h5GridTileMaxChars !== 'number' || budget.h5GridTileMaxChars > 5) {
      violations.push(`ARCH-COPY-BUDGET: h5GridTileMaxChars must be <= 5 (got ${String(budget.h5GridTileMaxChars)})`);
    }
    if (typeof budget.h5GridMaxTilesBeforeLeftRail !== 'number' || budget.h5GridMaxTilesBeforeLeftRail > 12) {
      violations.push(`ARCH-COPY-BUDGET: h5GridMaxTilesBeforeLeftRail must be <= 12 (got ${String(budget.h5GridMaxTilesBeforeLeftRail)})`);
    }
  }

  const archetypes = Array.isArray(registry?.archetypes) ? registry.archetypes : [];
  const missingGuidance = [];
  for (const arch of archetypes) {
    const hasWhenToUse = Array.isArray(arch.whenToUse) && arch.whenToUse.length > 0;
    const hasWhenNotToUse = Array.isArray(arch.whenNotToUse) && arch.whenNotToUse.length > 0;
    if (!hasWhenToUse || !hasWhenNotToUse) {
      missingGuidance.push(arch.id || 'unknown');
    }
  }
  if (missingGuidance.length > 0) {
    const msg = `ARCH-COPY-BUDGET: ${missingGuidance.length} archetypes missing non-empty whenToUse/whenNotToUse (${missingGuidance.slice(0, 5).join(', ')})`;
    if (strict) {
      violations.push(msg);
    } else {
      warnings.push(msg);
    }
  }

  if (targetFiles && typeof targetFiles === 'object') {
    if (typeof targetFiles.surfaceManifest === 'string') {
      const src = targetFiles.surfaceManifest;
      for (const match of src.matchAll(CREATE_BTN_RE)) {
        const label = match[1].trim();
        if (label.length > 8) {
          violations.push(`ARCH-COPY-BUDGET: createButtonLabel "${label}" exceeds 8 chars (${label.length})`);
        }
      }
      for (const match of src.matchAll(FIELD_LABEL_RE)) {
        const label = match[1].trim();
        if (label.length > 0 && !CJK_RE.test(label) && CAMEL_CASE_ENGLISH_RE.test(label)) {
          violations.push(`ARCH-COPY-BUDGET: English camelCase field label "${label}" in SURFACE_MANIFEST`);
        }
      }
    }
    if (typeof targetFiles.mockSeed === 'string') {
      const seen = new Set();
      for (const match of targetFiles.mockSeed.matchAll(FAKE_ID_VALUE_RE)) {
        const val = match[1];
        if (!seen.has(val)) {
          seen.add(val);
          violations.push(`ARCH-COPY-BUDGET: machine-fake seed value "${val}" in mockSeed.gen.ts`);
        }
      }
    }
  }

  return { violations, warnings };
}

function collectBlueprintArchetypes(bp) {
  const set = new Set();
  for (const b of Array.isArray(bp.pcBindings) ? bp.pcBindings : []) {
    const val = b.templateCapability || b.archetypeId || b.archetype || b.pcArchetype;
    if (typeof val === 'string' && val.trim().length > 0) {
      set.add(val.trim());
    }
  }
  for (const e of Array.isArray(bp.entities) ? bp.entities : []) {
    const val = e.templateCapability || e.archetypeId || e.archetype || e.pcArchetype || e.uiArchetype;
    if (typeof val === 'string' && val.trim().length > 0) {
      set.add(val.trim());
    }
  }
  return [...set];
}

export function checkDiversity(blueprints, pcEngineSource = '', strict = false) {
  const violations = [];
  const warnings = [];

  for (const { name, data } of blueprints) {
    const entityCount = Array.isArray(data?.entities) ? data.entities.length : 0;
    if (entityCount < 6) {
      continue;
    }
    const families = collectBlueprintArchetypes(data);
    if (families.length < 3) {
      violations.push(
        `ARCH-DIVERSITY: ${name} has ${entityCount} entities but only ${families.length} distinct PC archetype families (${families.join(', ') || 'none'})`
      );
    }
  }

  const requiredDispatch = ['TreeTableShell', 'FormPageShell', 'StepWizardShell', 'AdvancedDetailShell'];
  for (const token of requiredDispatch) {
    if (!pcEngineSource.includes(token)) {
      const msg = `ARCH-DIVERSITY: UniversalSurfaceEngine.tsx missing ${token} dispatch`;
      if (strict) {
        violations.push(msg);
      } else {
        warnings.push(msg);
      }
    }
  }
  const hasOverviewOrChart =
    pcEngineSource.includes('Overview') ||
    pcEngineSource.includes('overview') ||
    pcEngineSource.includes('Chart') ||
    pcEngineSource.includes('chart');
  if (!hasOverviewOrChart) {
    const msg = 'ARCH-DIVERSITY: UniversalSurfaceEngine.tsx missing chart/overview dispatch';
    if (strict) {
      violations.push(msg);
    } else {
      warnings.push(msg);
    }
  }

  return { violations, warnings };
}

export function checkH5AdaptiveNav(mobileRegistry, h5EngineSource = '', strict = false) {
  const violations = [];
  const warnings = [];
  const policy = mobileRegistry && typeof mobileRegistry === 'object' ? mobileRegistry.workbenchNavigationPolicy : null;

  if (!policy || typeof policy !== 'object') {
    const msg = 'ARCH-H5-ADAPTIVE-NAV: mobile-ui-registry.json missing workbenchNavigationPolicy';
    if (strict) {
      violations.push(msg);
    } else {
      warnings.push(msg);
    }
  } else {
    const serialized = JSON.stringify(policy);
    if (!serialized.includes('grid-4col') || !serialized.includes('left-rail-category')) {
      violations.push('ARCH-H5-ADAPTIVE-NAV: workbenchNavigationPolicy must define both grid-4col and left-rail-category');
    }
  }

  const hasLeftRail =
    h5EngineSource.includes('left-rail-category') ||
    h5EngineSource.includes('leftRail') ||
    h5EngineSource.includes('LeftRail');
  const hasAdaptiveThreshold =
    /(?:>\s*12|>=\s*13|maxTiles|h5GridMaxTilesBeforeLeftRail)/.test(h5EngineSource) &&
    /(?:>\s*5|>=\s*6|maxChars|h5GridTileMaxChars)/.test(h5EngineSource) &&
    /\(t\.shortLabel\s*\|\|\s*t\.label\)\.length/.test(h5EngineSource);

  if (!hasLeftRail || !hasAdaptiveThreshold) {
    const msg = 'ARCH-H5-ADAPTIVE-NAV: UniversalMobileEngine.tsx missing adaptive left-rail switching (tiles.length > 12 || (shortLabel || label).length > 5)';
    if (strict) {
      violations.push(msg);
    } else {
      warnings.push(msg);
    }
  }

  return { violations, warnings };
}

function readTargetFiles(targetDir) {
  const surfaceCandidates = [
    path.join(targetDir, 'src', 'generated', 'surfaceManifest.gen.ts'),
    path.join(targetDir, 'apps', 'pc-admin', 'src', 'generated', 'surfaceManifest.gen.ts')
  ];
  const seedCandidates = [
    path.join(targetDir, 'src', 'generated', 'mockSeed.gen.ts'),
    path.join(targetDir, 'apps', 'pc-admin', 'src', 'generated', 'mockSeed.gen.ts'),
    path.join(targetDir, 'apps', 'h5-mobile', 'src', 'generated', 'mockSeed.gen.ts')
  ];
  const surfacePath = surfaceCandidates.find((p) => fs.existsSync(p));
  const seedPath = seedCandidates.find((p) => fs.existsSync(p));
  return {
    surfaceManifest: surfacePath ? fs.readFileSync(surfacePath, 'utf8') : null,
    mockSeed: seedPath ? fs.readFileSync(seedPath, 'utf8') : null
  };
}

function runSelfTest() {
  const failures = [];

  const goodRegistry = {
    copyBudget: {
      pcCreateButtonMaxChars: 8,
      h5GridTileMaxChars: 5,
      h5GridMaxTilesBeforeLeftRail: 12
    },
    archetypes: [
      { id: 'list-crud', whenToUse: ['单表台账'], whenNotToUse: ['多步向导'] }
    ]
  };
  const goodTarget = {
    surfaceManifest: 'export const SURFACE_MANIFEST = [{ createButtonLabel: "新建餐单", label: "宝妈姓名" }];',
    mockSeed: 'export const MOCK_SEED = { mother: [{ id: "MM-202607-001", name: "林悦" }] };'
  };
  const goodBlueprints = [
    {
      name: 'good.blueprint.json',
      data: {
        entities: Array.from({ length: 6 }, (_, i) => ({ id: `e${i}` })),
        pcBindings: [
          { templateCapability: 'dashboard-analytics' },
          { templateCapability: 'tree-table' },
          { templateCapability: 'form-master-detail' }
        ]
      }
    }
  ];
  const goodPcEngine = 'TreeTableShell FormPageShell StepWizardShell AdvancedDetailShell Overview Chart';
  const goodMobileRegistry = {
    workbenchNavigationPolicy: { default: 'grid-4col', overflow: 'left-rail-category' }
  };
  const goodH5Engine = 'const mode = tiles.length > 12 || tiles.some((t) => (t.shortLabel || t.label).length > 5) ? "left-rail-category" : "grid-4col";';

  const base1 = checkCopyBudget(goodRegistry, goodTarget, true);
  if (base1.violations.length !== 0) {
    failures.push(`positive copyBudget failed: ${base1.violations.join('; ')}`);
  }
  const base2 = checkDiversity(goodBlueprints, goodPcEngine, true);
  if (base2.violations.length !== 0) {
    failures.push(`positive diversity failed: ${base2.violations.join('; ')}`);
  }
  const base3 = checkH5AdaptiveNav(goodMobileRegistry, goodH5Engine, true);
  if (base3.violations.length !== 0) {
    failures.push(`positive h5AdaptiveNav failed: ${base3.violations.join('; ')}`);
  }

  const badCopyTarget = {
    surfaceManifest: 'export const SURFACE_MANIFEST = [{ createButtonLabel: "立即新建产后营养评估问卷", label: "motherProfileId" }];',
    mockSeed: 'export const MOCK_SEED = { plan: [{ ref: "motherProfileId-001", room: "roomId-001" }] };'
  };
  const probe1 = checkCopyBudget(
    { copyBudget: { pcCreateButtonMaxChars: 12, h5GridTileMaxChars: 5, h5GridMaxTilesBeforeLeftRail: 8 }, archetypes: [{ id: 'a' }] },
    badCopyTarget,
    true
  );
  if (probe1.violations.length < 4) {
    failures.push(`negative copyBudget probe expected >=4 violations, got ${probe1.violations.length}`);
  }

  const badBlueprints = [
    {
      name: 'collapsed.blueprint.json',
      data: {
        entities: Array.from({ length: 8 }, (_, i) => ({ id: `e${i}` })),
        pcBindings: [{ templateCapability: 'list-crud' }]
      }
    }
  ];
  const probe2 = checkDiversity(badBlueprints, 'CrudWorkspace', true);
  if (probe2.violations.length < 2) {
    failures.push(`negative diversity probe expected >=2 violations, got ${probe2.violations.length}`);
  }

  const probe3 = checkH5AdaptiveNav(
    { workbenchNavigationPolicy: { default: 'grid-4col' } },
    'const mode = "grid-4col";',
    true
  );
  if (probe3.violations.length < 2) {
    failures.push(`negative h5AdaptiveNav probe expected >=2 violations, got ${probe3.violations.length}`);
  }

  if (failures.length > 0) {
    console.error(`SELF-TEST FAILED: ${failures.join(' | ')}`);
    process.exit(1);
  }
  console.log('SELF-TEST PASSED: verify-archetype-intelligence caught all 3 negative probes');
  process.exit(0);
}

if (process.argv.includes('--self-test')) {
  runSelfTest();
}

const root = process.cwd();
const strict = process.argv.includes('--strict');
const targetIdx = process.argv.indexOf('--target');
const targetDir = targetIdx >= 0 ? process.argv[targetIdx + 1] : null;

const archetypeRegistryPath = path.join(root, 'contracts', 'archetype-registry.json');
const mobileRegistryPath = path.join(root, 'contracts', 'mobile-ui-registry.json');
const pcEnginePath = path.join(root, 'apps', 'pc-admin', 'src', 'components', 'runtime', 'UniversalSurfaceEngine.tsx');
const h5EnginePath = path.join(root, 'apps', 'h5-mobile', 'src', 'views', 'runtime', 'UniversalMobileEngine.tsx');
const blueprintsDir = path.join(root, 'blueprints');

const registry = fs.existsSync(archetypeRegistryPath)
  ? JSON.parse(fs.readFileSync(archetypeRegistryPath, 'utf8'))
  : null;
const mobileRegistry = fs.existsSync(mobileRegistryPath)
  ? JSON.parse(fs.readFileSync(mobileRegistryPath, 'utf8'))
  : null;
const pcEngineSource = fs.existsSync(pcEnginePath) ? fs.readFileSync(pcEnginePath, 'utf8') : '';
const h5EngineSource = fs.existsSync(h5EnginePath) ? fs.readFileSync(h5EnginePath, 'utf8') : '';

const blueprints = fs.existsSync(blueprintsDir)
  ? fs
      .readdirSync(blueprintsDir)
      .filter((n) => n.endsWith('.blueprint.json'))
      .map((name) => ({
        name,
        data: JSON.parse(fs.readFileSync(path.join(blueprintsDir, name), 'utf8'))
      }))
  : [];

const targetFiles = targetDir && fs.existsSync(targetDir) ? readTargetFiles(targetDir) : null;

const r1 = checkCopyBudget(registry, targetFiles, strict);
const r2 = checkDiversity(blueprints, pcEngineSource, strict);
const r3 = checkH5AdaptiveNav(mobileRegistry, h5EngineSource, strict);

const allWarnings = [...r1.warnings, ...r2.warnings, ...r3.warnings];
const allViolations = [...r1.violations, ...r2.violations, ...r3.violations];

for (const w of allWarnings) {
  console.warn(`WARN ${w}`);
}
for (const v of allViolations) {
  console.error(`VIOLATION ${v}`);
}

if (allViolations.length > 0) {
  console.error(`FAIL verify-archetype-intelligence (${allViolations.length} violations)`);
  process.exit(1);
}

console.log(`PASS verify-archetype-intelligence (${blueprints.length} blueprints, ${allWarnings.length} warnings)`);
