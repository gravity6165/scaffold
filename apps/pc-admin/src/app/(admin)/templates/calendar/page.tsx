'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import seedContract from '@contracts/dual-end-contract.json';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Button, Drawer, Input, PageHeader, Select } from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

type CalendarMode = 'month' | 'week' | 'day';
type EventCategory = '评审' | '交付' | '巡检';
type CategoryFilter = '全部' | EventCategory;

interface ScheduleEvent {
  id: string;
  date: string;
  slot: string;
  title: string;
  owner: string;
  orgName: string;
  category: EventCategory;
}

const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
const CATEGORY_FILTERS: CategoryFilter[] = ['全部', '评审', '交付', '巡检'];
const EVENT_CATEGORIES: EventCategory[] = ['评审', '交付', '巡检'];

const DAY_TO_INDEX: Record<string, number> = {
  周一: 0,
  周二: 1,
  周三: 2,
  周四: 3,
  周五: 4,
  周六: 5,
  周日: 6
};

const CATEGORY_STYLE: Record<EventCategory, { pill: string; dot: string; active: string }> = {
  评审: {
    pill: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100',
    dot: 'bg-blue-500',
    active: 'bg-blue-600 text-white border-blue-600'
  },
  交付: {
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
    dot: 'bg-emerald-500',
    active: 'bg-emerald-600 text-white border-emerald-600'
  },
  巡检: {
    pill: 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100',
    dot: 'bg-amber-500',
    active: 'bg-amber-600 text-white border-amber-600'
  }
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseSlotParts(slot: string): { hour: number; minute: number } {
  const digits = slot.match(/(\d{1,2})\D+(\d{2})/);
  if (digits) {
    return {
      hour: Math.min(23, Math.max(0, Number(digits[1]))),
      minute: Math.min(59, Math.max(0, Number(digits[2])))
    };
  }
  const single = slot.match(/(\d{1,2})/);
  if (single) {
    return { hour: Math.min(23, Math.max(0, Number(single[1]))), minute: 0 };
  }
  return { hour: 9, minute: 0 };
}

function formatSlotLabel(slot: string): string {
  const { hour, minute } = parseSlotParts(slot);
  return minute === 0 ? `${pad2(hour)}时` : `${pad2(hour)}时${pad2(minute)}分`;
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

function inferCategory(title: string): EventCategory {
  if (title.includes('培训') || title.includes('交付') || title.includes('交接')) {
    return '交付';
  }
  if (title.includes('盘点') || title.includes('审计') || title.includes('巡检')) {
    return '巡检';
  }
  return '评审';
}

function buildInitialEvents(): ScheduleEvent[] {
  const raw = seedContract.showcaseTemplates.calendar;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const mapped: ScheduleEvent[] = [];

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const weekdayIdx = getMondayWeekdayIndex(date);
    for (const item of raw) {
      if (DAY_TO_INDEX[item.day] === weekdayIdx) {
        mapped.push({
          id: `${item.id}-${day}`,
          date: formatDateKey(date),
          slot: `${pad2(parseSlotParts(item.slot).hour)}时${pad2(parseSlotParts(item.slot).minute)}分`,
          title: item.title,
          owner: item.owner,
          orgName: item.orgName,
          category: inferCategory(item.title)
        });
      }
    }
  }

  return mapped;
}

export default function CalendarTemplatePage() {
  const now = useMemo(() => new Date(), []);
  const todayKey = formatDateKey(now);

  const [events, setEvents] = useState<ScheduleEvent[]>(() => buildInitialEvents());
  const [mode, setMode] = useState<CalendarMode>('month');
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date>(now);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('全部');
  const [transitioning, setTransitioning] = useState(false);

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string>('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(todayKey);
  const [formHour, setFormHour] = useState('09');
  const [formMinute, setFormMinute] = useState('00');
  const [formCategory, setFormCategory] = useState<EventCategory>('评审');
  const [formOwner, setFormOwner] = useState('陈明远');
  const [formOrgName, setFormOrgName] = useState('总部运营中心');

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showNotice = (text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => setNotice(''), 2400);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const switchMode = (nextMode: CalendarMode) => {
    if (nextMode === mode) {
      return;
    }
    setTransitioning(true);
    setMode(nextMode);
    setTimeout(() => setTransitioning(false), 180);
  };

  const monthCells = useMemo(
    () => buildMonthCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );
  const weekDays = useMemo(() => buildWeekDays(selectedDate), [selectedDate]);
  const selectedKey = formatDateKey(selectedDate);

  const filteredEvents = useMemo(() => {
    if (categoryFilter === '全部') {
      return events;
    }
    return events.filter((ev) => ev.category === categoryFilter);
  }, [events, categoryFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => {
        const pa = parseSlotParts(a.slot);
        const pb = parseSlotParts(b.slot);
        return pa.hour * 60 + pa.minute - (pb.hour * 60 + pb.minute);
      });
    }
    return map;
  }, [filteredEvents]);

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
    const fresh = new Date();
    setViewYear(fresh.getFullYear());
    setViewMonth(fresh.getMonth());
    setSelectedDate(fresh);
  };

  const openCreateDrawer = (dateKey?: string, hour?: number) => {
    setEditingId(null);
    setFormTitle('');
    setFormDate(dateKey || selectedKey);
    setFormHour(pad2(hour ?? 9));
    setFormMinute('00');
    setFormCategory(categoryFilter === '全部' ? '评审' : categoryFilter);
    setFormOwner('陈明远');
    setFormOrgName('总部运营中心');
    setDrawerOpen(true);
  };

  const openEditDrawer = (ev: ScheduleEvent) => {
    const { hour, minute } = parseSlotParts(ev.slot);
    setEditingId(ev.id);
    setFormTitle(ev.title);
    setFormDate(ev.date);
    setFormHour(pad2(hour));
    setFormMinute(pad2(minute));
    setFormCategory(ev.category);
    setFormOwner(ev.owner);
    setFormOrgName(ev.orgName);
    setDrawerOpen(true);
  };

  const handleSave = () => {
    const trimmed = formTitle.trim();
    if (!trimmed) {
      return;
    }
    const nextSlot = `${formHour}时${formMinute}分`;
    if (editingId) {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === editingId
            ? {
                ...ev,
                title: trimmed,
                date: formDate,
                slot: nextSlot,
                category: formCategory,
                owner: formOwner.trim() || '陈明远',
                orgName: formOrgName.trim() || '总部运营中心'
              }
            : ev
        )
      );
      showNotice(`已更新日程 ${trimmed}`);
    } else {
      const nextEvent: ScheduleEvent = {
        id: `ev-${Date.now()}`,
        title: trimmed,
        date: formDate,
        slot: nextSlot,
        category: formCategory,
        owner: formOwner.trim() || '陈明远',
        orgName: formOrgName.trim() || '总部运营中心'
      };
      setEvents((prev) => [...prev, nextEvent]);
      showNotice(`已新建日程 ${trimmed}`);
    }
    setDrawerOpen(false);
  };

  const handleDelete = () => {
    if (!editingId) {
      return;
    }
    const target = events.find((ev) => ev.id === editingId);
    setEvents((prev) => prev.filter((ev) => ev.id !== editingId));
    setDrawerOpen(false);
    if (target) {
      showNotice(`已删除日程 ${target.title}`);
    }
  };

  const handleDragStart = (event: React.DragEvent, evId: string) => {
    event.dataTransfer.setData('text/plain', evId);
    event.dataTransfer.effectAllowed = 'move';
    setDraggingId(evId);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDropTargetKey(null);
  };

  const handleDropToDate = (event: React.DragEvent, targetDate: string, targetHour?: number) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDropTargetKey(null);
    if (!id) {
      return;
    }
    const target = events.find((ev) => ev.id === id);
    if (!target) {
      return;
    }
    const parts = parseSlotParts(target.slot);
    const nextSlot =
      targetHour !== undefined ? `${pad2(targetHour)}时${pad2(parts.minute)}分` : target.slot;
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === id
          ? {
              ...ev,
              date: targetDate,
              slot: nextSlot
            }
          : ev
      )
    );
    showNotice(`已改期至 ${targetDate}`);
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
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="日历页面"
        actions={
          <Button variant="primary" onClick={() => openCreateDrawer()}>
            <Plus className="h-3.5 w-3.5" />
            新建日程
          </Button>
        }
      />

      <div
        data-archetype="calendar-month-day"
        data-archetype-entity="schedule"
        data-archetype-surface="page"
        className="rounded-[var(--control-radius)] border border-[var(--surface-border)] bg-[var(--surface-card)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handlePrev} aria-label="上一周期">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[144px] text-center text-[15px] font-semibold text-slate-900 tabular-nums">
              {headerLabel}
            </span>
            <Button onClick={handleNext} aria-label="下一周期">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button onClick={handleToday}>
              今日
            </Button>
            {notice && (
              <span className="ml-2 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[12px] font-medium text-emerald-700 transition-opacity duration-200">
                {notice}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedFilter<CategoryFilter>
              ariaLabel="日程分类筛选"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={CATEGORY_FILTERS.map((cat) => ({
                value: cat,
                label: cat,
                dotClassName: cat === '全部' ? undefined : CATEGORY_STYLE[cat].dot
              }))}
            />

            <SegmentedFilter<CalendarMode>
              ariaLabel="日历视图切换"
              value={mode}
              onChange={switchMode}
              options={[
                { value: 'month', label: '月视图' },
                { value: 'week', label: '周视图' },
                { value: 'day', label: '日视图' }
              ]}
            />
          </div>
        </div>

        <div
          className={`transition-all duration-200 ${
            transitioning ? 'translate-y-1 opacity-50' : 'translate-y-0 opacity-100'
          }`}
        >
          {mode === 'month' ? (
            <div data-slot="calendar-mode-month" className="overflow-x-auto">
              <div className="min-w-[760px]">
                <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="px-3 py-2 text-center text-[12px] font-medium text-slate-600"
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
                    const isDropOver = dropTargetKey === `m-${key}`;
                    const cellEvents = eventsByDate.get(key) || [];
                    const colEnd = (idx + 1) % 7 === 0;

                    return (
                      <div
                        key={key}
                        onClick={() => {
                          setSelectedDate(cellDate);
                          openCreateDrawer(key);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dropTargetKey !== `m-${key}`) {
                            setDropTargetKey(`m-${key}`);
                          }
                        }}
                        onDragLeave={() => {
                          if (dropTargetKey === `m-${key}`) {
                            setDropTargetKey(null);
                          }
                        }}
                        onDrop={(e) => handleDropToDate(e, key)}
                        className={`min-h-[112px] cursor-pointer border-b border-slate-200 p-2 transition-all duration-150 ${
                          colEnd ? '' : 'border-r'
                        } ${isCurrentMonth ? 'bg-white' : 'bg-slate-50/60'} ${
                          isDropOver
                            ? 'z-10 ring-2 ring-inset ring-blue-400 bg-blue-50/60'
                            : isSelected
                              ? 'ring-1 ring-inset ring-blue-300 hover:bg-blue-50/30'
                              : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="mb-1.5 flex items-center justify-between">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums transition-colors ${
                              isToday
                                ? 'bg-blue-600 font-semibold text-white'
                                : isCurrentMonth
                                  ? 'font-medium text-slate-800'
                                  : 'text-slate-400'
                            }`}
                          >
                            {cellDate.getDate()}
                          </span>
                          {cellEvents.length > 0 && (
                            <span className="text-[11px] text-slate-400 tabular-nums">
                              {cellEvents.length}项
                            </span>
                          )}
                        </div>
                        <div className="space-y-1">
                          {cellEvents.slice(0, 3).map((ev) => (
                            <div
                              key={ev.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, ev.id)}
                              onDragEnd={handleDragEnd}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditDrawer(ev);
                              }}
                              className={`cursor-grab truncate rounded border px-1.5 py-0.5 text-[11px] transition-all duration-150 hover:scale-[1.02] active:cursor-grabbing ${
                                CATEGORY_STYLE[ev.category].pill
                              } ${draggingId === ev.id ? 'opacity-40 scale-95' : 'opacity-100'}`}
                            >
                              <span className="mr-1 font-medium tabular-nums">
                                {formatSlotLabel(ev.slot)}
                              </span>
                              <span>{ev.title}</span>
                            </div>
                          ))}
                          {cellEvents.length > 3 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDate(cellDate);
                                switchMode('day');
                              }}
                              className="px-1 text-[12px] font-medium text-blue-600 hover:underline"
                            >
                              另有{cellEvents.length - 3}项
                            </button>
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
                <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-slate-200 bg-slate-50">
                  <div className="border-r border-slate-200 px-2 py-2.5 text-center text-[12px] font-medium text-slate-500">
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
                          switchMode('day');
                        }}
                        className={`flex flex-col items-center gap-0.5 px-2 py-2 text-center text-[12px] transition-colors hover:bg-blue-50/50 ${
                          colEnd ? '' : 'border-r border-slate-200'
                        } ${isSelected ? 'bg-blue-50/60' : ''}`}
                      >
                        <span className="font-medium text-slate-600">{WEEKDAYS[idx]}</span>
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums ${
                            isToday
                              ? 'bg-blue-600 font-semibold text-white'
                              : 'font-medium text-slate-800'
                          }`}
                        >
                          {dayDate.getDate()}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="divide-y divide-slate-100">
                  {HOURS.map((hour) => (
                    <div
                      key={hour}
                      className="grid min-h-[60px] grid-cols-[72px_repeat(7,minmax(0,1fr))]"
                    >
                      <div className="border-r border-slate-200 bg-slate-50/60 px-2 py-2 text-right text-[12px] font-medium text-slate-500 tabular-nums">
                        {pad2(hour)}时
                      </div>
                      {weekDays.map((dayDate, idx) => {
                        const key = formatDateKey(dayDate);
                        const cellDropKey = `w-${key}-${hour}`;
                        const isDropOver = dropTargetKey === cellDropKey;
                        const slotEvents = (eventsByDate.get(key) || []).filter(
                          (ev) => parseSlotParts(ev.slot).hour === hour
                        );
                        const colEnd = idx === 6;
                        return (
                          <div
                            key={key}
                            onClick={() => openCreateDrawer(key, hour)}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (dropTargetKey !== cellDropKey) {
                                setDropTargetKey(cellDropKey);
                              }
                            }}
                            onDragLeave={() => {
                              if (dropTargetKey === cellDropKey) {
                                setDropTargetKey(null);
                              }
                            }}
                            onDrop={(e) => handleDropToDate(e, key, hour)}
                            className={`cursor-pointer space-y-1 p-1.5 transition-all duration-150 ${
                              colEnd ? '' : 'border-r border-slate-100'
                            } ${
                              isDropOver
                                ? 'ring-2 ring-inset ring-blue-400 bg-blue-50/60'
                                : 'hover:bg-slate-50/60'
                            }`}
                          >
                            {slotEvents.map((ev) => (
                              <div
                                key={ev.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, ev.id)}
                                onDragEnd={handleDragEnd}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditDrawer(ev);
                                }}
                                className={`cursor-grab rounded border px-1.5 py-1 text-[11px] leading-4 transition-all duration-150 hover:scale-[1.02] active:cursor-grabbing ${
                                  CATEGORY_STYLE[ev.category].pill
                                } ${draggingId === ev.id ? 'opacity-40 scale-95' : 'opacity-100'}`}
                              >
                                <div className="break-words font-semibold">{ev.title}</div>
                                <div className="break-words text-[10px] opacity-80 tabular-nums">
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
            <div data-slot="calendar-mode-day" className="divide-y divide-slate-100">
              {HOURS.map((hour) => {
                const cellDropKey = `d-${selectedKey}-${hour}`;
                const isDropOver = dropTargetKey === cellDropKey;
                const hourEvents = selectedDayEvents.filter(
                  (ev) => parseSlotParts(ev.slot).hour === hour
                );
                return (
                  <div key={hour} className="flex min-h-[62px]">
                    <div className="w-20 shrink-0 border-r border-slate-100 bg-slate-50/60 px-3 py-2.5 text-right text-[12px] font-medium text-slate-500 tabular-nums">
                      {pad2(hour)}时
                    </div>
                    <div
                      onClick={() => openCreateDrawer(selectedKey, hour)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dropTargetKey !== cellDropKey) {
                          setDropTargetKey(cellDropKey);
                        }
                      }}
                      onDragLeave={() => {
                        if (dropTargetKey === cellDropKey) {
                          setDropTargetKey(null);
                        }
                      }}
                      onDrop={(e) => handleDropToDate(e, selectedKey, hour)}
                      className={`flex flex-1 cursor-pointer flex-wrap gap-2 px-3 py-2 transition-all duration-150 ${
                        isDropOver
                          ? 'ring-2 ring-inset ring-blue-400 bg-blue-50/60'
                          : 'hover:bg-slate-50/60'
                      }`}
                    >
                      {hourEvents.length > 0 ? (
                        hourEvents.map((ev) => (
                          <div
                            key={ev.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, ev.id)}
                            onDragEnd={handleDragEnd}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditDrawer(ev);
                            }}
                            className={`flex min-w-[220px] flex-1 cursor-grab flex-col gap-1 rounded-[var(--control-radius)] border px-3 py-2 transition-all duration-150 hover:scale-[1.01] active:cursor-grabbing ${
                              CATEGORY_STYLE[ev.category].pill
                            } ${draggingId === ev.id ? 'opacity-40 scale-95' : 'opacity-100'}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-semibold">{ev.title}</span>
                              <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
                                {formatSlotLabel(ev.slot)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[12px] opacity-85">
                              <span>{ev.category}</span>
                              <span>{ev.orgName}</span>
                              <span>{ev.owner}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <span className="self-center text-[12px] text-slate-300">点击添加日程</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        title={editingId ? '编辑日程' : '新建日程'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            {editingId && (
              <Button variant="danger" onClick={handleDelete} className="mr-auto">
                <Trash2 className="h-3.5 w-3.5" />
                删除
              </Button>
            )}
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleSave}>
              保存
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">日程标题</label>
            <Input
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="请输入日程名称"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">日程日期</label>
              <Input
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">日程类别</label>
              <Select
                value={formCategory}
                onChange={(e) => setFormCategory(e.target.value as EventCategory)}
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">负责人</label>
              <Input
                value={formOwner}
                onChange={(e) => setFormOwner(e.target.value)}
                placeholder="请输入负责人姓名"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">所属组织</label>
              <Input
                value={formOrgName}
                onChange={(e) => setFormOrgName(e.target.value)}
                placeholder="请输入所属组织"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] text-slate-500">
            <CalendarDays className="h-4 w-4 text-slate-400" />
            <span>可在月周日视图中拖拽日程卡片快速改期</span>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
