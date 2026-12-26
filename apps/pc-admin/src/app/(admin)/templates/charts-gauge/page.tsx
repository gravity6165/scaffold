'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const GAUGE_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'gauge-basic',
    title: '基础仪表盘',
    spec: {
      type: 'gauge',
      height: 270,
      value: 84.6,
      max: 100,
      unit: '%',
      label: '综合达成率'
    }
  },
  {
    id: 'gauge-segmented',
    title: '状态分段仪表盘',
    spec: {
      type: 'gauge',
      height: 270,
      value: 76,
      max: 100,
      unit: '%',
      label: '健康度评分'
    },
    advancedOption: {
      series: [
        {
          type: 'gauge',
          min: 0,
          max: 100,
          axisLine: {
            lineStyle: {
              width: 14,
              color: [
                [0.4, '#ef4444'],
                [0.7, '#f59e0b'],
                [1, '#10b981']
              ]
            }
          },
          pointer: { itemStyle: { color: 'auto' } },
          axisTick: { distance: -14, length: 6, lineStyle: { color: '#fff', width: 1 } },
          splitLine: { distance: -14, length: 14, lineStyle: { color: '#fff', width: 2 } },
          axisLabel: { color: 'inherit', distance: 22, fontSize: 11 },
          detail: { valueAnimation: true, formatter: '{value}%', color: 'inherit', fontSize: 20 },
          data: [{ value: 76, name: '健康度评分' }]
        }
      ]
    }
  },
  {
    id: 'gauge-progress-ring',
    title: '水位进度图',
    spec: {
      type: 'gauge',
      height: 270,
      value: 68.5,
      max: 100,
      unit: '%',
      label: '预算使用率'
    },
    advancedOption: {
      series: [
        {
          type: 'gauge',
          startAngle: 90,
          endAngle: -270,
          pointer: { show: false },
          progress: { show: true, overlap: false, roundCap: true, clip: false, itemStyle: { borderWidth: 0 } },
          axisLine: { lineStyle: { width: 16 } },
          splitLine: { show: false },
          axisTick: { show: false },
          axisLabel: { show: false },
          data: [{ value: 68.5, name: '预算使用率', title: { offsetCenter: ['0%', '22%'] }, detail: { offsetCenter: ['0%', '-12%'] } }],
          title: { fontSize: 13 },
          detail: { fontSize: 24, formatter: '{value}%' }
        }
      ]
    }
  },
  {
    id: 'gauge-bullet',
    title: '子弹图',
    spec: {
      type: 'bullet',
      height: 270,
      unit: '%',
      data: [
        { label: '新客签约率', actual: 86, target: 80, max: 100 },
        { label: '续约达成率', actual: 74, target: 85, max: 100 },
        { label: '交付准时率', actual: 93, target: 90, max: 100 },
        { label: '回款及时率', actual: 68, target: 75, max: 100 }
      ]
    }
  }
];

export default function ChartsGaugePage() {
  return <ChartCategoryView title="仪表盘进度图" items={GAUGE_ITEMS} />;
}
