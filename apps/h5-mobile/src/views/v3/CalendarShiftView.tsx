import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check, ChevronDown, Plus } from 'lucide-react';
import { useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

interface CalendarDay {
  id: string;
  dayNum: string;
  weekLabel: string;
  fullLabel: string;
  inMonth: boolean;
  dotTone?: 'brand' | 'success' | 'warning';
}

interface AgendaEvent {
  id: string;
  dayId: string;
  startTime: string;
  endTime: string;
  title: string;
  meta: string;
  tone: 'brand' | 'warning' | 'success';
  mine: boolean;
}

const WEEK_HEADERS = ['一', '二', '三', '四', '五', '六', '日'];

const WEEK_STRIP_DAYS: CalendarDay[] = [
  { id: 'd21', dayNum: '21', weekLabel: '星期一', fullLabel: '12月21日 星期一', inMonth: true },
  { id: 'd22', dayNum: '22', weekLabel: '星期二', fullLabel: '12月22日 星期二', inMonth: true },
  { id: 'd23', dayNum: '23', weekLabel: '星期三', fullLabel: '12月23日 星期三', inMonth: true },
  { id: 'd24', dayNum: '24', weekLabel: '星期四', fullLabel: '12月24日 星期四', inMonth: true, dotTone: 'brand' },
  { id: 'd25', dayNum: '25', weekLabel: '星期五', fullLabel: '12月25日 星期五', inMonth: true, dotTone: 'success' },
  { id: 'd26', dayNum: '26', weekLabel: '星期六', fullLabel: '12月26日 星期六', inMonth: true },
  { id: 'd27', dayNum: '27', weekLabel: '星期日', fullLabel: '12月27日 星期日', inMonth: true }
];

const MONTH_GRID_DAYS: CalendarDay[] = [
  { id: 'p30', dayNum: '30', weekLabel: '星期一', fullLabel: '11月30日 星期一', inMonth: false },
  ...Array.from({ length: 20 }, (_, i) => {
    const num = String(i + 1);
    const weekday = WEEK_HEADERS[(i + 1) % 7];
    return {
      id: `d${num}`,
      dayNum: num,
      weekLabel: `星期${weekday}`,
      fullLabel: `12月${num}日 星期${weekday}`,
      inMonth: true,
      dotTone: i === 7 || i === 14 ? ('brand' as const) : i === 17 ? ('success' as const) : undefined
    };
  }),
  ...WEEK_STRIP_DAYS,
  { id: 'd28', dayNum: '28', weekLabel: '星期一', fullLabel: '12月28日 星期一', inMonth: true },
  { id: 'd29', dayNum: '29', weekLabel: '星期二', fullLabel: '12月29日 星期二', inMonth: true },
  { id: 'd30', dayNum: '30', weekLabel: '星期三', fullLabel: '12月30日 星期三', inMonth: true },
  { id: 'd31', dayNum: '31', weekLabel: '星期四', fullLabel: '12月31日 星期四', inMonth: true },
  { id: 'n1', dayNum: '1', weekLabel: '星期五', fullLabel: '1月1日 星期五', inMonth: false },
  { id: 'n2', dayNum: '2', weekLabel: '星期六', fullLabel: '1月2日 星期六', inMonth: false },
  { id: 'n3', dayNum: '3', weekLabel: '星期日', fullLabel: '1月3日 星期日', inMonth: false }
];

const AGENDA_EVENTS: AgendaEvent[] = [
  {
    id: 'e1',
    dayId: 'd24',
    startTime: '09:00',
    endTime: '10:00',
    title: '华东区域服务组晨会',
    meta: '线上会议 陈明等 12 人',
    tone: 'brand',
    mine: true
  },
  {
    id: 'e2',
    dayId: 'd24',
    startTime: '10:30',
    endTime: '12:00',
    title: '二期协作平台立项评审',
    meta: '会议室 B-302 需准备方案文档',
    tone: 'warning',
    mine: true
  },
  {
    id: 'e3',
    dayId: 'd24',
    startTime: '14:00',
    endTime: '15:30',
    title: '季度资料库权限例行核查',
    meta: '值班排班 综合行政组',
    tone: 'success',
    mine: false
  },
  {
    id: 'e4',
    dayId: 'd24',
    startTime: '16:30',
    endTime: '17:00',
    title: '预算调整单复核同步',
    meta: '林嘉禾, 赵敏 30 分钟',
    tone: 'brand',
    mine: true
  },
  {
    id: 'e5',
    dayId: 'd21',
    startTime: '09:00',
    endTime: '11:00',
    title: '周度库存盘点复核',
    meta: '中心仓 程立群',
    tone: 'warning',
    mine: true
  },
  {
    id: 'e6',
    dayId: 'd22',
    startTime: '14:00',
    endTime: '16:00',
    title: '新员工规范培训',
    meta: '二号会议室 陆子昂',
    tone: 'brand',
    mine: false
  },
  {
    id: 'e7',
    dayId: 'd25',
    startTime: '08:30',
    endTime: '12:30',
    title: '早班值守交接巡检',
    meta: '静安门店 陈明',
    tone: 'success',
    mine: true
  }
];

function accentBarClass(tone: AgendaEvent['tone']): string {
  if (tone === 'warning') return 'border-l-[var(--h5-warning)]';
  if (tone === 'success') return 'border-l-[var(--h5-success)]';
  return 'border-l-[var(--brand-primary)]';
}

function dotClass(tone?: CalendarDay['dotTone']): string {
  if (tone === 'warning') return 'bg-[var(--h5-warning)]';
  if (tone === 'success') return 'bg-[var(--h5-success)]';
  return 'bg-[var(--brand-primary)]';
}

export interface CalendarShiftViewProps {
  onBack: () => void;
}

export function CalendarShiftView({ onBack: _onBack }: CalendarShiftViewProps) {
  const { showToast } = useMobileToast();
  const [selectedDayId, setSelectedDayId] = useState<string>('d24');
  const [expanded, setExpanded] = useState<boolean>(false);
  const [onlyMine, setOnlyMine] = useState<boolean>(false);

  const displayedDays = expanded ? MONTH_GRID_DAYS : WEEK_STRIP_DAYS;

  const selectedDay = useMemo(
    () =>
      MONTH_GRID_DAYS.find((day) => day.id === selectedDayId) ??
      WEEK_STRIP_DAYS[3],
    [selectedDayId]
  );

  const visibleEvents = useMemo(
    () =>
      AGENDA_EVENTS.filter(
        (event) => event.dayId === selectedDayId && (!onlyMine || event.mine)
      ),
    [selectedDayId, onlyMine]
  );

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <header className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="flex h-11 items-center justify-between px-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-mobile-interactive="true"
            onClick={() => setExpanded((prev) => !prev)}
            className="h-8 gap-0.5 px-0 text-base font-semibold tabular-nums text-[var(--m-text-primary)] hover:bg-transparent"
          >
            <span>2026年12月</span>
            <ChevronDown
              className={cn(
                'h-[18px] w-[18px] text-[var(--m-text-secondary)] transition-transform',
                expanded && 'rotate-180'
              )}
            />
          </Button>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="回到今天"
              data-mobile-interactive="true"
              onClick={() => setSelectedDayId('d24')}
              className="h-7 w-7 rounded-lg bg-[var(--brand-primary-soft)] p-0 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
            >
              今
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="新建日程"
              data-mobile-interactive="true"
              onClick={() => showToast('已打开新建日程', 'info')}
              className="h-8 w-8 rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="border-t border-[var(--m-divider)] px-3 pt-2 pb-1.5">
          <div className="mb-1.5 grid grid-cols-7 text-center">
            {WEEK_HEADERS.map((weekday) => (
              <span key={weekday} className="text-11 text-[var(--m-text-secondary)]">
                {weekday}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 items-center text-center tabular-nums">
            {displayedDays.map((day) => {
              const isSelected = day.id === selectedDayId;
              return (
                <Button
                  key={day.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDayId(day.id)}
                  className="mx-auto flex h-auto flex-col items-center gap-0.5 rounded-full p-1 hover:bg-transparent"
                >
                  <span
                    className={cn(
                      'flex h-[30px] w-[30px] items-center justify-center rounded-full text-[13px]',
                      isSelected
                        ? 'bg-[var(--brand-primary)] font-semibold text-white'
                        : day.inMonth
                          ? 'text-[var(--m-text-primary)]'
                          : 'text-[var(--m-text-tertiary)] opacity-55'
                    )}
                  >
                    {day.dayNum}
                  </span>
                  <span
                    className={cn(
                      'h-1 w-1 rounded-full',
                      day.dotTone
                        ? isSelected
                          ? 'bg-[var(--brand-primary)]'
                          : dotClass(day.dotTone)
                        : 'bg-transparent'
                    )}
                  />
                </Button>
              );
            })}
          </div>

          <div className="flex justify-center pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={expanded ? '收起月历' : '展开月历'}
              data-mobile-interactive="true"
              onClick={() => setExpanded((prev) => !prev)}
              className="h-3 w-12 rounded-full p-0 hover:bg-transparent"
            >
              <span className="h-[3px] w-8 rounded-full bg-[var(--m-border-strong)]" />
            </Button>
          </div>
        </div>
      </header>

      <main className="scrollbar-none flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-2.5">
        <div className="flex shrink-0 items-center justify-between py-0.5">
          <span className="flex items-center gap-2 text-xs font-semibold tabular-nums text-[var(--m-text-secondary)]">
            <span>{selectedDay.fullLabel}</span>
            <span>共 {visibleEvents.length} 项安排</span>
          </span>
          <Button
            type="button"
            variant="ghost"
            role="checkbox"
            aria-checked={onlyMine}
            data-mobile-interactive="true"
            onClick={() => setOnlyMine((prev) => !prev)}
            className="inline-flex h-auto items-center gap-1 px-0 py-0.5 text-xs font-normal text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
          >
            <span
              className={cn(
                'flex h-3.5 w-3.5 items-center justify-center rounded border',
                onlyMine
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                  : 'border-[var(--m-border-strong)] bg-[var(--m-surface)]'
              )}
            >
              {onlyMine ? <Check className="h-2.5 w-2.5" /> : null}
            </span>
            <span>仅看我的</span>
          </Button>
        </div>

        {visibleEvents.length === 0 ? (
          <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] px-4 py-10 text-center text-[13px] text-[var(--m-text-tertiary)]">
            当日暂无日程安排
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 pb-4">
            {visibleEvents.map((event) => (
              <div key={event.id} className="flex items-stretch gap-2.5">
                <div className="flex w-[46px] shrink-0 flex-col pt-2 text-right tabular-nums">
                  <span className="text-xs font-medium text-[var(--m-text-primary)]">
                    {event.startTime}
                  </span>
                  <span className="text-11 text-[var(--m-text-secondary)]">
                    {event.endTime}
                  </span>
                </div>
                <article
                  className={cn(
                    'flex min-w-0 flex-1 flex-col gap-1 rounded-lg border border-l-[3px] border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5',
                    accentBarClass(event.tone)
                  )}
                >
                  <h2 className="truncate text-sm font-semibold text-[var(--m-text-primary)]">
                    {event.title}
                  </h2>
                  <p className="truncate text-xs tabular-nums text-[var(--m-text-secondary)]">
                    {event.meta}
                  </p>
                </article>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
