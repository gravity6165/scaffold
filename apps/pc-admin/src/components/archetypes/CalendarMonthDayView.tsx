'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import type { CalendarEventItem, CalendarMonthDayViewProps } from './types';

const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseSlotHour(slot: string): number {
  const match = slot.match(/(\d{1,2})/);
  if (!match) {
    return 9;
  }
  const hour = Number(match[1]);
  return Number.isFinite(hour) ? hour : 9;
}

function formatSlotLabel(slot: string): string {
  const digits = slot.match(/(\d{1,2})\D+(\d{2})/);
  if (digits) {
    const h = pad2(Number(digits[1]));
    const m = digits[2];
    return m === '00' ? `${h}时` : `${h}时${m}分`;
  }
  return slot.replaceAll(':', '时');
}

function getMondayWeekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

function buildMonthCells(year: number, month: number): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = getMondayWeekdayIndex(firstOfMonth);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const cells: Date[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    cells.push(new Date(year, month, i - startOffset + 1));
  }
  return cells;
}

function buildWeekDays(anchor: Date): Date[] {
  const startOffset = getMondayWeekdayIndex(anchor);
  const monday = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    anchor.getDate() - startOffset
  );
  const days: Date[] = [];
  for (let i = 0; i < 7; i += 1) {
    days.push(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  }
  return days;
}

const VIEW_OPTIONS = [
  { value: 'month', label: '月视图' },
  { value: 'week', label: '周视图' },
  { value: 'day', label: '日视图' }
] as const;

