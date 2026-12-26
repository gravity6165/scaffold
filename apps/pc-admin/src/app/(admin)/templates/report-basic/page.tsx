'use client';

import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  Button,
  Card,
  PageHeader,
  Select
} from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';
import { useToast } from '@/components/ui/ToastProvider';

type SchemeKey = 'revenue' | 'margin';
type PeriodKey = 'month' | 'quarter' | 'year';

interface ReportRow {
  id: string;
  region: string;
  storeName: string;
  manager: string;
  orderCount: number;
  revenue: number;
  cost: number;
  grossProfit: number;
  target: number;
}

const REVENUE_ROWS: ReportRow[] = [
  { id: 'r1', region: '华东', storeName: '上海静安旗舰店', manager: '苏晴', orderCount: 1624, revenue: 124.2, cost: 68.4, grossProfit: 55.8, target: 115.0 },
  { id: 'r2', region: '华东', storeName: '杭州西湖银泰店', manager: '许嘉宁', orderCount: 1412, revenue: 108.6, cost: 60.1, grossProfit: 48.5, target: 102.0 },
  { id: 'r3', region: '华南', storeName: '深圳南山中心店', manager: '沈嘉言', orderCount: 1320, revenue: 96.4, cost: 54.0, grossProfit: 42.4, target: 95.0 },
  { id: 'r4', region: '华南', storeName: '广州天河城店', manager: '陆之遥', orderCount: 1190, revenue: 88.2, cost: 50.2, grossProfit: 38.0, target: 86.0 },
  { id: 'r5', region: '华北', storeName: '北京朝阳合生店', manager: '赵承泽', orderCount: 1185, revenue: 84.9, cost: 48.6, grossProfit: 36.3, target: 88.0 },
  { id: 'r6', region: '华北', storeName: '天津滨江道店', manager: '顾知夏', orderCount: 840, revenue: 58.6, cost: 34.1, grossProfit: 24.5, target: 62.0 },
  { id: 'r7', region: '西南', storeName: '成都春熙路店', manager: '程亦安', orderCount: 990, revenue: 71.2, cost: 41.2, grossProfit: 30.0, target: 68.0 },
  { id: 'r8', region: '华中', storeName: '武汉江汉路店', manager: '周景深', orderCount: 912, revenue: 64.5, cost: 38.0, grossProfit: 26.5, target: 65.0 }
];

const MARGIN_ROWS: ReportRow[] = [
  { id: 'm1', region: '华东', storeName: '上海静安旗舰店', manager: '苏晴', orderCount: 4812, revenue: 368.5, cost: 198.2, grossProfit: 170.3, target: 350.0 },
  { id: 'm2', region: '华东', storeName: '杭州西湖银泰店', manager: '许嘉宁', orderCount: 4230, revenue: 312.8, cost: 171.6, grossProfit: 141.2, target: 300.0 },
  { id: 'm3', region: '华南', storeName: '深圳南山中心店', manager: '沈嘉言', orderCount: 3985, revenue: 289.1, cost: 159.0, grossProfit: 130.1, target: 280.0 },
  { id: 'm4', region: '华南', storeName: '广州天河城店', manager: '陆之遥', orderCount: 3560, revenue: 254.0, cost: 142.4, grossProfit: 111.6, target: 250.0 },
  { id: 'm5', region: '华北', storeName: '北京朝阳合生店', manager: '赵承泽', orderCount: 3290, revenue: 229.6, cost: 130.8, grossProfit: 98.8, target: 235.0 },
  { id: 'm6', region: '西南', storeName: '成都春熙路店', manager: '程亦安', orderCount: 2810, revenue: 204.2, cost: 116.5, grossProfit: 87.7, target: 198.0 }
];

const PERIOD_MULTIPLIER: Record<PeriodKey, number> = {
  month: 1,
  quarter: 2.8,
  year: 11.2
};

