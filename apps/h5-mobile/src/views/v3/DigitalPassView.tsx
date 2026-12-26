import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, MoreHorizontal, RefreshCw, Share2, Sun } from 'lucide-react';
import { MobileButton, MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface DigitalPassViewProps {
  onBack: () => void;
}

const QR_SIZE = 21;

function isFinderModule(r: number, c: number): boolean {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= QR_SIZE - 7;
  const inBottomLeft = r >= QR_SIZE - 7 && c < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) return false;
  const lr = r >= QR_SIZE - 7 ? r - (QR_SIZE - 7) : r;
  const lc = c >= QR_SIZE - 7 ? c - (QR_SIZE - 7) : c;
  if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
  return lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
}

function isFinderZone(r: number, c: number): boolean {
  return (
    (r < 8 && c < 8) ||
    (r < 8 && c >= QR_SIZE - 8) ||
    (r >= QR_SIZE - 8 && c < 8)
  );
}

export function DigitalPassView({ onBack }: DigitalPassViewProps) {
  const { showToast } = useMobileToast();
  const [countdown, setCountdown] = useState(42);
  const [seed, setSeed] = useState(1);
  const [brightBoost, setBrightBoost] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setSeed((s) => s + 1);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const qrCells = useMemo(() => {
    const cells: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < QR_SIZE; r += 1) {
      for (let c = 0; c < QR_SIZE; c += 1) {
        if (isFinderZone(r, c)) {
          if (isFinderModule(r, c)) {
            cells.push({ x: c, y: r });
          }
        } else {
          const hash = (r * 31 + c * 17 + seed * 13) % 7;
          if (hash === 0 || hash === 2 || hash === 5) {
            cells.push({ x: c, y: r });
          }
        }
      }
    }
    return cells;
  }, [seed]);

  const barcodeBars = useMemo(() => {
    const bars: Array<{ x: number; w: number }> = [];
    let cursor = 0;
    for (let i = 0; i < 46; i += 1) {
      const w = ((i * 11 + seed * 5) % 3) + 1;
      const gap = ((i * 7 + seed * 3) % 2) + 1;
      if (i % 2 === 0 || (i + seed) % 3 === 0) {
        bars.push({ x: cursor, w });
      }
      cursor += w + gap;
    }
    return { bars, totalWidth: cursor };
  }, [seed]);

  const formattedCode = useMemo(() => {
    const tail = String(2047 + ((seed - 1) * 37) % 7000).padStart(4, '0');
    return `8492  1038  5519  ${tail}`;
  }, [seed]);

  const handleManualRefresh = () => {
    setSeed((s) => s + 1);
    setCountdown(60);
    showToast('动态凭证已刷新', 'success');
  };

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col text-[var(--m-text-primary)] transition-colors',
        brightBoost ? 'bg-[var(--m-surface)]' : 'bg-[var(--m-canvas)]'
      )}
    >
      <MobileNavBar
        title="数字凭证"
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => showToast('动态凭证当前处于有效状态', 'info')}
            aria-label="更多操作"
            data-mobile-interactive="true"
            className="h-10 w-10 rounded-full text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        }
      />

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4">
        <section className="rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-4 py-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary-soft)] text-[14px] font-semibold text-[var(--brand-primary)]">
                陈
              </span>
              <div className="min-w-0">
                <div className="truncate text-[15px] font-semibold text-[var(--m-text-primary)]">
                  陈明
                </div>
                <div className="truncate text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                  华东区域服务组 ID E10482
                </div>
              </div>
            </div>
            <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              有效凭证
            </span>
          </div>

          <div className="my-3.5 border-t border-dashed border-[var(--m-border-subtle)]" />

          <div className="flex flex-col items-center">
            <div className="w-full max-w-[240px]">
              <svg
                viewBox={`0 0 ${barcodeBars.totalWidth} 48`}
                preserveAspectRatio="none"
                className="h-12 w-full"
                role="img"
                aria-label="数字凭证条形码"
              >
                <rect width={barcodeBars.totalWidth} height={48} fill="#FFFFFF" />
                {barcodeBars.bars.map((bar, idx) => (
                  <rect key={idx} x={bar.x} y={0} width={bar.w} height={48} fill="#111827" />
                ))}
              </svg>
              <div className="mt-1.5 text-center text-[13px] font-medium tracking-wider tabular-nums text-[var(--m-text-primary)]">
                {formattedCode}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-2">
              <svg
                viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`}
                className="h-[200px] w-[200px]"
                role="img"
                aria-label="数字凭证二维码"
              >
                <rect width={QR_SIZE} height={QR_SIZE} fill="#FFFFFF" />
                {qrCells.map((cell) => (
                  <rect
                    key={`${cell.x}-${cell.y}`}
                    x={cell.x}
                    y={cell.y}
                    width={1}
                    height={1}
                    fill="#111827"
                  />
                ))}
              </svg>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5 text-[12px] text-[var(--m-text-secondary)]">
              <RefreshCw className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
              <span className="tabular-nums">每 60 秒自动刷新 剩余 {countdown} 秒</span>
              <Button
                type="button"
                variant="ghost"
                onClick={handleManualRefresh}
                data-mobile-interactive="true"
                className="h-7 rounded px-1.5 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
              >
                手动刷新
              </Button>
            </div>
          </div>
        </section>

        <div className="mt-3.5 flex justify-center">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setBrightBoost((prev) => {
                const next = !prev;
                showToast(next ? '已自动调高屏幕亮度' : '已恢复标准亮度', 'info');
                return next;
              });
            }}
            aria-pressed={brightBoost}
            data-mobile-interactive="true"
            className="h-auto rounded-full border border-[var(--brand-primary)]/15 bg-[var(--brand-primary-soft)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
          >
            <Sun className="mr-1.5 h-3.5 w-3.5 shrink-0" />
            <span>{brightBoost ? '已自动调高屏幕亮度 请对准扫描设备' : '点击调高屏幕亮度以便扫描'}</span>
          </Button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <MobileButton
            tone="default"
            size="large"
            onClick={() => showToast('已保存当前凭证图片至相册', 'success')}
            className="h-[44px] rounded-lg text-[14px] font-medium"
          >
            <Download className="mr-1.5 h-4 w-4" />
            保存到相册
          </MobileButton>
          <MobileButton
            tone="primary"
            size="large"
            onClick={() => showToast('已生成临时凭证分享卡片', 'info')}
            className="h-[44px] rounded-lg text-[14px] font-semibold"
          >
            <Share2 className="mr-1.5 h-4 w-4" />
            分享凭证
          </MobileButton>
        </div>

        <div className="safe-pb mt-auto pt-6 pb-2 text-center text-[11px] text-[var(--m-text-tertiary)]">
          动态凭证仅限本人当前时段使用 请勿截图转发给他人
        </div>
      </div>
    </div>
  );
}
