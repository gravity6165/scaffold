import React, { useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

type PeriodKey = '2026-Q4' | '2026-Q3' | '2026-Q2';
type SortMode = 'default' | 'desc' | 'asc';

interface MetricRow {
  id: string;
  unit: string;
  rate: number;
  budget: number;
  delta: number;
  orders: number;
}

const PERIOD_OPTIONS: PeriodKey[] = ['2026-Q4', '2026-Q3', '2026-Q2'];

const DATA_BY_PERIOD: Record<PeriodKey, MetricRow[]> = {
  '2026-Q4': [
    { id: 'r1', unit: '华东服务组', rate: 98.4, budget: 428500, delta: 2.4, orders: 642 },
    { id: 'r2', unit: '华南服务组', rate: 95.2, budget: 312000, delta: 1.1, orders: 498 },
    { id: 'r3', unit: '华北服务组', rate: 93.8, budget: 289400, delta: -0.6, orders: 451 },
    { id: 'r4', unit: '西南服务组', rate: 91.6, budget: 196800, delta: 0.8, orders: 326 },
    { id: 'r5', unit: '华中服务组', rate: 90.1, budget: 184200, delta: -1.2, orders: 312 },
    { id: 'r6', unit: '西北服务组', rate: 88.7, budget: 142600, delta: 0.3, orders: 245 },
    { id: 'r7', unit: '东北服务组', rate: 87.3, budget: 118900, delta: -0.4, orders: 198 },
    { id: 'r8', unit: '总部协同组', rate: 99.1, budget: 245000, delta: 1.8, orders: 384 }
  ],
  '2026-Q3': [
    { id: 'r1', unit: '华东服务组', rate: 96.0, budget: 405200, delta: 1.9, orders: 610 },
    { id: 'r2', unit: '华南服务组', rate: 94.1, budget: 298500, delta: 0.7, orders: 472 },
    { id: 'r3', unit: '华北服务组', rate: 94.4, budget: 294100, delta: 0.4, orders: 463 },
    { id: 'r4', unit: '西南服务组', rate: 90.8, budget: 189400, delta: -0.3, orders: 314 },
    { id: 'r5', unit: '华中服务组', rate: 91.3, budget: 191600, delta: 0.9, orders: 329 },
    { id: 'r6', unit: '西北服务组', rate: 88.4, budget: 138900, delta: -0.2, orders: 237 },
    { id: 'r7', unit: '东北服务组', rate: 87.7, budget: 121400, delta: 0.5, orders: 204 },
    { id: 'r8', unit: '总部协同组', rate: 97.3, budget: 232000, delta: 1.2, orders: 360 }
  ],
  '2026-Q2': [
    { id: 'r1', unit: '华东服务组', rate: 94.1, budget: 388000, delta: 1.4, orders: 582 },
    { id: 'r2', unit: '华南服务组', rate: 93.4, budget: 284000, delta: 0.5, orders: 448 },
    { id: 'r3', unit: '华北服务组', rate: 94.0, budget: 281600, delta: 0.2, orders: 440 },
    { id: 'r4', unit: '西南服务组', rate: 91.1, budget: 182000, delta: 0.6, orders: 298 },
    { id: 'r5', unit: '华中服务组', rate: 90.4, budget: 179500, delta: -0.5, orders: 304 },
    { id: 'r6', unit: '西北服务组', rate: 88.6, budget: 132400, delta: 0.1, orders: 226 },
    { id: 'r7', unit: '东北服务组', rate: 87.2, budget: 116800, delta: -0.7, orders: 190 },
    { id: 'r8', unit: '总部协同组', rate: 96.1, budget: 224500, delta: 1.0, orders: 342 }
  ]
};

export interface FrozenTableViewProps {
  onBack: () => void;
}

export function FrozenTableView({ onBack }: FrozenTableViewProps) {
  const { showToast } = useMobileToast();
  const [period, setPeriod] = useState<PeriodKey>('2026-Q4');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const mainScrollRef = useRef<HTMLDivElement | null>(null);
  const footerScrollRef = useRef<HTMLDivElement | null>(null);
  const syncingRef = useRef<'main' | 'footer' | null>(null);

  const rows = useMemo(() => {
    const base = [...DATA_BY_PERIOD[period]];
    if (sortMode === 'default') {
      return base;
    }
    base.sort((a, b) => (sortMode === 'desc' ? b.rate - a.rate : a.rate - b.rate));
    return base;
  }, [period, sortMode]);

  const totals = useMemo(() => {
    const avgRate = rows.reduce((sum, r) => sum + r.rate, 0) / rows.length;
    const budget = rows.reduce((sum, r) => sum + r.budget, 0);
    const avgDelta = rows.reduce((sum, r) => sum + r.delta, 0) / rows.length;
    const orders = rows.reduce((sum, r) => sum + r.orders, 0);
    return { avgRate, budget, avgDelta, orders };
  }, [rows]);

  const cyclePeriod = () => {
    const nextIdx = (PERIOD_OPTIONS.indexOf(period) + 1) % PERIOD_OPTIONS.length;
    setPeriod(PERIOD_OPTIONS[nextIdx]);
  };

  const toggleSort = () => {
    setSortMode((prev) => (prev === 'desc' ? 'asc' : 'desc'));
  };

  const handleMainScroll = () => {
    if (syncingRef.current === 'footer') {
      syncingRef.current = null;
      return;
    }
    if (mainScrollRef.current && footerScrollRef.current) {
      syncingRef.current = 'main';
      footerScrollRef.current.scrollLeft = mainScrollRef.current.scrollLeft;
    }
  };

  const handleFooterScroll = () => {
    if (syncingRef.current === 'main') {
      syncingRef.current = null;
      return;
    }
    if (mainScrollRef.current && footerScrollRef.current) {
      syncingRef.current = 'footer';
      mainScrollRef.current.scrollLeft = footerScrollRef.current.scrollLeft;
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title="运营指标明细表"
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-mobile-interactive="true"
            aria-label="筛选条件"
            onClick={() =>
              showToast(
                sortMode === 'asc' ? '当前排序 达成率升序' : '当前排序 达成率降序',
                'info'
              )
            }
            className="h-8 w-8 rounded-md p-0 text-[var(--m-text-secondary)]"
          >
            <Filter className="h-4 w-4" />
          </Button>
        }
      />

      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-mobile-interactive="true"
          onClick={cyclePeriod}
          className="h-[26px] gap-1 rounded-full border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5 text-xs font-medium tabular-nums text-[var(--m-text-primary)]"
        >
          <span>{period}</span>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--m-text-secondary)]" />
        </Button>
        <span className="text-11 text-[var(--m-text-secondary)]">左右滑动查看更多列 ›</span>
      </div>

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--m-surface)]">
        <div
          ref={mainScrollRef}
          data-testid="frozen-table-body-scroll"
          onScroll={handleMainScroll}
          className="scrollbar-none min-h-0 flex-1 overflow-auto"
        >
          <table className="w-max min-w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-[var(--m-surface-inset)]">
              <tr className="h-[38px] border-b border-[var(--m-border-subtle)]">
                <th className="sticky left-0 z-20 w-[98px] min-w-[98px] border-r border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5 font-semibold text-[var(--m-text-secondary)]">
                  区域单元
                </th>
                <th className="w-[82px] min-w-[82px] px-2 text-right font-semibold text-[var(--brand-primary)]">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-mobile-interactive="true"
                    onClick={toggleSort}
                    className="ml-auto h-7 gap-0.5 px-0 text-xs font-semibold text-[var(--brand-primary)] hover:bg-transparent"
                  >
                    <span>达成率</span>
                    {sortMode === 'asc' ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )}
                  </Button>
                </th>
                <th className="w-[98px] min-w-[98px] px-2 text-right font-semibold text-[var(--m-text-secondary)]">
                  预算执行
                </th>
                <th className="w-[78px] min-w-[78px] px-2.5 text-right font-semibold text-[var(--m-text-secondary)]">
                  环比变化
                </th>
                <th className="w-[76px] min-w-[76px] px-2.5 text-right font-semibold text-[var(--m-text-secondary)]">
                  服务单量
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="h-11 border-b border-[var(--m-divider)]">
                  <td className="sticky left-0 z-10 w-[98px] min-w-[98px] truncate border-r border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-2.5 text-[13px] font-medium text-[var(--m-text-primary)]">
                    {row.unit}
                  </td>
                  <td className="w-[82px] min-w-[82px] px-2 text-right text-[13px] font-medium tabular-nums text-[var(--m-text-primary)]">
                    {row.rate.toFixed(1)}%
                  </td>
                  <td className="w-[98px] min-w-[98px] px-2 text-right text-[13px] tabular-nums text-[var(--m-text-primary)]">
                    ¥{row.budget.toLocaleString('zh-CN')}
                  </td>
                  <td
                    className={cn(
                      'w-[78px] min-w-[78px] px-2.5 text-right text-[13px] font-medium tabular-nums',
                      row.delta >= 0 ? 'text-emerald-600' : 'text-red-600'
                    )}
                  >
                    {row.delta >= 0 ? `+${row.delta.toFixed(1)}%` : `${row.delta.toFixed(1)}%`}
                  </td>
                  <td className="w-[76px] min-w-[76px] px-2.5 text-right text-[13px] tabular-nums text-[var(--m-text-secondary)]">
                    {row.orders}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
        <div
          ref={footerScrollRef}
          data-testid="frozen-table-footer-scroll"
          onScroll={handleFooterScroll}
          className="scrollbar-none overflow-x-auto"
        >
          <table className="w-max min-w-full border-collapse text-left text-[13px] font-semibold">
            <tbody>
              <tr className="h-12">
                <td className="sticky left-0 z-10 w-[98px] min-w-[98px] border-r border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-2.5 text-[var(--m-text-primary)]">
                  合计 / 均值
                </td>
                <td className="w-[82px] min-w-[82px] px-2 text-right tabular-nums text-[var(--m-text-primary)]">
                  {totals.avgRate.toFixed(1)}%
                </td>
                <td className="w-[98px] min-w-[98px] px-2 text-right tabular-nums text-[var(--m-text-primary)]">
                  ¥{totals.budget.toLocaleString('zh-CN')}
                </td>
                <td
                  className={cn(
                    'w-[78px] min-w-[78px] px-2.5 text-right tabular-nums',
                    totals.avgDelta >= 0 ? 'text-emerald-600' : 'text-red-600'
                  )}
                >
                  {totals.avgDelta >= 0
                    ? `+${totals.avgDelta.toFixed(1)}%`
                    : `${totals.avgDelta.toFixed(1)}%`}
                </td>
                <td className="w-[76px] min-w-[76px] px-2.5 text-right tabular-nums text-[var(--m-text-primary)]">
                  {totals.orders}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </footer>
    </div>
  );
}
