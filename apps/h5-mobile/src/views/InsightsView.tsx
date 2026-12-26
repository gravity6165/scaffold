import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useMobileToast } from '../components/mobile';

type PeriodKey = 'today' | 'week' | 'month' | 'quarter';

export interface InsightAnomaly {
  id: string;
  title: string;
  impact: string;
  explanation: string;
  evidence: string[];
}

interface InsightsViewProps {
  onOpenAnomaly: (item: InsightAnomaly) => void;
  onOpenInbox?: (openAlerts?: boolean) => void;
  onOpenLedgerList?: () => void;
}

const ORG_OPTIONS = ['华东区域服务组', '运营协同中心', '综合行政组'];

const PERIOD_OPTIONS: Array<{ value: PeriodKey; label: string }> = [
  { value: 'today', label: '今日' },
  { value: 'week', label: '近 7 天' },
  { value: 'month', label: '近 30 天' },
  { value: 'quarter', label: '本季度' }
];

const METRICS_BY_PERIOD: Record<PeriodKey, Array<{ label: string; value: string; delta: string; positive: boolean }>> = {
  today: [
    { label: '处理工单总量', value: '186', delta: '+8.2% 环比', positive: true },
    { label: '按期完成率', value: '97.4%', delta: '+1.3% 环比', positive: true },
    { label: '平均响应时长', value: '16.2m', delta: '-2.8m 较昨日', positive: true },
    { label: '待复核事项', value: '5', delta: '+1 较昨日', positive: false }
  ],
  week: [
    { label: '处理工单总量', value: '1,284', delta: '+12.4% 环比', positive: true },
    { label: '按期完成率', value: '96.8%', delta: '+2.1% 环比', positive: true },
    { label: '平均响应时长', value: '18.5m', delta: '-4.2m 较上周', positive: true },
    { label: '待复核事项', value: '23', delta: '+3 较昨日', positive: false }
  ],
  month: [
    { label: '处理工单总量', value: '5,420', delta: '+14.8% 环比', positive: true },
    { label: '按期完成率', value: '95.6%', delta: '+1.8% 环比', positive: true },
    { label: '平均响应时长', value: '19.1m', delta: '-3.1m 较上月', positive: true },
    { label: '待复核事项', value: '41', delta: '-6 较上月', positive: true }
  ],
  quarter: [
    { label: '处理工单总量', value: '16,280', delta: '+18.5% 同比', positive: true },
    { label: '按期完成率', value: '96.1%', delta: '+2.4% 同比', positive: true },
    { label: '平均响应时长', value: '18.9m', delta: '-5.6m 同比', positive: true },
    { label: '待复核事项', value: '19', delta: '-9 较上季', positive: true }
  ]
};

const TREND_SERIES: Record<PeriodKey, { done: string; created: string; tipLabel: string; tipX: number; tipY: number }> = {
  today: {
    done: '36,70 84,62 132,68 180,52 228,55 276,38 324,44',
    created: '36,78 84,72 132,76 180,64 228,68 276,56 324,60',
    tipLabel: '12月24日 36',
    tipX: 276,
    tipY: 38
  },
  week: {
    done: '36,64 84,54 132,60 180,44 228,48 276,29 324,36',
    created: '36,72 84,65 132,76 180,58 228,62 276,48 324,52',
    tipLabel: '12月23日 248',
    tipX: 276,
    tipY: 29
  },
  month: {
    done: '36,68 84,58 132,52 180,46 228,40 276,32 324,28',
    created: '36,76 84,70 132,64 180,60 228,56 276,50 324,46',
    tipLabel: '第4周 1,420',
    tipX: 276,
    tipY: 32
  },
  quarter: {
    done: '36,72 84,60 132,56 180,48 228,38 276,34 324,26',
    created: '36,80 84,68 132,66 180,58 228,52 276,48 324,44',
    tipLabel: '12月 5,420',
    tipX: 276,
    tipY: 34
  }
};

