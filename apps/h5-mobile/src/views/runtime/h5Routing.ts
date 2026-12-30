import type { BlueprintEntitySchema } from './blueprintRuntimeStore';

export type H5L1TabKey = 'workspace' | 'messages' | 'todo' | 'profile';

export type H5AdminSectionKey = 'audit' | 'menus' | 'roles' | 'org' | 'users';

export type H5L2DualTabKey = 'create' | 'history';

export type H5L2ViewState =
  | null
  | { kind: 'entity-list'; entityKey: string; initialTab?: H5L2DualTabKey }
  | { kind: 'entity-form'; entityKey: string }
  | { kind: 'entity-detail'; entityKey: string; recordId: string }
  | { kind: 'approval'; entityKey: string; recordId: string }
  | { kind: 'approval-action' }
  | { kind: 'admin-section'; section: H5AdminSectionKey };

export interface H5RoutingTile {
  entityKey: string;
  route?: string;
}

const ACTION_FORM_SEGMENTS = new Set(['new', 'create', 'evidence', 'capture', 'scan', 'form']);

export function toKebabSlug(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

export function normalizeSlugKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

export function singularizeSlug(norm: string): string {
  if (norm.length > 3 && norm.endsWith('ies')) {
    return `${norm.slice(0, -3)}y`;
  }
  if (norm.length > 4 && /(?:ch|sh|x|s|z)es$/.test(norm)) {
    return norm.slice(0, -2);
  }
  if (norm.length > 2 && norm.endsWith('s') && !norm.endsWith('ss')) {
    return norm.slice(0, -1);
  }
  return norm;
}

export function stripH5MountPrefix(pathname: string): string {
  const withoutQuery = pathname.split(/[?#]/)[0] || '';
  let segments = withoutQuery.split('/').filter(Boolean);
  if (segments.length > 0 && segments[segments.length - 1].toLowerCase() === 'index.html') {
    segments = segments.slice(0, -1);
  }
  let lastH5Idx = -1;
  for (let i = 0; i < segments.length; i += 1) {
    if (segments[i].toLowerCase() === 'h5') {
      lastH5Idx = i;
    }
  }
  if (lastH5Idx !== -1) {
    segments = segments.slice(lastH5Idx + 1);
  }
  return segments.join('/');
}

export function matchEntityKeyFromPath(
  cleanPath: string,
  segments: readonly string[],
  tiles: readonly H5RoutingTile[],
  entities: readonly BlueprintEntitySchema[]
): string | null {
  const normFull = normalizeSlugKey(cleanPath);
  if (normFull) {
    for (const tile of tiles) {
      if (tile.route && normalizeSlugKey(tile.route) === normFull) {
        return tile.entityKey;
      }
    }
  }

  const firstSeg = segments[0] || '';
  const norm = normalizeSlugKey(firstSeg);
  if (!norm) return null;
  const singular = singularizeSlug(norm);

  for (const tile of tiles) {
    const tileRouteFirst = tile.route ? tile.route.split('?')[0].replace(/^\/+|\/+$/g, '').split('/')[0] || '' : '';
    const tileKeyNorm = normalizeSlugKey(tile.entityKey);
    const tileRouteFirstNorm = normalizeSlugKey(tileRouteFirst);
    if (
      tileKeyNorm === norm ||
      tileKeyNorm === singular ||
      (tileRouteFirstNorm && (tileRouteFirstNorm === norm || singularizeSlug(tileRouteFirstNorm) === singular))
    ) {
      return tile.entityKey;
    }
  }

  for (const entity of entities) {
    if (!entity.key) continue;
    const keyNorm = normalizeSlugKey(entity.key);
    if (keyNorm === norm || keyNorm === singular) {
      return entity.key;
    }
  }

  const tilePrefixMatches = tiles.filter((tile) => {
    const keyNorm = normalizeSlugKey(tile.entityKey);
    return keyNorm.startsWith(singular) && singular.length >= 4;
  });
  if (tilePrefixMatches.length === 1) {
    return tilePrefixMatches[0].entityKey;
  }

  const entityPrefixMatches = entities.filter((entity) => {
    if (!entity.key) return false;
    const keyNorm = normalizeSlugKey(entity.key);
    return keyNorm.startsWith(singular) && singular.length >= 4;
  });
  if (entityPrefixMatches.length === 1 && entityPrefixMatches[0].key) {
    return entityPrefixMatches[0].key;
  }

  return null;
}

export function parseH5Location(
  pathname: string,
  hash: string,
  tiles: readonly H5RoutingTile[],
  entities: readonly BlueprintEntitySchema[]
): { tab: H5L1TabKey; l2View: H5L2ViewState } | null {
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const hasHashRoute = Boolean(rawHash && rawHash.startsWith('/'));
  const cleanPath = hasHashRoute
    ? rawHash.split('?')[0].replace(/^\/+|\/+$/g, '')
    : stripH5MountPrefix(pathname);
  if (!cleanPath) {
    return { tab: 'workspace', l2View: null };
  }
  const segments = cleanPath.split('/').filter(Boolean);
  const first = segments[0]?.toLowerCase() || '';
  if (first === 'todo' || first === 'approvals' || first === 'inbox') {
    const second = (segments[1] || '').toLowerCase();
    if (first === 'approvals' && (second === 'action' || second === 'decision')) {
      return { tab: 'todo', l2View: { kind: 'approval-action' } };
    }
    return { tab: 'todo', l2View: null };
  }
  if (first === 'messages' || first === 'im' || first === 'im-list' || first === 'notifications') {
    return { tab: 'messages', l2View: null };
  }
  if (first === 'profile' || first === 'me') {
    return { tab: 'profile', l2View: null };
  }
  if (first === 'workspace' || first === 'home') {
    return { tab: 'workspace', l2View: null };
  }
  if (first === 'audit' || first === 'menus' || first === 'roles' || first === 'org' || first === 'users') {
    return { tab: 'profile', l2View: { kind: 'admin-section', section: first } };
  }
  const matchedKey = matchEntityKeyFromPath(cleanPath, segments, tiles, entities);
  if (!matchedKey) {
    return null;
  }
  const secondRaw = segments[1] || '';
  const second = secondRaw.toLowerCase();
  if (ACTION_FORM_SEGMENTS.has(second)) {
    return { tab: 'workspace', l2View: { kind: 'entity-form', entityKey: matchedKey } };
  }
  if (secondRaw) {
    return {
      tab: 'workspace',
      l2View: { kind: 'entity-detail', entityKey: matchedKey, recordId: decodeURIComponent(secondRaw) }
    };
  }
  return { tab: 'workspace', l2View: { kind: 'entity-list', entityKey: matchedKey } };
}

export function buildH5Path(tab: H5L1TabKey, l2View: H5L2ViewState): string {
  if (l2View) {
    if (l2View.kind === 'admin-section') {
      return `/${l2View.section}`;
    }
    if (l2View.kind === 'approval-action') {
      return '/approvals/action';
    }
    const slug = toKebabSlug(l2View.entityKey);
    if (l2View.kind === 'entity-list') return `/${slug}`;
    if (l2View.kind === 'entity-form') return `/${slug}/new`;
    return `/${slug}/${encodeURIComponent(l2View.recordId)}`;
  }
  if (tab === 'todo') return '/todo';
  if (tab === 'messages') return '/messages';
  if (tab === 'profile') return '/profile';
  return '/';
}

export function shouldUseHashRouting(pathname: string, hash: string, nextPath: string): boolean {
  const nextSegments = nextPath.split('/').filter(Boolean);
  return nextSegments.length >= 2 || /(?:^|\/)h5(?:\/|$)/.test(pathname) || hash.startsWith('#/');
}
