import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveStatusEnumLabel, validateStatusEnumChineseLabels } from './lib/compose-field-labels.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const CJK_RE = /[\u4e00-\u9fff]/g;
const PC_SUFFIX_RE = /(系统|平台)$/;
const FORBIDDEN_SLUG_CHARS_RE = /[-_/\s]/;

export function countChars(str) {
  return [...String(str || '')].length;
}

export function countCjk(str) {
  return (String(str || '').match(CJK_RE) || []).length;
}

export function validatePcProjectName(rawName, label = 'blueprint') {
  const errors = [];
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!name) {
    errors.push(`${label}: blueprint missing PC project name (must be 1..6 chars + "系统" or "平台")`);
    return errors;
  }
  if (FORBIDDEN_SLUG_CHARS_RE.test(name)) {
    errors.push(`${label}: blueprint name "${name}" contains whitespace or slug punctuation`);
  }
  if (!PC_SUFFIX_RE.test(name)) {
    errors.push(`${label}: blueprint name "${name}" must end with "系统" or "平台"`);
    return errors;
  }
  const stem = name.replace(PC_SUFFIX_RE, '');
  const stemLen = countChars(stem);
  if (stemLen < 1 || stemLen > 6) {
    errors.push(`${label}: blueprint name "${name}" stem "${stem}" must be 1..6 chars (got ${stemLen}; max 6 chars + 系统/平台)`);
  }
  const totalLen = countChars(name);
  if (totalLen > 8) {
    errors.push(`${label}: blueprint name "${name}" exceeds 8 total chars (${totalLen})`);
  }
  if (countCjk(stem) < 1) {
    errors.push(`${label}: blueprint name "${name}" stem must contain human-readable Chinese characters`);
  }
  return errors;
}

export function validateH5MobileName(rawMobileName, label = 'blueprint') {
  const errors = [];
  const mobileName = typeof rawMobileName === 'string' ? rawMobileName.trim() : '';
  if (!mobileName) {
    errors.push(`${label}: blueprint missing mobileName (must be exactly 4 human-readable chars for H5)`);
    return errors;
  }
  if (FORBIDDEN_SLUG_CHARS_RE.test(mobileName)) {
    errors.push(`${label}: blueprint mobileName "${mobileName}" contains whitespace or slug punctuation`);
  }
  const totalLen = countChars(mobileName);
  if (totalLen !== 4) {
    errors.push(`${label}: blueprint mobileName "${mobileName}" must be exactly 4 chars (got ${totalLen})`);
  }
  if (countCjk(mobileName) < 2) {
    errors.push(`${label}: blueprint mobileName "${mobileName}" must be human-readable Chinese (>=2 CJK chars)`);
  }
  return errors;
}

export function validateHumanNaming(blueprint, label = 'blueprint') {
  const errors = [];
  if (!blueprint || typeof blueprint !== 'object') {
    return [`${label}: blueprint must be a JSON object`];
  }
  errors.push(...validatePcProjectName(blueprint.name, label));
  errors.push(...validateH5MobileName(blueprint.mobileName, label));
  return errors;
}

