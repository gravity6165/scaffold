'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const BAR_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'bar-basic',
    title: '基础柱状图',
    spec: {
      type: 'bar',
      height: 260,
      unit: '万',
      showLabel: true,
      data: [
        { label: '核心平台', value: 268 },
        { label: '数据中台', value: 194 },
        { label: '智能客服', value: 146 },
        { label: '移动协同', value: 112 },
        { label: '安全合规', value: 88 }
      ]
    }
  },
  {
    id: 'bar-horizontal',
    title: '横向柱状图',
    spec: {
      type: 'horizontalBar',
      height: 260,
      unit: '%',
      showLabel: true,
      data: [
        { label: '上海旗舰中心', value: 94.2 },
        { label: '深圳南山中心', value: 91.8 },
        { label: '北京朝阳中心', value: 88.5 },
        { label: '杭州滨江中心', value: 86.1 },
        { label: '成都高新中心', value: 83.4 }
      ]
    }
  },
  {
    id: 'bar-grouped',
    title: '分组柱状图',
    spec: {
      type: 'groupedBar',
      height: 260,
      unit: '万',
      categories: ['第一季', '第二季', '第三季', '第四季'],
      series: [
        { name: '目标值', values: [320, 360, 410, 460] },
        { name: '实际值', values: [305, 384, 428, 492] }
      ]
    }
  },
  {
    id: 'bar-stacked',
    title: '堆叠柱状图',
    spec: {
      type: 'stackedBar',
      height: 260,
      categories: ['华东', '华南', '华北', '西南', '西北'],
      series: [
        { name: '已完结', values: [142, 118, 96, 84, 62] },
        { name: '处理中', values: [34, 28, 22, 19, 14] },
        { name: '待分派', values: [12, 9, 8, 6, 5] }
      ]
    }
  },
  {
    id: 'bar-diverging',
    title: '双向区间柱状图',
    fullWidth: true,
    spec: {
      type: 'divergingBar',
      height: 260,
      unit: '万',
      data: [
        { label: '核心平台', value: 68 },
        { label: '数据中台', value: 42 },
        { label: '传统定制', value: -26 },
        { label: '智能客服', value: 31 },
        { label: '旧版终端', value: -18 },
        { label: '移动协同', value: 24 }
      ]
    }
  }
];

export default function ChartsBarPage() {
  return <ChartCategoryView title="柱状图" items={BAR_ITEMS} />;
}
