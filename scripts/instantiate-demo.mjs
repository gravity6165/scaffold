import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileBlueprintV2 } from './compose-from-blueprint.mjs';
import {
  detectStaleInstanceDirs,
  loadRetiredSlugs,
  purgeStaleInstanceDirs,
  scanInstanceForContamination
} from './verify-retired-slug-guard.mjs';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const SCAFFOLD_ROOT = path.resolve(SCRIPT_DIR, '..');
const LEGACY_SCAFFOLD_ADMIN_DIRS = new Set(['templates', 'users', 'roles', 'org', 'menus', 'audit', 'profile']);
const PC_EXCLUDE_TOP = new Set(['node_modules', '.next', 'out', 'tsconfig.tsbuildinfo']);
const H5_EXCLUDE_TOP = new Set(['node_modules', 'dist']);

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function parseArgs(argv) {
  let blueprintArg = null;
  let outArg = null;
  let workspaceRootArg = null;
  let purgeStale = false;
  let allowRetired = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--blueprint' && argv[i + 1]) {
      blueprintArg = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--blueprint=')) {
      blueprintArg = arg.slice('--blueprint='.length);
    } else if (arg === '--out' && argv[i + 1]) {
      outArg = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--out=')) {
      outArg = arg.slice('--out='.length);
    } else if (arg === '--workspace-root' && argv[i + 1]) {
      workspaceRootArg = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--workspace-root=')) {
      workspaceRootArg = arg.slice('--workspace-root='.length);
    } else if (arg === '--purge-stale') {
      purgeStale = true;
    } else if (arg === '--allow-retired') {
      allowRetired = true;
    } else if (!arg.startsWith('--') && !blueprintArg) {
      blueprintArg = arg;
    }
  }
  return { blueprintArg, outArg, workspaceRootArg, purgeStale, allowRetired };
}

