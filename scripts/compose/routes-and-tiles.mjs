import { getEntityId } from '../lib/compose-field-labels.mjs';
import {
  VERBOSE_ENTITY_SUFFIX_RE,
  deriveShortTileLabel,
  resolveConciseTileLabel,
  resolveTileCategory
} from './tile-label-utils.mjs';

export { deriveShortTileLabel };

export function buildCreateButtonLabel(rawLabel, explicitCreateLabel = '') {
  const explicit = String(explicitCreateLabel || '').trim().replace(/\s+/g, '');
  if (explicit) {
    return explicit;
  }
  const original = String(rawLabel || '').trim().replace(/\s+/g, '');
  if (!original) {
    return '新增';
  }
  const suffixStripped = original.replace(VERBOSE_ENTITY_SUFFIX_RE, '') || original;
  let clean = suffixStripped;
  clean = clean.replace(/^(个性化|每日|实时|超额|默认|当前|标准|综合|通用|BOM|SOP)+/, (match) => {
    return clean.length - match.length >= 2 ? '' : match;
  });
  clean = clean.replace(/聚合|运营/, (match) => {
    return clean.length - match.length >= 2 ? '' : match;
  });
  if (clean.length < 2) {
    clean = suffixStripped;
  }
  if (clean.length > 12) {
    const boundaryParts = clean.split(/[与及和\/·（(]/).filter(Boolean);
    if (boundaryParts.length > 1 && boundaryParts[0].length >= 2 && boundaryParts[0].length <= 12) {
      clean = boundaryParts[0];
    }
  }
  if (!clean) return '新增';
  return clean.startsWith('新增') ? clean : `新增${clean}`;
}

export function generatePcRoutesTs(blueprint, archData) {
  const capIndex = archData && archData.capabilityIndex && typeof archData.capabilityIndex === 'object'
    ? archData.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint && (blueprint && blueprint.pcBindings)) ? (blueprint && blueprint.pcBindings).filter((b) => b && typeof b === 'object') : [];
  const routes = bindings.map((binding) => {
    const cap = String(binding.templateCapability || '').trim();
    const resolved = capIndex[cap] || {};
    const title = String(binding.moduleName || binding.title || '').trim();
    return {
      id: String(binding.moduleId || binding.id || '').trim(),
      route: String(binding.route || '').trim(),
      title,
      createButtonLabel: buildCreateButtonLabel(title, binding.createLabel || binding.createButtonLabel),
      templateCapability: cap,
      archetypeId: String(resolved.archetypeId || cap).trim(),
      roles: Array.isArray(binding.roles) ? binding.roles : [],
      entities: Array.isArray(binding.entities) ? binding.entities : [],
      extensionSlot: typeof binding.extensionSlot === 'string' ? binding.extensionSlot : 'none'
    };
  });

  const lines = [
    'export interface PcRouteEntry {',
    '  id: string;',
    '  route: string;',
    '  title: string;',
    '  createButtonLabel: string;',
    '  templateCapability: string;',
    '  archetypeId: string;',
    '  roles: string[];',
    '  entities: string[];',
    '  extensionSlot: string;',
    '}',
    '',
    `export const PC_ROUTES: PcRouteEntry[] = ${JSON.stringify(routes, null, 2)};`,
    ''
  ];
  return lines.join('\n');
}

