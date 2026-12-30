import { getEntityId, hasCjk } from '../lib/compose-field-labels.mjs';

export const VERBOSE_ENTITY_SUFFIX_RE = /(审批箱|评估单|申请单|通知单|汇总快照|登记单|质检单|批次单|配送单|反馈单|计划单|合同单|入库单|出库单|退货单|发票单|付款单|领用单|退料单|调拨单|盘点单|报损单|定损单|核赔单|采购单|工作单|预警单|整改单|评审单|异常单|督办单|工单|记录|档案|台账|主档|目录|配置|快照|字典|模板|画像|单|表)$/;

export function getEntityLabel(entity, pcBindings = []) {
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

export function resolveConciseTileLabel(tile, entityMap, pcBindings) {
  const candidates = [tile && tile.label, tile && tile.title, tile && tile.name];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0 && hasCjk(cand)) {
      return cand.trim();
    }
  }
  const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
  if (targetEntity) {
    const entity = entityMap && typeof entityMap.get === 'function' ? entityMap.get(targetEntity) : undefined;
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

export function resolveTileCategory(tile, group, dutyType, label) {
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