export function verifyHumanNamingSources(rootDir = ROOT) {
  const errors = [];
  const adminShellPath = path.join(rootDir, 'apps/pc-admin/src/components/AdminShell.tsx');
  if (fs.existsSync(adminShellPath)) {
    const src = fs.readFileSync(adminShellPath, 'utf8');
    const nameIdx = src.indexOf('blueprintBundle.manifest.name');
    const shortIdx = src.indexOf('.shortName');
    if (nameIdx === -1) {
      errors.push('apps/pc-admin/src/components/AdminShell.tsx: brandTitle must read blueprintBundle.manifest.name');
    } else if (shortIdx !== -1 && shortIdx < nameIdx) {
      errors.push('apps/pc-admin/src/components/AdminShell.tsx: brandTitle must prefer blueprintBundle.manifest.name before shortName');
    }
  } else {
    errors.push('apps/pc-admin/src/components/AdminShell.tsx: file not found');
  }

  const h5EnginePath = path.join(rootDir, 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx');
  if (fs.existsSync(h5EnginePath)) {
    const src = fs.readFileSync(h5EnginePath, 'utf8');
    const fnStart = src.indexOf('function getWorkspaceTitle');
    const fnSlice = fnStart >= 0 ? src.slice(fnStart, fnStart + 800) : '';
    const mobileIdx = fnSlice.indexOf('bundle.manifest.mobileName');
    const shortIdx = fnSlice.indexOf('bundle.manifest.shortName');
    if (mobileIdx === -1) {
      errors.push('apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx: getWorkspaceTitle must read bundle.manifest.mobileName');
    } else if (shortIdx !== -1 && shortIdx < mobileIdx) {
      errors.push('apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx: getWorkspaceTitle must prefer bundle.manifest.mobileName before shortName');
    }
  } else {
    errors.push('apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx: file not found');
  }

  const instPath = path.join(rootDir, 'scripts/instantiate-demo.mjs');
  if (fs.existsSync(instPath)) {
    const src = fs.readFileSync(instPath, 'utf8');
    if (!src.includes('mobileName:')) {
      errors.push('scripts/instantiate-demo.mjs: buildBundleObjectLines must forward mobileName into manifest');
    }
  }

  const composePath = path.join(rootDir, 'scripts/compose-from-blueprint.mjs');
  if (fs.existsSync(composePath)) {
    const src = fs.readFileSync(composePath, 'utf8');
    if (!src.includes('validateHumanNaming')) {
      errors.push('scripts/compose-from-blueprint.mjs: must enforce validateHumanNaming during compilation');
    }
  }

  return errors;
}

function collectBlueprintFiles(rootDir = ROOT) {
  const dirs = [
    path.join(rootDir, 'tests', 'fixtures', 'blueprints'),
    path.join(rootDir, 'blueprints')
  ];
  const files = [];
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir).sort()) {
      if (entry.endsWith('.blueprint.json')) {
        files.push(path.join(dir, entry));
      }
    }
  }
  return files;
}

export function verifyAllActiveBlueprints(rootDir = ROOT) {
  const errors = [];
  const files = collectBlueprintFiles(rootDir);
  if (files.length === 0) {
    errors.push('No active *.blueprint.json files found under tests/fixtures/blueprints/ or blueprints/');
    return { errors, scannedCount: 0 };
  }
  for (const filePath of files) {
    const rel = path.relative(rootDir, filePath).split(path.sep).join('/');
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    errors.push(...validateHumanNaming(parsed, rel));
  }
  return { errors, scannedCount: files.length };
}