const RANKED_TEAMS = [
  { rank: '1', name: '运营协同中心', detail: '386 单 98.2%', pct: 92 },
  { rank: '2', name: '华东区域服务组', detail: '312 单 96.5%', pct: 78 },
  { rank: '3', name: '综合行政组', detail: '248 单 94.1%', pct: 62 },
  { rank: '4', name: '技术支持组', detail: '194 单 91.8%', pct: 48 }
];

const ANOMALIES: InsightAnomaly[] = [
  {
    id: 'ano-01',
    title: '华东门店耗材单日领用突增',
    impact: '预计增加成本 4,200 元',
    explanation: '周末活动客流高于排班预估百分之三十四，同时新入职员工领用未按双人标准配比，建议复核领用台账。',
    evidence: ['近三日领用单总量较上周同期上涨 34%', '静安旗舰店占本次增长的 61%']
  },
  {
    id: 'ano-02',
    title: '二号店午间等候时长偏长',
    impact: '客户满意度小幅下降',
    explanation: '十二点至一点半时段集中到店占比上升，前台核销窗口仅开启一条通道，建议高峰期增开移动核销入口。',
    evidence: ['午间高峰排队均值达到 11 分钟', '移动扫码核销占比当前仅 28%']
  }
];

export function InsightsView({ onOpenAnomaly, onOpenLedgerList }: InsightsViewProps) {
  const { showToast } = useMobileToast();
  const [period, setPeriod] = useState<PeriodKey>('week');
  const [orgIdx, setOrgIdx] = useState(0);

  const metrics = METRICS_BY_PERIOD[period];
  const trend = TREND_SERIES[period];
  const selectedOrg = ORG_OPTIONS[orgIdx];

  return (
    <div data-screen-archetype="analytics" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <header className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="flex h-11 items-center justify-between gap-2 px-3">
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="shrink-0 text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
              数据洞察
            </h1>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOrgIdx((prev) => (prev + 1) % ORG_OPTIONS.length)}
              className="inline-flex h-6 min-w-0 items-center gap-0.5 rounded-full border border-[var(--m-border)] bg-[var(--m-inset)] px-2 text-[11px] font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
            >
              <span className="truncate">{selectedOrg}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </Button>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="筛选"
              onClick={() => showToast('已打开指标筛选面板', 'info')}
              className="h-8 w-8 rounded-lg text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
            >
              <Filter className="h-4 w-4" />
            </Button>
            <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--brand-primary-soft)] text-[12px] font-semibold text-[var(--brand-primary)]">
              陈
            </div>
          </div>
        </div>
      </header>

      <main className="scrollbar-none flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
        <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-1.5">
          <div className="grid grid-cols-4 gap-1 rounded-md bg-[var(--m-inset)] p-0.5">
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt.value;
              return (
                <Button
                  key={opt.value}
                  type="button"
                  variant="ghost"
                  onClick={() => setPeriod(opt.value)}
                  className={cn(
                    'h-[30px] rounded px-0 text-[12px] tabular-nums hover:bg-transparent',
                    active
                      ? 'border border-[var(--m-border)] bg-[var(--m-surface)] font-semibold text-[var(--brand-primary)]'
                      : 'border border-transparent font-normal text-[var(--m-text-secondary)]'
                  )}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </div>

        <section className="grid grid-cols-2 gap-2.5">
          {metrics.map((m) => (
            <article
              key={m.label}
              className="flex flex-col gap-1 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
            >
              <span className="text-[12px] leading-4 text-[var(--m-text-secondary)]">{m.label}</span>
              <span className="text-[22px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
                {m.value}
              </span>
              <span
                className={cn(
                  'text-[11px] font-medium tabular-nums',
                  m.positive ? 'text-[var(--h5-success)]' : 'text-[var(--h5-danger)]'
                )}
              >
                {m.delta}
              </span>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-2.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] px-3.5 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold leading-[22px] text-[var(--m-text-primary)]">
              处理趋势
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-[var(--m-text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--brand-primary)]" />
                已完成
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[var(--m-text-tertiary)]" />
                新增
              </span>
            </div>
          </div>
          <svg viewBox="0 0 336 130" className="h-[130px] w-full" role="img" aria-label="处理趋势折线图">
            <text x="0" y="18" fontSize="10" fill="var(--m-text-secondary)">300</text>
            <line x1="28" y1="14" x2="330" y2="14" stroke="var(--m-border)" strokeWidth="1" strokeDasharray="3 3" />
            <text x="0" y="48" fontSize="10" fill="var(--m-text-secondary)">200</text>
            <line x1="28" y1="44" x2="330" y2="44" stroke="var(--m-border)" strokeWidth="1" strokeDasharray="3 3" />
            <text x="0" y="78" fontSize="10" fill="var(--m-text-secondary)">100</text>
            <line x1="28" y1="74" x2="330" y2="74" stroke="var(--m-border)" strokeWidth="1" strokeDasharray="3 3" />
            <text x="12" y="108" fontSize="10" fill="var(--m-text-secondary)">0</text>
            <line x1="28" y1="104" x2="330" y2="104" stroke="var(--m-border)" strokeWidth="1" />
            <polyline fill="none" stroke="var(--m-text-tertiary)" strokeWidth="1.5" points={trend.created} />
            <polyline fill="none" stroke="var(--brand-primary)" strokeWidth="2" points={trend.done} />
            <line x1={trend.tipX} y1="14" x2={trend.tipX} y2="104" stroke="var(--brand-primary)" strokeWidth="1" strokeDasharray="2 2" />
            <circle cx={trend.tipX} cy={trend.tipY} r="3.5" fill="var(--brand-primary)" stroke="var(--m-surface)" strokeWidth="1.5" />
            <rect x="220" y="4" width="90" height="18" rx="4" fill="var(--m-text-primary)" />
            <text x="265" y="16" fontSize="10" fill="var(--m-surface)" textAnchor="middle">{trend.tipLabel}</text>
            <text x="36" y="122" fontSize="10" fill="var(--m-text-secondary)" textAnchor="middle">12/18</text>
            <text x="132" y="122" fontSize="10" fill="var(--m-text-secondary)" textAnchor="middle">12/20</text>
            <text x="228" y="122" fontSize="10" fill="var(--m-text-secondary)" textAnchor="middle">12/22</text>
            <text x="324" y="122" fontSize="10" fill="var(--m-text-secondary)" textAnchor="middle">12/24</text>
          </svg>
        </section>

        <section className="flex flex-col gap-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] px-3.5 py-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold leading-[22px] text-[var(--m-text-primary)]">
              分组执行排行
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenLedgerList?.()}
              className="h-6 px-1 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-transparent"
            >
              查看明细 ›
            </Button>
          </div>
          <div className="flex flex-col gap-2.5">
            {RANKED_TEAMS.map((team) => (
              <div key={team.name} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[12px] leading-4">
                  <span className="font-medium tabular-nums text-[var(--m-text-primary)]">
                    {team.rank} {team.name}
                  </span>
                  <span className="tabular-nums text-[var(--m-text-secondary)]">{team.detail}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--m-inset)]">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${team.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2 pb-4">
          <h3 className="px-0.5 text-[13px] font-semibold text-[var(--m-text-primary)]">异常归因</h3>
          {ANOMALIES.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="ghost"
              onClick={() => onOpenAnomaly(item)}
              className="flex h-auto w-full items-center justify-between gap-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3 text-left font-normal hover:bg-[var(--m-inset)]"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-semibold text-[var(--m-text-primary)]">
                  {item.title}
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--h5-warning)]">
                  {item.impact}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
            </Button>
          ))}
        </section>
      </main>
    </div>
  );
}
