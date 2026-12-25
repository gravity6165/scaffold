'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const PIE_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'pie-basic',
    title: '基础饼图',
    spec: {
      type: 'pie',
      height: 280,
      unit: '家',
      data: [
        { label: '智能制造', value: 42 },
        { label: '零售消费', value: 31 },
        { label: '金融服务', value: 24 },
        { label: '医疗健康', value: 18 },
        { label: '现代物流', value: 15 }
      ]
    }
  },
  {
    id: 'pie-donut',
    title: '环形图',
    spec: {
      type: 'donut',
      height: 280,
      unit: '%',
      data: [
        { label: '直销团队', value: 44 },
        { label: '生态渠道', value: 28 },
        { label: '自助签约', value: 17 },
        { label: '续费增购', value: 11 }
      ]
    }
  },
  {
    id: 'pie-nested',
    title: '嵌套饼图',
    spec: {
      type: 'pie',
      height: 280,
      unit: '万',
      data: [
        { label: '核心平台', value: 160 },
        { label: '数据中台', value: 110 }
      ]
    },
    advancedOption: {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          name: '大类占比',
          type: 'pie',
          selectedMode: 'single',
          center: ['50%', '43%'],
          radius: ['0%', '34%'],
          label: { position: 'inner', fontSize: 11 },
          labelLine: { show: false },
          data: [
            { value: 270, name: '云服务' },
            { value: 140, name: '专业服务' },
            { value: 106, name: '生态合作' }
          ]
        },
        {
          name: '细分构成',
          type: 'pie',
          center: ['50%', '43%'],
          radius: ['46%', '62%'],
          label: { fontSize: 11 },
          data: [
            { value: 160, name: '核心平台' },
            { value: 110, name: '数据中台' },
            { value: 85, name: '实施交付' },
            { value: 55, name: '驻场运维' },
            { value: 64, name: '渠道分成' },
            { value: 42, name: '联营方案' }
          ]
        }
      ]
    }
  },
  {
    id: 'pie-rose',
    title: '南丁格尔玫瑰图',
    spec: {
      type: 'rose',
      height: 280,
      data: [
        { label: '审批引擎', value: 92 },
        { label: '报表中心', value: 78 },
        { label: '消息通知', value: 64 },
        { label: '权限中心', value: 52 },
        { label: '文件存储', value: 41 }
      ]
    }
  }
];

export default function ChartsPiePage() {
  return <ChartCategoryView title="饼图玫瑰图" items={PIE_ITEMS} />;
}
