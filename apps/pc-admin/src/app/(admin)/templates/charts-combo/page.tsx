'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const COMBO_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'combo-dual-axis',
    title: '双轴折线柱状图',
    fullWidth: true,
    spec: {
      type: 'combo',
      height: 300,
      unit: '万',
      secondaryUnit: '%',
      categories: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月'],
      series: [
        { name: '销售额', type: 'bar', axis: 'left', values: [140, 165, 152, 188, 214, 246, 268, 294] },
        { name: '转化率', type: 'line', axis: 'right', values: [18.4, 19.6, 18.9, 21.2, 22.8, 24.5, 25.1, 26.8] }
      ]
    }
  },
  {
    id: 'combo-step-bar',
    title: '阶梯柱状组合图',
    fullWidth: true,
    spec: {
      type: 'combo',
      height: 300,
      unit: '万',
      secondaryUnit: '万',
      categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
      series: [
        { name: '实际产出', type: 'bar', axis: 'left', values: [120, 138, 156, 162, 188, 212] },
        { name: '目标基准', type: 'line', axis: 'right', values: [130, 130, 155, 155, 180, 180] }
      ]
    },
    advancedOption: {
      series: [
        {
          name: '实际产出',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: [120, 138, 156, 162, 188, 212]
        },
        {
          name: '目标基准',
          type: 'line',
          step: 'end',
          yAxisIndex: 1,
          lineStyle: { width: 2.5 },
          data: [130, 130, 155, 155, 180, 180]
        }
      ]
    }
  }
];

export default function ChartsComboPage() {
  return <ChartCategoryView title="折线柱状组合图" items={COMBO_ITEMS} />;
}