function copyDirFiltered(srcDir, dstDir, shouldSkip) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (shouldSkip && shouldSkip(srcPath, entry)) {
      continue;
    }
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, dstPath, shouldSkip);
    } else if (entry.isSymbolicLink()) {
      const target = fs.readlinkSync(srcPath);
      fs.symlinkSync(target, dstPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function ensureSymlink(linkPath, targetPath, { fallbackTargetPath = null, label = null } = {}) {
  let resolvedTarget = null;
  if (fs.existsSync(targetPath)) {
    resolvedTarget = targetPath;
  } else if (fallbackTargetPath && fs.existsSync(fallbackTargetPath)) {
    resolvedTarget = fallbackTargetPath;
    console.warn(
      `WARN instantiate-demo: ${label || linkPath} target missing/dangling (${targetPath}); falling back to ${fallbackTargetPath}`
    );
  } else {
    if (fs.lstatSync(linkPath, { throwIfNoEntry: false })) {
      fs.rmSync(linkPath, { recursive: true, force: true });
    }
    console.warn(
      `WARN instantiate-demo: ${label || linkPath} target missing/dangling (${targetPath})` +
      (fallbackTargetPath ? ` and fallback unavailable (${fallbackTargetPath})` : '') +
      '; symlink not created'
    );
    return { ok: false, usedFallback: false, resolvedTarget: null };
  }
  if (fs.existsSync(linkPath) || fs.lstatSync(linkPath, { throwIfNoEntry: false })) {
    fs.rmSync(linkPath, { recursive: true, force: true });
  }
  try {
    fs.symlinkSync(resolvedTarget, linkPath, process.platform === 'win32' ? 'junction' : 'dir');
    return { ok: true, usedFallback: resolvedTarget !== targetPath, resolvedTarget };
  } catch (err) {
    if (err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      console.warn(
        `WARN instantiate-demo: ${label || linkPath} symlink blocked (${err.code}); continuing without symlink (use NODE_PATH=${resolvedTarget} or run build from scaffold)`
      );
      return { ok: false, usedFallback: false, resolvedTarget, blockedCode: err.code };
    }
    throw err;
  }
}

function copyCompanionBlueprints(blueprintPath, targetBlueprintsDir) {
  fs.mkdirSync(targetBlueprintsDir, { recursive: true });
  const baseName = path.basename(blueprintPath);
  fs.copyFileSync(blueprintPath, path.join(targetBlueprintsDir, baseName));

  if (baseName.endsWith('.blueprint.json')) {
    const prefix = baseName.slice(0, -'.blueprint.json'.length);
    const srcDir = path.dirname(blueprintPath);
    for (const suffix of ['.rules.json', '.event-storm.json', '.industry-benchmark.json']) {
      const companion = path.join(srcDir, `${prefix}${suffix}`);
      if (fs.existsSync(companion)) {
        fs.copyFileSync(companion, path.join(targetBlueprintsDir, `${prefix}${suffix}`));
      }
    }
  }
}

function collectBlueprintRouteEntries(blueprint) {
  const seen = new Set();
  const entries = [];
  const bindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];

  for (const b of bindings) {
    const rawRoute = typeof b.route === 'string' ? b.route.trim() : '';
    if (!rawRoute || rawRoute === '/') {
      continue;
    }
    const segments = rawRoute
      .split('/')
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.includes('[') && !s.includes(']'));
    if (segments.length === 0) {
      continue;
    }
    const routeKey = segments.join('/');
    if (seen.has(routeKey)) {
      continue;
    }
    seen.add(routeKey);

    const primary = typeof b.primaryEntity === 'string' && b.primaryEntity.trim() && b.primaryEntity.trim() !== '*'
      ? b.primaryEntity.trim()
      : (Array.isArray(b.entities) && b.entities[0] ? String(b.entities[0]).trim() : String(b.moduleId || segments[segments.length - 1]).trim());

    entries.push({
      segments,
      route: `/${routeKey}`,
      entityKey: primary,
      moduleId: String(b.moduleId || routeKey).trim()
    });
  }

  const coveredEntities = new Set(entries.map((e) => e.entityKey));
  for (const entity of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    const entityId = typeof entity === 'string' ? entity.trim() : String(entity?.id || '').trim();
    if (!entityId || coveredEntities.has(entityId)) {
      continue;
    }
    const routeKey = entityId.replace(/_/g, '-');
    if (seen.has(routeKey)) {
      continue;
    }
    seen.add(routeKey);
    entries.push({
      segments: [routeKey],
      route: `/${routeKey}`,
      entityKey: entityId,
      moduleId: entityId
    });
  }

  const hasWorkflows =
    (Array.isArray(blueprint.workflows) && blueprint.workflows.length > 0) ||
    (Array.isArray(blueprint.stateMachines) && blueprint.stateMachines.length > 0);
  if (hasWorkflows && !seen.has('approvals')) {
    seen.add('approvals');
    entries.push({
      segments: ['approvals'],
      route: '/approvals',
      entityKey: 'approvals',
      moduleId: 'approvals-center'
    });
  }

  return entries;
}

function buildBundleImports() {
  return [
    `import { ROLE_ENUM, STATUS_ENUMS, ENTITY_LABELS, ENTITY_FIELD_LABELS, ENTITY_FIELD_VALUE_LABELS } from '../../generated/enums.gen';`,
    `import { INITIAL_SEED, createInitialSeed } from '../../generated/mockSeed.gen';`,
    `import {`,
    `  STATE_MACHINES,`,
    `  findStateMachine,`,
    `  canTransition,`,
    `  getAllowedActionsForRole,`,
    `  applyTransition`,
    `} from '../../generated/stateMachine.gen';`,
    `import { createBlueprintStore } from '../../generated/store.gen';`,
    `import { PC_ROUTES } from '../../generated/pcRoutes.gen';`,
    `import { H5_ROUTES } from '../../generated/h5Routes.gen';`,
    `import {`,
    `  MOBILE_BOTTOM_TABS,`,
    `  MOBILE_WORKBENCH_TILES,`,
    `  getWorkbenchTilesForRole`,
    `} from '../../generated/mobileWorkbenchTiles.gen';`,
    `import { SURFACE_MANIFEST } from '../../generated/surfaceManifest.gen';`,
    `import manifest from '../../generated/manifest.gen.json';`,
    `import permissions from '../../generated/permissions.config.gen.json';`,
    `import demoScripts from '../../generated/demo-scripts.config.gen.json';`
  ];
}

function pickBrandColor(blueprintId) {
  const palette = [
    '#1d4ed8', '#0f766e', '#4338ca', '#047857',
    '#b45309', '#6d28d9', '#0369a1', '#be123c',
    '#15803d', '#a21caf', '#0e7490', '#c2410c',
    '#334155', '#4d7c0f', '#9f1239', '#1e40af'
  ];
  const s = String(blueprintId || 'demo');
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return palette[(h >>> 0) % palette.length];
}

