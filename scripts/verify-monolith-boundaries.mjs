import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

const DEFAULT_CEILINGS = [
  { file: 'scripts/compose-from-blueprint.mjs', maxLines: 1530, kind: 'monolith' },
  { file: 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx', maxLines: 3810, kind: 'monolith' },
  { file: 'scripts/compose/routes-and-tiles.mjs', maxLines: 300, kind: 'module', forbidImport: 'compose-from-blueprint' },
  { file: 'scripts/compose/acceptance-spec.mjs', maxLines: 300, kind: 'module', forbidImport: 'compose-from-blueprint' },
  { file: 'apps/pc-admin/src/components/runtime/universalSurfaceTypes.ts', maxLines: 180, kind: 'module', forbidImport: 'UniversalSurfaceEngine' },
  { file: 'apps/pc-admin/src/components/runtime/BlueprintApprovalCenterPage.tsx', maxLines: 300, kind: 'module', forbidImport: 'UniversalSurfaceEngine' },
  { file: 'apps/pc-admin/src/components/runtime/listFilterHelpers.ts', maxLines: 300, kind: 'module', forbidImport: 'UniversalSurfaceEngine' },
  { file: 'apps/pc-admin/src/components/runtime/BlueprintListFilterToolbar.tsx', maxLines: 300, kind: 'module', forbidImport: 'UniversalSurfaceEngine' },
  { file: 'apps/h5-mobile/src/views/runtime/UniversalMobileEngine.tsx', maxLines: 4280, kind: 'monolith' }
];

function parseArgValue(prefix) {
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  if (!hit) {
    return null;
  }
  const n = Number(hit.slice(prefix.length));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

function countLines(text) {
  if (!text) {
    return 0;
  }
  return text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
}


const BUILTIN_TYPE_NAMES = new Set([
  'Array', 'Boolean', 'Date', 'Error', 'Function', 'Map', 'Number', 'Object',
  'Partial', 'Pick', 'Omit', 'Promise', 'Readonly', 'Record', 'RegExp',
  'Required', 'ReturnType', 'Set', 'String', 'Symbol', 'WeakMap', 'WeakSet',
  'Parameters', 'Extract', 'Exclude', 'NonNullable', 'InstanceType', 'Awaited',
  'ReactNode', 'ReactElement', 'JSX', 'HTMLElement', 'HTMLInputElement'
]);

function checkDeclaredTypeImports(filePath, content) {
  const declared = new Set();
  for (const m of content.matchAll(/(?:export\s+)?(?:type|interface)\s+([A-Z][A-Za-z0-9_]*)/g)) {
    declared.add(m[1]);
  }
  for (const m of content.matchAll(/import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"][^'"]+['"]/g)) {
    for (const part of m[1].split(',')) {
      const cleaned = part.replace(/^\s*type\s+/, '').trim();
      if (!cleaned) continue;
      const pieces = cleaned.split(/\s+as\s+/);
      const localName = (pieces[1] || pieces[0]).trim();
      if (localName) declared.add(localName);
    }
  }
  for (const m of content.matchAll(/import\s+(?:type\s+)?([A-Z][A-Za-z0-9_]*)\s+from\s+['"][^'"]+['"]/g)) {
    declared.add(m[1]);
  }
  const missing = [];
  const stripped = content
    .replace(/import[\s\S]*?from\s+['"][^'"]+['"];?/g, '')
    .replace(/['"][^'"]*['"]/g, '');
  for (const m of stripped.matchAll(/(?::\s*|Array<|Record<[^,>]+,\s*)([A-Z][A-Za-z0-9_]*)/g)) {
    const name = m[1];
    if (!declared.has(name) && !BUILTIN_TYPE_NAMES.has(name) && !missing.includes(name)) {
      missing.push(name);
    }
  }
  return missing.map((name) => `UNRESOLVED TYPE ${filePath}: ${name}`);
}

function checkBoundaries(root, ceilings) {
  const errors = [];
  const stats = [];

  for (const rule of ceilings) {
    const abs = path.join(root, rule.file);
    if (!fs.existsSync(abs)) {
      errors.push(`MISSING ${rule.file}`);
      continue;
    }
    const content = fs.readFileSync(abs, 'utf8');
    const lines = countLines(content);
    stats.push({ file: rule.file, lines, maxLines: rule.maxLines });
    if (lines > rule.maxLines) {
      errors.push(`CEILING EXCEEDED ${rule.file}: ${lines} > ${rule.maxLines} (+${lines - rule.maxLines}) — extract a sibling helper/component in the same directory instead of growing this file`);
    }
    if (rule.forbidImport) {
      const importRe = new RegExp(`from\\s+['"][^'"]*${rule.forbidImport}[^'"]*['"]`);
      if (importRe.test(content)) {
        errors.push(`REVERSE IMPORT ${rule.file} must not import ${rule.forbidImport}`);
      }
    }
    if (rule.kind === 'module' && rule.file.endsWith('Types.ts')) {
      errors.push(...checkDeclaredTypeImports(rule.file, content));
    }
  }

  return { errors, stats };
}

if (process.argv.includes('--self-test')) {
  const { errors: greenErrors } = checkBoundaries(ROOT, DEFAULT_CEILINGS);
  if (greenErrors.length > 0) {
    console.error(`SELF-TEST FAILED (green): ${greenErrors.join('; ')}`);
    process.exit(1);
  }
  const tightCeilings = DEFAULT_CEILINGS.map((rule) =>
    rule.kind === 'monolith' ? { ...rule, maxLines: 100 } : rule
  );
  const { errors: redErrors } = checkBoundaries(ROOT, tightCeilings);
  if (redErrors.length < 2) {
    console.error(`SELF-TEST FAILED (red): expected >=2 ceiling failures, got ${redErrors.length}`);
    process.exit(1);
  }
  console.log(`PASS verify-monolith-boundaries --self-test (red=${redErrors.length} caught, green=0)`);
  process.exit(0);
}

const maxCompose = parseArgValue('--max-compose=');
const maxSurface = parseArgValue('--max-surface=');

const effectiveCeilings = DEFAULT_CEILINGS.map((rule) => {
  if (rule.file === 'scripts/compose-from-blueprint.mjs' && maxCompose !== null) {
    return { ...rule, maxLines: maxCompose };
  }
  if (rule.file === 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx' && maxSurface !== null) {
    return { ...rule, maxLines: maxSurface };
  }
  return rule;
});

const { errors, stats } = checkBoundaries(ROOT, effectiveCeilings);

if (errors.length > 0) {
  for (const err of errors) {
    console.error(`FAIL verify-monolith-boundaries: ${err}`);
  }
  process.exit(1);
}

const summary = stats.map((s) => `${path.basename(s.file)}=${s.lines}/${s.maxLines}`).join(', ');
console.log(`PASS verify-monolith-boundaries (${summary})`);
