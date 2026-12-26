import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scanCopyWall } from './verify-copy-wall.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(SCRIPT_DIR, '..');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--self-test') {
      args.selfTest = true;
    } else if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = '';
      }
    }
  }
  return args;
}

function toPascalCase(value) {
  return value
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function loadArchetypeRegistry(rootDir = DEFAULT_ROOT) {
  const registryPath = path.join(rootDir, 'contracts/archetype-registry.json');
  return JSON.parse(fs.readFileSync(registryPath, 'utf8'));
}

export function validateScaffoldInput({ archetype, route, entity, title }, registry) {
  const errors = [];
  const entry = registry.archetypes.find((item) => item.id === archetype);
  if (!entry) {
    errors.push(`Invalid archetype id: ${archetype || '(empty)'}`);
  }
  if (!route || !route.startsWith('/')) {
    errors.push(`Route must start with '/': ${route || '(empty)'}`);
  } else {
    if (/\[[^\]]+\]/.test(route)) {
      errors.push(`Dynamic route segment is banned: ${route}`);
    }
    if (route.includes('..')) {
      errors.push(`Route must not contain '..': ${route}`);
    }
  }
  if (!entity || !entity.trim()) {
    errors.push('Entity name is required');
  }
  if (!title || !title.trim()) {
    errors.push('Title is required');
  }

  for (const field of [
    { name: 'route', value: route || '' },
    { name: 'entity', value: entity || '' },
    { name: 'title', value: title || '' }
  ]) {
    const hits = scanCopyWall(field.value);
    if (hits.length > 0) {
      errors.push(`Copy wall violation in ${field.name} (${hits[0].rule})`);
    }
  }

  return { errors, entry };
}

export function generatePageStub({ entry, route, entity, title }) {
  const componentBase = toPascalCase(entity) || 'Feature';
  const componentName = `${componentBase}Page`;
  const shellName = entry.shellComponent;
  const slotLines = entry.requiredDataSlots
    .map((slot) => `      <section data-slot="${slot}" className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-4" />`)
    .join('\n');

  return `'use client';

import { ${shellName} } from '@/components/archetypes';

export default function ${componentName}() {
  return (
    <${shellName}
      title={${JSON.stringify(title)}}
      entity={${JSON.stringify(entity)}}
      route={${JSON.stringify(route)}}
      archetype={${JSON.stringify(entry.id)}}
    >
${slotLines}
    </${shellName}>
  );
}
`;
}

export function resolveTargetFile(rootDir, entry, route) {
  const cleanRoute = route.replace(/^\/+/, '');
  const group = entry.id === 'wallboard-16-9' ? '(wallboard)' : '(admin)';
  return path.join(rootDir, 'apps/pc-admin/src/app', group, cleanRoute, 'page.tsx');
}

export function runScaffold(options, rootDir = DEFAULT_ROOT) {
  const registry = loadArchetypeRegistry(rootDir);
  const { errors, entry } = validateScaffoldInput(options, registry);
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  const code = generatePageStub({ entry, route: options.route, entity: options.entity, title: options.title });
  const stubHits = scanCopyWall(code);
  if (stubHits.length > 0) {
    return { ok: false, errors: [`Copy wall violation in generated stub (${stubHits[0].rule})`] };
  }
  const targetFile = resolveTargetFile(rootDir, entry, options.route);
  if (!options.dryRun) {
    fs.mkdirSync(path.dirname(targetFile), { recursive: true });
    fs.writeFileSync(targetFile, code, 'utf8');
  }
  return { ok: true, targetFile, code, entry };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    const validRes = runScaffold({
      archetype: 'form-master-detail',
      route: '/demo-orders/create',
      entity: 'demoOrder',
      title: '新建采购单',
      dryRun: true
    });
    const validTreeRes = runScaffold({
      archetype: 'tree-table',
      route: '/demo-departments',
      entity: 'demoDepartment',
      title: '部门树表',
      dryRun: true
    });
    const badArchetype = runScaffold({
      archetype: 'non-existent',
      route: '/demo-orders/create',
      entity: 'demoOrder',
      title: '新建采购单',
      dryRun: true
    });
    const badDynamic = runScaffold({
      archetype: 'advanced-detail',
      route: '/demo-orders/[id]',
      entity: 'demoOrder',
      title: '采购单详情',
      dryRun: true
    });
    const badCopyWall = runScaffold({
      archetype: 'list-crud',
      route: '/demo-orders',
      entity: 'demoOrder',
      title: '采购单（SLA监控）',
      dryRun: true
    });

    const hasNoComments = validRes.ok && (!validRes.code.includes('/' + '/') && !validRes.code.includes('/' + '*'));
    const hasShellImport = validRes.ok && validRes.code.includes("from '@/components/archetypes'") && validRes.code.includes('FormPageShell');
    const hasTreeImport = validTreeRes.ok && validTreeRes.code.includes('TreeTableShell');
    const rejectedArchetype = !badArchetype.ok && badArchetype.errors.some((e) => e.includes('Invalid archetype id'));
    const rejectedDynamic = !badDynamic.ok && badDynamic.errors.some((e) => e.includes('Dynamic route segment is banned'));
    const rejectedCopyWall = !badCopyWall.ok && badCopyWall.errors.some((e) => e.includes('Copy wall violation'));

    if (!validRes.ok || !hasNoComments || !hasShellImport || !hasTreeImport || !rejectedArchetype || !rejectedDynamic || !rejectedCopyWall) {
      console.error('SELF-TEST FAILED: scaffold-page checks did not behave as expected', {
        validOk: validRes.ok,
        hasNoComments,
        hasShellImport,
        hasTreeImport,
        rejectedArchetype,
        rejectedDynamic,
        rejectedCopyWall
      });
      process.exit(1);
    }
    console.log('SELF-TEST PASSED: scaffold-page verified valid dry-runs (form-master-detail, tree-table) and rejected invalid archetype, dynamic route, and copy-wall violation');
    process.exit(0);
  }

  const res = runScaffold({
    archetype: args.archetype,
    route: args.route,
    entity: args.entity,
    title: args.title,
    dryRun: Boolean(args.dryRun)
  });

  if (!res.ok) {
    res.errors.forEach((e) => console.error(`SCAFFOLD ERROR: ${e}`));
    process.exit(1);
  }

  if (args.dryRun) {
    console.log(`DRY RUN target: ${path.relative(DEFAULT_ROOT, res.targetFile)}`);
    console.log(res.code);
  } else {
    console.log(`GENERATED: ${path.relative(DEFAULT_ROOT, res.targetFile)}`);
  }
}