function writeBlueprintLayoutMetadata(targetDir, blueprint) {
  const bpId = String(blueprint?.id || blueprint?.slug || 'demo-app').trim();
  const title = String(blueprint?.name || blueprint?.title || '业务运营中心').trim();
  const desc = String(blueprint?.businessGoal || blueprint?.description || `${title} 双端业务工作台`).replace(/[\r\n]+/g, ' ').trim();
  const color = pickBrandColor(bpId);
  const layoutPath = path.join(targetDir, 'apps/pc-admin/src/app/layout.tsx');
  if (fs.existsSync(layoutPath)) {
    const layoutSource = [
      "import React from 'react';",
      "import type { Metadata } from 'next';",
      "import './globals.css';",
      "import { DemoProvider } from '@/store/demoStore';",
      "import { ToastProvider } from '@/components/ui/ToastProvider';",
      '',
      'export const metadata: Metadata = {',
      `  title: ${JSON.stringify(title)},`,
      `  description: ${JSON.stringify(desc)},`,
      "  icons: {",
      "    icon: `${(process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\\/$/, '')}/favicon.svg`",
      "  },",
      '  robots: {',
      '    index: false,',
      '    follow: false',
      '  }',
      '};',
      '',
      'export default function RootLayout({ children }: { children: React.ReactNode }) {',
      '  return (',
      '    <html lang="zh-CN">',
      '      <body>',
      '        <ToastProvider>',
      '          <DemoProvider>{children}</DemoProvider>',
      '        </ToastProvider>',
      '      </body>',
      '    </html>',
      '  );',
      '}',
      ''
    ].join('\n');
    fs.writeFileSync(layoutPath, layoutSource, 'utf8');
  }
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">',
    `  <rect width="32" height="32" rx="7" fill="${color}"/>`,
    '  <path d="M16 6L6 11.2L16 16.4L26 11.2L16 6Z" fill="#ffffff"/>',
    '  <path d="M6 16.4L16 21.6L26 16.4" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.9"/>',
    '  <path d="M6 21.6L16 26.8L26 21.6" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.65"/>',
    '</svg>',
    ''
  ].join('\n');
  const iconAppPath = path.join(targetDir, 'apps/pc-admin/src/app/icon.svg');
  if (fs.existsSync(path.dirname(iconAppPath))) {
    fs.writeFileSync(iconAppPath, svg, 'utf8');
  }
  const faviconPubDir = path.join(targetDir, 'apps/pc-admin/public');
  fs.mkdirSync(faviconPubDir, { recursive: true });
  fs.writeFileSync(path.join(faviconPubDir, 'favicon.svg'), svg, 'utf8');
  const h5PubDir = path.join(targetDir, 'apps/h5-mobile/public');
  fs.mkdirSync(h5PubDir, { recursive: true });
  fs.writeFileSync(path.join(h5PubDir, 'favicon.svg'), svg, 'utf8');
  const h5IndexPath = path.join(targetDir, 'apps/h5-mobile/index.html');
  if (fs.existsSync(h5IndexPath)) {
    const rawH5 = fs.readFileSync(h5IndexPath, 'utf8');
    const h5Title = `${blueprint.mobileName || blueprint.shortName || blueprint.name || '移动工作台'}`;
    const nextH5 = rawH5
      .replace(/href="\/favicon\.svg"/g, 'href="./favicon.svg"')
      .replace(/<title>[^<]*<\/title>/, `<title>${h5Title}</title>`);
    fs.writeFileSync(h5IndexPath, nextH5, 'utf8');
  }
}

