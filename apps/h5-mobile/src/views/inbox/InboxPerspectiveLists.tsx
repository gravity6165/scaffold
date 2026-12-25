import React from 'react';
import { MoreHorizontal, ShieldCheck } from 'lucide-react';
import type { AgentGrantItem, AlertItem, ApprovalItem } from '../../store/h5Store';
import {
  DecisionCard,
  MobileButton,
  MobileCard,
  MobileCell,
  MobileCellGroup,
  MobileEmpty,
  MobileTag
} from '../../components/mobile';
import {
  AGENT_TAG_TEXT,
  getDotClass,
  getPillClass,
  getProgressBadgeText,
  getProgressTagTone,
  type InboxFilter
} from './inboxHelpers';

interface AlertsListProps {
  alerts: AlertItem[];
  pendingAlertsCount: number;
  onSelectAlert: (alert: AlertItem) => void;
}

export function AlertsList({ alerts, pendingAlertsCount, onSelectAlert }: AlertsListProps) {
  return (
    <div data-testid="inbox-alerts-list" className="space-y-2.5">
      <div className="flex items-center justify-between px-1 pt-0.5">
        <h2 className="text-base font-bold text-m-primary">经营动态预警</h2>
        <span className="text-sm tabular-nums text-m-secondary">
          待处理 {pendingAlertsCount} 项
        </span>
      </div>

      {alerts.length === 0 ? (
        <MobileEmpty
          status="empty"
          title="暂无经营预警"
          description="当前没有待关注的经营异常"
        />
      ) : (
        alerts.map((alert) => (
          <MobileButton
            key={alert.id}
            tone="ghost"
            size="small"
            data-testid={`h5-alert-card-${alert.id}`}
            onClick={() => onSelectAlert(alert)}
            className="m-card-elevated block h-auto w-full flex-col items-stretch gap-0 px-3 py-3 text-left transition-opacity active:opacity-85"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className={getDotClass(alert.severity)} />
                <span className="truncate text-base font-bold leading-5 text-m-primary">
                  {alert.title}
                </span>
              </div>
              <span
                className={`shrink-0 rounded-m-pill px-2 py-0.5 text-sm font-semibold ${getPillClass(
                  alert.severity,
                  alert.status
                )}`}
              >
                {alert.status}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-2 pl-3 text-sm font-normal text-m-secondary">
              <span>{alert.department}</span>
              <span className="tabular-nums">{alert.metricText}</span>
            </div>

            <div className="m-agent-strip mt-2 flex items-center gap-2 px-2.5 py-2">
              <span className="m-agent-tag shrink-0 px-1.5 py-0.5 text-sm font-bold">
                {AGENT_TAG_TEXT[alert.agentTier]}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-normal text-m-primary">
                {alert.agentDraft}
              </span>
            </div>
          </MobileButton>
        ))
      )}
    </div>
  );
}

interface ApprovalCardsListProps {
  approvals: ApprovalItem[];
  activeId: string | null;
  listTestId: string;
  cardTestIdPrefix: string;
  emptyTitle: string;
  emptyDescription: string;
  variant: 'initiated' | 'history';
  onOpen: (item: ApprovalItem) => void;
}

