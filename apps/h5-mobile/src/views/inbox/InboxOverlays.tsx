import React from 'react';
import type { ApprovalItem } from '../../store/h5Store';
import {
  MobileActionSheet,
  MobileBottomSheet,
  MobileButton,
  MobileCell,
  MobileCellGroup,
  MobileDialog,
  MobileInput
} from '../../components/mobile';
import { CONTEXT_LINES, TRANSFER_CANDIDATES } from './inboxHelpers';

interface InboxOverlaysProps {
  activeApproval: ApprovalItem | null;
  sheetOpen: boolean;
  onSheetOpenChange: (open: boolean) => void;
  remark: string;
  remarkError: string;
  onRemarkChange: (val: string) => void;
  onOpenConfirm: () => void;
  transferOpen: boolean;
  onTransferOpenChange: (open: boolean) => void;
  transferTarget: string;
  onTransferTargetChange: (name: string) => void;
  transferReason: string;
  onTransferReasonChange: (val: string) => void;
  onConfirmTransfer: () => void;
  confirmOpen: boolean;
  onConfirmOpenChange: (open: boolean) => void;
  onConfirmApprove: () => void;
  actionOpen: boolean;
  onActionOpenChange: (open: boolean) => void;
  onOpenDetail: (item: ApprovalItem) => void;
  onQuickReject: (item: ApprovalItem) => void;
}

export function InboxOverlays({
  activeApproval,
  sheetOpen,
  onSheetOpenChange,
  remark,
  remarkError,
  onRemarkChange,
  onOpenConfirm,
  transferOpen,
  onTransferOpenChange,
  transferTarget,
  onTransferTargetChange,
  transferReason,
  onTransferReasonChange,
  onConfirmTransfer,
  confirmOpen,
  onConfirmOpenChange,
  onConfirmApprove,
  actionOpen,
  onActionOpenChange,
  onOpenDetail,
  onQuickReject
}: InboxOverlaysProps) {
  return (
    <>
      <MobileBottomSheet
        open={sheetOpen}
        onOpenChange={onSheetOpenChange}
        title={activeApproval ? activeApproval.title : '处理审批'}
        description={activeApproval ? activeApproval.code : '审批复核面板'}
        heightMode="full"
        footer={
          <MobileButton
            tone="primary"
            block
            data-testid="inbox-open-confirm-btn"
            onClick={onOpenConfirm}
          >
            提交审批
          </MobileButton>
        }
      >
        <div className="space-y-3 py-2">
          {activeApproval ? (
            <MobileCellGroup title="单据摘要">
              <MobileCell title="申请人" extra={activeApproval.applicant} />
              <MobileCell title="所属部门" extra={activeApproval.department} />
              <MobileCell
                title="申请金额"
                extra={`¥${activeApproval.amount.toLocaleString('zh-CN')}`}
              />
              <MobileCell title="当前状态" extra={activeApproval.status} />
            </MobileCellGroup>
          ) : null}

          <MobileCellGroup title="复核依据明细">
            {CONTEXT_LINES.map((line, idx) => (
              <MobileCell key={idx} title={`核验项 ${idx + 1}`} description={line} />
            ))}
          </MobileCellGroup>

          <MobileInput
            label="审批备注"
            placeholder="请输入审批意见或补充说明"
            value={remark}
            onChange={onRemarkChange}
            error={remarkError}
            testId="inbox-remark-input"
          />
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet
        open={transferOpen}
        onOpenChange={onTransferOpenChange}
        title="转派同事处理"
        description={activeApproval ? activeApproval.title : '选择接收同事'}
        heightMode="half"
        testId="inbox-transfer-sheet"
        footer={
          <MobileButton
            tone="primary"
            block
            data-testid="inbox-confirm-transfer-btn"
            onClick={onConfirmTransfer}
          >
            确认转派
          </MobileButton>
        }
      >
        <div className="space-y-3 py-1">
          <MobileCellGroup title="选择接收同事">
            {TRANSFER_CANDIDATES.map((col) => (
              <MobileCell
                key={col.id}
                testId={`inbox-transfer-colleague-${col.id}`}
                title={col.name}
                description={col.role}
                extra={transferTarget === col.name ? '已选' : '选择'}
                onClick={() => onTransferTargetChange(col.name)}
              />
            ))}
          </MobileCellGroup>
          <MobileInput
            label="转派原因"
            placeholder="输入转派说明或协同要求"
            value={transferReason}
            onChange={onTransferReasonChange}
            testId="inbox-transfer-reason"
          />
        </div>
      </MobileBottomSheet>

      <MobileDialog
        open={confirmOpen}
        onOpenChange={onConfirmOpenChange}
        title="确认提交审批"
        description={activeApproval ? `即将批准 ${activeApproval.title}` : '请确认当前操作'}
        testId="inbox-confirm-dialog"
        footer={
          <>
            <MobileButton
              tone="default"
              className="flex-1"
              data-testid="inbox-confirm-cancel-btn"
              onClick={() => onConfirmOpenChange(false)}
            >
              取消
            </MobileButton>
            <MobileButton
              tone="primary"
              className="flex-1"
              data-testid="inbox-confirm-submit-btn"
              onClick={onConfirmApprove}
            >
              确认提交
            </MobileButton>
          </>
        }
      >
        <div className="m-type-meta">
          {remark.trim() ? remark.trim() : '将使用默认审批意见提交'}
        </div>
      </MobileDialog>

      <MobileActionSheet
        open={actionOpen}
        onOpenChange={onActionOpenChange}
        title="审批更多操作"
        actions={[
          {
            id: 'open-detail',
            label: '查看完整详情',
            disabled: !activeApproval,
            onSelect: () => {
              if (activeApproval) {
                onOpenDetail(activeApproval);
              }
            }
          },
          {
            id: 'quick-reject',
            label: '驳回当前单据',
            destructive: true,
            disabled: !activeApproval || activeApproval.status !== '待审批',
            onSelect: () => {
              if (activeApproval) {
                onQuickReject(activeApproval);
              }
            }
          }
        ]}
      />
    </>
  );
}
