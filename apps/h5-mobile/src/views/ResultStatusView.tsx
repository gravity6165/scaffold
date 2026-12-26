import { useState } from 'react';
import { CheckCircle2, ShieldAlert, WifiOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MobileNavBar } from '../components/mobile/ui';
import { cn } from '@/lib/utils';

export type ResultStatusKind = 'success' | 'error' | 'forbidden' | 'offline';

interface ResultStatusViewProps {
  initialStatus?: ResultStatusKind;
  summary?: {
    code: string;
    itemCount: number;
    totalQty: number;
    totalAmount: number;
  } | null;
  onBack: () => void;
  onOpenLedger: () => void;
}

const STATUS_META: Record<
  ResultStatusKind,
  {
    heading: string;
    description: string;
    iconBoxClass: string;
    primaryLabel: string;
  }
> = {
  success: {
    heading: '申请已提交',
    description: '单据已进入审批流转 预计将按序通知相关处理人',
    iconBoxClass: 'border border-[var(--m-border-default)] bg-[var(--m-surface-card)] text-[var(--h5-success)]',
    primaryLabel: '查看单据详情'
  },
  error: {
    heading: '单据提交未完成',
    description: '服务校验未通过 请核对填写内容后重试',
    iconBoxClass: 'bg-[var(--h5-danger-soft)] text-[var(--h5-danger)]',
    primaryLabel: '重新尝试'
  },
  forbidden: {
    heading: '当前账号无权访问',
    description: '请联系部门管理员开通对应仓库出库权限',
    iconBoxClass: 'bg-[var(--h5-warning-soft)] text-[var(--h5-warning)]',
    primaryLabel: '重新尝试'
  },
  offline: {
    heading: '当前网络连接不稳定',
    description: '草稿已保留在本地 请恢复网络后重新提交',
    iconBoxClass: 'bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]',
    primaryLabel: '重新尝试'
  }
};

function renderStatusIcon(status: ResultStatusKind) {
  if (status === 'success') {
    return <CheckCircle2 className="h-7 w-7 stroke-[1.75]" />;
  }
  if (status === 'error') {
    return <X className="h-7 w-7 stroke-[2.5]" />;
  }
  if (status === 'forbidden') {
    return <ShieldAlert className="h-7 w-7" />;
  }
  return <WifiOff className="h-7 w-7" />;
}

export function ResultStatusView({
  initialStatus = 'success',
  summary = null,
  onBack,
  onOpenLedger
}: ResultStatusViewProps) {
  const [status, setStatus] = useState<ResultStatusKind>(initialStatus);
  const meta = STATUS_META[status];

  const rows = summary
    ? [
        { label: '单据编号', value: summary.code, tabular: true, medium: true },
        { label: '业务类型', value: '商品出库申请', tabular: false, medium: false },
        { label: '明细数量', value: `${summary.itemCount} 种 ${summary.totalQty} 件`, tabular: true, medium: false },
        {
          label: '预估金额',
          value: `¥${summary.totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
          tabular: true,
          medium: true
        },
        { label: '当前节点', value: '部门审核', secondary: '陈明', tabular: false, medium: false }
      ]
    : [
        { label: '单据编号', value: 'PR-2026-0891', tabular: true, medium: true },
        { label: '业务类型', value: '项目立项申请', tabular: false, medium: false },
        { label: '提交时间', value: '2026-12-24 14时26分10秒', tabular: true, medium: false },
        { label: '当前节点', value: '部门审核', secondary: '陈明', tabular: false, medium: false },
        { label: '关联空间', value: '华东区域服务组', tabular: false, medium: false }
      ];

  return (
    <div
      data-testid="result-status-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title="提交结果"
        onBack={onBack}
        backLabel="返回"
        className="shrink-0"
      />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 pb-8 pt-8">
        <section className="mb-6 flex flex-col items-center text-center">
          <div
            className={cn(
              'mb-3.5 flex h-14 w-14 items-center justify-center rounded-full',
              meta.iconBoxClass
            )}
          >
            {renderStatusIcon(status)}
          </div>
          <h1 className="text-[20px] font-semibold leading-7 text-[var(--m-text-primary)]">
            {meta.heading}
          </h1>
          <p className="mt-1.5 max-w-[320px] text-[13px] leading-[18px] text-[var(--m-text-secondary)]">
            {meta.description}
          </p>
        </section>

        {status === 'success' ? (
          <section className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border-default)] bg-[var(--m-surface-card)] px-3.5">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 py-2.5 text-[13px] leading-[18px]"
              >
                <span className="shrink-0 text-[var(--m-text-secondary)]">{row.label}</span>
                {row.secondary ? (
                  <span className="flex items-center gap-2 text-[var(--m-text-primary)]">
                    <span>{row.value}</span>
                    <span className="text-[var(--m-text-secondary)]">{row.secondary}</span>
                  </span>
                ) : (
                  <span
                    className={cn(
                      'text-[var(--m-text-primary)]',
                      row.medium ? 'font-medium' : 'font-normal',
                      row.tabular ? 'tabular-nums' : ''
                    )}
                  >
                    {row.value}
                  </span>
                )}
              </div>
            ))}
          </section>
        ) : null}

        <section className="mt-4 flex flex-col gap-2.5">
          {status === 'success' ? (
            <Button
              type="button"
              onClick={onOpenLedger}
              className="h-11 w-full rounded-lg bg-[var(--brand-primary)] text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              {meta.primaryLabel}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => setStatus('success')}
              className="h-11 w-full rounded-lg bg-[var(--brand-primary)] text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              {meta.primaryLabel}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="h-11 w-full rounded-lg border-[var(--m-border-default)] bg-[var(--m-surface-card)] text-[14px] font-medium text-[var(--m-text-primary)]"
          >
            返回工作台
          </Button>
        </section>
      </div>
    </div>
  );
}