export function CalendarMonthDayView({
  meta,
  events,
  initialDate,
  className = ''
}: CalendarMonthDayViewProps) {
  const baseDate = useMemo(
    () => (initialDate ? new Date(initialDate) : new Date()),
    [initialDate]
  );
  const [mode, setMode] = useState<'month' | 'week' | 'day'>('month');
  const [viewYear, setViewYear] = useState(baseDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(baseDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(baseDate);

  const todayKey = formatDateKey(new Date());
  const selectedKey = formatDateKey(selectedDate);
  const monthCells = useMemo(
    () => buildMonthCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );
  const weekDays = useMemo(() => buildWeekDays(selectedDate), [selectedDate]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of events) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [events]);

  const handlePrev = () => {
    if (mode === 'month') {
      const next = new Date(viewYear, viewMonth - 1, 1);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    } else if (mode === 'week') {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() - 7);
      setSelectedDate(next);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    } else {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() - 1);
      setSelectedDate(next);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    }
  };

  const handleNext = () => {
    if (mode === 'month') {
      const next = new Date(viewYear, viewMonth + 1, 1);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    } else if (mode === 'week') {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + 7);
      setSelectedDate(next);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    } else {
      const next = new Date(selectedDate);
      next.setDate(next.getDate() + 1);
      setSelectedDate(next);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    }
  };

  const handleToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(now);
  };

  const selectedDayEvents = eventsByDate.get(selectedKey) || [];
  const weekStart = weekDays[0];
  const weekEnd = weekDays[6];
  const headerLabel =
    mode === 'month'
      ? `${viewYear}年${viewMonth + 1}月`
      : mode === 'week'
        ? `${weekStart.getMonth() + 1}月${weekStart.getDate()}日至${weekEnd.getMonth() + 1}月${weekEnd.getDate()}日`
        : `${selectedDate.getFullYear()}年${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日 ${WEEKDAYS[getMondayWeekdayIndex(selectedDate)]}`;

  return (
    <div
      data-archetype="calendar-month-day"
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-split)] px-6 py-4">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={handlePrev}
            aria-label={mode === 'week' ? '上一周' : '上一周期'}
          >
            <ChevronLeft className="h-4 w-4" />
            {mode === 'week' && <span>上一周</span>}
          </Button>
          <span className="min-w-[148px] text-center text-[16px] leading-[24px] font-semibold text-[var(--text-primary)] tabular-nums">
            {headerLabel}
          </span>
          <Button
            size="sm"
            onClick={handleNext}
            aria-label={mode === 'week' ? '下一周' : '下一周期'}
          >
            {mode === 'week' && <span>下一周</span>}
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={handleToday}>
            今天
          </Button>
        </div>

        <div
          role="group"
          aria-label="视图切换"
          className="inline-flex rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-0.5"
        >
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              data-slot="calendar-view-btn"
              data-view={opt.value}
              aria-pressed={mode === opt.value}
              onClick={() => setMode(opt.value)}
              className={`rounded-[4px] px-3 py-1 text-[14px] leading-[22px] font-medium transition-colors ${
                mode === opt.value
                  ? 'bg-[var(--surface-card)] text-[var(--brand-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {mode === 'month' ? (
        <div data-slot="calendar-mode-month" className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-7 border-b border-[var(--border-split)] bg-[var(--surface-subtle)]">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-3 py-2 text-center text-[12px] font-medium text-[var(--text-secondary)]"
                >
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthCells.map((cellDate, idx) => {
                const key = formatDateKey(cellDate);
                const isCurrentMonth = cellDate.getMonth() === viewMonth;
                const isToday = key === todayKey;
                const isSelected = key === selectedKey;
                const cellEvents = eventsByDate.get(key) || [];
                const colEnd = (idx + 1) % 7 === 0;

                return (
                  <div
                    key={key}
                    onClick={() => {
                      setSelectedDate(cellDate);
                      setMode('day');
                    }}
                    className={`min-h-[108px] cursor-pointer border-b border-[var(--border-split)] p-2 transition-colors hover:bg-[var(--brand-primary-soft)]/50 ${
                      colEnd ? '' : 'border-r'
                    } ${isCurrentMonth ? 'bg-[var(--surface-card)]' : 'bg-[var(--surface-subtle)]'} ${
                      isSelected ? 'ring-1 ring-inset ring-[var(--brand-primary)]' : ''
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums ${
                          isToday
                            ? 'bg-[var(--brand-primary)] font-semibold text-white'
                            : isCurrentMonth
                              ? 'font-medium text-[var(--text-primary)]'
                              : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {cellDate.getDate()}
                      </span>
                      {cellEvents.length > 0 && (
                        <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {cellEvents.length}项
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      {cellEvents.slice(0, 3).map((ev) => (
                        <div
                          key={ev.id}
                          className="truncate rounded border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-1.5 py-0.5 text-[11px] text-[var(--brand-primary)]"
                          title={`${formatSlotLabel(ev.slot)} ${ev.title}`}
                        >
                          <span className="mr-1 font-medium tabular-nums">
                            {formatSlotLabel(ev.slot)}
                          </span>
                          <span>{ev.title}</span>
                        </div>
                      ))}
                      {cellEvents.length > 3 && (
                        <div className="px-1 text-[11px] text-[var(--text-secondary)]">
                          另有{cellEvents.length - 3}项
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : mode === 'week' ? (
        <div data-slot="calendar-mode-week" className="overflow-x-auto">
          <div className="min-w-[840px]">
            <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-[var(--border-split)] bg-[var(--surface-subtle)]">
              <div className="border-r border-[var(--border-split)] px-2 py-2.5 text-center text-[12px] font-medium text-[var(--text-secondary)]">
                时段
              </div>
              {weekDays.map((dayDate, idx) => {
                const key = formatDateKey(dayDate);
                const isToday = key === todayKey;
                const isSelected = key === selectedKey;
                const colEnd = idx === 6;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedDate(dayDate);
                      setMode('day');
                    }}
                    className={`flex flex-col items-center gap-0.5 px-2 py-2 text-center transition-colors hover:bg-[var(--brand-primary-soft)]/50 ${
                      colEnd ? '' : 'border-r border-[var(--border-split)]'
                    } ${isSelected ? 'bg-[var(--brand-primary-soft)]/60' : ''}`}
                  >
                    <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                      {WEEKDAYS[idx]}
                    </span>
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums ${
                        isToday
                          ? 'bg-[var(--brand-primary)] font-semibold text-white'
                          : 'font-medium text-[var(--text-primary)]'
                      }`}
                    >
                      {dayDate.getDate()}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="divide-y divide-[var(--border-split)]">
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="grid min-h-[58px] grid-cols-[72px_repeat(7,minmax(0,1fr))]"
                >
                  <div className="border-r border-[var(--border-split)] bg-[var(--surface-subtle)] px-2 py-2 text-right text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
                    {pad2(hour)}时
                  </div>
                  {weekDays.map((dayDate, idx) => {
                    const key = formatDateKey(dayDate);
                    const slotEvents = (eventsByDate.get(key) || []).filter(
                      (ev) => parseSlotHour(ev.slot) === hour
                    );
                    const colEnd = idx === 6;
                    return (
                      <div
                        key={key}
                        className={`space-y-1 p-1.5 ${
                          colEnd ? '' : 'border-r border-[var(--border-split)]'
                        }`}
                      >
                        {slotEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="rounded border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-1.5 py-1 text-[11px] leading-4 text-[var(--text-primary)]"
                          >
                            <div className="break-words font-semibold text-[var(--brand-primary)]">
                              {ev.title}
                            </div>
                            <div className="break-words text-[10px] text-[var(--text-secondary)] tabular-nums">
                              {formatSlotLabel(ev.slot)} {ev.owner}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div data-slot="calendar-mode-day" className="divide-y divide-[var(--border-split)]">
          {HOURS.map((hour) => {
            const hourEvents = selectedDayEvents.filter(
              (ev) => parseSlotHour(ev.slot) === hour
            );
            return (
              <div key={hour} className="flex min-h-[60px]">
                <div className="w-20 shrink-0 border-r border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-2.5 text-right text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {pad2(hour)}时
                </div>
                <div className="flex flex-1 flex-wrap gap-2 px-3 py-2">
                  {hourEvents.length > 0 ? (
                    hourEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex min-w-[220px] flex-1 flex-col gap-1 rounded-[6px] border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                            {ev.title}
                          </span>
                          <span className="rounded bg-[var(--surface-card)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--brand-primary)] tabular-nums">
                            {formatSlotLabel(ev.slot)}
                          </span>
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)]">
                          {ev.orgName} {ev.owner}
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="self-center text-[12px] text-[var(--text-secondary)]" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
