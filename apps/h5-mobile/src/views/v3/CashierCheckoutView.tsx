import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Landmark,
  Lock,
  Smartphone,
  Wallet
} from 'lucide-react';
import {
  MobileButton,
  MobileNavBar,
  MobileSwitch,
  MobileTag,
  useMobileToast
} from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface CashierCheckoutViewProps {
  onBack: () => void;
}

type PayMethodId = 'bank' | 'wechat' | 'alipay' | 'credit';

interface PayMethodOption {
  id: PayMethodId;
  label: string;
  badge?: string;
  meta?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const BASE_AMOUNT = 2480;
const BALANCE_DEDUCTION = 200;

const PAY_METHODS: PayMethodOption[] = [
  {
    id: 'bank',
    label: '企业对公转账与银行卡',
    badge: '推荐',
    icon: Landmark
  },
  {
    id: 'wechat',
    label: '微信支付',
    icon: Smartphone
  },
  {
    id: 'alipay',
    label: '支付宝',
    icon: Wallet
  },
  {
    id: 'credit',
    label: '月结账期挂账',
    meta: '剩余额度 ¥18,500.00',
    icon: Building2
  }
];

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}分${String(seconds).padStart(2, '0')}秒`;
}

function formatMoney(amount: number): string {
  return amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function CashierCheckoutView({ onBack }: CashierCheckoutViewProps) {
  const { showToast } = useMobileToast();
  const [selectedMethod, setSelectedMethod] = useState<PayMethodId>('bank');
  const [remainingSeconds, setRemainingSeconds] = useState(872);
  const [detailExpanded, setDetailExpanded] = useState(true);
  const [useBalance, setUseBalance] = useState(true);
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (paid) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paid]);

  const activeMethod = PAY_METHODS.find((m) => m.id === selectedMethod) ?? PAY_METHODS[0];
  const payableAmount = useBalance ? BASE_AMOUNT - BALANCE_DEDUCTION : BASE_AMOUNT;

  const handleConfirmPay = () => {
    setPaid(true);
    showToast(`已通过${activeMethod.label}完成支付`, 'success');
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)] text-[var(--m-text-primary)]">
      <MobileNavBar title="确认支付" onBack={onBack} />

      <div className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3.5 py-5 text-center">
          <div className="flex items-center justify-center">
            {paid ? (
              <MobileTag tone="success">支付成功</MobileTag>
            ) : (
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700">
                <Clock className="h-3.5 w-3.5" />
                支付剩余时间
                <span className="tabular-nums">{formatCountdown(remainingSeconds)}</span>
              </span>
            )}
          </div>

          <div className="mt-2.5 text-[12px] text-[var(--m-text-secondary)]">应付总额</div>
          <div className="mt-1 text-[30px] font-semibold leading-tight tracking-tight tabular-nums text-[var(--m-text-primary)]">
            ¥ {formatMoney(payableAmount)}
          </div>
          <div className="mt-1.5 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
            订单号 BILL-2026-12084 企业协同版月度续费
          </div>
        </section>

        {paid ? (
          <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <div className="mt-2 text-[16px] font-semibold text-[var(--m-text-primary)]">
              订单支付完成
            </div>
            <div className="mt-1 text-[13px] text-[var(--m-text-secondary)]">
              支付方式 {activeMethod.label} 实付金额{' '}
              <span className="font-medium tabular-nums text-[var(--m-text-primary)]">
                ¥ {formatMoney(payableAmount)}
              </span>
            </div>
            <MobileButton tone="default" size="medium" onClick={onBack} className="mt-4">
              返回上一页
            </MobileButton>
          </section>
        ) : (
          <>
            <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setDetailExpanded((prev) => !prev)}
                data-mobile-interactive="true"
                className="flex h-auto w-full items-center justify-between p-0 text-left hover:bg-transparent"
              >
                <span className="text-[13px] font-semibold text-[var(--m-text-primary)]">
                  账单明细
                </span>
                <span className="inline-flex items-center gap-0.5 text-[12px] text-[var(--m-text-secondary)]">
                  {detailExpanded ? '收起' : '展开'}
                  {detailExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </span>
              </Button>

              {detailExpanded ? (
                <div className="mt-2.5 space-y-2 border-t border-[var(--m-border-subtle)] pt-2.5 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--m-text-secondary)]">基础席位费用 20 席</span>
                    <span className="tabular-nums text-[var(--m-text-primary)]">¥ 2,400.00</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--m-text-secondary)]">扩展云存储 500 GB</span>
                    <span className="tabular-nums text-[var(--m-text-primary)]">¥ 280.00</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--m-text-secondary)]">计费周期</span>
                    <span className="tabular-nums text-[var(--m-text-primary)]">
                      2027-01-01 至 2027-01-31
                    </span>
                  </div>
                </div>
              ) : null}
            </section>

            <section className="flex items-center justify-between gap-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3.5 py-3">
              <div className="min-w-0">
                <div className="text-[13px] font-semibold text-[var(--m-text-primary)]">
                  账户抵扣与调整
                </div>
                <div className="mt-0.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                  可用余额抵扣 ¥200.00
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={cn(
                    'text-[13px] font-semibold tabular-nums',
                    useBalance ? 'text-emerald-600' : 'text-[var(--m-text-tertiary)]'
                  )}
                >
                  {useBalance ? '-¥200.00' : '¥0.00'}
                </span>
                <MobileSwitch
                  checked={useBalance}
                  onChange={setUseBalance}
                  label="账户余额抵扣"
                />
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
              <div className="border-b border-[var(--m-border-subtle)] px-3.5 py-3 text-[13px] font-semibold text-[var(--m-text-primary)]">
                选择支付方式
              </div>
              <div role="radiogroup" aria-label="选择支付方式" className="divide-y divide-[var(--m-border-subtle)]">
                {PAY_METHODS.map((method) => {
                  const Icon = method.icon;
                  const checked = selectedMethod === method.id;
                  return (
                    <Button
                      key={method.id}
                      type="button"
                      variant="ghost"
                      role="radio"
                      aria-checked={checked}
                      onClick={() => setSelectedMethod(method.id)}
                      data-mobile-interactive="true"
                      className="flex h-[52px] w-full items-center justify-between gap-3 rounded-none px-3.5 text-left hover:bg-[var(--m-surface-inset)]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0',
                            checked ? 'text-[var(--brand-primary)]' : 'text-[var(--m-text-secondary)]'
                          )}
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">
                              {method.label}
                            </span>
                            {method.badge ? (
                              <span className="rounded bg-[var(--brand-primary-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--brand-primary)]">
                                {method.badge}
                              </span>
                            ) : null}
                          </span>
                          {method.meta ? (
                            <span className="block text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                              {method.meta}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                          checked
                            ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]'
                            : 'border-[var(--m-border-subtle)] bg-transparent'
                        )}
                      >
                        {checked ? (
                          <span className="h-2 w-2 rounded-full bg-[var(--m-surface)]" />
                        ) : null}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <div className="flex items-center justify-center gap-1.5 py-1 text-[11px] text-[var(--m-text-tertiary)]">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>交易经加密传输并同步生成电子回单</span>
        </div>
      </div>

      {!paid ? (
        <div className="safe-pb flex shrink-0 items-center justify-between gap-3 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
          <div className="min-w-0">
            <span className="text-[12px] text-[var(--m-text-secondary)]">实付</span>
            <span className="ml-1.5 text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
              ¥ {formatMoney(payableAmount)}
            </span>
          </div>
          <MobileButton
            tone="primary"
            size="large"
            onClick={handleConfirmPay}
            className="h-[44px] w-[152px] shrink-0 rounded-lg text-[14px] font-semibold"
          >
            立即支付
          </MobileButton>
        </div>
      ) : null}
    </div>
  );
}
