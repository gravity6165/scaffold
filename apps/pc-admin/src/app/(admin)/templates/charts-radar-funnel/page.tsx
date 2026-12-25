'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const RADAR_FUNNEL_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'radar-basic',
    title: '基础雷达图',
    spec: {
      type: 'radar',
      height: 270,
      indicators: [
        { name: '交付时效', max: 100 },
        { name: '质量稳定', max: 100 },
        { name: '成本控制', max: 100 },
        { name: '响应速度', max: 100 },
        { name: '技术协同', max: 100 }
      ],
      series: [
        { name: '优选方案', values: [92, 88, 84, 90, 86] },
        { name: '行业均值', values: [76, 72, 78, 70, 68] }
      ]
    }
  },
  {
    id: 'radar-circle',
    title: '圆形雷达图',
    spec: {
      type: 'radar',
      height: 270,
      indicators: [
        { name: '销售转化', max: 100 },
        { name: '客单提升', max: 100 },
        { name: '服务口碑', max: 100 },
        { name: '库存周转', max: 100 },
        { name: '人效指标', max: 100 },
        { name: '毛利水平', max: 100 }
      ],
      series: [
        { name: '华东大区', values: [88, 82, 94, 79, 86, 84] },
        { name: '华南大区', values: [80, 86, 88, 84, 81, 78] }
      ]
    },
    advancedOption: {
      radar: {
        shape: 'circle',
        indicator: [
          { name: '销售转化', max: 100 },
          { name: '客单提升', max: 100 },
          { name: '服务口碑', max: 100 },
          { name: '库存周转', max: 100 },
          { name: '人效指标', max: 100 },
          { name: '毛利水平', max: 100 }
        ]
      }
    }
  },
  {
    id: 'scatter-basic',
    title: '散点图',
    spec: {
      type: 'scatter',
      height: 270,
      unit: '万',
      data: [
        { x: 14, y: 12, label: '华东甲' },
        { x: 22, y: 18, label: '华南乙' },
        { x: 31, y: 26, label: '华北丙' },
        { x: 18, y: 16, label: '西南丁' },
        { x: 45, y: 38, label: '华东戊' },
        { x: 28, y: 21, label: '华南己' },
        { x: 36, y: 29, label: '华北庚' },
        { x: 11, y: 9, label: '西北辛' }
      ]
    }
  },
  {
    id: 'scatter-bubble',
    title: '气泡图',
    spec: {
      type: 'scatter',
      height: 270,
      unit: '万',
      data: [
        { x: 14, y: 12, size: 18, label: '华东甲' },
        { x: 22, y: 18, size: 28, label: '华南乙' },
        { x: 31, y: 26, size: 42, label: '华北丙' },
        { x: 18, y: 16, size: 22, label: '西南丁' },
        { x: 45, y: 38, size: 55, label: '华东戊' },
        { x: 28, y: 21, size: 34, label: '华南己' },
        { x: 36, y: 29, size: 48, label: '华北庚' },
        { x: 41, y: 34, size: 51, label: '华东壬' }
      ]
    }
  },
  {
    id: 'funnel-conversion',
    title: '转化漏斗图',
    fullWidth: true,
    spec: {
      type: 'funnel',
      height: 280,
      data: [
        { label: '线索获取', value: 1000 },
        { label: '意向确认', value: 640 },
        { label: '方案演示', value: 410 },
        { label: '商务谈判', value: 220 },
        { label: '合同签署', value: 138 }
      ]
    }
  }
];

export default function ChartsRadarFunnelPage() {
  return <ChartCategoryView title="雷达散点漏斗" items={RADAR_FUNNEL_ITEMS} />;
}
