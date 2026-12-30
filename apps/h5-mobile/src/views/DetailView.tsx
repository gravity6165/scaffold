import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  FileText,
  Forward,
  MoreHorizontal,
  Table2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useH5Store, type ApprovalItem, type ApprovalStatus } from '../store/h5Store';
import {
  MobileActionSheet,
  useMobileToast,
  type MobileActionItem
} from '../components/mobile';

export interface DetailViewFieldRow {
  label: string;
  value: string;
}

export interface DetailViewSubTableBlock {
  id: string;
  label: string;
  rows: Array<Array<DetailViewFieldRow>>;
}

export interface DetailViewAttachment {
  name: string;
  size?: string;
}

interface DetailViewProps {
  item: ApprovalItem;
  onBack: () => void;
  onRequestReject: (item: ApprovalItem) => void;
  title?: string;
  rows?: DetailViewFieldRow[];
  subTables?: DetailViewSubTableBlock[];
  attachments?: DetailViewAttachment[];
  showActions?: boolean;
  onApprove?: (item: ApprovalItem) => void;
  onTransfer?: (item: ApprovalItem) => void;
  dataTestId?: string;
}

function getDetailStatusClass(status: ApprovalStatus): string {
  if (status === '已批准' || status === '已完成') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]';
  }
  if (status === '已驳回' || status === '已退回') {
    return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]';
  }
  return 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]';
}