export function runSelfTest() {
  const failures = [];
  const assertTrue = (cond, msg) => {
    if (!cond) failures.push(msg);
  };

  assertTrue(
    validateHumanNaming({ name: '口腔门诊系统', mobileName: '口腔门诊' }, 'green-1').length === 0,
    'GREEN fixture 1 (4+2 系统 + 4字 H5) should pass'
  );
  assertTrue(
    validateHumanNaming({ name: '新能源充电运维平台', mobileName: '充电运维' }, 'red-7stem').length > 0,
    'RED fixture: 7-char stem + 平台 (9 chars) must fail'
  );
  assertTrue(
    validateHumanNaming({ name: '充电运维管理平台', mobileName: '充电运维' }, 'green-2').length === 0,
    'GREEN fixture 2 (6+2 平台 + 4字 H5) should pass'
  );
  assertTrue(
    validateHumanNaming({ name: '汽车线束离散制造有限产能排产与急单插单系统', mobileName: '线束排产' }, 'red-20char').length > 0,
    'RED fixture: 20-char Agent-style PC name must fail'
  );
  assertTrue(
    validateHumanNaming({ name: '口腔诊所通', mobileName: '口腔门诊' }, 'red-nosuffix').length > 0,
    'RED fixture: PC name missing 系统/平台 suffix must fail'
  );
  assertTrue(
    validateHumanNaming({ name: '口腔门诊系统' }, 'red-missing-h5').length > 0,
    'RED fixture: missing mobileName must fail'
  );
  assertTrue(
    validateHumanNaming({ name: '口腔门诊系统', mobileName: '口腔门诊端' }, 'red-h5-5char').length > 0,
    'RED fixture: 5-char mobileName must fail'
  );
  assertTrue(
    validateHumanNaming({ name: '口腔门诊系统', mobileName: '口腔科' }, 'red-h5-3char').length > 0,
    'RED fixture: 3-char mobileName must fail'
  );
  assertTrue(
    validateHumanNaming({ name: '口腔门诊系统', mobileName: 'demo' }, 'red-h5-ascii').length > 0,
    'RED fixture: ASCII-only mobileName must fail'
  );

  const baseEnumBp = () => ({
    stateMachines: [
      {
        entity: 'work_order',
        states: [
          { id: 'draft', label: '草稿' },
          { id: 'closed', label: '已关闭' }
        ]
      }
    ],
    entities: [
      {
        id: 'site_asset',
        fields: [
          { name: 'grade', type: 'enum', values: ['S', 'A', 'B', 'C'] },
          { name: 'priority', type: 'enum', values: ['P0', 'P1', 'P2', 'P3'] },
          {
            name: 'supplyMode',
            type: 'enum',
            values: ['direct', 'sub_metered'],
            valueLabels: { direct: '直供', sub_metered: '转供' }
          },
          {
            name: 'status',
            type: 'enum',
            values: ['building', 'operating', 'under_maintenance', 'suspended'],
            valueLabels: {
              building: '建设中',
              operating: '正式运营',
              under_maintenance: '检修中',
              suspended: '暂停营业'
            }
          }
        ]
      }
    ]
  });

  const m6 = validateStatusEnumChineseLabels(baseEnumBp(), 'm6-control');
  assertTrue(m6.length === 0, 'M6 zero-mutation control must pass');

  const m1Bp = baseEnumBp();
  delete m1Bp.entities[0].fields[3].valueLabels;
  const m1 = validateStatusEnumChineseLabels(m1Bp, 'm1-delete-labels');
  assertTrue(
    m1.length > 0 && m1.some((e) => e.includes('site_asset') && e.includes('building') && e.includes('valueLabels')),
    'M1 deleting valueLabels must fail with entity, status code, and fix hint'
  );

  const m2Bp = baseEnumBp();
  m2Bp.entities[0].fields[3].values.push('unmapped_state');
  const m2 = validateStatusEnumChineseLabels(m2Bp, 'm2-unmapped');
  assertTrue(
    m2.length > 0 && m2.some((e) => e.includes('unmapped_state')),
    'M2 adding unmapped English status must fail'
  );

  const m3Bp = baseEnumBp();
  m3Bp.entities[0].fields[3].valueLabels.under_maintenance = 'under_maintenance';
  const m3 = validateStatusEnumChineseLabels(m3Bp, 'm3-english-label');
  assertTrue(
    m3.length > 0 && m3.some((e) => e.includes('under_maintenance')),
    'M3 English valueLabels entry must fail'
  );

  const m4Bp = baseEnumBp();
  const m4Resolved = resolveStatusEnumLabel('suspended', m4Bp.entities[0].fields[3]);
  assertTrue(
    validateStatusEnumChineseLabels(m4Bp, 'm4-override').length === 0 && m4Resolved.label === '暂停营业',
    'M4 entity valueLabels must override global MASTER_STATUS_LABELS for suspended'
  );

  const m5Bp = baseEnumBp();
  m5Bp.stateMachines[0].states[0].label = 'pending_raw';
  const m5 = validateStatusEnumChineseLabels(m5Bp, 'm5-sm-english');
  assertTrue(
    m5.length > 0 && m5.some((e) => e.includes('stateMachine') && e.includes('work_order') && e.includes('pending_raw')),
    'M5 non-Chinese stateMachine state label must fail'
  );

  const m7Bp = baseEnumBp();
  m7Bp.entities[0].fields[3].values.push({ id: 'demo_raw', label: 'demo_raw' });
  const m7 = validateStatusEnumChineseLabels(m7Bp, 'm7-obj-english');
  assertTrue(
    m7.length > 0 && m7.some((e) => e.includes('demo_raw')),
    'M7 object-form status with English label must fail'
  );

  const m8Bp = baseEnumBp();
  delete m8Bp.entities[0].fields[2].valueLabels;
  const m8 = validateStatusEnumChineseLabels(m8Bp, 'm8-non-status-enum');
  assertTrue(
    m8.length > 0 && m8.some((e) => e.includes('supplyMode') && e.includes('direct') && e.includes('valueLabels')),
    'M8 non-status enum missing Chinese valueLabels must fail'
  );

  if (failures.length > 0) {
    console.error(`verify-human-naming SELF-TEST FAILED:\n- ${failures.join('\n- ')}`);
    process.exit(1);
  }
  console.log('verify-human-naming SELF-TEST OK (17/17 fixtures verified)');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (process.argv.includes('--self-test')) {
    runSelfTest();
    process.exit(0);
  }
  const sourceErrors = verifyHumanNamingSources(ROOT);
  const { errors: bpErrors, scannedCount } = verifyAllActiveBlueprints(ROOT);
  const allErrors = [...sourceErrors, ...bpErrors];
  if (allErrors.length > 0) {
    console.error(`verify-human-naming FAILED (${allErrors.length}):\n- ${allErrors.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`PASS verify-human-naming (${scannedCount} blueprints + dual-end runtime wiring verified)`);
}