export function generateH5RoutesTs(blueprint, mobileData) {
  const v3Arch = mobileData && mobileData.v3Architecture && typeof mobileData.v3Architecture === 'object'
    ? mobileData.v3Architecture
    : {};
  const capIndex = v3Arch.capabilityIndex && typeof v3Arch.capabilityIndex === 'object'
    ? v3Arch.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint && (blueprint && blueprint.mobileBindings)) ? (blueprint && blueprint.mobileBindings).filter((b) => b && typeof b === 'object') : [];
  const routes = bindings.map((binding) => {
    const cap = String(binding.templateCapability || '').trim();
    const resolved = capIndex[cap] || {};
    return {
      id: String(binding.moduleId || binding.id || '').trim(),
      route: String(binding.route || '').trim(),
      title: String(binding.moduleName || binding.title || binding.scenario || '').trim(),
      templateCapability: cap,
      templateId: String(resolved.templateId || '').trim(),
      catalogPageId: String(resolved.catalogPageId || '').trim(),
      componentFile: String(resolved.componentFile || '').trim(),
      domainId: String(resolved.domainId || '').trim(),
      roles: Array.isArray(binding.roles) ? binding.roles : [],
      entities: Array.isArray(binding.entities) ? binding.entities : [],
      extensionSlot: typeof binding.extensionSlot === 'string' ? binding.extensionSlot : 'none'
    };
  });

  const lines = [
    'export interface H5RouteEntry {',
    '  id: string;',
    '  route: string;',
    '  title: string;',
    '  templateCapability: string;',
    '  templateId: string;',
    '  catalogPageId: string;',
    '  componentFile: string;',
    '  domainId: string;',
    '  roles: string[];',
    '  entities: string[];',
    '  extensionSlot: string;',
    '}',
    '',
    `export const H5_ROUTES: H5RouteEntry[] = ${JSON.stringify(routes, null, 2)};`,
    ''
  ];
  return lines.join('\n');
}

export function normalizeBottomTabs(blueprint) {
  const tabs = Array.isArray(blueprint && (blueprint && blueprint.mobileBottomTabs)) ? (blueprint && blueprint.mobileBottomTabs) : [];
  return tabs.map((tab) => ({
    id: String(tab && tab.id ? tab.id : '').trim(),
    label: String(tab && tab.label ? tab.label : '').trim(),
    route: String(tab && tab.route ? tab.route : '').trim()
  }));
}

export function normalizeWorkbenchTiles(blueprint) {
  const tiles = Array.isArray(blueprint && (blueprint && blueprint.mobileWorkbenchTiles)) ? (blueprint && blueprint.mobileWorkbenchTiles) : [];
  const entityMap = new Map();
  for (const ent of Array.isArray(blueprint && (blueprint && blueprint.entities)) ? (blueprint && blueprint.entities) : []) {
    const entId = getEntityId(ent);
    if (entId) {
      entityMap.set(entId, ent);
    }
  }
  const pcBindings = Array.isArray(blueprint && (blueprint && blueprint.pcBindings)) ? (blueprint && blueprint.pcBindings) : [];
  return tiles.map((tile) => {
    const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
    const label = resolveConciseTileLabel(tile, entityMap, pcBindings);
    const group = String(tile && tile.group ? tile.group : '').trim();
    const dutyType = String((tile && (tile.dutyType || tile.actionType)) || '').trim();
    return {
      tileId: String((tile && (tile.tileId || tile.id)) || '').trim(),
      label,
      shortLabel: deriveShortTileLabel(label, tile && tile.shortLabel),
      group,
      category: resolveTileCategory(tile, group, dutyType, label),
      dutyType,
      targetRoute: String((tile && (tile.targetRoute || tile.route)) || '').trim(),
      targetEntity,
      roles: Array.isArray(tile && tile.roles) ? tile.roles.map((r) => String(r).trim()).filter(Boolean) : []
    };
  });
}

export function generateMobileWorkbenchTilesTs(blueprint) {
  const bottomTabs = normalizeBottomTabs(blueprint);
  const workbenchTiles = normalizeWorkbenchTiles(blueprint);
  const lines = [
    'export interface MobileBottomTabEntry {',
    '  id: string;',
    '  label: string;',
    '  route: string;',
    '}',
    '',
    'export interface MobileWorkbenchTileEntry {',
    '  tileId: string;',
    '  label: string;',
    '  shortLabel?: string;',
    '  group: string;',
    '  category: string;',
    '  dutyType: string;',
    '  targetRoute: string;',
    '  targetEntity: string;',
    '  roles: string[];',
    '}',
    '',
    `export const MOBILE_BOTTOM_TABS: MobileBottomTabEntry[] = ${JSON.stringify(bottomTabs, null, 2)};`,
    '',
    `export const MOBILE_WORKBENCH_TILES: MobileWorkbenchTileEntry[] = ${JSON.stringify(workbenchTiles, null, 2)};`,
    '',
    'export function getWorkbenchTilesForRole(roleId: string): MobileWorkbenchTileEntry[] {',
    '  return MOBILE_WORKBENCH_TILES.filter((tile) => tile.roles.includes(roleId));',
    '}',
    ''
  ];
  return lines.join('\n');
}
