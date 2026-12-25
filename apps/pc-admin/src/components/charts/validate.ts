import { CHART_CAPABILITY_REGISTRY } from './registry';
import type { ChartSpec, TreemapNode } from './types';

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function hasValidTreemapNode(node: TreemapNode): boolean {
  if (!node || typeof node.name !== 'string' || !node.name.trim()) {
    return false;
  }
  if (node.children && node.children.length > 0) {
    return node.children.every(hasValidTreemapNode);
  }
  return isFiniteNumber(node.value) && node.value >= 0;
}

export function validateChartSpec(spec: ChartSpec): { ok: true } | { ok: false; reason: string } {
  if (!spec || typeof spec !== 'object' || !(spec.type in CHART_CAPABILITY_REGISTRY)) {
    return { ok: false, reason: '未知图表类型' };
  }

  switch (spec.type) {
    case 'line':
    case 'area':
    case 'stepLine':
    case 'smoothLine':
    case 'bar':
    case 'horizontalBar':
    case 'divergingBar':
    case 'histogram':
    case 'pie':
    case 'donut':
    case 'rose':
    case 'funnel':
    case 'waterfall': {
      if (!Array.isArray(spec.data) || spec.data.length === 0) {
        return { ok: false, reason: '图表数据为空' };
      }
      for (const item of spec.data) {
        if (!item || typeof item.label !== 'string' || !isFiniteNumber(item.value)) {
          return { ok: false, reason: '数据项格式或数值无效' };
        }
      }
      return { ok: true };
    }

    case 'multiLine':
    case 'stackedArea':
    case 'dualLine':
    case 'groupedBar':
    case 'stackedBar':
    case 'stackedHorizontalBar':
    case 'combo': {
      if (!Array.isArray(spec.categories) || spec.categories.length === 0) {
        return { ok: false, reason: '类目轴数据为空' };
      }
      if (!Array.isArray(spec.series) || spec.series.length === 0) {
        return { ok: false, reason: '系列数据为空' };
      }
      for (const s of spec.series) {
        if (!s || typeof s.name !== 'string' || !Array.isArray(s.values)) {
          return { ok: false, reason: '系列结构无效' };
        }
        if (s.values.length !== spec.categories.length) {
          return { ok: false, reason: '系列长度与类目数量不一致' };
        }
        if (s.values.some((v) => !isFiniteNumber(v))) {
          return { ok: false, reason: '系列包含非有限数值' };
        }
      }
      return { ok: true };
    }

    case 'bullet': {
      if (!Array.isArray(spec.data) || spec.data.length === 0) {
        return { ok: false, reason: '子弹图数据为空' };
      }
      for (const item of spec.data) {
        if (
          !item ||
          typeof item.label !== 'string' ||
          !isFiniteNumber(item.actual) ||
          !isFiniteNumber(item.target) ||
          !isFiniteNumber(item.max) ||
          item.max <= 0
        ) {
          return { ok: false, reason: '子弹图数据项无效' };
        }
      }
      return { ok: true };
    }

    case 'treemap':
    case 'sunburst': {
      if (!Array.isArray(spec.data) || spec.data.length === 0) {
        return { ok: false, reason: '层级图数据为空' };
      }
      if (!spec.data.every(hasValidTreemapNode)) {
        return { ok: false, reason: '层级图节点数据无效' };
      }
      return { ok: true };
    }

    case 'sankey': {
      if (!Array.isArray(spec.nodes) || spec.nodes.length === 0) {
        return { ok: false, reason: '桑基图节点为空' };
      }
      if (!Array.isArray(spec.links) || spec.links.length === 0) {
        return { ok: false, reason: '桑基图连线为空' };
      }
      const nodeNames = new Set(spec.nodes.map((n) => n.name));
      for (const link of spec.links) {
        if (
          !link ||
          !nodeNames.has(link.source) ||
          !nodeNames.has(link.target) ||
          !isFiniteNumber(link.value) ||
          link.value < 0
        ) {
          return { ok: false, reason: '桑基图连线引用或数值无效' };
        }
      }
      return { ok: true };
    }

    case 'scatter': {
      if (!Array.isArray(spec.data) || spec.data.length === 0) {
        return { ok: false, reason: '散点数据为空' };
      }
      for (const pt of spec.data) {
        if (!pt || !isFiniteNumber(pt.x) || !isFiniteNumber(pt.y)) {
          return { ok: false, reason: '散点坐标数值无效' };
        }
        if (pt.size !== undefined && (!isFiniteNumber(pt.size) || pt.size < 0)) {
          return { ok: false, reason: '散点大小数值无效' };
        }
      }
      return { ok: true };
    }

    case 'heatmap': {
      if (!Array.isArray(spec.xLabels) || spec.xLabels.length === 0) {
        return { ok: false, reason: '热力图横轴标签为空' };
      }
      if (!Array.isArray(spec.yLabels) || spec.yLabels.length === 0) {
        return { ok: false, reason: '热力图纵轴标签为空' };
      }
      if (!Array.isArray(spec.data) || spec.data.length === 0) {
        return { ok: false, reason: '热力图数据为空' };
      }
      for (const cell of spec.data) {
        if (
          !Array.isArray(cell) ||
          cell.length !== 3 ||
          !isFiniteNumber(cell[0]) ||
          !isFiniteNumber(cell[1]) ||
          !isFiniteNumber(cell[2])
        ) {
          return { ok: false, reason: '热力图单元数据无效' };
        }
      }
      return { ok: true };
    }

    case 'boxplot': {
      if (!Array.isArray(spec.categories) || spec.categories.length === 0) {
        return { ok: false, reason: '箱线图类目为空' };
      }
      if (!Array.isArray(spec.values) || spec.values.length !== spec.categories.length) {
        return { ok: false, reason: '箱线图数据长度与类目不一致' };
      }
      for (const row of spec.values) {
        if (!Array.isArray(row) || row.length !== 5 || row.some((v) => !isFiniteNumber(v))) {
          return { ok: false, reason: '箱线图五数概括无效' };
        }
      }
      return { ok: true };
    }

    case 'candlestick': {
      if (!Array.isArray(spec.dates) || spec.dates.length === 0) {
        return { ok: false, reason: 'K线图日期为空' };
      }
      if (!Array.isArray(spec.values) || spec.values.length !== spec.dates.length) {
        return { ok: false, reason: 'K线图数据长度与日期不一致' };
      }
      for (const row of spec.values) {
        if (!Array.isArray(row) || row.length !== 4 || row.some((v) => !isFiniteNumber(v))) {
          return { ok: false, reason: 'K线图四价数据无效' };
        }
      }
      return { ok: true };
    }

    case 'radar': {
      if (!Array.isArray(spec.indicators) || spec.indicators.length === 0) {
        return { ok: false, reason: '雷达图指标为空' };
      }
      if (!Array.isArray(spec.series) || spec.series.length === 0) {
        return { ok: false, reason: '雷达图系列为空' };
      }
      for (const ind of spec.indicators) {
        if (!ind || typeof ind.name !== 'string' || !isFiniteNumber(ind.max) || ind.max <= 0) {
          return { ok: false, reason: '雷达图指标上限无效' };
        }
      }
      for (const s of spec.series) {
        if (
          !s ||
          !Array.isArray(s.values) ||
          s.values.length !== spec.indicators.length ||
          s.values.some((v) => !isFiniteNumber(v))
        ) {
          return { ok: false, reason: '雷达图系列长度或数值无效' };
        }
      }
      return { ok: true };
    }

    case 'gauge': {
      if (!isFiniteNumber(spec.value)) {
        return { ok: false, reason: '仪表盘数值无效' };
      }
      if (spec.max !== undefined && (!isFiniteNumber(spec.max) || spec.max <= 0)) {
        return { ok: false, reason: '仪表盘上限无效' };
      }
      return { ok: true };
    }
  }
}
