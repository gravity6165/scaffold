export type ChartCategory =
  | 'trend'
  | 'comparison'
  | 'composition'
  | 'conversion'
  | 'distribution'
  | 'multidimensional';

export type ChartRenderer = 'svg' | 'canvas';

export type ChartType =
  | 'line'
  | 'multiLine'
  | 'area'
  | 'stackedArea'
  | 'stepLine'
  | 'smoothLine'
  | 'dualLine'
  | 'bar'
  | 'groupedBar'
  | 'stackedBar'
  | 'horizontalBar'
  | 'stackedHorizontalBar'
  | 'divergingBar'
  | 'bullet'
  | 'combo'
  | 'pie'
  | 'donut'
  | 'rose'
  | 'treemap'
  | 'sunburst'
  | 'funnel'
  | 'waterfall'
  | 'sankey'
  | 'scatter'
  | 'heatmap'
  | 'histogram'
  | 'boxplot'
  | 'candlestick'
  | 'radar'
  | 'gauge';

export interface ChartBaseSpec {
  height?: number;
  unit?: string;
  secondaryUnit?: string;
  showLegend?: boolean;
  showLabel?: boolean;
  smooth?: boolean;
  renderer?: ChartRenderer;
}

export interface LabelValueDatum {
  label: string;
  value: number;
}

export interface MultiSeriesItem {
  name: string;
  values: number[];
  type?: 'line' | 'bar';
  axis?: 'left' | 'right';
}

export interface TreemapNode {
  name: string;
  value?: number;
  children?: TreemapNode[];
}

export interface SankeyNode {
  name: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
}

export interface ScatterPoint {
  x: number;
  y: number;
  size?: number;
  label?: string;
}

export interface RadarIndicator {
  name: string;
  max: number;
}

export interface RadarSeriesItem {
  name: string;
  values: number[];
}

export interface LineChartSpec extends ChartBaseSpec {
  type: 'line';
  data: LabelValueDatum[];
}

export interface MultiLineChartSpec extends ChartBaseSpec {
  type: 'multiLine';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface AreaChartSpec extends ChartBaseSpec {
  type: 'area';
  data: LabelValueDatum[];
}

export interface StackedAreaChartSpec extends ChartBaseSpec {
  type: 'stackedArea';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface BarChartSpec extends ChartBaseSpec {
  type: 'bar';
  data: LabelValueDatum[];
}

export interface GroupedBarChartSpec extends ChartBaseSpec {
  type: 'groupedBar';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface StackedBarChartSpec extends ChartBaseSpec {
  type: 'stackedBar';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface HorizontalBarChartSpec extends ChartBaseSpec {
  type: 'horizontalBar';
  data: LabelValueDatum[];
}

export interface ComboChartSpec extends ChartBaseSpec {
  type: 'combo';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface PieChartSpec extends ChartBaseSpec {
  type: 'pie';
  data: LabelValueDatum[];
}

export interface DonutChartSpec extends ChartBaseSpec {
  type: 'donut';
  data: LabelValueDatum[];
}

export interface RoseChartSpec extends ChartBaseSpec {
  type: 'rose';
  data: LabelValueDatum[];
}

export interface TreemapChartSpec extends ChartBaseSpec {
  type: 'treemap';
  data: TreemapNode[];
}

export interface FunnelChartSpec extends ChartBaseSpec {
  type: 'funnel';
  data: LabelValueDatum[];
}

export interface WaterfallChartSpec extends ChartBaseSpec {
  type: 'waterfall';
  data: LabelValueDatum[];
}

export interface SankeyChartSpec extends ChartBaseSpec {
  type: 'sankey';
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export interface ScatterChartSpec extends ChartBaseSpec {
  type: 'scatter';
  data: ScatterPoint[];
}

export interface HeatmapChartSpec extends ChartBaseSpec {
  type: 'heatmap';
  xLabels: string[];
  yLabels: string[];
  data: Array<[number, number, number]>;
}

export interface RadarChartSpec extends ChartBaseSpec {
  type: 'radar';
  indicators: RadarIndicator[];
  series: RadarSeriesItem[];
}

export interface GaugeChartSpec extends ChartBaseSpec {
  type: 'gauge';
  value: number;
  max?: number;
  label?: string;
}

export interface BulletDatum {
  label: string;
  actual: number;
  target: number;
  max: number;
}

export interface StepLineChartSpec extends ChartBaseSpec {
  type: 'stepLine';
  data: LabelValueDatum[];
}

export interface SmoothLineChartSpec extends ChartBaseSpec {
  type: 'smoothLine';
  data: LabelValueDatum[];
}

export interface DualLineChartSpec extends ChartBaseSpec {
  type: 'dualLine';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface StackedHorizontalBarChartSpec extends ChartBaseSpec {
  type: 'stackedHorizontalBar';
  categories: string[];
  series: MultiSeriesItem[];
}

export interface DivergingBarChartSpec extends ChartBaseSpec {
  type: 'divergingBar';
  data: LabelValueDatum[];
}

export interface BulletChartSpec extends ChartBaseSpec {
  type: 'bullet';
  data: BulletDatum[];
}

export interface SunburstChartSpec extends ChartBaseSpec {
  type: 'sunburst';
  data: TreemapNode[];
}

export interface HistogramChartSpec extends ChartBaseSpec {
  type: 'histogram';
  data: LabelValueDatum[];
}

export interface BoxplotChartSpec extends ChartBaseSpec {
  type: 'boxplot';
  categories: string[];
  values: Array<[number, number, number, number, number]>;
}

export interface CandlestickChartSpec extends ChartBaseSpec {
  type: 'candlestick';
  dates: string[];
  values: Array<[number, number, number, number]>;
}

export type ChartSpec =
  | LineChartSpec
  | MultiLineChartSpec
  | AreaChartSpec
  | StackedAreaChartSpec
  | StepLineChartSpec
  | SmoothLineChartSpec
  | DualLineChartSpec
  | BarChartSpec
  | GroupedBarChartSpec
  | StackedBarChartSpec
  | HorizontalBarChartSpec
  | StackedHorizontalBarChartSpec
  | DivergingBarChartSpec
  | BulletChartSpec
  | ComboChartSpec
  | PieChartSpec
  | DonutChartSpec
  | RoseChartSpec
  | TreemapChartSpec
  | SunburstChartSpec
  | FunnelChartSpec
  | WaterfallChartSpec
  | SankeyChartSpec
  | ScatterChartSpec
  | HeatmapChartSpec
  | HistogramChartSpec
  | BoxplotChartSpec
  | CandlestickChartSpec
  | RadarChartSpec
  | GaugeChartSpec;

export interface ChartCategoryMeta {
  key: ChartCategory;
  label: string;
}

export const CHART_CATEGORIES: ChartCategoryMeta[] = [
  { key: 'trend', label: '趋势分析' },
  { key: 'comparison', label: '对比分析' },
  { key: 'composition', label: '占比构成' },
  { key: 'conversion', label: '转化流向' },
  { key: 'distribution', label: '分布相关' },
  { key: 'multidimensional', label: '多维评估' }
];
