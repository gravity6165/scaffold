'use client';

import {
  ChartCategoryView,
  type ChartShowcaseItem
} from '@/components/charts/ChartCategoryView';

const RELATION_ITEMS: ChartShowcaseItem[] = [
  {
    id: 'relation-treemap',
    title: '占比结构树图',
    spec: {
      type: 'treemap',
      height: 270,
      data: [
        { name: '平台架构', value: 180 },
        { name: '品牌投放', value: 140 },
        { name: '前端工程', value: 120 },
        { name: '渠道拓展', value: 110 },
        { name: '客户运营', value: 95 },
        { name: '质量保障', value: 90 }
      ]
    }
  },
  {
    id: 'relation-heatmap',
    title: '热力矩阵图',
    spec: {
      type: 'heatmap',
      height: 270,
      unit: '单',
      xLabels: ['周一', '周二', '周三', '周四', '周五'],
      yLabels: ['上午', '午间', '下午', '晚间'],
      data: [
        [0, 0, 28], [1, 0, 34], [2, 0, 42], [3, 0, 38], [4, 0, 31],
        [0, 1, 16], [1, 1, 19], [2, 1, 22], [3, 1, 20], [4, 1, 15],
        [0, 2, 46], [1, 2, 52], [2, 2, 48], [3, 2, 55], [4, 2, 41],
        [0, 3, 12], [1, 3, 18], [2, 3, 15], [3, 3, 14], [4, 3, 9]
      ]
    }
  },
  {
    id: 'relation-sankey',
    title: '桑基流向图',
    spec: {
      type: 'sankey',
      height: 270,
      nodes: [
        { name: '自然搜索' },
        { name: '内容营销' },
        { name: '伙伴推荐' },
        { name: '有效商机' },
        { name: '无效流失' },
        { name: '成功签约' },
        { name: '暂缓跟进' }
      ],
      links: [
        { source: '自然搜索', target: '有效商机', value: 180 },
        { source: '自然搜索', target: '无效流失', value: 60 },
        { source: '内容营销', target: '有效商机', value: 140 },
        { source: '内容营销', target: '无效流失', value: 50 },
        { source: '伙伴推荐', target: '有效商机', value: 120 },
        { source: '有效商机', target: '成功签约', value: 210 },
        { source: '有效商机', target: '暂缓跟进', value: 230 }
      ]
    }
  },
  {
    id: 'relation-ranking',
    title: '横向排行图',
    spec: {
      type: 'horizontalBar',
      height: 270,
      unit: '万',
      showLabel: true,
      data: [
        { label: '上海静安旗舰店', value: 368.5 },
        { label: '杭州西湖银泰店', value: 312.8 },
        { label: '深圳南山中心店', value: 289.1 },
        { label: '广州天河城店', value: 254.0 },
        { label: '北京朝阳合生店', value: 229.6 }
      ]
    }
  }
];

export default function ChartsRelationPage() {
  return <ChartCategoryView title="业务关系排行" items={RELATION_ITEMS} />;
}
