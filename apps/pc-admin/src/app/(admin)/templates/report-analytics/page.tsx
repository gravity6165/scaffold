'use client';

import { useMemo, useState } from 'react';
import { Maximize2, Minimize2, PanelRightClose, PanelRightOpen } from 'lucide-react';
import {
  Button,
  Card,
  PageHeader,
  Select
} from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';
import { SpecChart } from '@/components/charts/SpecChart';
import type { ChartSpec } from '@/components/charts/types';

type SchemeKey = 'channel' | 'region';
type MetricKey = 'revenue' | 'profit';

interface AnalyticsRow {
  id: string;
  label: string;
  orders: number;
  revenue: number;
  profit: number;
  share: number;
}

const CHANNEL_DATA: AnalyticsRow[] = [
  { id: 'ch1', label: '直营门店', orders: 4820, revenue: 386.4, profit: 162.3, share: 42.1 },
  { id: 'ch2', label: '品牌商城', orders: 2940, revenue: 248.2, profit: 118.6, share: 27.0 },
  { id: 'ch3', label: '渠道分销', orders: 1850, revenue: 168.5, profit: 64.0, share: 18.4 },
  { id: 'ch4', label: '政企团购', orders: 920, revenue: 114.9, profit: 49.4, share: 12.5 }
];

const REGION_DATA: AnalyticsRow[] = [
  { id: 'rg1', label: '华东大区', orders: 3960, revenue: 342.8, profit: 148.2, share: 37.3 },
  { id: 'rg2', label: '华南大区', orders: 2840, revenue: 246.5, profit: 106.4, share: 26.8 },
  { id: 'rg3', label: '华北大区', orders: 1920, revenue: 174.2, profit: 72.1, share: 19.0 },
  { id: 'rg4', label: '西南大区', orders: 1160, revenue: 96.4, profit: 39.8, share: 10.5 },
  { id: 'rg5', label: '华中大区', orders: 650, revenue: 58.1, profit: 27.8, share: 6.4 }
];

export default function ReportAnalyticsPage() {
  const [scheme, setScheme] = useState<SchemeKey>('channel');
  const [metric, setMetric] = useState<MetricKey>('revenue');
  const [chartsVisible, setChartsVisible] = useState(true);
  const [chartsFullscreen, setChartsFullscreen] = useState(false);

  const rows = useMemo(() => (scheme === 'channel' ? CHANNEL_DATA : REGION_DATA), [scheme]);

  const totalOrders = useMemo(() => rows.reduce((s, r) => s + r.orders, 0), [rows]);
  const totalRevenue = useMemo(() => rows.reduce((s, r) => s + r.revenue, 0), [rows]);
  const totalProfit = useMemo(() => rows.reduce((s, r) => s + r.profit, 0), [rows]);

  const barSpec = useMemo<ChartSpec>(
    () => ({
      type: 'bar',
      height: chartsFullscreen ? 360 : 220,
      unit: '万元',
      showLabel: true,
      data: rows.map((r) => ({
        label: r.label,
        value: metric === 'revenue' ? r.revenue : r.profit
      }))
    }),
    [rows, metric, chartsFullscreen]
  );

  const donutSpec = useMemo<ChartSpec>(
    () => ({
      type: 'donut',
      height: chartsFullscreen ? 360 : 220,
      unit: '万元',
      data: rows.map((r) => ({
        label: r.label,
        value: metric === 'revenue' ? r.revenue : r.profit
      }))
    }),
    [rows, metric, chartsFullscreen]
  );

  const toggleChartsVisible = () => {
    setChartsVisible((prev) => {
      const next = !prev;
      if (!next) {
        setChartsFullscreen(false);
      }
      return next;
    });
  };

  const toggleFullscreen = () => {
    setChartsVisible(true);
    setChartsFullscreen((prev) => !prev);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="统计分析类报表页"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={toggleChartsVisible}>
              {chartsVisible ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
              {chartsVisible ? '收起图表' : '展开图表'}
            </Button>
            <Button variant={chartsFullscreen ? 'primary' : 'default'} onClick={toggleFullscreen}>
              {chartsFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {chartsFullscreen ? '退出全屏' : '全屏图表'}
            </Button>
          </div>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="w-[200px]">
            <Select
              aria-label="分析方案"
              value={scheme}
              onChange={(e) => setScheme(e.target.value as SchemeKey)}
            >
              <option value="channel">渠道经营贡献分析</option>
              <option value="region">大区业绩结构分析</option>
            </Select>
          </div>

          <SegmentedFilter<MetricKey>
            ariaLabel="图表指标切换"
            value={metric}
            onChange={(next) => setMetric(next)}
            options={[
              { value: 'revenue', label: '营业收入' },
              { value: 'profit', label: '毛利额' }
            ]}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] xl:grid-cols-12">
        {!chartsFullscreen && (
          <Card
            title="汇总分析明细"
            className={chartsVisible ? 'xl:col-span-6' : 'xl:col-span-12'}
          >
            <div className="overflow-x-auto rounded-[var(--control-radius)] border border-[var(--border-color)]">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                    <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-left font-medium">分析维度</th>
                    <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium">订单笔数</th>
                    <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium">营业收入万元</th>
                    <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium">毛利额万元</th>
                    <th className="border-b border-[var(--border-split)] px-3 py-2.5 text-right font-medium">营收占比</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]">
                      <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 font-medium text-[var(--text-primary)]">{row.label}</td>
                      <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{row.orders.toLocaleString()}</td>
                      <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{row.revenue.toFixed(1)}</td>
                      <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{row.profit.toFixed(1)}</td>
                      <td className="border-b border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums font-medium text-[var(--brand-primary)]">{row.share.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[var(--surface-subtle)] font-semibold text-[var(--text-primary)]">
                    <td className="border-r border-[var(--border-split)] px-3 py-2.5">合计</td>
                    <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totalOrders.toLocaleString()}</td>
                    <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totalRevenue.toFixed(1)}</td>
                    <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totalProfit.toFixed(1)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">100.0%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        )}

        {chartsVisible && (
          <div className={chartsFullscreen ? 'xl:col-span-12 grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-2' : 'xl:col-span-6 flex flex-col gap-[var(--layout-gap)]'}>
            <Card title={metric === 'revenue' ? '营收对比柱状图' : '毛利对比柱状图'}>
              <SpecChart spec={barSpec} />
            </Card>

            <Card title={metric === 'revenue' ? '营收占比环形图' : '毛利占比环形图'}>
              <SpecChart spec={donutSpec} />
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
