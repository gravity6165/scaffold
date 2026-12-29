import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Check,
  Copy,
  GripVertical,
  Maximize2,
  Minimize2,
  RotateCcw,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  QA_CHECKLIST_ITEMS,
  QA_STORAGE_KEYS,
  QA_BUS_NAME,
  QaItemState,
  QaSpotIssue
} from './qaStorage';

type AlignmentStatus = '保留' | '修改' | '删除' | '待定';

interface AlignmentEntry {
  route: string;
  status: AlignmentStatus;
  note: string;
  updatedAt: string;
}

const ALIGNMENT_STORAGE_KEY = 'demo_factory_h5_customer_alignment';
const ALIGNMENT_STATUSES: Array<{ value: AlignmentStatus; testId: string; activeClass: string }> = [
  { value: '保留', testId: 'qa-align-status-keep', activeClass: 'border-h5-success bg-h5-success text-white' },
  { value: '修改', testId: 'qa-align-status-modify', activeClass: 'border-brand bg-brand text-white' },
  { value: '删除', testId: 'qa-align-status-remove', activeClass: 'border-h5-danger bg-h5-danger text-white' },
  { value: '待定', testId: 'qa-align-status-tbd', activeClass: 'border-h5-warning bg-h5-warning text-white' }
];

export function QaReviewHud({
  onSelectPortal
}: {
  onSelectPortal?: (portal: 'staff' | 'client') => void;
}) {
  const [active, setActive] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [hudMode, setHudMode] = useState<'qa' | 'align'>('qa');
  const [showPassed, setShowPassed] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [states, setStates] = useState<Record<string, QaItemState>>({});
  const [inbox, setInbox] = useState<QaSpotIssue[]>([]);
  const [alignmentMap, setAlignmentMap] = useState<Record<string, AlignmentEntry>>({});
  const [alignNote, setAlignNote] = useState('');
  const [alignExported, setAlignExported] = useState(false);
  const [failModalOpen, setFailModalOpen] = useState(false);
  const [failNote, setFailNote] = useState('');
  const [inboxOpen, setInboxOpen] = useState(false);
  const [issueSeverity, setIssueSeverity] = useState<'blocker' | 'next-batch'>('blocker');
  const [issueNote, setIssueNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [reInspecting, setReInspecting] = useState(false);
  const [pos, setPos] = useState({ x: 24, y: 24 });
  const latestPosRef = useRef({ x: 24, y: 24 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const clampPos = useCallback((x: number, y: number, isCollapsed: boolean) => {
    const w = isCollapsed ? Math.min(260, window.innerWidth - 24) : Math.min(336, window.innerWidth - 24);
    const h = isCollapsed ? 44 : 340;
    const maxX = Math.max(12, window.innerWidth - w - 12);
    const maxY = Math.max(12, window.innerHeight - h - 12);
    return {
      x: Math.min(Math.max(12, x), maxX),
      y: Math.min(Math.max(12, y), maxY)
    };
  }, []);

  const loadStorage = useCallback((): Record<string, QaItemState> => {
    let loadedStates: Record<string, QaItemState> = {};
    try {
      const sRaw = window.localStorage.getItem(QA_STORAGE_KEYS.manifestState);
      loadedStates = sRaw ? (JSON.parse(sRaw) as Record<string, QaItemState>) : {};
      setStates(loadedStates);
      const iRaw = window.localStorage.getItem(QA_STORAGE_KEYS.inbox);
      setInbox(iRaw ? JSON.parse(iRaw) : []);
      const aRaw = window.localStorage.getItem(ALIGNMENT_STORAGE_KEY);
      const parsedAlign = aRaw ? (JSON.parse(aRaw) as Record<string, AlignmentEntry>) : {};
      setAlignmentMap(parsedAlign);
      const currentRoute = window.location.pathname || '/';
      setAlignNote(parsedAlign[currentRoute]?.note || '');
      const oRaw = window.localStorage.getItem(QA_STORAGE_KEYS.hudOffset);
      if (oRaw) {
        const parsed = JSON.parse(oRaw);
        const clamped = clampPos(parsed.x, parsed.y, false);
        latestPosRef.current = clamped;
        setPos(clamped);
      }
    } catch {
      return loadedStates;
    }
    return loadedStates;
  }, [clampPos]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qaFlag = params.get('qa') === '1';
    const checkId = params.get('check');
    const sessionOn = window.sessionStorage.getItem(QA_STORAGE_KEYS.sessionActive) === '1';

    if (qaFlag) {
      window.sessionStorage.setItem(QA_STORAGE_KEYS.sessionActive, '1');
      setActive(true);
    } else if (sessionOn) {
      setActive(true);
    }

    const loadedStates = loadStorage();

    if (checkId) {
      const idx = QA_CHECKLIST_ITEMS.findIndex((i) => i.id === checkId);
      if (idx >= 0) {
        setActiveIndex(idx);
        onSelectPortal?.(QA_CHECKLIST_ITEMS[idx].portal);
      }
    } else {
      const firstUnpassedIdx = QA_CHECKLIST_ITEMS.findIndex(
        (item) => loadedStates[item.id]?.status !== 'pass'
      );
      if (firstUnpassedIdx >= 0) {
        setActiveIndex(firstUnpassedIdx);
        onSelectPortal?.(QA_CHECKLIST_ITEMS[firstUnpassedIdx].portal);
      }
    }

    if (typeof BroadcastChannel !== 'undefined') {
      const bus = new BroadcastChannel(QA_BUS_NAME);
      bus.onmessage = () => loadStorage();
      return () => bus.close();
    }
  }, [loadStorage, onSelectPortal]);

  const broadcast = () => {
    if (typeof BroadcastChannel !== 'undefined') {
      const bus = new BroadcastChannel(QA_BUS_NAME);
      bus.postMessage({ type: 'QA_UPDATE' });
      bus.close();
    }
  };

  const saveStates = (next: Record<string, QaItemState>) => {
    setStates(next);
    window.localStorage.setItem(QA_STORAGE_KEYS.manifestState, JSON.stringify(next));
    broadcast();
  };

  const saveInbox = (next: QaSpotIssue[]) => {
    setInbox(next);
    window.localStorage.setItem(QA_STORAGE_KEYS.inbox, JSON.stringify(next));
    broadcast();
  };

  const saveAlignment = (next: Record<string, AlignmentEntry>) => {
    setAlignmentMap(next);
    window.localStorage.setItem(ALIGNMENT_STORAGE_KEY, JSON.stringify(next));
    broadcast();
  };

  const setCurrentAlignmentStatus = (status: AlignmentStatus) => {
    const route = window.location.pathname || '/';
    const next: Record<string, AlignmentEntry> = {
      ...alignmentMap,
      [route]: {
        route,
        status,
        note: alignNote.trim(),
        updatedAt: new Date().toISOString()
      }
    };
    saveAlignment(next);
  };

  const saveCurrentAlignmentNote = () => {
    const route = window.location.pathname || '/';
    const existing = alignmentMap[route];
    const next: Record<string, AlignmentEntry> = {
      ...alignmentMap,
      [route]: {
        route,
        status: existing?.status || '待定',
        note: alignNote.trim(),
        updatedAt: new Date().toISOString()
      }
    };
    saveAlignment(next);
  };

  const exportAlignmentChecklist = async () => {
    const entries = Object.values(alignmentMap);
    const lines = [
      '| 路由 | 状态 | 备注 |',
      '| --- | --- | --- |',
      ...entries.map((item) => `| ${item.route} | ${item.status} | ${(item.note || '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`)
    ];
    const markdown = lines.join('\n');
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      undefined;
    }
    try {
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'alignment-checklist.md';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      undefined;
    }
    setAlignExported(true);
    setTimeout(() => setAlignExported(false), 1500);
  };

  if (!active) {
    return null;
  }

  const visibleItems = showPassed
    ? QA_CHECKLIST_ITEMS
    : QA_CHECKLIST_ITEMS.filter((i) => states[i.id]?.status !== 'pass');
  const safeIndex = Math.min(activeIndex, Math.max(0, visibleItems.length - 1));
  const current = visibleItems[safeIndex] || QA_CHECKLIST_ITEMS[0];
  const currentState = states[current.id] || { status: 'pending' };
  const passedCount = QA_CHECKLIST_ITEMS.filter((i) => states[i.id]?.status === 'pass').length;
  const failedCount = QA_CHECKLIST_ITEMS.filter((i) => states[i.id]?.status === 'fail').length;
  const pendingCount = QA_CHECKLIST_ITEMS.length - passedCount - failedCount;
  const isComplete = visibleItems.length > 0 && pendingCount === 0 && !reInspecting;
  const statusMeta =
    currentState.status === 'pass'
      ? { label: '已通过', className: 'border-h5-success/30 bg-h5-success-soft text-h5-success' }
      : currentState.status === 'fail'
        ? { label: '不通过', className: 'border-h5-danger/30 bg-h5-danger-soft text-h5-danger' }
        : { label: '待验收', className: 'border-m-border bg-m-inset text-m-secondary' };

  const navigateItem = (nextIdx: number) => {
    if (visibleItems.length === 0) {
      return;
    }
    const wrapped = (nextIdx + visibleItems.length) % visibleItems.length;
    setActiveIndex(wrapped);
    const target = visibleItems[wrapped];
    if (target) {
      onSelectPortal?.(target.portal);
    }
  };

  const advanceToNextPending = (nextStates: Record<string, QaItemState>) => {
    const nextVisible = showPassed
      ? QA_CHECKLIST_ITEMS
      : QA_CHECKLIST_ITEMS.filter((i) => nextStates[i.id]?.status !== 'pass');
    const isPending = (id: string) => {
      const s = nextStates[id]?.status;
      return s !== 'pass' && s !== 'fail';
    };
    const nextAfter = nextVisible.findIndex((item, idx) => idx > safeIndex && isPending(item.id));
    const nextAny =
      nextAfter >= 0 ? nextAfter : nextVisible.findIndex((item) => isPending(item.id));
    if (nextAny < 0) {
      setReInspecting(false);
      return;
    }
    setActiveIndex(nextAny);
    const target = nextVisible[nextAny];
    if (target) {
      onSelectPortal?.(target.portal);
    }
  };

  const markPass = () => {
    const next = {
      ...states,
      [current.id]: { status: 'pass' as const, updatedAt: new Date().toISOString() }
    };
    saveStates(next);
    advanceToNextPending(next);
  };

  const submitFail = () => {
    const next = {
      ...states,
      [current.id]: {
        status: 'fail' as const,
        comment: failNote.trim() || '未填写具体说明',
        updatedAt: new Date().toISOString()
      }
    };
    saveStates(next);
    setFailNote('');
    setFailModalOpen(false);
    advanceToNextPending(next);
  };

  const submitSpotIssue = () => {
    if (!issueNote.trim()) {
      return;
    }
    const next: QaSpotIssue[] = [
      ...inbox,
      {
        id: `spot-${Date.now()}`,
        route: window.location.pathname,
        severity: issueSeverity,
        note: issueNote.trim(),
        createdAt: new Date().toISOString()
      }
    ];
    saveInbox(next);
    setIssueNote('');
    setInboxOpen(false);
  };

  const copyReport = async () => {
    const failed = QA_CHECKLIST_ITEMS.filter((i) => states[i.id]?.status === 'fail');
    const lines = [
      '# H5 QA 验收反馈报告',
      `待审 ${pendingCount} 项 通过 ${passedCount} 项 不通过 ${failedCount} 项`,
      ...failed.map((f) => `- ${f.id} ${f.title} ${states[f.id]?.comment || ''}`),
      ...inbox.map((i) => `- 随手记 ${i.severity} ${i.route} ${i.note}`)
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      return;
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: latestPosRef.current.x, origY: latestPosRef.current.y };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) {
        return;
      }
      const nx = dragRef.current.origX - (ev.clientX - dragRef.current.startX);
      const ny = dragRef.current.origY - (ev.clientY - dragRef.current.startY);
      const clamped = clampPos(nx, ny, collapsed);
      latestPosRef.current = clamped;
      setPos(clamped);
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (dragRef.current) {
        window.localStorage.setItem(QA_STORAGE_KEYS.hudOffset, JSON.stringify(latestPosRef.current));
        dragRef.current = null;
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const resetPos = () => {
    const fresh = { x: 24, y: 24 };
    latestPosRef.current = fresh;
    setPos(fresh);
    window.localStorage.setItem(QA_STORAGE_KEYS.hudOffset, JSON.stringify(fresh));
  };

  const resetQaRound = () => {
    window.localStorage.removeItem(QA_STORAGE_KEYS.manifestState);
    window.localStorage.removeItem(QA_STORAGE_KEYS.inbox);
    setStates({});
    setInbox([]);
    setFailNote('');
    setIssueNote('');
    setFailModalOpen(false);
    setInboxOpen(false);
    setReInspecting(false);
    setActiveIndex(0);
    broadcast();
  };

  const exitQa = () => {
    window.sessionStorage.removeItem(QA_STORAGE_KEYS.sessionActive);
    setActive(false);
  };

  if (collapsed) {
    return (
      <div
        data-testid="qa-collapsed-pill"
        style={{ right: pos.x, bottom: pos.y }}
        className="fixed z-50 flex h-[44px] w-[260px] max-w-[calc(100vw-24px)] items-center justify-between gap-2 rounded-full border border-m-border-strong bg-m-surface/95 px-2.5 shadow-xl backdrop-blur"
      >
        <div className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-m-primary">
          <span
            data-testid="qa-hud-drag-handle"
            onPointerDown={onPointerDown}
            onDoubleClick={resetPos}
            title="按住拖动位置"
            className="inline-flex shrink-0 cursor-grab touch-none items-center justify-center rounded text-m-tertiary select-none hover:text-m-secondary active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </span>
          <span className="shrink-0 cursor-default">{isComplete ? '完毕' : current.id}</span>
          <span data-testid="qa-remaining-count" className="truncate cursor-default font-normal text-m-secondary">
            待{pendingCount} 过{passedCount} 挂{failedCount}
          </span>
        </div>
        <Button
          type="button"
          variant="default"
          size="icon"
          data-testid="qa-hud-expand"
          title="展开验收面板"
          aria-label="展开验收面板"
          onClick={() => {
            setCollapsed(false);
            setPos((p) => {
              const next = clampPos(p.x, p.y, false);
              latestPosRef.current = next;
              return next;
            });
          }}
          className="h-7 w-7 shrink-0 rounded-full bg-brand text-white hover:bg-brand-hover"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div
      data-testid="qa-review-hud"
      style={{ right: pos.x, bottom: pos.y }}
      className="fixed z-50 w-[336px] max-w-[calc(100vw-24px)] rounded-m-sheet border border-m-border bg-m-surface/95 p-4 shadow-2xl backdrop-blur"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span
            data-testid="qa-hud-drag-handle"
            onPointerDown={onPointerDown}
            onDoubleClick={resetPos}
            title="按住拖动位置"
            className="inline-flex shrink-0 cursor-grab touch-none items-center justify-center rounded text-m-tertiary select-none hover:text-m-secondary active:cursor-grabbing"
          >
            <GripVertical className="h-4 w-4" />
          </span>
          <span className="shrink-0 cursor-default rounded-full bg-brand px-2 py-0.5 text-sm font-semibold text-white">
            {isComplete ? '完毕' : current.id}
          </span>
          <span data-testid="qa-remaining-count" className="truncate cursor-default text-sm text-m-secondary">
            待审{pendingCount} 通过{passedCount} 不通过{failedCount}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-testid="qa-hud-reset"
            title="重置本轮验收"
            aria-label="重置本轮验收"
            onClick={resetQaRound}
            className="h-7 w-7 rounded-md text-m-secondary hover:bg-h5-warning-soft hover:text-h5-warning"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-testid="qa-hud-collapse"
            title="收起验收面板"
            aria-label="收起验收面板"
            onClick={() => {
              setCollapsed(true);
              setPos((p) => {
                const next = clampPos(p.x, p.y, true);
                latestPosRef.current = next;
                return next;
              });
            }}
            className="h-7 w-7 rounded-md text-m-secondary hover:bg-m-inset hover:text-m-primary"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-testid="qa-hud-exit"
            title="退出验收模式"
            aria-label="退出验收模式"
            onClick={exitQa}
            className="h-7 w-7 rounded-md text-m-secondary hover:bg-h5-danger-soft hover:text-h5-danger"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-m-inset p-1 text-sm">
        <Button
          type="button"
          variant={hudMode === 'qa' ? 'outline' : 'ghost'}
          size="sm"
          data-testid="qa-mode-qa"
          onClick={() => setHudMode('qa')}
          className={`h-7 rounded-md font-medium ${hudMode === 'qa' ? 'border-m-border bg-m-surface text-m-primary shadow-sm' : 'text-m-secondary hover:text-m-primary'}`}
        >
          内部验收
        </Button>
        <Button
          type="button"
          variant={hudMode === 'align' ? 'outline' : 'ghost'}
          size="sm"
          data-testid="qa-mode-align"
          onClick={() => setHudMode('align')}
          className={`h-7 rounded-md font-medium ${hudMode === 'align' ? 'border-brand-border bg-m-surface text-brand shadow-sm' : 'text-m-secondary hover:text-m-primary'}`}
        >
          对客对齐
        </Button>
      </div>

      {hudMode === 'align' ? (
        <div data-testid="qa-align-panel" className="mb-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="truncate font-medium text-m-primary">
              {typeof window !== 'undefined' ? window.location.pathname || '/' : '/'}
            </span>
            <span className="shrink-0 rounded-full bg-m-inset px-2 py-0.5 text-11 text-m-secondary">
              已标 {Object.keys(alignmentMap).length} 项
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {ALIGNMENT_STATUSES.map((item) => {
              const routeKey = typeof window !== 'undefined' ? window.location.pathname || '/' : '/';
              const selected = alignmentMap[routeKey]?.status === item.value;
              return (
                <Button
                  key={item.value}
                  type="button"
                  variant="outline"
                  size="sm"
                  data-testid={item.testId}
                  onClick={() => setCurrentAlignmentStatus(item.value)}
                  className={`h-8 rounded-md border px-1 text-sm font-medium ${selected ? item.activeClass : 'border-m-border bg-m-surface text-m-primary hover:bg-m-inset'}`}
                >
                  {item.value}
                </Button>
              );
            })}
          </div>
          <Textarea
            data-testid="qa-align-note-textarea"
            value={alignNote}
            onChange={(e) => setAlignNote(e.target.value)}
            rows={2}
            placeholder="填写当前页面的简短调整备注"
            className="rounded-md border-m-border bg-m-surface p-2 text-sm"
          />
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="qa-align-save-btn"
              onClick={saveCurrentAlignmentNote}
              className="h-8 rounded-md border-m-border bg-m-surface px-3 text-sm text-m-primary hover:bg-m-inset"
            >
              保存备注
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              data-testid="qa-align-export-btn"
              onClick={exportAlignmentChecklist}
              className="h-8 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover"
            >
              {alignExported ? '已导出' : '导出对齐清单'}
            </Button>
          </div>
        </div>
      ) : isComplete ? (
        <div data-testid="qa-complete-view" className="mb-3 space-y-3 rounded-xl border border-h5-success/30 bg-h5-success-soft/70 p-4 text-center">
          <div className="text-base font-semibold text-h5-success">
            验收完毕，{passedCount} 通过，{failedCount} 不通过
          </div>
          <div className="flex items-center justify-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="qa-reinspect-btn"
              onClick={() => setReInspecting(true)}
              className="h-8 rounded-md border-m-border-strong bg-m-surface px-3 text-sm font-medium text-m-primary hover:bg-m-inset"
            >
              重新复检
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              data-testid="qa-complete-reset-btn"
              onClick={resetQaRound}
              className="h-8 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand-hover"
            >
              重置本轮
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 truncate text-base font-semibold text-m-primary">{current.title}</div>
              <span
                data-testid="qa-status-badge"
                className={`shrink-0 rounded-full border px-2 py-0.5 text-11 font-medium ${statusMeta.className}`}
              >
                {statusMeta.label}
              </span>
            </div>
            <div
              data-testid="qa-hud-details"
              className="rounded-lg bg-m-inset p-2.5 text-sm leading-relaxed text-m-secondary"
            >
              <div>{current.criteria}</div>
              <div className="mt-1 text-m-tertiary">{current.details}</div>
            </div>
            {currentState.comment && (
              <div className="rounded-lg bg-h5-danger-soft p-2 text-sm text-h5-danger">
                {currentState.comment}
              </div>
            )}
          </div>

          <div data-testid="qa-hud-actions" className="mb-3 grid grid-cols-4 gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="qa-prev-btn"
              onClick={() => navigateItem(safeIndex - 1)}
              className="h-8 rounded-md border-m-border px-1 text-sm text-m-primary hover:bg-m-inset"
            >
              上一项
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              data-testid="qa-pass-btn"
              onClick={markPass}
              className="h-8 rounded-md border-h5-success bg-h5-success px-1 text-sm font-medium text-white hover:opacity-90"
            >
              通过
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              data-testid="qa-fail-btn"
              onClick={() => {
                setInboxOpen(false);
                setFailModalOpen(true);
              }}
              className="h-8 rounded-md border-h5-danger bg-h5-danger px-1 text-sm font-medium text-white hover:opacity-90"
            >
              不通过
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="qa-next-btn"
              onClick={() => navigateItem(safeIndex + 1)}
              className="h-8 rounded-md border-m-border px-1 text-sm text-m-primary hover:bg-m-inset"
            >
              下一项
            </Button>
          </div>
        </>
      )}

      <div className="flex items-center justify-between border-t border-m-divider pt-2.5 text-sm">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="qa-toggle-passed-btn"
          onClick={() => setShowPassed((v) => !v)}
          className="h-7 px-1.5 text-sm text-m-secondary hover:bg-transparent hover:text-brand"
        >
          {showPassed ? '隐藏已过' : '显示全部'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="qa-new-issue-btn"
          onClick={() => {
            setFailModalOpen(false);
            setInboxOpen((v) => !v);
          }}
          className="h-7 px-1.5 text-sm text-m-secondary hover:bg-transparent hover:text-brand"
        >
          随手记
        </Button>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-testid="qa-hud-copy"
            title={copied ? '报告已复制' : '复制验收报告'}
            aria-label={copied ? '报告已复制' : '复制验收报告'}
            onClick={copyReport}
            className="h-7 w-7 rounded-md text-m-secondary hover:bg-m-inset hover:text-brand"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-h5-success" /> : <Copy className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {failModalOpen && (
        <div
          data-testid="qa-fail-comment-modal"
          className="mt-3 space-y-2 rounded-xl border border-h5-danger/30 bg-h5-danger-soft/70 p-3"
        >
          <Textarea
            data-testid="qa-fail-comment-textarea"
            value={failNote}
            onChange={(e) => setFailNote(e.target.value)}
            rows={2}
            placeholder="输入问题现象与期望结果"
            className="rounded-md border-h5-danger/30 bg-m-surface p-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="qa-fail-comment-cancel"
              onClick={() => setFailModalOpen(false)}
              className="h-7 rounded px-2.5 py-1 text-sm text-m-secondary"
            >
              取消
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              data-testid="qa-fail-comment-save"
              onClick={submitFail}
              className="h-7 rounded border-h5-danger bg-h5-danger px-2.5 py-1 text-sm text-white hover:opacity-90"
            >
              保存并下一项
            </Button>
          </div>
        </div>
      )}

      {inboxOpen && (
        <div
          data-testid="qa-inbox-panel"
          className="mt-3 space-y-2 rounded-xl border border-brand-border bg-brand-soft/60 p-3"
        >
          <div className="flex gap-2">
            <Button
              type="button"
              variant={issueSeverity === 'blocker' ? 'destructive' : 'outline'}
              size="sm"
              data-testid="qa-severity-blocker"
              onClick={() => setIssueSeverity('blocker')}
              className={`h-7 rounded px-2 py-1 text-sm ${issueSeverity === 'blocker' ? 'border-h5-danger bg-h5-danger text-white' : 'border-m-border bg-m-surface text-m-secondary'}`}
            >
              阻塞项
            </Button>
            <Button
              type="button"
              variant={issueSeverity === 'next-batch' ? 'default' : 'outline'}
              size="sm"
              data-testid="qa-severity-next-batch"
              onClick={() => setIssueSeverity('next-batch')}
              className={`h-7 rounded px-2 py-1 text-sm ${issueSeverity === 'next-batch' ? 'border-brand bg-brand text-white' : 'border-m-border bg-m-surface text-m-secondary'}`}
            >
              下批优化
            </Button>
          </div>
          <Textarea
            data-testid="qa-issue-textarea"
            value={issueNote}
            onChange={(e) => setIssueNote(e.target.value)}
            rows={2}
            placeholder="记录当前页面的额外发现"
            className="rounded-md border-brand-border bg-m-surface p-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="qa-issue-cancel"
              onClick={() => setInboxOpen(false)}
              className="h-7 rounded px-2.5 py-1 text-sm text-m-secondary"
            >
              取消
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              data-testid="qa-issue-save"
              onClick={submitSpotIssue}
              className="h-7 rounded bg-brand px-2.5 py-1 text-sm text-white hover:bg-brand-hover"
            >
              记录问题
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