function buildBundleObjectLines(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName) {
  return [
    'export const ACTIVE_BLUEPRINT_BUNDLE: ActiveBlueprintBundle | null = {',
    `  blueprintId: ${JSON.stringify(blueprintId)},`,
    '  manifest: {',
    '    ...manifest,',
    `    name: ${JSON.stringify(blueprintName)},`,
    `    title: ${JSON.stringify(blueprintTitle)},`,
    `    shortName: ${JSON.stringify(blueprintShortName || blueprintName)},`,
    `    mobileName: ${JSON.stringify(blueprintMobileName || blueprintShortName || blueprintName)}`,
    '  },',
    '  roles: ROLE_ENUM,',
    '  statusEnums: STATUS_ENUMS,',
    '  entityLabels: ENTITY_LABELS,',
    '  entityFieldLabels: ENTITY_FIELD_LABELS,',
    '  entityFieldValueLabels: ENTITY_FIELD_VALUE_LABELS,',
    '  initialSeed: INITIAL_SEED,',
    '  createInitialSeed,',
    '  stateMachines: STATE_MACHINES,',
    '  findStateMachine,',
    '  canTransition,',
    '  getAllowedActionsForRole,',
    '  applyTransition,',
    '  createBlueprintStore,',
    '  pcRoutes: PC_ROUTES,',
    '  h5Routes: H5_ROUTES,',
    '  mobileBottomTabs: MOBILE_BOTTOM_TABS,',
    '  mobileWorkbenchTiles: MOBILE_WORKBENCH_TILES,',
    '  getWorkbenchTilesForRole,',
    '  surfaceManifest: SURFACE_MANIFEST,',
    '  permissions,',
    '  demoScripts',
    '} as unknown as ActiveBlueprintBundle;'
  ];
}

function buildPcBundleBridgeSource(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName) {
  return [
    `import type {`,
    `  BlueprintEntitySchema,`,
    `  BlueprintRecord,`,
    `  BlueprintRoleEntry,`,
    `  BlueprintStateMachine`,
    `} from './blueprintRuntimeStore';`,
    ...buildBundleImports(),
    '',
    'export interface BlueprintPcRouteEntry {',
    '  readonly id: string;',
    '  readonly route: string;',
    '  readonly title: string;',
    '  readonly templateCapability?: string;',
    '  readonly archetypeId?: string;',
    '  readonly createButtonLabel?: string;',
    '  readonly roles?: readonly string[];',
    '  readonly entities?: readonly string[];',
    '  readonly extensionSlot?: string;',
    '  readonly group?: string;',
    '  readonly module?: string;',
    '  readonly icon?: string;',
    '}',
    '',
    'export interface BlueprintSurfaceManifestEntry {',
    '  readonly surface: string;',
    '  readonly route: string;',
    '  readonly entityId: string;',
    '  readonly topology?: string;',
    '  readonly temporalMode?: string;',
    '  readonly createButtonLabel?: string;',
    '  readonly subTables?: readonly Record<string, unknown>[];',
    '  readonly attachments?: readonly Record<string, unknown>[];',
    '  readonly when?: unknown;',
    '  readonly lockedShellPath?: string;',
    '}',
    '',
    'export interface BlueprintStatusEnumOption {',
    '  readonly id: string;',
    '  readonly label?: string;',
    '  readonly category?: string;',
    '}',
    '',
    'export interface BlueprintManifest {',
    '  readonly name?: string;',
    '  readonly title?: string;',
    '  readonly slug?: string;',
    '  readonly id?: string;',
    '  readonly domain?: string;',
    '  readonly description?: string;',
    '  readonly [key: string]: unknown;',
    '}',
    '',
    'export interface ActiveBlueprintBundle {',
    '  readonly blueprintId: string;',
    '  readonly manifest: BlueprintManifest;',
    '  readonly roles: readonly BlueprintRoleEntry[];',
    '  readonly statusEnums: Readonly<Record<string, readonly BlueprintStatusEnumOption[]>>;',
    '  readonly entityLabels: Readonly<Record<string, string>>;',
    '  readonly entityFieldLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;',
    '  readonly entityFieldValueLabels?: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;',
    '  readonly initialSeed: Readonly<Record<string, readonly BlueprintRecord[]>>;',
    '  readonly createInitialSeed: (...args: never[]) => Record<string, BlueprintRecord[]>;',
    '  readonly stateMachines: readonly BlueprintStateMachine[];',
    '  readonly findStateMachine: (entity: string) => BlueprintStateMachine | undefined;',
    '  readonly canTransition: (...args: never[]) => unknown;',
    '  readonly getAllowedActionsForRole: (...args: never[]) => unknown;',
    '  readonly applyTransition: (...args: never[]) => unknown;',
    '  readonly createBlueprintStore: (...args: never[]) => unknown;',
    '  readonly pcRoutes: readonly BlueprintPcRouteEntry[];',
    '  readonly h5Routes: readonly Record<string, unknown>[];',
    '  readonly mobileBottomTabs: readonly Record<string, unknown>[];',
    '  readonly mobileWorkbenchTiles: readonly Record<string, unknown>[];',
    '  readonly getWorkbenchTilesForRole: (...args: never[]) => unknown;',
    '  readonly surfaceManifest: readonly BlueprintSurfaceManifestEntry[];',
    '  readonly permissions: unknown;',
    '  readonly demoScripts: unknown;',
    '  readonly entities?: readonly BlueprintEntitySchema[];',
    '}',
    '',
    ...buildBundleObjectLines(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName),
    ''
  ].join('\n');
}

