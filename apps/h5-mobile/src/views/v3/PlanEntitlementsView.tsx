import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronRight, FileText, Receipt, SlidersHorizontal } from 'lucide-react';
import { MobileButton, MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface PlanEntitlementsViewProps {
  onBack: () => void;
}

interface QuotaItem {
  id: string;
  label: string;
  usage: string;
  percent: number;
  warning?: boolean;
}

const QUOTA_ITEMS: QuotaItem[] = [
  {
    id: 'seats',
    label: '成员席位',
    usage: '18 / 25 席',
    percent: 72
  },
  {
    id: 'storage',
    label: '云端存储空间',
    usage: '412 / 500 GB',
    percent: 82,
    warning: true
  },
  {
    id: 'api',
    label: 'API 调用次数',
    usage: '142,800 / 500,000 次',
    percent: 29
  },
  {
    id: 'meeting',
    label: '音视频会议时长',
    usage: '860 / 2,000 分钟',
    percent: 43
  }
];

export function PlanEntitlementsView({ onBack }: PlanEntitlementsViewProps) {
  const { showToast } = useMobileToast();
  const [autoRenew, setAutoRenew] = useState(true);

  const handleToggleAutoRenew = () => {
    setAutoRenew((prev) => {
      const next = !prev;
      showToast(next ? '已开启自动续费' : '已关闭自动续费', 'info');
      return next;
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)] text-[var(--m-text-primary)]">
      <MobileNavBar
        title="套餐与权益"
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast('已打开配额使用明细', 'info')}
            data-mobile-interactive="true"
            className="h-9 rounded-md px-2 text-[13px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
          >
            明细
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-[16px] font-semibold text-[var(--m-text-primary)]">
                企业协同专业版
              </span>
              <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
                生效中
              </span>
            </div>
            <span className="shrink-0 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
              有效期至 2027-06-30
            </span>
          </div>

          <div className="my-3 border-t border-[var(--m-border-subtle)]" />

          <div className="grid grid-cols-2 divide-x divide-[var(--m-border-subtle)]">
            <div className="pr-3">
              <div className="text-[12px] text-[var(--m-text-secondary)]">账户可用余额</div>
              <div className="mt-1 text-[22px] font-semibold leading-tight tabular-nums text-[var(--m-text-primary)]">
                ¥ 6,840.50
              </div>
            </div>
            <div className="pl-3.5">
              <div className="text-[12px] text-[var(--m-text-secondary)]">本月预估账单</div>
              <div className="mt-1 text-[22px] font-semibold leading-tight tabular-nums text-[var(--m-text-primary)]">
                ¥ 2,480.00
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-semibold text-[var(--m-text-primary)]">
              用量与额度总览
            </span>
            <span className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
              周期 12-01 至 12-31
            </span>
          </div>

          <div className="mt-3 space-y-3.5">
            {QUOTA_ITEMS.map((item) => (
              <div key={item.id}>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-medium text-[var(--m-text-primary)]">{item.label}</span>
                  <span
                    className={cn(
                      'tabular-nums',
                      item.warning ? 'font-medium text-amber-600' : 'text-[var(--m-text-secondary)]'
                    )}
                  >
                    {item.usage}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--m-surface-inset)]">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all',
                      item.warning ? 'bg-amber-500' : 'bg-[var(--brand-primary)]'
                    )}
                    style={{ width: `${item.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
          <div className="border-b border-[var(--m-border-subtle)] px-3.5 py-2.5 text-[13px] font-semibold text-[var(--m-text-primary)]">
            账单与发票
          </div>
          <div className="divide-y divide-[var(--m-border-subtle)]">
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('已打开历史账单记录', 'info')}
              data-mobile-interactive="true"
              className="flex h-12 w-full items-center justify-between gap-2 rounded-none px-3.5 text-left hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Receipt className="h-4 w-4 shrink-0 text-[var(--m-text-secondary)]" />
                <span className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">
                  账单记录
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                最近出账 2026-12-01
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('已打开电子发票管理', 'info')}
              data-mobile-interactive="true"
              className="flex h-12 w-full items-center justify-between gap-2 rounded-none px-3.5 text-left hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-[var(--m-text-secondary)]" />
                <span className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">
                  发票管理与抬头
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                已开具 6 张
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={handleToggleAutoRenew}
              data-mobile-interactive="true"
              className="flex h-12 w-full items-center justify-between gap-2 rounded-none px-3.5 text-left hover:bg-[var(--m-surface-inset)]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-[var(--m-text-secondary)]" />
                <span className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">
                  自动续费设置
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[12px]">
                <span className={autoRenew ? 'font-medium text-emerald-600' : 'text-[var(--m-text-secondary)]'}>
                  {autoRenew ? '已开启' : '已关闭'}
                </span>
                <ChevronRight className="h-4 w-4 text-[var(--m-text-tertiary)]" />
              </span>
            </Button>
          </div>
        </section>
      </div>

      <div className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <MobileButton
            tone="default"
            size="large"
            onClick={() => showToast('请联系客户经理升级套餐', 'info')}
            className="h-[44px] rounded-lg text-[14px] font-semibold"
          >
            升级套餐
          </MobileButton>
          <MobileButton
            tone="primary"
            size="large"
            onClick={() => showToast('已发起账户充值流程', 'success')}
            className="h-[44px] rounded-lg text-[14px] font-semibold"
          >
            账户充值
          </MobileButton>
        </div>
      </div>
    </div>
  );
}
