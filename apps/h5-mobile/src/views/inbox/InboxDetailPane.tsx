import React from 'react';
import { ArrowRightLeft } from 'lucide-react';
import type { AgentGrantItem, AlertItem, ApprovalItem } from '../../store/h5Store';
import {
  AgentActionCard,
  ApprovalFlowCard,
  MobileButton,
  MobileCell,
  MobileCellGroup
} from '../../components/mobile';
import type { InboxFilter, InboxSegment } from './inboxHelpers';

interface InboxDetailPaneProps {
  segment: InboxSegment;
  filter: InboxFilter;
  activeAlert: AlertItem | null;
  activeApproval: ApprovalItem | null;
  agentGrants: AgentGrantItem[];
  submittingId: string | null;
  onAcknowledgeAlert: (id: string) => void;
  onRequestReject: (item: ApprovalItem) => void;
  onApprove: (id: string) => void;
  onOpenTransfer: () => void;
}

export function InboxDetailPane({
  segment,
  filter,
  activeAlert,
  activeApproval,
  agentGrants,
  submittingId,
  onAcknowledgeAlert,
  onRequestReject,
  onApprove,
  onOpenTransfer
}: InboxDetailPaneProps) {
  return (
    <aside data-testid="inbox-detail-pane" className="m-fold-detail-pane min-w-0">
      <div data-testid="h5-inbox-detail" className="space-y-3">
        {segment === 'alerts' ? (
          activeAlert ? (
            <div className="space-y-3">
              <MobileCellGroup title="异常预警详情">
                <MobileCell
                  title={activeAlert.title}
                  description={`${activeAlert.department} ${activeAlert.metricText}`}
                  extra={activeAlert.status}
                />
                <MobileCell title="处置建议" description={activeAlert.agentDraft} />
              </MobileCellGroup>
              {activeAlert.status === '待处理' ? (
                <MobileButton
                  tone="primary"
                  block
                  onClick={() => onAcknowledgeAlert(activeAlert.id)}
                >
                  确认采纳并转入跟进
                </MobileButton>
              ) : null}
            </div>
          ) : (
            <MobileCellGroup>
              <MobileCell title="暂无经营预警事项" />
            </MobileCellGroup>
          )
        ) : filter === 'grants' ? (
          <MobileCellGroup title="授权边界说明">
            <MobileCell
              title="最小权限原则"
              description="所有自动草拟与执行权限均按最小范围启用并记录至操作台账"
            />
            {agentGrants.map((grant) => (
              <MobileCell
                key={grant.id}
                title={grant.name}
                extra={grant.enabled ? '生效中' : '未启用'}
              />
            ))}
          </MobileCellGroup>
        ) : activeApproval ? (
          <div className="space-y-3">
            <MobileCellGroup title={activeApproval.code}>
              <MobileCell
                title={activeApproval.title}
                description={`${activeApproval.department} ${activeApproval.applicant}`}
                extra={activeApproval.status}
              />
              <MobileCell
                title="当前处理人"
                extra={activeApproval.assignee}
                testId="inbox-detail-assignee"
              />
              <MobileCell
                title="申请金额"
                extra={`¥${activeApproval.amount.toLocaleString('zh-CN')}`}
              />
              <MobileCell title="预算情况" description={activeApproval.budgetStatus} />
              <MobileCell title="合作方核验" description={activeApproval.supplierStatus} />
            </MobileCellGroup>

            <AgentActionCard tier={activeApproval.agentTier} summary={activeApproval.agentSummary} />

            <ApprovalFlowCard
              testId="inbox-approval-flow-card"
              nodes={activeApproval.flowNodes}
              ccList={activeApproval.ccList}
            />

            {activeApproval.status === '待审批' ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <MobileButton
                    tone="danger"
                    className="flex-1"
                    disabled={submittingId === activeApproval.id}
                    onClick={() => onRequestReject(activeApproval)}
                  >
                    驳回
                  </MobileButton>
                  <MobileButton
                    tone="primary"
                    className="flex-1"
                    disabled={submittingId === activeApproval.id}
                    loading={submittingId === activeApproval.id}
                    onClick={() => onApprove(activeApproval.id)}
                  >
                    同意
                  </MobileButton>
                </div>
                <MobileButton
                  tone="default"
                  block
                  data-testid="inbox-open-transfer-btn"
                  onClick={onOpenTransfer}
                >
                  <ArrowRightLeft className="h-4 w-4" />
                  <span>转派同事</span>
                </MobileButton>
              </div>
            ) : (
              <MobileCellGroup>
                <MobileCell
                  title="处理结果"
                  description={activeApproval.decisionNote || '该事项已完成审批'}
                />
              </MobileCellGroup>
            )}
          </div>
        ) : (
          <MobileCellGroup>
            <MobileCell title="选择左侧审批事项查看详情" />
          </MobileCellGroup>
        )}
      </div>
    </aside>
  );
}