export default function ReportBasicPage() {
  const toast = useToast();
  const [scheme, setScheme] = useState<SchemeKey>('revenue');
  const [region, setRegion] = useState<string>('all');
  const [period, setPeriod] = useState<PeriodKey>('month');

  const rows = useMemo(() => {
    const base = scheme === 'revenue' ? REVENUE_ROWS : MARGIN_ROWS;
    const factor = PERIOD_MULTIPLIER[period];
    return base
      .filter((item) => region === 'all' || item.region === region)
      .map((item) => {
        const orderCount = Math.round(item.orderCount * factor);
        const revenue = Number((item.revenue * factor).toFixed(1));
        const cost = Number((item.cost * factor).toFixed(1));
        const grossProfit = Number((revenue - cost).toFixed(1));
        const target = Number((item.target * factor).toFixed(1));
        const marginRate = revenue > 0 ? Number(((grossProfit / revenue) * 100).toFixed(1)) : 0;
        const achieveRate = target > 0 ? Number(((revenue / target) * 100).toFixed(1)) : 0;
        return {
          ...item,
          orderCount,
          revenue,
          cost,
          grossProfit,
          target,
          marginRate,
          achieveRate
        };
      });
  }, [scheme, region, period]);

  const totals = useMemo(() => {
    const orderCount = rows.reduce((sum, r) => sum + r.orderCount, 0);
    const revenue = rows.reduce((sum, r) => sum + r.revenue, 0);
    const cost = rows.reduce((sum, r) => sum + r.cost, 0);
    const grossProfit = rows.reduce((sum, r) => sum + r.grossProfit, 0);
    const target = rows.reduce((sum, r) => sum + r.target, 0);
    const marginRate = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    const achieveRate = target > 0 ? (revenue / target) * 100 : 0;
    return { orderCount, revenue, cost, grossProfit, target, marginRate, achieveRate };
  }, [rows]);

  const handleExport = () => {
    toast.success('基础明细报表已导出');
  };

  const handlePrint = () => {
    toast.success('已准备报表打印视图');
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="列表报表页"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handlePrint}>
              <Printer className="h-3.5 w-3.5" />
              打印报表
            </Button>
            <Button variant="primary" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              导出报表
            </Button>
          </div>
        }
      />

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-[200px]">
              <Select
                aria-label="查询方案"
                value={scheme}
                onChange={(e) => setScheme(e.target.value as SchemeKey)}
              >
                <option value="revenue">月度大区营收报表</option>
                <option value="margin">季度门店毛利报表</option>
              </Select>
            </div>

            <div className="w-[140px]">
              <Select
                aria-label="大区筛选"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
              >
                <option value="all">全部大区</option>
                <option value="华东">华东大区</option>
                <option value="华南">华南大区</option>
                <option value="华北">华北大区</option>
                <option value="西南">西南大区</option>
                <option value="华中">华中大区</option>
              </Select>
            </div>
          </div>

          <SegmentedFilter<PeriodKey>
            ariaLabel="统计周期"
            value={period}
            onChange={(next) => setPeriod(next)}
            options={[
              { value: 'month', label: '本月' },
              { value: 'quarter', label: '本季' },
              { value: 'year', label: '本年' }
            ]}
          />
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto rounded-[var(--control-radius)] border border-[var(--border-color)]">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-left font-medium whitespace-nowrap">所属大区</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-left font-medium whitespace-nowrap">门店名称</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-left font-medium whitespace-nowrap">负责人</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium whitespace-nowrap">订单笔数</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium whitespace-nowrap">营业收入万元</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium whitespace-nowrap">运营成本万元</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium whitespace-nowrap">毛利额万元</th>
                <th className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right font-medium whitespace-nowrap">毛利率</th>
                <th className="border-b border-[var(--border-split)] px-3 py-2.5 text-right font-medium whitespace-nowrap">目标达成率</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="bg-[var(--surface-card)] transition-colors hover:bg-[var(--surface-subtle)]"
                >
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-[var(--text-primary)] whitespace-nowrap">{row.region}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 font-medium text-[var(--text-primary)] whitespace-nowrap">{row.storeName}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-[var(--text-secondary)] whitespace-nowrap">{row.manager}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums text-[var(--text-primary)]">{row.orderCount.toLocaleString()}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums text-[var(--text-primary)]">{row.revenue.toFixed(1)}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums text-[var(--text-secondary)]">{row.cost.toFixed(1)}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums font-medium text-[var(--text-primary)]">{row.grossProfit.toFixed(1)}</td>
                  <td className="border-b border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums text-[var(--text-primary)]">{row.marginRate.toFixed(1)}%</td>
                  <td className="border-b border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums font-medium text-[var(--brand-primary)]">{row.achieveRate.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[var(--surface-subtle)] font-semibold text-[var(--text-primary)]">
                <td colSpan={3} className="border-r border-[var(--border-split)] px-3 py-2.5 text-left">合计</td>
                <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totals.orderCount.toLocaleString()}</td>
                <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totals.revenue.toFixed(1)}</td>
                <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totals.cost.toFixed(1)}</td>
                <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totals.grossProfit.toFixed(1)}</td>
                <td className="border-r border-[var(--border-split)] px-3 py-2.5 text-right tabular-nums">{totals.marginRate.toFixed(1)}%</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-[var(--brand-primary)]">{totals.achieveRate.toFixed(1)}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Card>
    </div>
  );
}
