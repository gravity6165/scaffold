import React from 'react';
import { Check, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ApprovalItem } from '../../store/h5Store';
import { AgentActionCard } from './AgentActionCard';
import { MobileButton, MobileCard, MobileTag, type MobileTagTone } from './ui';

interface DecisionCardProps {
  item: ApprovalItem;
  submitting: boolean;
  selected?: boolean;
  onSelect?: (item: ApprovalItem) => void;
  onApprove: (item: ApprovalItem) => void;
  onReject: (item: ApprovalItem) => void;
  onOpenDetail: (item: ApprovalItem) => void;
}

const RISK_LABEL = {
  low: '低风险',
  medium: '中风险',
  high: '高风险'
};

const RISK_TONE: Record<ApprovalItem['riskLevel'], MobileTagTone> = {
  low: 'success',
  medium: 'warning',
  high: 'danger'
};

export function DecisionCard({
  item,
  submitting,
  selected = false,
  onSelect,
  onApprove,
  onReject,
  onOpenDetail
}: DecisionCardProps) {
  const isPending = item.status === '待审批';
  const statusTone: MobileTagTone =
    item.status === '已批准' ? 'success' : item.status === '已驳回' ? 'danger' : 'brand';

  return (
    <MobileCard
      testId={`decision-card-${item.id}`}
      selected={selected}
      className="space-y-2"
    >
      <div
        data-status={item.status}
        className="space-y-2"
      >
        <div className="flex items-start justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              onSelect?.(item);
              onOpenDetail(item);
            }}
            className="block h-auto min-w-0 flex-1 whitespace-normal border-0 bg-transparent p-0 text-left font-normal hover:bg-transparent active:opacity-80"
          >
            <div className="flex items-center gap-1.5">
              <MobileTag tone={RISK_TONE[item.riskLevel]}>{RISK_LABEL[item.riskLevel]}</MobileTag>
              <span className="truncate font-mono text-11 tabular-nums text-m-tertiary">
                {item.code}
              </span>
            </div>
            <div className="mt-1 text-md font-semibold leading-snug tracking-tight text-m-primary">
              {item.title}
            </div>
          </Button>
          <MobileTag tone={statusTone} testId={`decision-status-${item.id}`}>
            {item.status}
          </MobileTag>
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={() => onSelect?.(item)}
          className="block h-auto w-full whitespace-normal rounded-m-control border-0 bg-m-inset p-2.5 text-left font-normal hover:bg-m-inset active:opacity-85"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-11 text-m-secondary">申请金额</span>
            <span className="text-2xl font-bold leading-none tracking-tight tabular-nums text-m-primary">
              ¥{item.amount.toLocaleString('zh-CN')}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 border-t border-m-divider pt-2 text-11">
            <div className="min-w-0">
              <div className="text-m-tertiary">所属部门</div>
              <div className="mt-0.5 truncate font-medium text-m-primary">
                {item.department}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-m-tertiary">预算情况</div>
              <div className="mt-0.5 truncate font-medium text-m-primary">
                {item.budgetStatus}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-m-tertiary">合作方核验</div>
              <div className="mt-0.5 truncate font-medium text-m-primary">
                {item.supplierStatus}
              </div>
            </div>
          </div>
        </Button>

        <AgentActionCard tier={item.agentTier} summary={item.agentSummary} />

        <div className="flex items-center justify-between gap-2">
          <MobileButton
            tone="ghost"
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(item);
              onOpenDetail(item);
            }}
            className="px-1.5 text-m-secondary"
          >
            查看详情
            <ChevronRight className="h-4 w-4" />
          </MobileButton>

          {isPending ? (
            <div className="flex items-center gap-2">
              <MobileButton
                tone="danger"
                size="small"
                disabled={submitting}
                data-testid={`reject-btn-${item.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onReject(item);
                }}
              >
                <X className="h-4 w-4" />
                驳回
              </MobileButton>
              <MobileButton
                tone="primary"
                size="small"
                disabled={submitting}
                data-testid={`approve-btn-${item.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onApprove(item);
                }}
              >
                <Check className="h-4 w-4" />
                {submitting ? '处理中' : '同意'}
              </MobileButton>
            </div>
          ) : (
            <div className="text-sm text-m-secondary">
              {item.decisionNote || '已完成审批'}
            </div>
          )}
        </div>
      </div>
    </MobileCard>
  );
}
