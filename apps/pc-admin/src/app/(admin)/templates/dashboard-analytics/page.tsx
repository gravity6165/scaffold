'use client';

import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  DataTable,
  KpiRow,
  type ColumnDef,
  type KpiMetric
} from '@/components/ui/DataTable';
import {
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
  SkeletonCardGrid,
  StatusBadge
} from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';
import { SpecChart } from '@/components/charts/SpecChart';
import type { ChartSpec } from '@/components/charts/types';

type PeriodKey = '7d' | '30d' | 'q';

interface TrendPoint {
  label: string;
  value: number;
}

interface TopChannelRow {
  id: string;
  rank: number;
  channel: string;
  region: string;
  orders: number;
  amountWan: number;
  growth: string;
  status: string;
}

interface PeriodDataset {
  kpis: KpiMetric[];
  trend: TrendPoint[];
  bars: TrendPoint[];
  topRows: TopChannelRow[];
}

const DATASETS: Record<PeriodKey, PeriodDataset> = {
  '7d': {
    kpis: [
      { label: '营业收入万元', value: '128.4' },
      { label: '新增订单数', value: '1,842' },
      { label: '活跃门店数', value: '146' },
      { label: '履约达成率', value: '96.8%' }
    ],
    trend: [
      { label: '周一', value: 14 },
      { label: '周二', value: 18 },
      { label: '周三', value: 16 },
      { label: '周四', value: 22 },
      { label: '周五', value: 26 },
      { label: '周六', value: 19 },
      { label: '周日', value: 13 }
    ],
    bars: [
      { label: '华东', value: 42 },
      { label: '华南', value: 31 },
      { label: '华北', value: 24 },
      { label: '西南', value: 18 },
      { label: '华中', value: 13 }
    ],
    topRows: [
      { id: 'c1', rank: 1, channel: '上海静安旗舰店', region: '华东', orders: 412, amountWan: 32.6, growth: '+14.2%', status: '启用' },
      { id: 'c2', rank: 2, channel: '深圳南山中心店', region: '华南', orders: 368, amountWan: 27.4, growth: '+11.8%', status: '启用' },
      { id: 'c3', rank: 3, channel: '北京朝阳合生店', region: '华北', orders: 310, amountWan: 24.1, growth: '+8.5%', status: '启用' },
      { id: 'c4', rank: 4, channel: '成都春熙路店', region: '西南', orders: 275, amountWan: 19.8, growth: '+6.1%', status: '启用' },
      { id: 'c5', rank: 5, channel: '武汉江汉路店', region: '华中', orders: 234, amountWan: 16.5, growth: '+4.9%', status: '待审核' }
    ]
  },
  '30d': {
    kpis: [
      { label: '营业收入万元', value: '516.8' },
      { label: '新增订单数', value: '7,690' },
      { label: '活跃门店数', value: '152' },
      { label: '履约达成率', value: '95.4%' }
    ],
    trend: [
      { label: '第1周', value: 112 },
      { label: '第2周', value: 128 },
      { label: '第3周', value: 134 },
      { label: '第4周', value: 142 }
    ],
    bars: [
      { label: '华东', value: 168 },
      { label: '华南', value: 129 },
      { label: '华北', value: 94 },
      { label: '西南', value: 72 },
      { label: '华中', value: 53 }
    ],
    topRows: [
      { id: 'm1', rank: 1, channel: '上海静安旗舰店', region: '华东', orders: 1624, amountWan: 124.2, growth: '+18.4%', status: '启用' },
      { id: 'm2', rank: 2, channel: '杭州西湖银泰店', region: '华东', orders: 1412, amountWan: 108.6, growth: '+15.0%', status: '启用' },
      { id: 'm3', rank: 3, channel: '深圳南山中心店', region: '华南', orders: 1320, amountWan: 96.4, growth: '+12.1%', status: '启用' },
      { id: 'm4', rank: 4, channel: '北京朝阳合生店', region: '华北', orders: 1185, amountWan: 84.9, growth: '+9.3%', status: '启用' },
      { id: 'm5', rank: 5, channel: '成都春熙路店', region: '西南', orders: 990, amountWan: 71.2, growth: '+7.6%', status: '启用' }
    ]
  },
  q: {
    kpis: [
      { label: '营业收入万元', value: '1,482.0' },
      { label: '新增订单数', value: '22,415' },
      { label: '活跃门店数', value: '158' },
      { label: '履约达成率', value: '97.2%' }
    ],
    trend: [
      { label: '10月', value: 446 },
      { label: '11月', value: 498 },
      { label: '12月', value: 538 }
    ],
    bars: [
      { label: '华东', value: 486 },
      { label: '华南', value: 372 },
      { label: '华北', value: 274 },
      { label: '西南', value: 198 },
      { label: '华中', value: 152 }
    ],
    topRows: [
      { id: 'q1', rank: 1, channel: '上海静安旗舰店', region: '华东', orders: 4812, amountWan: 368.5, growth: '+22.6%', status: '启用' },
      { id: 'q2', rank: 2, channel: '杭州西湖银泰店', region: '华东', orders: 4230, amountWan: 312.8, growth: '+19.4%', status: '启用' },
      { id: 'q3', rank: 3, channel: '深圳南山中心店', region: '华南', orders: 3985, amountWan: 289.1, growth: '+16.2%', status: '启用' },
      { id: 'q4', rank: 4, channel: '广州天河城店', region: '华南', orders: 3560, amountWan: 254.0, growth: '+13.7%', status: '启用' },
      { id: 'q5', rank: 5, channel: '北京朝阳合生店', region: '华北', orders: 3290, amountWan: 229.6, growth: '+10.4%', status: '启用' }
    ]
  }
};

