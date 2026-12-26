import React, { useState } from 'react';
import { ChevronRight, PenLine, Plus, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  MobileButton,
  MobileNavBar,
  useMobileToast
} from '../../components/mobile/ui';

export interface ApprovalActionViewProps {
  onBack: () => void;
  onDecided?: (decision: 'approved' | 'rejected', opinion: string) => void;
}

type DecisionKey = 'approve' | 'reject' | 'transfer' | 'add_sign';

const DECISION_OPTIONS: Array<{ key: DecisionKey; label: string; cta: string }> = [
  { key: 'approve', label: '同意', cta: '确认同意' },
  { key: 'reject', label: '驳回', cta: '确认驳回' },
  { key: 'transfer', label: '转办', cta: '确认转办' },
  { key: 'add_sign', label: '加签', cta: '确认加签' }
];

const QUICK_OPINIONS = ['同意', '原则同意 请跟进', '已核实材料', '补充说明后重提'];

export function ApprovalActionView({ onBack, onDecided }: ApprovalActionViewProps) {
  const { showToast } = useMobileToast();
  const [decision, setDecision] = useState<DecisionKey>('approve');
  const [opinion, setOpinion] = useState<string>('同意按计划推进，请同步更新季度资料库进度。');
  const [signed, setSigned] = useState<boolean>(false);
  const [ccCount, setCcCount] = useState<number>(1);
  const [attachmentCount, setAttachmentCount] = useState<number>(0);

  const activeOption = DECISION_OPTIONS.find((item) => item.key === decision) ?? DECISION_OPTIONS[0];

  const handleSubmit = () => {
    if (decision === 'reject' && !opinion.trim()) {
      showToast('驳回时请先填写审批意见', 'warning');
      return;
    }
    if (decision === 'reject') {
      showToast('已驳回并通知发起人', 'warning');
      onDecided?.('rejected', opinion.trim());
      return;
    }
    if (decision === 'transfer') {
      showToast('已提交转办申请', 'success');
      onDecided?.('approved', opinion.trim());
      return;
    }
    if (decision === 'add_sign') {
      showToast('已发起加签流程', 'success');
      onDecided?.('approved', opinion.trim());
      return;
    }
    showToast('已确认同意并流转下一节点', 'success');
    onDecided?.('approved', opinion.trim());
  };

  return (
    <div
      data-testid="v3-approval-action-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar title="审批签批" onBack={onBack} className="shrink-0" />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold text-[var(--m-text-primary)]">
                项目立项申请 华东协作平台二期
              </div>
              <div className="mt-0.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                PR-2026-0891 林嘉禾 提交
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => showToast('正在打开单据详情', 'info')}
              className="h-auto shrink-0 px-1.5 py-1 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
            >
              查看详情
            </Button>
          </div>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            <div className="mb-2.5 text-[13px] font-semibold text-[var(--m-text-primary)]">
              审批决策
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {DECISION_OPTIONS.map((opt) => {
                const active = decision === opt.key;
                return (
                  <Button
                    key={opt.key}
                    type="button"
                    variant="ghost"
                    onClick={() => setDecision(opt.key)}
                    className={cn(
                      'h-[38px] rounded-md px-0 text-[13px] transition-colors',
                      active
                        ? 'border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                        : 'border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]'
                    )}
                  >
                    {opt.label}
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--m-text-primary)]">
                审批意见
              </span>
              <span className="text-[11px] text-[var(--m-text-secondary)]">
                选填 驳回必填
              </span>
            </div>
            <div className="relative rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)]">
              <Textarea
                data-testid="approval-opinion-input"
                value={opinion}
                onChange={(e) => setOpinion(e.target.value.slice(0, 500))}
                placeholder="请输入审批意见"
                className="min-h-[96px] resize-none border-0 bg-transparent px-3 py-2.5 pb-7 text-[13px] leading-5 text-[var(--m-text-primary)] shadow-none placeholder:text-[var(--m-text-tertiary)] focus-visible:ring-0"
              />
              <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                {opinion.length}/500
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_OPINIONS.map((chip) => (
                <Button
                  key={chip}
                  type="button"
                  variant="ghost"
                  onClick={() => setOpinion(chip)}
                  className="h-[26px] rounded-full border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5 text-[12px] font-normal text-[var(--m-text-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
                >
                  {chip}
                </Button>
              ))}
            </div>
          </section>

          <section className="divide-y divide-[var(--m-border-subtle)] rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setCcCount((prev) => prev + 1);
                showToast('已添加抄送成员', 'info');
              }}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="text-[13px] text-[var(--m-text-primary)]">抄送给</span>
              <span className="flex items-center gap-1.5">
                <span className="inline-flex h-6 items-center rounded-full bg-[var(--brand-primary-soft)] px-2 text-[11px] font-medium text-[var(--brand-primary)]">
                  赵敏{ccCount > 1 ? ` 等${ccCount}人` : ''}
                </span>
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--m-border-subtle)] text-[var(--m-text-secondary)]">
                  <Plus className="h-3 w-3" />
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setAttachmentCount((prev) => Math.min(5, prev + 1));
                showToast('已添加示例凭证', 'info');
              }}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex items-center gap-1.5 text-[13px] text-[var(--m-text-primary)]">
                <Paperclip className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                <span>附加凭证</span>
              </span>
              <span className="flex items-center gap-1 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                <span>上传文件或图片 {attachmentCount}/5</span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSigned((prev) => !prev);
                showToast(signed ? '已清除手写签名' : '已采集手写签名', 'success');
              }}
              className="flex h-[52px] w-full items-center justify-between rounded-none px-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex items-center gap-1.5 text-[13px] text-[var(--m-text-primary)]">
                <PenLine className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                <span>手写签名</span>
              </span>
              <span className="flex items-center gap-1">
                <span className="rounded border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5 py-1 text-[12px] text-[var(--brand-primary)]">
                  {signed ? '已签署' : '点击签署'}
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
          </section>
        </div>
      </div>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <MobileButton
          tone={decision === 'reject' ? 'danger' : 'primary'}
          size="large"
          block
          data-testid={decision === 'reject' ? 'approval-reject-btn' : 'approval-approve-btn'}
          onClick={handleSubmit}
          className="h-11 rounded-lg text-[14px] font-semibold"
        >
          {activeOption.cta}
        </MobileButton>
      </footer>
    </div>
  );
}
