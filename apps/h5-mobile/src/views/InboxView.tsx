import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Filter,
  Plus,
  Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useH5Store, type ApprovalItem, type ApprovalStatus } from '../store/h5Store';
import { MobileEmpty, useMobileToast } from '../components/mobile';
import {
  isTerminalStatus,
  type InboxSegment,
  type InboxViewProps
} from './inbox/inboxHelpers';

type TabKey = 'pending_me' | 'initiated' | 'cc' | 'history';

function getStatusBadgeClass(status: ApprovalStatus): string {
  if (status === '已批准' || status === '已完成') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]';
  }
  if (status === '已驳回' || status === '已退回') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]';
  }
  if (status === '审批中') {
    return 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]';
  }
  return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]';
}

function getStatusLabel(status: ApprovalStatus): string {
  if (status === '待审批') return '待处理';
  if (status === '审批中') return '进行中';
  if (status === '已批准') return '已完成';
  return status;
}

function mapSegmentToTab(seg?: InboxSegment): TabKey {
  if (seg === 'initiated') return 'initiated';
  if (seg === 'history') return 'history';
  return 'pending_me';
}

export function InboxView({
  onOpenDetail,
  initialSegment,
  items,
  activeActorName
}: InboxViewProps) {
  const { state, activePersona, resetEpoch } = useH5Store();
  const { showToast } = useMobileToast();
  const sourceApprovals = items ?? state.approvals;
  const currentActorName = activeActorName ?? activePersona.name;
  const isExternalMode = Array.isArray(items);
  const [activeTab, setActiveTab] = useState<TabKey>(() => mapSegmentToTab(initialSegment));
  const [sortAsc, setSortAsc] = useState(false);
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (initialSegment) {
      setActiveTab(mapSegmentToTab(initialSegment));
    }
  }, [initialSegment]);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setActiveTab('pending_me');
      setSortAsc(false);
    }
  }, [resetEpoch]);

  const pendingItems = useMemo(
    () => sourceApprovals.filter((item) => item.status === '待审批' || item.status === '审批中'),
    [sourceApprovals]
  );

  const initiatedItems = useMemo(
    () =>
      sourceApprovals.filter(
        (item) =>
          item.applicant === currentActorName ||
          (!isExternalMode && item.applicant === '苏晴') ||
          item.direction === 'initiated'
      ),
    [sourceApprovals, currentActorName, isExternalMode]
  );

  const ccItems = useMemo(
    () =>
      isExternalMode
        ? sourceApprovals.filter((item) => item.direction === 'cc')
        : sourceApprovals.filter((_, idx) => idx % 2 === 1),
    [sourceApprovals, isExternalMode]
  );

  const historyItems = useMemo(
    () => sourceApprovals.filter((item) => isTerminalStatus(item.status)),
    [sourceApprovals]
  );

  const tabs: Array<{ key: TabKey; label: string; count?: number; testId: string }> = [
    {
      key: 'pending_me',
      label: '待我处理',
      count: pendingItems.length,
      testId: 'inbox-dir-pending-me'
    },
    { key: 'initiated', label: '我发起的', testId: 'inbox-dir-initiated' },
    { key: 'cc', label: '已抄送', testId: 'inbox-dir-cc' },
    { key: 'history', label: '已完成', testId: 'inbox-dir-history' }
  ];

  const rawList: ApprovalItem[] =
    activeTab === 'pending_me'
      ? pendingItems
      : activeTab === 'initiated'
        ? initiatedItems
        : activeTab === 'cc'
          ? ccItems
          : historyItems;

  const visibleList = useMemo(() => {
    const fallback = isExternalMode ? rawList : rawList.length > 0 ? rawList : sourceApprovals.slice(0, 4);
    return sortAsc ? fallback.slice().reverse() : fallback;
  }, [rawList, sourceApprovals, sortAsc, isExternalMode]);

  return (
    <div
      data-screen-archetype="inbox"
      data-testid="h5-inbox-workspace"
      data-template-id="TPL-10"
      data-template-mode="todo"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="shrink-0 border-b border-[var(--m-border)] bg-[var(--m-surface)]">
        <div className="flex h-[44px] items-center justify-between px-3">
          <h1 className="text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
            待办
          </h1>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="搜索待办"
              onClick={() => showToast('可在工作台右上角全局搜索', 'default')}
              className="h-8 w-8 rounded-lg text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
            >
              <Search className="h-5 w-5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="新建单据"
              onClick={() => showToast('请前往工作台发起新申请', 'default')}
              className="h-8 w-8 rounded-lg text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div
          data-testid="inbox-direction-tabs"
          className="grid h-[42px] grid-cols-4 border-t border-[var(--m-divider)] bg-[var(--m-surface)]"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Button
                key={tab.key}
                type="button"
                variant="ghost"
                data-testid={tab.testId}
                onClick={() => setActiveTab(tab.key)}
                className={`h-full rounded-none border-0 border-b-2 px-1 text-[12px] tabular-nums transition-colors hover:bg-transparent ${
                  active
                    ? 'border-b-[var(--brand-primary)] font-semibold text-[var(--m-text-primary)]'
                    : 'border-b-transparent font-medium text-[var(--m-text-secondary)]'
                }`}
              >
                {tab.label}
                {typeof tab.count === 'number' && tab.count > 0 ? ` ${tab.count}` : ''}
              </Button>
            );
          })}
        </div>

        <div className="flex h-[38px] items-center justify-between border-t border-[var(--m-divider)] bg-[var(--m-surface)] px-3">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('当前显示全部单据类型', 'default')}
              className="h-7 gap-0.5 px-1 text-[12px] font-normal text-[var(--m-text-secondary)] hover:bg-transparent"
            >
              <span>全部类型</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('当前显示全部紧急程度', 'default')}
              className="h-7 gap-0.5 px-1 text-[12px] font-normal text-[var(--m-text-secondary)] hover:bg-transparent"
            >
              <span>紧急程度</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSortAsc((prev) => !prev)}
              className="h-7 gap-1 px-1 text-[12px] font-normal text-[var(--m-text-secondary)] hover:bg-transparent"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>{sortAsc ? '正序' : '排序'}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('筛选条件已为默认全部', 'default')}
              className="h-7 gap-1 px-1 text-[12px] font-normal text-[var(--m-text-secondary)] hover:bg-transparent"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>筛选</span>
            </Button>
          </div>
        </div>
      </header>

      <main
        data-testid="h5-inbox-list"
        className="scrollbar-none min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3"
      >
        {visibleList.length === 0 ? (
          <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] py-8">
            <MobileEmpty
              status="default"
              title="暂无待办记录"
              description="当前筛选条件下没有需要处理的单据"
            />
          </div>
        ) : (
          visibleList.map((item) => {
            const isActionable = item.status === '待审批';
            const cleanTime = (item.auditTrail?.[0]?.time || '今天').replace(/:/g, '时');
            return (
              <article
                key={item.id}
                role="button"
                tabIndex={0}
                data-testid={`inbox-card-${item.id}`}
                onClick={() => onOpenDetail(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenDetail(item);
                  }
                }}
                className="flex cursor-pointer flex-col gap-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3 transition-colors active:bg-[var(--m-inset)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[14px] font-semibold leading-[22px] text-[var(--m-text-primary)]">
                    {item.title}
                  </h2>
                  <span
                    className={`shrink-0 rounded border px-1.5 py-0.5 text-[12px] font-normal leading-4 ${getStatusBadgeClass(
                      item.status
                    )}`}
                  >
                    {getStatusLabel(item.status)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium leading-[18px] tabular-nums text-[var(--m-text-secondary)]">
                  <span>单号 {item.code}</span>
                  <span>
                    {item.amount > 0
                      ? `金额 ¥${item.amount.toLocaleString('zh-CN', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}`
                      : `所属 ${item.department}`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--m-divider)] pt-2">
                  <div className="flex items-center gap-2 text-[12px] font-medium leading-[18px] tabular-nums text-[var(--m-text-secondary)]">
                    <span>发起人 {item.applicant}</span>
                    <span>{cleanTime}</span>
                  </div>
                  {isActionable ? (
                    <Button
                      type="button"
                      variant="ghost"
                      data-testid={`blueprint-approval-${item.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDetail(item);
                      }}
                      className="h-[26px] shrink-0 rounded-md bg-[var(--brand-primary)] px-3 text-[12px] font-semibold text-white hover:bg-[var(--brand-primary-hover)] hover:text-white"
                    >
                      审批
                    </Button>
                  ) : (
                    <span className="inline-flex shrink-0 items-center text-[12px] font-medium text-[var(--m-text-secondary)]">
                      查看
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>
              </article>
            );
          })
        )}
      </main>
    </div>
  );
}
