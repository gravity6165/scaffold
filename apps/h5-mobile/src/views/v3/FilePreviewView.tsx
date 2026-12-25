import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Download,
  ExternalLink,
  MoreHorizontal,
  PenLine,
  Share2
} from 'lucide-react';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';

const ZOOM_LEVELS = [100, 125, 150] as const;

export interface FilePreviewViewProps {
  onBack: () => void;
}

export function FilePreviewView({ onBack }: FilePreviewViewProps) {
  const { showToast } = useMobileToast();
  const [page, setPage] = useState(3);
  const [zoomIndex, setZoomIndex] = useState(0);

  const totalPages = 12;
  const zoom = ZOOM_LEVELS[zoomIndex];

  const cycleZoom = () => {
    setZoomIndex((prev) => (prev + 1) % ZOOM_LEVELS.length);
  };

  const nextPage = () => {
    setPage((prev) => (prev >= totalPages ? 1 : prev + 1));
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-m-immersive text-white">
      <MobileNavBar
        title="项目二期立项方案 v2.pdf"
        onBack={onBack}
        className="border-white/15 bg-m-immersive text-white [&_button]:text-white [&_button:hover]:opacity-80 [&_div]:text-white"
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="更多操作"
            data-mobile-interactive="true"
            onClick={() => showToast('已打开文件操作菜单', 'info')}
            className="h-8 w-8 rounded-full p-0 text-white hover:opacity-80"
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        }
      />

      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-mobile-interactive="true"
        onClick={nextPage}
        className="absolute right-3 top-14 z-10 h-6 rounded-full border border-white/15 bg-black/55 px-2.5 text-xs font-semibold tabular-nums text-white hover:bg-black/70 hover:text-white"
      >
        {page} / {totalPages}
      </Button>

      <main className="scrollbar-none min-h-0 flex-1 overflow-auto px-4 pb-28 pt-5">
        <div
          className="mx-auto origin-top rounded-lg bg-[var(--m-surface-1)] p-5 text-[var(--m-text-primary)] transition-transform duration-150"
          style={{
            transform: `scale(${zoom / 100})`
          }}
        >
          <div className="border-b border-[var(--m-divider)] pb-3">
            <h1 className="text-[13px] font-semibold text-[var(--m-text-primary)]">
              华东协作平台二期 立项方案概要
            </h1>
            <div className="mt-1 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
              版本 2.0 编制日期 2026年12月24日 第 {page} 页
            </div>
          </div>

          <div className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-[var(--m-text-secondary)]">
            <p>
              本期项目围绕华东区域多站点协同调度与文档标准化归档开展升级重点打通任务派发审批复核与资料留痕流程提升跨部门响应效率
            </p>
            <p>
              实施周期预计十二周涵盖需求梳理核心开发联调测试与分批上线验收阶段关键里程碑均已纳入季度评审台账管理
            </p>
          </div>

          <div className="mt-4 overflow-hidden rounded-md border border-[var(--m-border)]">
            <div className="grid grid-cols-3 bg-[var(--m-surface-2)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--m-text-secondary)]">
              <span>阶段模块</span>
              <span className="text-right">周期</span>
              <span className="text-right">预算估算</span>
            </div>
            <div className="divide-y divide-[var(--m-divider)] text-[11px] tabular-nums">
              <div className="grid grid-cols-3 px-2.5 py-1.5">
                <span className="text-[var(--m-text-primary)]">基础底座重构</span>
                <span className="text-right text-[var(--m-text-secondary)]">6 周</span>
                <span className="text-right font-medium text-[var(--m-text-primary)]">¥58,000.00</span>
              </div>
              <div className="grid grid-cols-3 px-2.5 py-1.5">
                <span className="text-[var(--m-text-primary)]">工作流联调</span>
                <span className="text-right text-[var(--m-text-secondary)]">4 周</span>
                <span className="text-right font-medium text-[var(--m-text-primary)]">¥42,500.00</span>
              </div>
              <div className="grid grid-cols-3 px-2.5 py-1.5">
                <span className="text-[var(--m-text-primary)]">试点培训验收</span>
                <span className="text-right text-[var(--m-text-secondary)]">2 周</span>
                <span className="text-right font-medium text-[var(--m-text-primary)]">¥28,000.00</span>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-md border border-[var(--m-border)] bg-[var(--m-surface-2)] p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--m-text-secondary)]">阶段交付达成趋势</span>
              <span className="font-semibold tabular-nums text-[var(--brand-primary)]">目标 95%</span>
            </div>
            <svg viewBox="0 0 260 56" className="h-12 w-full" aria-label="阶段交付达成趋势折线图">
              <line x1="0" y1="44" x2="260" y2="44" stroke="var(--m-border)" strokeWidth="1" />
              <line
                x1="0"
                y1="24"
                x2="260"
                y2="24"
                stroke="var(--m-border)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <polyline
                fill="none"
                stroke="var(--brand-primary)"
                strokeWidth="2"
                points="10,42 70,34 130,26 190,16 250,10"
              />
              <circle cx="10" cy="42" r="2.5" fill="var(--brand-primary)" />
              <circle cx="70" cy="34" r="2.5" fill="var(--brand-primary)" />
              <circle cx="130" cy="26" r="2.5" fill="var(--brand-primary)" />
              <circle cx="190" cy="16" r="2.5" fill="var(--brand-primary)" />
              <circle cx="250" cy="10" r="2.5" fill="var(--brand-primary)" />
            </svg>
          </div>
        </div>

        <div className="mx-auto mt-4 h-6 w-full rounded-t bg-[var(--m-surface-1)] px-5 pt-2 opacity-90">
          <div className="h-2 w-28 rounded bg-[var(--m-border)]" />
        </div>
      </main>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-mobile-interactive="true"
        onClick={cycleZoom}
        className="absolute bottom-20 right-4 z-10 h-6 rounded-full border border-white/15 bg-black/55 px-2.5 text-[11px] tabular-nums text-white/80 hover:bg-black/70 hover:text-white"
      >
        {zoom}%
      </Button>

      <div className="absolute bottom-5 left-4 right-4 z-10 flex h-12 items-center justify-around rounded-xl border border-white/15 bg-black/75 px-3 backdrop-blur-sm">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-mobile-interactive="true"
          onClick={() => showToast('已加入下载队列', 'success')}
          className="flex h-auto flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-white hover:opacity-80 hover:text-white"
        >
          <Download className="h-4 w-4" />
          <span>下载</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-mobile-interactive="true"
          onClick={() => showToast('已复制分享链接', 'info')}
          className="flex h-auto flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-white hover:opacity-80 hover:text-white"
        >
          <Share2 className="h-4 w-4" />
          <span>分享</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-mobile-interactive="true"
          onClick={() => showToast('已进入批注模式', 'info')}
          className="flex h-auto flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-white hover:opacity-80 hover:text-white"
        >
          <PenLine className="h-4 w-4" />
          <span>批注</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-mobile-interactive="true"
          onClick={() => showToast('正在调用外部应用打开', 'info')}
          className="flex h-auto flex-col items-center gap-0.5 px-2 py-1 text-[11px] text-white hover:opacity-80 hover:text-white"
        >
          <ExternalLink className="h-4 w-4" />
          <span>外部打开</span>
        </Button>
      </div>
    </div>
  );
}