function buildH5BundleBridgeSource(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName) {
  return [
    ...buildBundleImports(),
    '',
    'export interface ActiveBlueprintBundle {',
    '  readonly blueprintId: string;',
    '  readonly manifest?: Record<string, unknown>;',
    '  readonly roles?: readonly (string | { readonly id: string; readonly name?: string; readonly label?: string })[];',
    '  readonly statusEnums?: Readonly<Record<string, readonly unknown[]>>;',
    '  readonly entityLabels?: Readonly<Record<string, string>>;',
    '  readonly entityFieldLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;',
    '  readonly entityFieldValueLabels?: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>>;',
    '  readonly initialSeed?: Readonly<Record<string, readonly Record<string, unknown>[]>>;',
    '  readonly createInitialSeed?: () => Record<string, Record<string, unknown>[]>;',
    '  readonly stateMachines?: readonly Record<string, unknown>[];',
    '  readonly pcRoutes?: readonly Record<string, unknown>[];',
    '  readonly h5Routes?: readonly Record<string, unknown>[];',
    '  readonly mobileBottomTabs?: readonly Record<string, unknown>[];',
    '  readonly mobileWorkbenchTiles?: readonly Record<string, unknown>[];',
    '  readonly getWorkbenchTilesForRole?: (role: string) => readonly Record<string, unknown>[];',
    '  readonly surfaceManifest?: Record<string, unknown>;',
    '  readonly permissions?: Record<string, unknown>;',
    '  readonly demoScripts?: Record<string, unknown>;',
    '}',
    '',
    ...buildBundleObjectLines(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName),
    ''
  ].join('\n');
}

function collectZone0Files(targetDir) {
  const candidates = [];
  const fixedRelPaths = [
    'apps/pc-admin/src/components/AdminShell.tsx',
    'apps/pc-admin/src/components/ui/DataTable.tsx'
  ];
  for (const rel of fixedRelPaths) {
    const abs = path.join(targetDir, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      candidates.push(rel);
    }
  }

  for (const relDir of [
    'apps/pc-admin/src/components/archetypes',
    'apps/h5-mobile/src/components/mobile'
  ]) {
    const absDir = path.join(targetDir, relDir);
    if (!fs.existsSync(absDir)) {
      continue;
    }
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.tsx')) {
        candidates.push(toPosix(path.join(relDir, entry.name)));
      }
    }
  }

  const unique = Array.from(new Set(candidates)).sort();
  return unique.map((relPath) => {
    const buf = fs.readFileSync(path.join(targetDir, relPath));
    return {
      path: relPath,
      sha256: sha256Buffer(buf),
      bytes: buf.byteLength
    };
  });
}

function emitPcPages(pcAdminDir, routeEntries) {
  const adminAppDir = path.join(pcAdminDir, 'src', 'app', '(admin)');
  fs.mkdirSync(adminAppDir, { recursive: true });

  const rootPageSrc = [
    "'use client';",
    '',
    "import { BlueprintOverviewPage } from '@/components/runtime';",
    '',
    'export default function HomePage() {',
    '  return <BlueprintOverviewPage />;',
    '}',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(adminAppDir, 'page.tsx'), rootPageSrc, 'utf8');

  let count = 1;
  for (const entry of routeEntries) {
    const pageDir = path.join(adminAppDir, ...entry.segments);
    fs.mkdirSync(pageDir, { recursive: true });
    const pageSrc = [
      "'use client';",
      '',
      "import { BlueprintEntityPage } from '@/components/runtime';",
      '',
      'export default function GeneratedBlueprintPage() {',
      `  return <BlueprintEntityPage entityKey=${JSON.stringify(entry.entityKey)} />;`,
      '}',
      ''
    ].join('\n');
    fs.writeFileSync(path.join(pageDir, 'page.tsx'), pageSrc, 'utf8');
    count += 1;
  }
  return count;
}

