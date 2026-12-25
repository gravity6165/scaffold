'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import seedContract from '@contracts/dual-end-contract.json';
import { ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Button, Card, Drawer, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

type ZoomLevel = 'day' | 'week' | 'month';
type TaskStatus = '未开始' | '进行中' | '已完成' | '已延期';

interface GanttPhase {
  id: string;
  name: string;
}

interface GanttTask {
  id: string;
  phaseId: string;
  name: string;
  owner: string;
  startDay: number;
  duration: number;
  progress: number;
  status: TaskStatus;
  isMilestone?: boolean;
}

interface DragState {
  taskId: string;
  mode: 'move' | 'resize-left' | 'resize-right';
  originX: number;
  originStartDay: number;
  originDuration: number;
  moved: boolean;
}

const TOTAL_DAYS = 16;
const TODAY_DAY = 7;

const ZOOM_CONFIG: Record<ZoomLevel, { label: string; dayWidth: number; unit: string }> = {
  day: { label: '日', dayWidth: 58, unit: '按日展开' },
  week: { label: '周', dayWidth: 42, unit: '按周汇总' },
  month: { label: '月', dayWidth: 32, unit: '月度总览' }
};

const INITIAL_PHASES: GanttPhase[] = [
  { id: 'ph-1', name: '启动与组织建档' },
  { id: 'ph-2', name: '权限配置与演练' },
  { id: 'ph-3', name: '验收与正式上线' }
];

const STATUS_BAR_STYLE: Record<TaskStatus, string> = {
  未开始: 'bg-slate-400 text-white',
  进行中: 'bg-blue-600 text-white',
  已完成: 'bg-emerald-600 text-white',
  已延期: 'bg-rose-500 text-white'
};

function statusFromProgress(progress: number): TaskStatus {
  if (progress >= 100) {
    return '已完成';
  }
  if (progress <= 0) {
    return '未开始';
  }
  return '进行中';
}

function buildInitialTasks(): GanttTask[] {
  const raw = seedContract.showcaseTemplates.gantt;
  const phaseMap = ['ph-1', 'ph-2', 'ph-2', 'ph-3'];
  const seeded: GanttTask[] = raw.map((item, idx) => ({
    id: item.id,
    phaseId: phaseMap[idx] || 'ph-3',
    name: item.name,
    owner: item.owner,
    startDay: item.startDay,
    duration: item.duration,
    progress: item.progress,
    status: statusFromProgress(item.progress)
  }));

  seeded.push(
    {
      id: 'ms-1',
      phaseId: 'ph-1',
      name: '组织基线确认节点',
      owner: '林致远',
      startDay: 4,
      duration: 1,
      progress: 100,
      status: '已完成',
      isMilestone: true
    },
    {
      id: 'ms-2',
      phaseId: 'ph-3',
      name: '正式上线评审节点',
      owner: '陈明远',
      startDay: 13,
      duration: 1,
      progress: 0,
      status: '未开始',
      isMilestone: true
    }
  );

  return seeded;
}

export default function GanttTemplatePage() {
  const [tasks, setTasks] = useState<GanttTask[]>(() => buildInitialTasks());
  const [scaleMode, setScaleMode] = useState<ZoomLevel>('day');
  const [collapsedPhases, setCollapsedPhases] = useState<Record<string, boolean>>({});
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [hoveredTaskId, setHoveredTaskId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formPhaseId, setFormPhaseId] = useState('ph-1');
  const [formOwner, setFormOwner] = useState('陈明远');
  const [formStartDay, setFormStartDay] = useState(1);
  const [formDuration, setFormDuration] = useState(3);
  const [formProgress, setFormProgress] = useState(50);
  const [formStatus, setFormStatus] = useState<TaskStatus>('进行中');
  const [formMilestone, setFormMilestone] = useState(false);

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const dayWidth = ZOOM_CONFIG[scaleMode].dayWidth;
  const timelineWidth = TOTAL_DAYS * dayWidth;

  const showNotice = (text: string) => {
    setNotice(text);
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => setNotice(''), 2200);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) {
        clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    dragStateRef.current = dragState;
  }, [dragState]);

  useEffect(() => {
    if (!dragState) {
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current) {
        return;
      }
      const deltaPx = e.clientX - current.originX;
      if (Math.abs(deltaPx) > 4 && !current.moved) {
        current.moved = true;
      }
      const deltaDays = Math.round(deltaPx / dayWidth);

      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== current.taskId) {
            return task;
          }
          if (current.mode === 'move') {
            const nextStart = Math.max(
              1,
              Math.min(TOTAL_DAYS - task.duration + 1, current.originStartDay + deltaDays)
            );
            return { ...task, startDay: nextStart };
          }
          if (current.mode === 'resize-right') {
            const maxDur = TOTAL_DAYS - current.originStartDay + 1;
            const nextDur = Math.max(1, Math.min(maxDur, current.originDuration + deltaDays));
            return { ...task, duration: nextDur };
          }
          const maxShift = current.originDuration - 1;
          const clampedDelta = Math.max(-(current.originStartDay - 1), Math.min(maxShift, deltaDays));
          return {
            ...task,
            startDay: current.originStartDay + clampedDelta,
            duration: current.originDuration - clampedDelta
          };
        })
      );
    };

    const handlePointerUp = () => {
      const current = dragStateRef.current;
      setDragState(null);
      dragStateRef.current = null;
      if (current && !current.moved) {
        const clicked = tasks.find((t) => t.id === current.taskId);
        if (clicked) {
          openEditDrawer(clicked);
        }
      } else if (current && current.moved) {
        showNotice('排期已实时调整');
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, dayWidth, tasks]);

  const togglePhase = (phaseId: string) => {
    setCollapsedPhases((prev) => ({
      ...prev,
      [phaseId]: !prev[phaseId]
    }));
  };

  const openCreateDrawer = () => {
    setEditingId(null);
    setFormName('');
    setFormPhaseId('ph-2');
    setFormOwner('陈明远');
    setFormStartDay(4);
    setFormDuration(3);
    setFormProgress(0);
    setFormStatus('未开始');
    setFormMilestone(false);
    setDrawerOpen(true);
  };

  const openEditDrawer = (task: GanttTask) => {
    setEditingId(task.id);
    setFormName(task.name);
    setFormPhaseId(task.phaseId);
    setFormOwner(task.owner);
    setFormStartDay(task.startDay);
    setFormDuration(task.duration);
    setFormProgress(task.progress);
    setFormStatus(task.status);
    setFormMilestone(Boolean(task.isMilestone));
    setDrawerOpen(true);
  };

  const handleSave = () => {
    const trimmed = formName.trim();
    if (!trimmed) {
      return;
    }
    const clampedStart = Math.max(1, Math.min(TOTAL_DAYS, Number(formStartDay) || 1));
    const clampedDuration = formMilestone
      ? 1
      : Math.max(1, Math.min(TOTAL_DAYS - clampedStart + 1, Number(formDuration) || 1));
    const clampedProgress = Math.max(0, Math.min(100, Number(formProgress) || 0));

    if (editingId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editingId
            ? {
                ...t,
                name: trimmed,
                phaseId: formPhaseId,
                owner: formOwner.trim() || '陈明远',
                startDay: clampedStart,
                duration: clampedDuration,
                progress: clampedProgress,
                status: formStatus,
                isMilestone: formMilestone
              }
            : t
        )
      );
      showNotice(`已更新任务 ${trimmed}`);
    } else {
      const next: GanttTask = {
        id: `gt-${Date.now()}`,
        phaseId: formPhaseId,
        name: trimmed,
        owner: formOwner.trim() || '陈明远',
        startDay: clampedStart,
        duration: clampedDuration,
        progress: clampedProgress,
        status: formStatus,
        isMilestone: formMilestone
      };
      setTasks((prev) => [...prev, next]);
      showNotice(`已新建任务 ${trimmed}`);
    }
    setDrawerOpen(false);
  };

  const handleDelete = () => {
    if (!editingId) {
      return;
    }
    const target = tasks.find((t) => t.id === editingId);
    setTasks((prev) => prev.filter((t) => t.id !== editingId));
    setDrawerOpen(false);
    if (target) {
      showNotice(`已删除任务 ${target.name}`);
    }
  };

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === '已完成').length;
    const inProgress = tasks.filter((t) => t.status === '进行中').length;
    const milestones = tasks.filter((t) => t.isMilestone).length;
    return { total, completed, inProgress, milestones };
  }, [tasks]);

  const headerGroups = useMemo(() => {
    if (scaleMode === 'day') {
      return Array.from({ length: TOTAL_DAYS }).map((_, i) => ({
        label: `第${i + 1}日`,
        span: 1
      }));
    }
    if (scaleMode === 'week') {
      return [
        { label: '第1周', span: 5 },
        { label: '第2周', span: 5 },
        { label: '第3周', span: 6 }
      ];
    }
    return [
      { label: '12月中旬', span: 8 },
      { label: '12月下旬', span: 8 }
    ];
  }, [scaleMode]);

  const startDrag = (
    e: React.PointerEvent,
    task: GanttTask,
    mode: DragState['mode']
  ) => {
    e.stopPropagation();
    setDragState({
      taskId: task.id,
      mode,
      originX: e.clientX,
      originStartDay: task.startDay,
      originDuration: task.duration,
      moved: false
    });
  };

  const hoveredTask = useMemo(
    () => tasks.find((t) => t.id === hoveredTaskId) || null,
    [tasks, hoveredTaskId]
  );

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="甘特排期"
        actions={
          <Button variant="primary" onClick={openCreateDrawer}>
            <Plus className="h-3.5 w-3.5" />
            新建任务
          </Button>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-3">
            <div data-slot="gantt-scale">
              <SegmentedFilter<ZoomLevel>
                ariaLabel="甘特图时间粒度"
                value={scaleMode}
                onChange={setScaleMode}
                options={(['day', 'week', 'month'] as ZoomLevel[]).map((level) => ({
                  value: level,
                  label: ZOOM_CONFIG[level].label
                }))}
              />
            </div>
            <span className="text-[12px] text-slate-500">{ZOOM_CONFIG[scaleMode].unit}</span>
            {notice && (
              <span className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[12px] font-medium text-emerald-700">
                {notice}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[12px] text-slate-600 tabular-nums">
            <span>总任务 {stats.total}</span>
            <span className="text-blue-600">进行中 {stats.inProgress}</span>
            <span className="text-emerald-600">已完成 {stats.completed}</span>
            <span className="text-amber-600">里程碑 {stats.milestones}</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div style={{ minWidth: 260 + timelineWidth }}>
            <div className="flex border-b border-slate-200 bg-slate-50 text-[12px] font-medium text-slate-500">
              <div className="w-[260px] shrink-0 border-r border-slate-200 px-3 py-2.5">
                阶段任务
              </div>
              <div className="relative flex" style={{ width: timelineWidth }}>
                {headerGroups.map((group) => (
                  <div
                    key={group.label}
                    style={{ width: group.span * dayWidth }}
                    className="border-r border-slate-200 py-2.5 text-center transition-all duration-200"
                  >
                    {group.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {INITIAL_PHASES.map((phase) => {
                const phaseTasks = tasks.filter((t) => t.phaseId === phase.id);
                const isCollapsed = Boolean(collapsedPhases[phase.id]);
                const avgProgress =
                  phaseTasks.length > 0
                    ? Math.round(
                        phaseTasks.reduce((sum, item) => sum + item.progress, 0) / phaseTasks.length
                      )
                    : 0;

                return (
                  <div key={phase.id}>
                    <div className="flex items-center bg-slate-50/70">
                      <button
                        type="button"
                        onClick={() => togglePhase(phase.id)}
                        className="flex w-[260px] shrink-0 items-center justify-between border-r border-slate-200 px-3 py-2.5 text-left text-[12px] font-semibold text-slate-800 hover:bg-slate-100/70"
                      >
                        <span className="flex items-center gap-1.5">
                          {isCollapsed ? (
                            <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                          )}
                          {phase.name}
                        </span>
                        <span className="text-[11px] font-normal text-slate-500 tabular-nums">
                          {phaseTasks.length}项
                        </span>
                      </button>
                      <div
                        className="relative h-9"
                        style={{ width: timelineWidth }}
                      >
                        <div
                          style={{ left: (TODAY_DAY - 0.5) * dayWidth }}
                          className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-rose-500"
                        >
                          {phase.id === INITIAL_PHASES[0].id && (
                            <span className="absolute -top-0.5 left-1 rounded bg-rose-500 px-1 py-0.5 text-[10px] font-medium text-white whitespace-nowrap">
                              今日
                            </span>
                          )}
                        </div>
                        <div className="flex h-full items-center px-3 text-[11px] text-slate-400 tabular-nums">
                          平均进度 {avgProgress}%
                        </div>
                      </div>
                    </div>

                    {!isCollapsed &&
                      phaseTasks.map((task) => {
                        const leftPx = (task.startDay - 1) * dayWidth;
                        const widthPx = task.duration * dayWidth;
                        const isDragging = dragState?.taskId === task.id;
                        const isHovered = hoveredTask?.id === task.id;

                        return (
                          <div
                            key={task.id}
                            className="flex items-center border-t border-slate-100 transition-all duration-200 hover:bg-slate-50/40"
                          >
                            <button
                              type="button"
                              onClick={() => openEditDrawer(task)}
                              className="flex w-[260px] shrink-0 flex-col border-r border-slate-200 px-3 py-2.5 text-left text-[12px] hover:bg-blue-50/30"
                            >
                              <div className="flex w-full items-center justify-between gap-2">
                                <span className="truncate font-medium text-slate-900">
                                  {task.name}
                                </span>
                                <StatusBadge status={task.status} />
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                                {task.owner} 进度 {task.progress}%
                              </div>
                            </button>

                            <div
                              className="relative h-12 select-none"
                              style={{ width: timelineWidth }}
                            >
                              <div className="pointer-events-none absolute inset-0 flex">
                                {Array.from({ length: TOTAL_DAYS }).map((_, i) => (
                                  <div
                                    key={i}
                                    style={{ width: dayWidth }}
                                    className="h-full border-r border-slate-100"
                                  />
                                ))}
                              </div>

                              <div
                                style={{ left: (TODAY_DAY - 0.5) * dayWidth }}
                                className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-rose-400/80"
                              />

                              {task.isMilestone ? (
                                <div
                                  style={{ left: leftPx + dayWidth / 2 - 9 }}
                                  onPointerDown={(e) => startDrag(e, task, 'move')}
                                  onMouseEnter={() => setHoveredTaskId(task.id)}
                                  onMouseLeave={() => setHoveredTaskId(null)}
                                  className={`absolute top-1/2 z-20 h-[18px] w-[18px] -translate-y-1/2 rotate-45 cursor-grab rounded-[2px] border-2 border-white bg-amber-500 transition-transform duration-150 hover:scale-110 active:cursor-grabbing ${
                                    isDragging ? 'scale-110 ring-2 ring-amber-300' : ''
                                  }`}
                                />
                              ) : (
                                <div
                                  style={{ left: leftPx + 2, width: Math.max(24, widthPx - 4) }}
                                  onPointerDown={(e) => startDrag(e, task, 'move')}
                                  onMouseEnter={() => setHoveredTaskId(task.id)}
                                  onMouseLeave={() => setHoveredTaskId(null)}
                                  className={`group absolute top-2 bottom-2 z-20 flex cursor-grab items-center rounded-[var(--control-radius)] px-2 text-[11px] font-medium transition-shadow duration-150 active:cursor-grabbing ${
                                    STATUS_BAR_STYLE[task.status]
                                  } ${isDragging ? 'ring-2 ring-blue-300 opacity-90' : 'hover:ring-2 hover:ring-blue-200'}`}
                                >
                                  <div
                                    onPointerDown={(e) => startDrag(e, task, 'resize-left')}
                                    className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize rounded-l hover:bg-white/30"
                                  />
                                  <div
                                    style={{ width: `${task.progress}%` }}
                                    className="pointer-events-none absolute left-0 top-0 bottom-0 rounded-[var(--control-radius)] bg-white/15"
                                  />
                                  <span className="relative z-10 truncate tabular-nums">
                                    {task.progress}%
                                  </span>
                                  <div
                                    onPointerDown={(e) => startDrag(e, task, 'resize-right')}
                                    className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize rounded-r hover:bg-white/30"
                                  />
                                </div>
                              )}

                              {isHovered && !dragState && (
                                <div
                                  style={{
                                    left: Math.min(
                                      timelineWidth - 210,
                                      Math.max(4, leftPx)
                                    )
                                  }}
                                  className="pointer-events-none absolute -top-11 z-30 w-[206px] rounded-[var(--control-radius)] border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-700 shadow-sm"
                                >
                                  <div className="truncate font-semibold text-slate-900">
                                    {task.name}
                                  </div>
                                  <div className="text-slate-500 tabular-nums">
                                    {task.owner} 第{task.startDay}日至第{task.startDay + task.duration - 1}日 进度 {task.progress}%
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <Drawer
        open={drawerOpen}
        title={editingId ? '编辑任务' : '新建任务'}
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
            <label className="text-[13px] font-medium text-slate-700">任务名称</label>
            <Input
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="请输入任务名称"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">所属阶段</label>
              <Select value={formPhaseId} onChange={(e) => setFormPhaseId(e.target.value)}>
                {INITIAL_PHASES.map((phase) => (
                  <option key={phase.id} value={phase.id}>
                    {phase.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">任务状态</label>
              <Select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
              >
                <option value="未开始">未开始</option>
                <option value="进行中">进行中</option>
                <option value="已延期">已延期</option>
                <option value="已完成">已完成</option>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-slate-700">负责人</label>
            <Input
              value={formOwner}
              onChange={(e) => setFormOwner(e.target.value)}
              placeholder="请输入负责人姓名"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">起始日</label>
              <Input
                type="number"
                min={1}
                max={TOTAL_DAYS}
                value={formStartDay}
                onChange={(e) => setFormStartDay(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] font-medium text-slate-700">持续天数</label>
              <Input
                type="number"
                min={1}
                max={TOTAL_DAYS}
                disabled={formMilestone}
                value={formMilestone ? 1 : formDuration}
                onChange={(e) => setFormDuration(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[13px]">
              <span className="font-medium text-slate-700">完成进度</span>
              <span className="font-semibold text-blue-600 tabular-nums">{formProgress}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={formProgress}
              onChange={(e) => {
                const next = Number(e.target.value);
                setFormProgress(next);
                setFormStatus(statusFromProgress(next));
              }}
              className="h-2 w-full cursor-pointer accent-blue-600"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
            <input
              type="checkbox"
              checked={formMilestone}
              onChange={(e) => setFormMilestone(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-amber-500"
            />
            设为里程碑节点
          </label>
        </div>
      </Drawer>
    </div>
  );
}
