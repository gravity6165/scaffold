import React, { useEffect, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  MobileButton,
  MobileNavBar,
  useMobileToast
} from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface OtpVerifyViewProps {
  onBack: () => void;
  phoneMasked?: string;
  onVerified?: (code: string) => void;
}

const CODE_LENGTH = 6;
const INITIAL_DIGITS = ['4', '8', '2', '6', '', ''];
const INITIAL_COUNTDOWN = 48;
const RESEND_SECONDS = 60;

export function OtpVerifyView({
  onBack,
  phoneMasked = '+86 138 **** 6210',
  onVerified
}: OtpVerifyViewProps) {
  const { showToast } = useMobileToast();
  const [digits, setDigits] = useState<string[]>(INITIAL_DIGITS);
  const [activeIndex, setActiveIndex] = useState<number>(4);
  const [countdown, setCountdown] = useState<number>(INITIAL_COUNTDOWN);
  const [verified, setVerified] = useState<boolean>(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const code = digits.join('');
  const isComplete = code.length === CODE_LENGTH && digits.every((d) => /^\d$/.test(d));

  const updateDigit = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    setVerified(false);

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      setActiveIndex(index);
      return;
    }

    if (cleaned.length > 1) {
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < cleaned.length && index + i < CODE_LENGTH; i += 1) {
          next[index + i] = cleaned[i];
        }
        return next;
      });
      const focusIdx = Math.min(index + cleaned.length, CODE_LENGTH - 1);
      setActiveIndex(focusIdx);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    const nextIdx = index < CODE_LENGTH - 1 ? index + 1 : index;
    setActiveIndex(nextIdx);
    if (index < CODE_LENGTH - 1) {
      inputRefs.current[nextIdx]?.focus();
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      const prevIdx = index - 1;
      setActiveIndex(prevIdx);
      inputRefs.current[prevIdx]?.focus();
    }
  };

  const handleResend = () => {
    if (countdown > 0) {
      return;
    }
    setDigits(Array(CODE_LENGTH).fill(''));
    setActiveIndex(0);
    setVerified(false);
    setCountdown(RESEND_SECONDS);
    showToast('验证码已重新发送', 'success');
    inputRefs.current[0]?.focus();
  };

  const handleSwitchEmail = () => {
    showToast('已切换为邮箱验证码校验', 'info');
  };

  const handleConfirm = () => {
    if (!isComplete) {
      showToast('请输入完整的 6 位数字验证码', 'warning');
      return;
    }
    setVerified(true);
    showToast('安全校验通过', 'success');
    onVerified?.(code);
  };

  return (
    <div
      data-testid="v3-otp-verify-view"
      className="flex h-full min-h-0 flex-col bg-m-canvas"
    >
      <MobileNavBar title="安全验证" onBack={onBack} />

      <main className="flex flex-1 flex-col gap-6 overflow-y-auto px-4 pb-6 pt-8">
        <section className="flex flex-col gap-1.5">
          <h2 className="text-[20px] font-semibold leading-[28px] text-m-primary">
            输入 6 位验证码
          </h2>
          <p className="text-[13px] leading-[18px] text-m-secondary tabular-nums">
            已发送至 {phoneMasked} 请在 5 分钟内完成校验
          </p>
        </section>

        <section className="rounded-xl border border-m-border bg-m-surface p-4">
          <div
            className="grid grid-cols-6 gap-2"
            role="group"
            aria-label="6位验证码输入框"
          >
            {digits.map((digit, index) => {
              const inputId = `otp-slot-${index}`;
              const isActive = activeIndex === index;
              return (
                <div key={inputId} className="relative">
                  <label htmlFor={inputId} className="sr-only">
                    第{index + 1}位验证码
                  </label>
                  <Input
                    id={inputId}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={6}
                    value={digit}
                    data-testid={`otp-input-${index}`}
                    data-mobile-interactive="true"
                    onFocus={() => setActiveIndex(index)}
                    onChange={(e) => updateDigit(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className={cn(
                      'h-[52px] w-full rounded-m-control px-0 text-center text-[20px] font-semibold leading-[28px] tabular-nums text-m-primary outline-none transition-colors',
                      isActive
                        ? 'border-2 border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                        : 'border border-m-border bg-m-surface'
                    )}
                  />
                  {isActive && !digit ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-[var(--brand-primary)]"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col items-center gap-2 text-center">
          {countdown > 0 ? (
            <p
              data-testid="otp-resend-countdown"
              className="text-[13px] leading-[18px] text-m-secondary tabular-nums"
            >
              {countdown} 秒后可重新获取
            </p>
          ) : (
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              data-testid="otp-resend-btn"
              onClick={handleResend}
              className="h-auto px-2 py-1 text-[13px] font-medium leading-[18px] text-[var(--brand-primary)] hover:bg-transparent hover:text-[var(--brand-primary)]"
            >
              重新获取验证码
            </Button>
          )}
          <p className="text-[13px] leading-[18px] text-m-secondary">
            无法接收短信{' '}
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              data-testid="otp-switch-email-btn"
              onClick={handleSwitchEmail}
              className="h-auto p-0 text-[13px] font-medium leading-[18px] text-[var(--brand-primary)] hover:bg-transparent hover:text-[var(--brand-primary)]"
            >
              改用邮箱验证码
            </Button>
          </p>
        </div>
      </main>

      <footer className="safe-pb shrink-0 border-t border-m-divider bg-m-chrome px-3 py-2.5">
        <MobileButton
          tone="primary"
          size="large"
          block
          data-testid="otp-confirm-btn"
          onClick={handleConfirm}
        >
          {verified ? '已完成校验' : '确认验证'}
        </MobileButton>
      </footer>
    </div>
  );
}
