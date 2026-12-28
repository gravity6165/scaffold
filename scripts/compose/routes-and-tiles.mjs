import { getEntityId, hasCjk } from '../lib/compose-field-labels.mjs';

function getEntityLabel(entity, pcBindings = []) {
  if (entity && typeof entity === 'object') {
    if (typeof entity.label === 'string' && entity.label.trim().length > 0) {
      return entity.label.trim();
    }
    if (typeof entity.name === 'string' && entity.name.trim().length > 0) {
      return entity.name.trim();
    }
    if (typeof entity.title === 'string' && entity.title.trim().length > 0) {
      return entity.title.trim();
    }
  }
  const entityId = getEntityId(entity);
  if (Array.isArray(pcBindings) && entityId) {
    const matching = pcBindings.find(
      (b) => b && (b.primaryEntity === entityId || (Array.isArray(b.entities) && b.entities[0] === entityId))
    );
    if (matching) {
      const bLabel = matching.label || matching.moduleName || matching.title;
      if (typeof bLabel === 'string' && bLabel.trim().length > 0) {
        return bLabel.trim();
      }
    }
  }
  return entityId;
}

const VERBOSE_ENTITY_SUFFIX_RE = /(审批箱|评估单|申请单|通知单|汇总快照|登记单|质检单|批次单|配送单|反馈单|计划单|合同单|入库单|出库单|退货单|发票单|付款单|领用单|退料单|调拨单|盘点单|报损单|定损单|核赔单|采购单|工作单|预警单|整改单|评审单|异常单|督办单|工单|记录|档案|台账|主档|目录|配置|快照|字典|模板|画像|单|表)$/;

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
  return clean ? `新增${clean}` : '新增';
}

export function generatePcRoutesTs(blueprint, archData) {
  const capIndex = archData && archData.capabilityIndex && typeof archData.capabilityIndex === 'object'
    ? archData.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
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
  const bindings = Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : [];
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
  const tabs = Array.isArray(blueprint.mobileBottomTabs) ? blueprint.mobileBottomTabs : [];
  return tabs.map((tab) => ({
    id: String(tab && tab.id ? tab.id : '').trim(),
    label: String(tab && tab.label ? tab.label : '').trim(),
    route: String(tab && tab.route ? tab.route : '').trim()
  }));
}

export function deriveShortTileLabel(label, explicitShortLabel) {
  const cleanDangling = (s) => s.replace(/[名申与及的和\s]+$/, '').trim();
  const explicit = String(explicitShortLabel || '').trim();
  if (explicit) {
    if (!hasCjk(explicit) || explicit.length <= 4) return explicit;
    const trimmed = cleanDangling(explicit.slice(0, 4));
    return trimmed.length >= 2 ? trimmed : explicit.slice(0, 4);
  }
  const base = String(label || '').trim();
  if (!base || !hasCjk(base)) {
    return base;
  }
  if (base.length <= 4) {
    return base;
  }
  let stripped = base
    .replace(/(?:名录|申请单|签证单|排课表|主档|管理|台账|列表|记录|明细|清单|信息|报表|汇总|中心|申请|单据|方案|审批|流程|配置|设置|档案|日历|矩阵|预警|异常|订单|派工单)$/, '')
    .trim();
  if (stripped.length >= 2 && stripped.length <= 4) {
    return cleanDangling(stripped) || stripped;
  }
  const parts = base.split(/[与及和/]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) {
    if (parts[0].length >= 2 && parts[0].length <= 4) {
      return cleanDangling(parts[0]) || parts[0];
    }
    const first = parts[0].replace(/(?:主机厂|有限|车间|设备|产线|线束|可用|切换|时间|超负荷)$/, '').trim() || parts[0];
    const second = parts[1].replace(/(?:主档|申请|异常|预警|日历|矩阵|管理|台账|列表|记录|单据|中心)$/, '').trim() || parts[1];
    const combo = first.slice(0, 2) + second.slice(0, 2);
    if (combo.length >= 2 && combo.length <= 4) {
      return cleanDangling(combo) || combo;
    }
  }
  stripped = base
    .replace(/^(?:集团|企业|多业态|专项|核心|智能|主机厂|有限|线束|车间|产线|班次|设备|产能|换型|标准|综合)/, '')
    .replace(/(?:主档|管理|台账|列表|记录|明细|清单|信息|报表|汇总|中心|申请|单据|方案|审批|流程|配置|设置|档案|时间|矩阵|日历|异常|预警)$/, '')
    .trim();
  if (stripped.length >= 2 && stripped.length <= 4) {
    return cleanDangling(stripped) || stripped;
  }
  const fallback = cleanDangling((stripped.length >= 2 ? stripped : base).slice(0, 4));
  return fallback.length >= 2 ? fallback : base.slice(0, 4);
}

function resolveConciseTileLabel(tile, entityMap, pcBindings) {
  const candidates = [tile && tile.label, tile && tile.title, tile && tile.name];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0 && hasCjk(cand)) {
      return cand.trim();
    }
  }
  const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
  if (targetEntity) {
    const entity = entityMap.get(targetEntity);
    const resolved = getEntityLabel(entity || targetEntity, pcBindings);
    if (hasCjk(resolved)) {
      const stripped = resolved.replace(VERBOSE_ENTITY_SUFFIX_RE, '').trim() || resolved;
      return stripped.length > 6 ? stripped.replace(/^(?:集团|企业|多业态|专项|核心|智能)/, '').trim() || stripped : stripped;
    }
  }
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0) {
      return cand.trim();
    }
  }
  return targetEntity;
}

function resolveTileCategory(tile, group, dutyType, label) {
  const explicit = String((tile && tile.category) || '').trim();
  if (explicit === '基础档案' || explicit === '业务流转' || explicit === '审批协同' || explicit === '质检安全') {
    return explicit;
  }
  const text = `${group} ${dutyType} ${label}`;
  if (dutyType === 'approve' || /审批|审核|核赔|复核|协同/.test(text)) {
    return '审批协同';
  }
  if (/质检|验收|安全|质量|检查|定损|报损|巡检|合规|核验/.test(text)) {
    return '质检安全';
  }
  if (/建档|档案|问卷|主档|字典|模板|方案|配置|画像|查询/.test(text)) {
    return '基础档案';
  }
  return '业务流转';
}

export function normalizeWorkbenchTiles(blueprint) {
  const tiles = Array.isArray(blueprint.mobileWorkbenchTiles) ? blueprint.mobileWorkbenchTiles : [];
  const entityMap = new Map();
  for (const ent of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    const entId = getEntityId(ent);
    if (entId) {
      entityMap.set(entId, ent);
    }
  }
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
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