export function ApprovalCardsList({
  approvals,
  activeId,
  listTestId,
  cardTestIdPrefix,
  emptyTitle,
  emptyDescription,
  variant,
  onOpen
}: ApprovalCardsListProps) {
  return (
    <div data-testid={listTestId} className="space-y-3">
      {approvals.map((item) => (
        <MobileCard
          key={item.id}
          compact
          interactive
          selected={activeId === item.id}
          testId={`${cardTestIdPrefix}-${item.id}`}
          className="m-card-elevated rounded-m-card transition-opacity active:opacity-85"
          onClick={() => onOpen(item)}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="min-w-0 flex-1 truncate text-base font-bold leading-5 text-m-primary">
              {item.title}
            </span>
            <MobileTag tone={getProgressTagTone(item.status)} dot>
              {variant === 'initiated' ? getProgressBadgeText(item.status) : item.status}
            </MobileTag>
          </div>
          {variant === 'initiated' ? (
            <>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-sm text-m-secondary">
                <span>当前处理 {item.assignee}</span>
                <span className="tabular-nums">¥{item.amount.toLocaleString('zh-CN')}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-sm text-m-secondary">
                <span>{item.department}</span>
                <span className="tabular-nums">{item.createdAt}</span>
              </div>
            </>
          ) : (
            <>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-sm text-m-secondary">
                <span className="tabular-nums">办结时间 {item.decidedAt || item.createdAt}</span>
                <span className="tabular-nums">流转 {(item.auditTrail || []).length} 步</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-sm text-m-secondary">
                <span>{item.department}</span>
                <span className="tabular-nums">¥{item.amount.toLocaleString('zh-CN')}</span>
              </div>
            </>
          )}
        </MobileCard>
      ))}
      {approvals.length === 0 ? (
        <MobileEmpty
          status="empty"
          title={emptyTitle}
          description={emptyDescription}
        />
      ) : null}
    </div>
  );
}

interface PendingApprovalsSectionProps {
  filters: Array<{ id: InboxFilter; label: string }>;
  filter: InboxFilter;
  onFilterChange: (next: InboxFilter) => void;
  activeApproval: ApprovalItem | null;
  visibleApprovals: ApprovalItem[];
  agentGrants: AgentGrantItem[];
  submittingId: string | null;
  onOpenSheet: () => void;
  onOpenActions: () => void;
  onSelectApproval: (id: string) => void;
  onApprove: (id: string) => void;
  onRequestReject: (item: ApprovalItem) => void;
  onOpenDetail: (item: ApprovalItem) => void;
  onToggleGrant: (id: string) => void;
}

export function PendingApprovalsSection({
  filters,
  filter,
  onFilterChange,
  activeApproval,
  visibleApprovals,
  agentGrants,
  submittingId,
  onOpenSheet,
  onOpenActions,
  onSelectApproval,
  onApprove,
  onRequestReject,
  onOpenDetail,
  onToggleGrant
}: PendingApprovalsSectionProps) {
  return (
    <>
      <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <MobileButton
            key={f.id}
            size="small"
            tone={filter === f.id ? 'primary' : 'default'}
            className="shrink-0"
            onClick={() => onFilterChange(f.id)}
          >
            {f.label}
          </MobileButton>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <MobileButton
          tone="primary"
          size="medium"
          className="flex-1"
          data-testid="inbox-open-sheet-btn"
          disabled={!activeApproval}
          onClick={onOpenSheet}
        >
          处理审批
        </MobileButton>
        <MobileButton
          tone="default"
          size="medium"
          data-testid="inbox-open-actions-btn"
          onClick={onOpenActions}
        >
          <MoreHorizontal className="h-4 w-4" />
          <span>更多操作</span>
        </MobileButton>
      </div>

      <div className="mt-3">
        {filter === 'grants' ? (
          <MobileCellGroup title="智能体权限清单">
            {agentGrants.map((grant) => (
              <MobileCell
                key={grant.id}
                leading={<ShieldCheck className="h-4 w-4" />}
                title={grant.name}
                description={grant.scopeText}
                extra={
                  <MobileButton
                    size="small"
                    tone={grant.enabled ? 'primary' : 'default'}
                    onClick={() => onToggleGrant(grant.id)}
                  >
                    {grant.enabled ? '已启用' : '已停用'}
                  </MobileButton>
                }
              />
            ))}
          </MobileCellGroup>
        ) : (
          <div className="space-y-3">
            {visibleApprovals.map((item) => (
              <DecisionCard
                key={item.id}
                item={item}
                selected={activeApproval?.id === item.id}
                onSelect={(target) => onSelectApproval(target.id)}
                submitting={submittingId === item.id}
                onApprove={(target) => onApprove(target.id)}
                onReject={onRequestReject}
                onOpenDetail={onOpenDetail}
              />
            ))}
            {visibleApprovals.length === 0 ? (
              <MobileEmpty
                status="empty"
                title="暂无审批事项"
                description="请调整筛选条件或下拉刷新"
              />
            ) : null}
          </div>
        )}
      </div>
    </>
  );
}
