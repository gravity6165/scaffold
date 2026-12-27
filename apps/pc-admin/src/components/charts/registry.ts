import * as echarts from 'echarts/core';
import {
  LineChart,
  BarChart,
  PieChart,
  ScatterChart,
  RadarChart,
  FunnelChart,
  GaugeChart,
  TreemapChart,
  SunburstChart,
  SankeyChart,
  HeatmapChart,
  BoxplotChart,
  CandlestickChart
} from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  MarkLineComponent
} from 'echarts/components';
import { SVGRenderer, CanvasRenderer } from 'echarts/renderers';
import type { ChartCategory, ChartRenderer, ChartType } from './types';

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  ScatterChart,
  RadarChart,
  FunnelChart,
  GaugeChart,
  TreemapChart,
  SunburstChart,
  SankeyChart,
  HeatmapChart,
  BoxplotChart,
  CandlestickChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  MarkLineComponent,
  SVGRenderer,
  CanvasRenderer
]);

export interface ChartCapability {
  type: ChartType;
  category: ChartCategory;
  categoryLabel: string;
  label: string;
  description?: string;
  whenToUse?: string;
  selectionCriteria?: string;
  defaultRenderer: ChartRenderer;
  requiredFields: string[];
}

export const CHART_SELECTION_GUIDE: Record<string, { whenToUse: string; selectionCriteria: string }> = {
  trend: { whenToUse: '时间序列或周期变化分析', selectionCriteria: 'x轴为时间/月份/日期且点数 >= 3' },
  comparison: { whenToUse: '多类别体量对比或排行', selectionCriteria: '分类数 3~12 且需横向比较数值' },
  composition: { whenToUse: '整体占比与状态分布', selectionCriteria: '分类数 2~6 且总和有占比意义' },
  relation: { whenToUse: '双变量相关性或分布聚集', selectionCriteria: '具备两个连续数值维度' },
  flow: { whenToUse: '转化漏斗或流转路径', selectionCriteria: '存在阶段递进或状态流转' },
  kpi: { whenToUse: '目标达成率或健康度评分', selectionCriteria: '单指标存在明确上限或阈值' },
  specialized: { whenToUse: '金融/统计/多维矩阵分析', selectionCriteria: '需要热力、箱线或蜡烛图语义' }
};

export const CHART_CAPABILITY_REGISTRY: Record<ChartType, ChartCapability> = {
  line: {
    type: 'line',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '单折线图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  multiLine: {
    type: 'multiLine',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '多系列折线图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  area: {
    type: 'area',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '面积图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  stackedArea: {
    type: 'stackedArea',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '堆叠面积图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  bar: {
    type: 'bar',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '柱状图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  groupedBar: {
    type: 'groupedBar',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '分组柱状图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  stackedBar: {
    type: 'stackedBar',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '堆叠柱状图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  horizontalBar: {
    type: 'horizontalBar',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '条形排名图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  combo: {
    type: 'combo',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '双轴组合图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  pie: {
    type: 'pie',
    category: 'composition',
    categoryLabel: '占比构成',
    label: '饼图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  donut: {
    type: 'donut',
    category: 'composition',
    categoryLabel: '占比构成',
    label: '环形图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  rose: {
    type: 'rose',
    category: 'composition',
    categoryLabel: '占比构成',
    label: '玫瑰图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  treemap: {
    type: 'treemap',
    category: 'composition',
    categoryLabel: '占比构成',
    label: '矩形树图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  funnel: {
    type: 'funnel',
    category: 'conversion',
    categoryLabel: '转化流向',
    label: '漏斗图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  waterfall: {
    type: 'waterfall',
    category: 'conversion',
    categoryLabel: '转化流向',
    label: '瀑布图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  sankey: {
    type: 'sankey',
    category: 'conversion',
    categoryLabel: '转化流向',
    label: '桑基图',
    defaultRenderer: 'svg',
    requiredFields: ['nodes', 'links']
  },
  scatter: {
    type: 'scatter',
    category: 'distribution',
    categoryLabel: '分布相关',
    label: '散点气泡图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  heatmap: {
    type: 'heatmap',
    category: 'distribution',
    categoryLabel: '分布相关',
    label: '热力图',
    defaultRenderer: 'svg',
    requiredFields: ['xLabels', 'yLabels', 'data']
  },
  radar: {
    type: 'radar',
    category: 'multidimensional',
    categoryLabel: '多维评估',
    label: '雷达图',
    defaultRenderer: 'svg',
    requiredFields: ['indicators', 'series']
  },
  gauge: {
    type: 'gauge',
    category: 'multidimensional',
    categoryLabel: '多维评估',
    label: '仪表盘',
    defaultRenderer: 'svg',
    requiredFields: ['value']
  },
  stepLine: {
    type: 'stepLine',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '阶梯折线图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  smoothLine: {
    type: 'smoothLine',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '平滑趋势曲线图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  dualLine: {
    type: 'dualLine',
    category: 'trend',
    categoryLabel: '趋势分析',
    label: '双轴折线对比图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  stackedHorizontalBar: {
    type: 'stackedHorizontalBar',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '堆叠横向条形图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'series']
  },
  divergingBar: {
    type: 'divergingBar',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '正负双向对比柱图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  bullet: {
    type: 'bullet',
    category: 'comparison',
    categoryLabel: '对比分析',
    label: '目标达成子弹图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  sunburst: {
    type: 'sunburst',
    category: 'composition',
    categoryLabel: '占比构成',
    label: '多层旭日图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  histogram: {
    type: 'histogram',
    category: 'distribution',
    categoryLabel: '分布相关',
    label: '频率分布直方图',
    defaultRenderer: 'svg',
    requiredFields: ['data']
  },
  boxplot: {
    type: 'boxplot',
    category: 'distribution',
    categoryLabel: '分布相关',
    label: '异常离散箱线图',
    defaultRenderer: 'svg',
    requiredFields: ['categories', 'values']
  },
  candlestick: {
    type: 'candlestick',
    category: 'distribution',
    categoryLabel: '分布相关',
    label: '周期波动K线图',
    defaultRenderer: 'svg',
    requiredFields: ['dates', 'values']
  }
};

export { echarts };

export function selectChartTypeFromGuide(params: {
  category: 'comparison' | 'composition';
  pointCount: number;
  hasWorkflow?: boolean;
}): 'bar' | 'horizontalBar' | 'donut' | 'funnel' {
  const guide = CHART_SELECTION_GUIDE[params.category];
  if (params.category === 'comparison') {
    return guide && params.pointCount >= 5 ? 'horizontalBar' : 'bar';
  }
  const flowGuide = CHART_SELECTION_GUIDE.flow;
  if (flowGuide && params.hasWorkflow && params.pointCount >= 3) {
    return 'funnel';
  }
  return 'donut';
}