const PERIOD_OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: '7d', label: '近7日' },
  { key: '30d', label: '近30日' },
  { key: 'q', label: '本季度' }
];

export default function DashboardAnalyticsPage() {
  const [period, setPeriod] = useState<PeriodKey>('7d');
  const [refreshing, setRefreshing] = useState(false);

  const current = DATASETS[period];

  const handleRefreshDashboard = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setRefreshing(false);
    }, 350);
  };

  const trendSpec = useMemo<ChartSpec>(
    () => ({
      type: 'area',
      height: 240,
      unit: '万元',
      smooth: true,
      data: current.trend
    }),
    [current.trend]
  );

  const barSpec = useMemo<ChartSpec>(
    () => ({
      type: 'bar',
      height: 240,
      unit: '万元',
      showLabel: true,
      data: current.bars
    }),
    [current.bars]
  );

  const columns: ColumnDef<TopChannelRow>[] = [
    {
      key: 'rank',
      title: '排名',
      sortable: true,
      render: (row) => <span className="font-semibold text-[var(--text-primary)] tabular-nums">{row.rank}</span>
    },
    {
      key: 'channel',
      title: '门店名称',
      sortable: true,
      render: (row) => <span className="font-medium text-[var(--text-primary)]">{row.channel}</span>
    },
    {
      key: 'region',
      title: '所属大区',
      sortable: true,
      render: (row) => row.region
    },
    {
      key: 'orders',
      title: '订单数',
      sortable: true,
      render: (row) => <span className="tabular-nums">{row.orders}</span>
    },
    {
      key: 'amountWan',
      title: '收入万元',
      sortable: true,
      render: (row) => <span className="font-semibold tabular-nums">{row.amountWan}</span>
    },
    {
      key: 'growth',
      title: '环比变动',
      sortable: true,
      sortValue: (row) => Number(row.growth.replaceAll('%', '').replaceAll('+', '')),
      render: (row) => <span className="text-emerald-600 font-medium tabular-nums">{row.growth}</span>
    },
    {
      key: 'status',
      title: '运行进度',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />
    }
  ];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="数据概览"
        className="mb-0"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button loading={refreshing} onClick={handleRefreshDashboard}>
              {!refreshing && <RefreshCw className="h-3.5 w-3.5" />}
              刷新看板
            </Button>
            <SegmentedFilter<PeriodKey>
              ariaLabel="统计周期切换"
              value={period}
              onChange={(next) => setPeriod(next)}
              options={PERIOD_OPTIONS.map((opt) => ({
                value: opt.key,
                label: opt.label
              }))}
            />
          </div>
        }
      />

      {refreshing ? (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <LoadingSpinner size="sm" label="正在刷新看板" />
          </div>
          <SkeletonCardGrid count={4} />
        </div>
      ) : (
        <KpiRow items={current.kpis} className="mb-0" />
      )}

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] xl:grid-cols-12">
        <Card title="营收走势万元" className="xl:col-span-7">
          <SpecChart spec={trendSpec} />
        </Card>

        <Card title="大区贡献分布万元" className="xl:col-span-5">
          <SpecChart spec={barSpec} />
        </Card>
      </div>

      <div className="space-y-2">
        <div className="text-[14px] font-semibold text-[var(--text-primary)]">重点门店排行前五名</div>
        <DataTable columns={columns} data={current.topRows} />
      </div>
    </div>
  );
}