export function DetailView({
  item,
  onBack,
  onRequestReject,
  title,
  rows: externalRows,
  subTables,
  attachments,
  showActions = true,
  onApprove,
  onTransfer,
  dataTestId
}: DetailViewProps) {
  const {
    state,
    submittingId,
    advanceApproval,
    returnApproval,
    addSignApproval,
    transferApproval
  } = useH5Store();
  const { showToast } = useMobileToast();
  const isExternalMode = Array.isArray(externalRows);
  const currentItem = isExternalMode ? item : state.approvals.find((a) => a.id === item.id) || item;
  const [snapshotRevision, setSnapshotRevision] = useState<number>(currentItem.revisionId);
  const [overflowOpen, setOverflowOpen] = useState(false);

  useEffect(() => {
    setSnapshotRevision(currentItem.revisionId);
    setOverflowOpen(false);
  }, [item.id, currentItem.revisionId]);

  const busy = submittingId === currentItem.id;

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(currentItem.code).catch(() => {});
    }
    showToast('已复制单据编号', 'success');
  };

  const handleTransfer = () => {
    if (onTransfer) {
      onTransfer(currentItem);
      return;
    }
    const ok = transferApproval(currentItem.id, '沈亦安', '移动端转办协同');
    if (ok) {
      setSnapshotRevision(snapshotRevision + 1);
      showToast('已转办给沈亦安', 'success');
    } else {
      showToast('已发起转办协同', 'default');
    }
  };

  const handleApprove = () => {
    if (onApprove) {
      onApprove(currentItem);
      return;
    }
    if (advanceApproval(currentItem.id, '移动端确认同意通过')) {
      setSnapshotRevision(snapshotRevision + 1);
      showToast('审批已通过', 'success');
    } else {
      showToast('当前单据已完成审批', 'default');
    }
  };

  const overflowActions: MobileActionItem[] = [
    {
      id: 'transfer',
      label: '转办他人',
      disabled: busy,
      onSelect: handleTransfer
    },
    {
      id: 'add-sign',
      label: '加签协办',
      disabled: busy,
      onSelect: () => {
        if (addSignApproval(currentItem.id, '周明', '移动端发起加签协办')) {
          showToast('已加签给周明', 'default');
        }
      }
    },
    {
      id: 'return-prev',
      label: '退回上节点',
      destructive: true,
      disabled: busy,
      onSelect: () => {
        if (returnApproval(currentItem.id, '退回上节点补充说明')) {
          showToast('已退回上节点', 'default');
        }
      }
    }
  ];

  const rows = externalRows ?? [
    { label: '发起人', value: currentItem.applicant || '林嘉禾' },
    { label: '所属部门', value: currentItem.department || '华东区域服务组' },
    { label: '关联项目', value: '协作平台能力升级' },
    { label: '期望生效', value: '2027-01-15' },
    {
      label: '申请说明',
      value: currentItem.formDetail || '用于完成核心工作流组件重构及多端同步联调。'
    }
  ];

  const rawTime = (currentItem.auditTrail?.[0]?.time || '2026-12-24 10时15分').replace(
    /:/g,
    '时'
  );

  return (
    <div
      data-testid={dataTestId || 'blueprint-detail-screen'}
      data-template-id="TPL-13"
      data-template-mode="detail"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="relative flex h-[44px] shrink-0 items-center justify-between border-b border-[var(--m-border)] bg-[var(--m-surface)] px-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="返回"
          onClick={onBack}
          className="h-9 w-9 justify-start text-[var(--m-text-primary)] hover:bg-transparent"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="pointer-events-none absolute inset-x-0 text-center text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
          {title || '单据详情'}
        </h1>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="更多操作"
          onClick={() => setOverflowOpen(true)}
          className="h-9 w-9 justify-end text-[var(--m-text-primary)] hover:bg-transparent"
        >
          <MoreHorizontal className="h-5 w-5" />
        </Button>
      </header>

      <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <section className="space-y-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-[16px] font-semibold leading-6 text-[var(--m-text-primary)]">
              {currentItem.title}
            </h2>
            <span
              className={`shrink-0 rounded border px-1.5 py-0.5 text-[12px] font-normal leading-4 ${getDetailStatusClass(
                currentItem.status
              )}`}
            >
              {currentItem.status}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[12px] font-medium tabular-nums text-[var(--m-text-secondary)]">
            <span>{currentItem.code}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="复制单号"
              onClick={handleCopyCode}
              className="h-5 w-5 text-[var(--m-text-secondary)] hover:bg-transparent"
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <span>{rawTime}</span>
          </div>
          {(!isExternalMode || currentItem.amount > 0) ? (
            <div className="border-t border-[var(--m-divider)] pt-2.5">
              <p className="text-[16px] font-semibold leading-6 tabular-nums text-[var(--m-text-primary)]">
                {isExternalMode ? '核心金额 ¥' : '申请预算 ¥'}
                {currentItem.amount.toLocaleString('zh-CN', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}
              </p>
            </div>
          ) : null}
        </section>

        <section className="space-y-2.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start gap-2 text-[13px] leading-[18px]">
              <span className="w-[88px] shrink-0 text-[var(--m-text-secondary)]">
                {row.label}
              </span>
              <span className="min-w-0 flex-1 break-words tabular-nums text-[var(--m-text-primary)]">
                {row.value}
              </span>
            </div>
          ))}
        </section>

        {Array.isArray(subTables) && subTables.map((sub) => (
          <section key={sub.id} className="space-y-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
            <div className="flex items-center justify-between text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
              <span>{sub.label}</span>
              <span className="text-[11px] font-normal tabular-nums text-[var(--m-text-secondary)]">{sub.rows.length} 条</span>
            </div>
            {sub.rows.length === 0 ? (
              <div className="text-[12px] text-[var(--m-text-secondary)]">暂无明细行</div>
            ) : (
              <div className="space-y-2">
                {sub.rows.map((cells, idx) => (
                  <div key={idx} className="rounded-md border border-[var(--m-border)] bg-[var(--m-inset)] px-2.5 py-2 text-[12px] text-[var(--m-text-primary)]">
                    {cells.map((c) => `${c.label} ${c.value}`).join(' / ')}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        {isExternalMode ? (
          Array.isArray(attachments) && attachments.length > 0 ? (
            <section className="space-y-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
              <h3 className="text-[13px] font-semibold leading-[18px] tabular-nums text-[var(--m-text-primary)]">
                附件 {attachments.length}
              </h3>
              {attachments.map((att, idx) => (
                <Button
                  key={`${att.name}-${idx}`}
                  type="button"
                  variant="ghost"
                  onClick={() => showToast(`正在预览${att.name}`, 'default')}
                  className="flex h-auto w-full items-center justify-between gap-2 rounded-md border border-[var(--m-border)] bg-[var(--m-inset)] p-2 text-left font-normal hover:bg-[var(--m-surface-3)]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[var(--m-text-primary)]">{att.name}</p>
                      {att.size ? <p className="text-[12px] tabular-nums text-[var(--m-text-secondary)]">{att.size}</p> : null}
                    </div>
                  </div>
                  <Eye className="h-[18px] w-[18px] shrink-0 text-[var(--m-text-secondary)]" />
                </Button>
              ))}
            </section>
          ) : null
        ) : (
          <section className="space-y-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
            <h3 className="text-[13px] font-semibold leading-[18px] tabular-nums text-[var(--m-text-primary)]">
              附件 2
            </h3>
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('正在预览项目二期立项方案_v2.pdf', 'default')}
              className="flex h-auto w-full items-center justify-between gap-2 rounded-md border border-[var(--m-border)] bg-[var(--m-inset)] p-2 text-left font-normal hover:bg-[var(--m-surface-3)]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-5 w-5 shrink-0 text-[var(--h5-danger)]" />
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-[var(--m-text-primary)]">
                    项目二期立项方案_v2.pdf
                  </p>
                  <p className="text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                    3.1 MB
                  </p>
                </div>
              </div>
              <Eye className="h-[18px] w-[18px] shrink-0 text-[var(--m-text-secondary)]" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('正在预览预算调整明细表.xlsx', 'default')}
              className="flex h-auto w-full items-center justify-between gap-2 rounded-md border border-[var(--m-border)] bg-[var(--m-inset)] p-2 text-left font-normal hover:bg-[var(--m-surface-3)]"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Table2 className="h-5 w-5 shrink-0 text-[var(--h5-success)]" />
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-[var(--m-text-primary)]">
                    预算调整明细表.xlsx
                  </p>
                  <p className="text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                    840 KB
                  </p>
                </div>
              </div>
              <Eye className="h-[18px] w-[18px] shrink-0 text-[var(--m-text-secondary)]" />
            </Button>
          </section>
        )}

        <section
          data-testid="detail-progress-rail"
          className="space-y-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
        >
          <h3 className="text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
            流转进度
          </h3>
          <div className="flex flex-col gap-3 pl-1">
            {currentItem.flowNodes.map((node, idx) => {
              const isLast = idx === currentItem.flowNodes.length - 1;
              const isDone = node.status === 'done';
              const isCurrent = node.status === 'current';
              return (
                <div key={node.id} className="flex items-start gap-3">
                  <div className="flex flex-col items-center">
                    {isDone ? (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--h5-success)] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    ) : isCurrent ? (
                      <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[var(--brand-primary-soft)] bg-[var(--brand-primary)]" />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[var(--m-border)] bg-[var(--m-surface)]" />
                    )}
                    {!isLast ? (
                      <span className="mt-1 h-6 w-px bg-[var(--m-border)]" />
                    ) : null}
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <span
                      className={`flex items-center gap-2 text-[12px] leading-[18px] ${
                        isCurrent
                          ? 'font-semibold text-[var(--m-text-primary)]'
                          : isDone
                            ? 'font-medium text-[var(--m-text-primary)]'
                            : 'font-medium text-[var(--m-text-secondary)]'
                      }`}
                    >
                      <span>{node.role}</span>
                      <span className={isCurrent ? '' : 'text-[var(--m-text-secondary)]'}>
                        {isCurrent ? `${node.person} 当前节点` : node.person}
                      </span>
                    </span>
                    {isCurrent ? (
                      <span className="shrink-0 rounded-full border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] px-2 py-0.5 text-[12px] font-medium leading-4 text-[var(--m-text-primary)]">
                        处理中
                      </span>
                    ) : isDone ? (
                      <span className="shrink-0 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                        {(node.time || '已完成').replace(/:/g, '时')}
                      </span>
                    ) : (
                      <span className="shrink-0 text-[12px] text-[var(--m-text-secondary)]">
                        待到达
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {showActions ? (
        <footer className="flex shrink-0 items-center gap-2.5 border-t border-[var(--m-border)] bg-[var(--m-surface)] px-3 py-2.5">
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            data-testid="detail-transfer-btn"
            onClick={handleTransfer}
            className="h-10 shrink-0 gap-1 rounded-lg border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-[12px] font-medium text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)]"
          >
            <Forward className="h-[18px] w-[18px]" />
            <span>转办</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            data-testid="detail-reject-btn"
            onClick={() => onRequestReject(currentItem)}
            className="h-10 flex-1 rounded-lg border-[var(--m-border)] bg-[var(--m-surface)] text-[14px] font-medium text-[var(--h5-danger)] hover:bg-[var(--m-inset)] hover:text-[var(--h5-danger)]"
          >
            驳回
          </Button>
          <Button
            type="button"
            disabled={busy}
            data-testid="detail-approve-btn"
            onClick={handleApprove}
            className="h-10 flex-1 rounded-lg bg-[var(--brand-primary)] text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)] hover:text-white"
          >
            {busy ? '处理中' : '同意'}
          </Button>
        </footer>
      ) : null}

      <MobileActionSheet
        open={overflowOpen}
        onOpenChange={setOverflowOpen}
        title="更多审批操作"
        actions={overflowActions}
        testId="detail-bpm-overflow-sheet"
      />
    </div>
  );
}
