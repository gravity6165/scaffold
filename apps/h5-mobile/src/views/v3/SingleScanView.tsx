import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  ArrowLeftRight,
  CheckCircle2,
  Flashlight,
  FlashlightOff,
  Image as ImageIcon,
  Keyboard,
  X
} from 'lucide-react';
import { MobileButton, MobileCard, MobileTag, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface SingleScanViewProps {
  onBack: () => void;
}

interface ScannedResult {
  code: string;
  format: string;
  label: string;
  status: string;
  scannedAt: string;
}

const SAMPLE_CODES: ScannedResult[] = [
  {
    code: 'WH-20261225-00894',
    format: '二维码',
    label: '标准物料托盘A区03货位',
    status: '待核验入库',
    scannedAt: '09时51分12秒'
  },
  {
    code: '6920458192034',
    format: '条形码',
    label: '通用耗材包装箱 24件装',
    status: '库存正常',
    scannedAt: '09时51分28秒'
  },
  {
    code: 'EQ-2026-04128',
    format: '资产码',
    label: '便携检测终端 3号机',
    status: '已完成点检',
    scannedAt: '09时51分45秒'
  }
];

export function SingleScanView({ onBack }: SingleScanViewProps) {
  const { showToast } = useMobileToast();
  const [torchOn, setTorchOn] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanIndex, setScanIndex] = useState(0);
  const [result, setResult] = useState<ScannedResult | null>(null);

  const handleScan = (sourceLabel?: string) => {
    const next = SAMPLE_CODES[scanIndex % SAMPLE_CODES.length];
    setScanIndex((prev) => prev + 1);
    setResult(next);
    setManualMode(false);
    showToast(sourceLabel ? `${sourceLabel}已识别 ${next.format}` : `已识别 ${next.format}`, 'success');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualCode.trim();
    if (!trimmed) {
      showToast('请输入编码后提交', 'warning');
      return;
    }
    setResult({
      code: trimmed.toUpperCase(),
      format: '手动录入',
      label: '手动录入待匹配记录',
      status: '待确认',
      scannedAt: '刚刚'
    });
    setManualCode('');
    setManualMode(false);
    showToast('已载入手动编码', 'success');
  };

  const handleConfirmResult = () => {
    if (!result) return;
    showToast(`已提交 ${result.code}`, 'success');
    setResult(null);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-m-immersive text-white">
      <div className="safe-pt relative z-10 flex shrink-0 items-center justify-between px-4 pb-3 pt-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="关闭"
          data-mobile-interactive="true"
          className="flex h-9 w-9 items-center justify-center !rounded-full border border-white/20 bg-m-surface/15 p-0 text-white backdrop-blur-md transition hover:bg-m-surface/25 hover:text-white active:bg-m-surface/25"
        >
          <X className="h-5 w-5" />
        </Button>

        <div className="text-[15px] font-semibold tracking-tight text-white">扫一扫</div>

        <div className="h-9 w-9 shrink-0" aria-hidden="true" />
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-6">
        {torchOn ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.16),transparent_65%)]"
          />
        ) : null}

        <Button
          type="button"
          variant="ghost"
          onClick={() => handleScan()}
          aria-label="扫描二维码或条形码"
          data-testid="sim-scanner-viewfinder"
          data-mobile-interactive="true"
          className="relative h-60 w-60 max-w-full rounded-lg border border-white/15 bg-black/25 p-0 hover:bg-black/30"
        >
          <span className="absolute left-0 top-0 h-6 w-6 rounded-tl border-l-[3px] border-t-[3px] border-brand" />
          <span className="absolute right-0 top-0 h-6 w-6 rounded-tr border-r-[3px] border-t-[3px] border-brand" />
          <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl border-b-[3px] border-l-[3px] border-brand" />
          <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br border-b-[3px] border-r-[3px] border-brand" />

          <div
            aria-hidden="true"
            className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 animate-pulse rounded-full bg-brand"
          />
        </Button>

        <div className="mt-4 flex flex-col items-center gap-2 text-center">
          <p className="text-[13px] font-normal text-white/90">
            将二维码或条形码放入框内，即可自动扫描
          </p>
          <span className="rounded-full border border-white/15 bg-m-surface/10 px-3 py-0.5 text-[11px] tabular-nums text-white/80">
            支持单次快速识别
          </span>
        </div>

        {manualMode ? (
          <form
            onSubmit={handleManualSubmit}
            className="mt-4 flex w-full max-w-xs items-center gap-2 rounded-lg border border-white/20 bg-m-surface/10 p-2 backdrop-blur-md"
          >
            <Input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="输入编号后确认"
              aria-label="手动输入编码"
              className="h-10 min-w-0 flex-1 rounded-md border-white/15 bg-black/30 px-3 text-[14px] tabular-nums text-white placeholder:text-white/50 focus-visible:ring-brand"
            />
            <Button
              type="submit"
              variant="default"
              data-mobile-interactive="true"
              className="h-10 shrink-0 rounded-md bg-brand px-4 text-[13px] font-semibold text-white hover:bg-brand/90"
            >
              识别
            </Button>
          </form>
        ) : null}
      </div>

      {result ? (
        <div className="safe-pb relative z-20 shrink-0 px-3 pb-4">
          <MobileCard className="rounded-lg border-m-border bg-m-surface p-3.5 text-m-primary">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-h5-success" />
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-m-primary">识别成功</div>
                  <div className="mt-0.5 text-[12px] text-m-secondary">
                    {result.format} <span className="tabular-nums">{result.scannedAt}</span>
                  </div>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setResult(null)}
                aria-label="关闭结果"
                data-mobile-interactive="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-m-inset p-0 text-m-primary hover:bg-m-inset/80"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="mt-3 rounded-md border border-m-divider bg-m-inset p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] font-semibold tabular-nums text-m-primary">
                  {result.code}
                </span>
                <MobileTag tone="brand">{result.status}</MobileTag>
              </div>
              <div className="mt-1 text-[12px] text-m-secondary">{result.label}</div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <MobileButton
                tone="default"
                size="medium"
                onClick={() => handleScan()}
                className="flex-1"
              >
                继续扫描
              </MobileButton>
              <MobileButton
                tone="primary"
                size="medium"
                onClick={handleConfirmResult}
                className="flex-1"
              >
                确认处理
              </MobileButton>
            </div>
          </MobileCard>
        </div>
      ) : (
        <div className="safe-pb relative z-10 flex shrink-0 flex-col items-center gap-5 px-4 pb-6 pt-2">
          <div className="flex items-center justify-center gap-9">
            <div className="flex flex-col items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  const next = !torchOn;
                  setTorchOn(next);
                  showToast(next ? '已开启补光灯' : '已关闭补光灯', 'info');
                }}
                aria-label={torchOn ? '关闭补光灯' : '轻触照亮'}
                aria-pressed={torchOn}
                data-mobile-interactive="true"
                className={cn(
                  'flex h-12 w-12 items-center justify-center !rounded-full border p-0 backdrop-blur-md transition',
                  torchOn
                    ? 'border-brand bg-brand text-white hover:bg-brand/90 hover:text-white'
                    : 'border-white/20 bg-m-surface/15 text-white hover:bg-m-surface/25 hover:text-white'
                )}
              >
                {torchOn ? <Flashlight className="h-5 w-5" /> : <FlashlightOff className="h-5 w-5" />}
              </Button>
              <span className="text-[12px] text-white/85">轻触照亮</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleScan('相册导入')}
                aria-label="相册导入"
                data-mobile-interactive="true"
                className="flex h-12 w-12 items-center justify-center !rounded-full border border-white/20 bg-m-surface/15 p-0 text-white backdrop-blur-md transition hover:bg-m-surface/25 hover:text-white"
              >
                <ImageIcon className="h-5 w-5" />
              </Button>
              <span className="text-[12px] text-white/85">相册导入</span>
            </div>

            <div className="flex flex-col items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setManualMode((prev) => !prev)}
                aria-label="手动输入"
                aria-pressed={manualMode}
                data-mobile-interactive="true"
                className={cn(
                  'flex h-12 w-12 items-center justify-center !rounded-full border p-0 backdrop-blur-md transition',
                  manualMode
                    ? 'border-brand bg-brand text-white hover:bg-brand/90 hover:text-white'
                    : 'border-white/20 bg-m-surface/15 text-white hover:bg-m-surface/25 hover:text-white'
                )}
              >
                <Keyboard className="h-5 w-5" />
              </Button>
              <span className="text-[12px] text-white/85">手动输入</span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast('请在目录中切换至连续批量扫码', 'info')}
            data-mobile-interactive="true"
            className="h-8 gap-1.5 rounded-full px-3 text-[12px] font-normal text-white/60 hover:bg-m-surface/10 hover:text-white/90"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            切换至连续批量扫码
          </Button>
        </div>
      )}
    </div>
  );
}
