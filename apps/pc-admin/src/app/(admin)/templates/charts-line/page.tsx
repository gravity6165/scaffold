'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const LINE_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'line-basic',
    title: '基础折线图',
    spec: {
      type: 'line',
      height: 260,
      unit: '万',
      data: [
        { label: '1月', value: 128 },
        { label: '2月', value: 142 },
        { label: '3月', value: 136 },
        { label: '4月', value: 168 },
        { label: '5月', value: 184 },
        { label: '6月', value: 212 }
      ]
    }
  },
  {
    id: 'line-smooth',
    title: '平滑曲线图',
    spec: {
      type: 'smoothLine',
      height: 260,
      unit: '单',
      smooth: true,
      data: [
        { label: '1月', value: 240 },
        { label: '2月', value: 318 },
        { label: '3月', value: 292 },
        { label: '4月', value: 376 },
        { label: '5月', value: 424 },
        { label: '6月', value: 488 }
      ]
    }
  },
  {
    id: 'line-multi',
    title: '堆叠折线图',
    spec: {
      type: 'multiLine',
      height: 260,
      unit: '万',
      categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
      series: [
        { name: '华东区', values: [86, 94, 102, 118, 126, 144] },
        { name: '华南区', values: [64, 72, 68, 84, 92, 108] },
        { name: '华北区', values: [52, 58, 62, 66, 74, 82] }
      ]
    }
  },
  {
    id: 'line-area',
    title: '基础面积图',
    spec: {
      type: 'area',
      height: 260,
      data: [
        { label: '周一', value: 3820 },
        { label: '周二', value: 4210 },
        { label: '周三', value: 4580 },
        { label: '周四', value: 4390 },
        { label: '周五', value: 5120 },
        { label: '周六', value: 4760 },
        { label: '周日', value: 4410 }
      ]
    }
  },
  {
    id: 'line-stacked-area',
    title: '堆叠面积图',
    spec: {
      type: 'stackedArea',
      height: 260,
      categories: ['1月', '2月', '3月', '4月', '5月', '6月'],
      series: [
        { name: '直营官网', values: [120, 132, 141, 158, 166, 182] },
        { name: '合作代理', values: [84, 92, 98, 112, 124, 136] },
        { name: '生态市场', values: [42, 48, 56, 68, 76, 88] }
      ]
    }
  },
  {
    id: 'line-step',
    title: '阶梯折线图',
    spec: {
      type: 'stepLine',
      height: 260,
      unit: '元',
      data: [
        { label: '1月', value: 120 },
        { label: '2月', value: 120 },
        { label: '3月', value: 145 },
        { label: '4月', value: 145 },
        { label: '5月', value: 168 },
        { label: '6月', value: 192 }
      ]
    }
  }
];

export default function ChartsLinePage() {
  return <ChartCategoryView title="折线面积图" items={LINE_ITEMS} />;
}