function isPathInsideDir(targetPath, parentDir) {
  const normTarget = path.resolve(targetPath);
  const normParent = path.resolve(parentDir);
  const cmpTarget = process.platform === 'win32' ? normTarget.toLowerCase() : normTarget;
  const cmpParent = process.platform === 'win32' ? normParent.toLowerCase() : normParent;
  const rel = path.relative(cmpParent, cmpTarget);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function main() {
  const startedAt = Date.now();
  const { blueprintArg, outArg, workspaceRootArg, purgeStale, allowRetired } = parseArgs(process.argv.slice(2));
  if (!blueprintArg || !outArg) {
    console.error('Usage: node scripts/instantiate-demo.mjs --blueprint <path> --out <targetDir> [--workspace-root <dir>] [--purge-stale]');
    process.exit(1);
  }

  const blueprintPath = path.isAbsolute(blueprintArg) ? blueprintArg : path.resolve(process.cwd(), blueprintArg);
  const targetDir = path.isAbsolute(outArg) ? outArg : path.resolve(process.cwd(), outArg);
  if (isPathInsideDir(targetDir, SCAFFOLD_ROOT)) {
    console.error(
      `FAIL instantiate-demo: OUT_DIR_INSIDE_SCAFFOLD_FORBIDDEN target "${targetDir}" must be outside scaffold root "${SCAFFOLD_ROOT}"`
    );
    process.exit(1);
  }
  if (!fs.existsSync(blueprintPath)) {
    console.error(`Blueprint file not found: ${blueprintPath}`);
    process.exit(1);
  }

  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
  const blueprintId = String(blueprint.id || path.basename(blueprintPath, '.blueprint.json'));
  const retiredSlugs = loadRetiredSlugs(SCAFFOLD_ROOT);
  const retiredSet = new Set(retiredSlugs.map((s) => s.toLowerCase()));
  if (!allowRetired && retiredSet.has(blueprintId.toLowerCase())) {
    console.error(
      `FAIL instantiate-demo: RETIRED_SLUG_BLOCKED "${blueprintId}" is locked in contracts/retired-domains.json; rotate in a fresh domain slug`
    );
    process.exit(1);
  }

  const extraRoots = workspaceRootArg
    ? [path.isAbsolute(workspaceRootArg) ? workspaceRootArg : path.resolve(process.cwd(), workspaceRootArg)]
    : [];
  const staleCheck = detectStaleInstanceDirs(SCAFFOLD_ROOT, {
    currentSlug: blueprintId,
    retiredSlugs,
    extraRoots,
    excludePaths: [targetDir]
  });
  let purgedStaleDirs = [];
  if (!staleCheck.ok) {
    if (purgeStale) {
      purgedStaleDirs = purgeStaleInstanceDirs(staleCheck.staleDirs, SCAFFOLD_ROOT);
    } else {
      console.error('FAIL instantiate-demo: STALE_INSTANCE_RESIDUE detected before generation; refusing to start in a dirty workspace:');
      for (const stale of staleCheck.staleDirs) {
        console.error(`  - ${stale.dir} (blueprintId="${stale.blueprintId}", reason=${stale.reason})`);
      }
      console.error('Remove stale instance directories first or re-run with --purge-stale.');
      process.exit(1);
    }
  }

  const routeEntries = collectBlueprintRouteEntries(blueprint);
  const keepTopAdminSegments = new Set(routeEntries.map((e) => e.segments[0]));

  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  const pcSrcDir = path.join(SCAFFOLD_ROOT, 'apps', 'pc-admin');
  const pcDstDir = path.join(targetDir, 'apps', 'pc-admin');
  const pcAdminGroupSrc = path.join(pcSrcDir, 'src', 'app', '(admin)');
  copyDirFiltered(pcSrcDir, pcDstDir, (srcPath, entry) => {
    const relFromPc = toPosix(path.relative(pcSrcDir, srcPath));
    const topName = relFromPc.split('/')[0];
    if (PC_EXCLUDE_TOP.has(topName)) {
      return true;
    }
    if (srcPath.startsWith(pcAdminGroupSrc + path.sep) && entry.isDirectory()) {
      const relAdmin = toPosix(path.relative(pcAdminGroupSrc, srcPath));
      const firstSeg = relAdmin.split('/')[0];
      if (!relAdmin.includes('/') && LEGACY_SCAFFOLD_ADMIN_DIRS.has(firstSeg) && !keepTopAdminSegments.has(firstSeg)) {
        return true;
      }
    }
    return false;
  });

  const h5SrcDir = path.join(SCAFFOLD_ROOT, 'apps', 'h5-mobile');
  const h5DstDir = path.join(targetDir, 'apps', 'h5-mobile');
  copyDirFiltered(h5SrcDir, h5DstDir, (srcPath) => {
    const relFromH5 = toPosix(path.relative(h5SrcDir, srcPath));
    const topName = relFromH5.split('/')[0];
    return H5_EXCLUDE_TOP.has(topName);
  });

  copyDirFiltered(path.join(SCAFFOLD_ROOT, 'contracts'), path.join(targetDir, 'contracts'));
  copyCompanionBlueprints(blueprintPath, path.join(targetDir, 'blueprints'));

  const rootNodeModules = path.join(SCAFFOLD_ROOT, 'node_modules');
  ensureSymlink(path.join(targetDir, 'node_modules'), rootNodeModules, {
    label: 'root node_modules'
  });
  ensureSymlink(path.join(pcDstDir, 'node_modules'), path.join(pcSrcDir, 'node_modules'), {
    fallbackTargetPath: rootNodeModules,
    label: 'pc-admin node_modules'
  });
  ensureSymlink(path.join(h5DstDir, 'node_modules'), path.join(h5SrcDir, 'node_modules'), {
    fallbackTargetPath: rootNodeModules,
    label: 'h5-mobile node_modules'
  });

  compileBlueprintV2({ root: SCAFFOLD_ROOT, blueprintPath, outDir: pcDstDir });
  compileBlueprintV2({ root: SCAFFOLD_ROOT, blueprintPath, outDir: h5DstDir });

  const blueprintName = String(blueprint.name || blueprintId);
  const blueprintTitle = String(blueprint.title || blueprintName);
  const blueprintShortName = String(blueprint.shortName || blueprintName);
  const blueprintMobileName = String(blueprint.mobileName || blueprintShortName);
  const pcRuntimeDir = path.join(pcDstDir, 'src', 'components', 'runtime');
  const h5RuntimeDir = path.join(h5DstDir, 'src', 'views', 'runtime');
  fs.mkdirSync(pcRuntimeDir, { recursive: true });
  fs.mkdirSync(h5RuntimeDir, { recursive: true });
  fs.writeFileSync(
    path.join(pcRuntimeDir, 'blueprintBundle.ts'),
    buildPcBundleBridgeSource(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName),
    'utf8'
  );
  fs.writeFileSync(
    path.join(h5RuntimeDir, 'blueprintBundle.ts'),
    buildH5BundleBridgeSource(blueprintId, blueprintName, blueprintTitle, blueprintShortName, blueprintMobileName),
    'utf8'
  );

  const pcPagesGenerated = emitPcPages(pcDstDir, routeEntries);

  const zone0Files = collectZone0Files(targetDir);
  const zone0Lock = {
    version: '1.0.0',
    blueprintId,
    generatedAt: new Date().toISOString(),
    files: zone0Files
  };
  fs.writeFileSync(path.join(targetDir, 'zone0-lock.json'), `${JSON.stringify(zone0Lock, null, 2)}\n`, 'utf8');

  writeBlueprintLayoutMetadata(targetDir, blueprint);
  const contamination = scanInstanceForContamination(targetDir, {
    currentSlug: blueprintId,
    rootDir: SCAFFOLD_ROOT
  });
  if (!contamination.ok) {
    console.error(
      `FAIL instantiate-demo: CROSS_INDUSTRY_CONTAMINATION detected in generated instance "${blueprintId}" (${contamination.hits.length} hit(s)):`
    );
    for (const hit of contamination.hits.slice(0, 20)) {
      console.error(
        `  - ${hit.file}:${hit.line} [${hit.kind}] "${hit.token}" (from historical domain "${hit.sourceSlug}")`
      );
    }
    process.exit(1);
  }
  const elapsedMs = Date.now() - startedAt;
  console.log(JSON.stringify({
    ok: true,
    targetDir,
    blueprint: blueprintId,
    pcPagesGenerated,
    zone0LockedFiles: zone0Files.length,
    purgedStaleDirs: purgedStaleDirs.length,
    contaminationScannedFiles: contamination.scannedFiles,
    contaminationHits: 0,
    elapsedMs
  }, null, 2));
}

main();
