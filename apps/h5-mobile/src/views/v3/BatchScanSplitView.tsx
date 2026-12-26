import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ArrowLeft,
  Flashlight,
  FlashlightOff,
  Minus,
  Plus,
  Trash2
} from 'lucide-react';
import { MobileButton, MobileTag, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface BatchScanSplitViewProps {
  onBack: () => void;
}

interface ScannedBatchItem {
  id: string;
  code: string;
  name: string;
  scannedAt: string;
  qty: number;
}

const CATALOG_POOL: Array<Omit<ScannedBatchItem, 'id' | 'qty' | 'scannedAt'>> = [
  { code: 'AST-2026-0419', name: '无线条码采集终端' },
  { code: 'AST-2026-0382', name: '便携式标签打印机' },
  { code: 'MAT-2026-1104', name: '标准备件周转箱中号' },
  { code: 'MAT-2026-0917', name: '电源适配器 65W' }
];

const INITIAL_ITEMS: ScannedBatchItem[] = [
  { id: 'b-1', code: 'AST-2026-0419', name: '无线条码采集终端', scannedAt: '刚刚扫描', qty: 2 },
  { id: 'b-2', code: 'AST-2026-0382', name: '便携式标签打印机', scannedAt: '14时21分08秒', qty: 1 },
  { id: 'b-3', code: 'MAT-2026-1104', name: '标准备件周转箱中号', scannedAt: '14时20分45秒', qty: 5 },
  { id: 'b-4', code: 'MAT-2026-0917', name: '电源适配器 65W', scannedAt: '14时20分19秒', qty: 3 }
];

export function BatchScanSplitView({ onBack }: BatchScanSplitViewProps) {
  const { showToast } = useMobileToast();
  const [items, setItems] = useState<ScannedBatchItem[]>(INITIAL_ITEMS);
  const [poolIndex, setPoolIndex] = useState(0);
  const [torchOn, setTorchOn] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [lastScannedCode, setLastScannedCode] = useState('AST-2026-0419');

  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + item.qty, 0),
    [items]
  );

  const handleScanNext = () => {
    const candidate = CATALOG_POOL[poolIndex % CATALOG_POOL.length];
    setPoolIndex((prev) => prev + 1);
    setLastScannedCode(candidate.code);
    setItems((prev) => {
      const existing = prev.find((item) => item.code === candidate.code);
      if (existing) {
        return [
          { ...existing, qty: existing.qty + 1, scannedAt: '刚刚扫描' },
          ...prev.filter((item) => item.code !== candidate.code)
        ];
      }
      return [
        {
          id: `b-${Date.now()}-${poolIndex}`,
          code: candidate.code,
          name: candidate.name,
          scannedAt: '刚刚扫描',
          qty: 1
        },
        ...prev
      ];
    });
    showToast(`已识别 ${candidate.code}`, 'success');
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = manualCode.trim().toUpperCase();
    if (!trimmed) {
      showToast('请输入条码编号', 'warning');
      return;
    }
    setLastScannedCode(trimmed);
    setItems((prev) => {
      const existing = prev.find((item) => item.code === trimmed);
      if (existing) {
        return [
          { ...existing, qty: existing.qty + 1, scannedAt: '刚刚扫描' },
          ...prev.filter((item) => item.code !== trimmed)
        ];
      }
      return [
        {
          id: `m-${Date.now()}`,
          code: trimmed,
          name: '手动录入待匹配物资',
          scannedAt: '刚刚扫描',
          qty: 1
        },
        ...prev
      ];
    });
    setManualCode('');
    setManualMode(false);
    showToast(`已加入 ${trimmed}`, 'success');
  };

  const adjustQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    if (items.length === 0) return;
    setItems([]);
    showToast('已清空扫描清单', 'info');
  };

  const handleConfirmSubmit = () => {
    if (items.length === 0) {
      showToast('请先扫描至少一项物资', 'warning');
      return;
    }
    showToast(`已确认提交 ${items.length} 项 共 ${totalUnits} 件`, 'success');
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-m-immersive text-white">
      <div className="relative flex h-64 shrink-0 flex-col justify-between bg-m-immersive px-3 pb-3 text-white">
        <div className="safe-pt relative z-10 flex shrink-0 items-center justify-between pt-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label="返回"
            data-mobile-interactive="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-m-surface/15 p-0 text-white backdrop-blur-md transition hover:bg-m-surface/25 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="text-[15px] font-semibold text-white">批量扫码</div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              const next = !torchOn;
              setTorchOn(next);
              showToast(next ? '已开启补光灯' : '已关闭补光灯', 'info');
            }}
            aria-label={torchOn ? '关闭补光灯' : '开启补光灯'}
            aria-pressed={torchOn}
            data-mobile-interactive="true"
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border p-0 backdrop-blur-md transition',
              torchOn
                ? 'border-brand bg-brand text-white hover:bg-brand/90 hover:text-white'
                : 'border-white/20 bg-m-surface/15 text-white hover:bg-m-surface/25 hover:text-white'
            )}
          >
            {torchOn ? <Flashlight className="h-4 w-4" /> : <FlashlightOff className="h-4 w-4" />}
          </Button>
        </div>

        <Button
          type="button"
          variant="ghost"
          onClick={handleScanNext}
          aria-label="连续扫码录入"
          data-mobile-interactive="true"
          className="relative mx-auto my-auto flex h-28 w-56 items-center justify-center rounded-lg border border-white/15 bg-black/30 p-0 hover:bg-black/40"
        >
          <span className="absolute left-0 top-0 h-5 w-5 rounded-tl border-l-2 border-t-2 border-brand" />
          <span className="absolute right-0 top-0 h-5 w-5 rounded-tr border-r-2 border-t-2 border-brand" />
          <span className="absolute bottom-0 left-0 h-5 w-5 rounded-bl border-b-2 border-l-2 border-brand" />
          <span className="absolute bottom-0 right-0 h-5 w-5 rounded-br border-b-2 border-r-2 border-brand" />
          <div
            aria-hidden="true"
            className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 animate-pulse rounded-full bg-brand"
          />
          <span className="sr-only">点击模拟扫描下一码</span>
        </Button>

        <div className="flex shrink-0 justify-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] tabular-nums text-white">
            <span className="h-2 w-2 rounded-full bg-h5-success" />
            <span>已识别 {lastScannedCode} 加1</span>
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded-t-2xl border-t border-m-border bg-m-surface text-m-primary">
        <div className="mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-m-border" />

        <div className="flex h-11 shrink-0 items-center justify-between border-b border-m-divider px-3">
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-m-primary">扫描清单</span>
            <MobileTag tone="brand">
              <span className="tabular-nums">{items.length} 项</span>
            </MobileTag>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setManualMode((prev) => !prev)}
              className="h-7 px-1.5 text-[12px] font-medium text-brand hover:bg-brand-soft hover:text-brand"
            >
              手动输入
            </Button>
            <span className="h-3 w-px bg-m-border" aria-hidden="true" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              className="h-7 px-1.5 text-[12px] font-normal text-m-secondary hover:bg-m-inset hover:text-m-primary"
            >
              清空
            </Button>
          </div>
        </div>

        {manualMode ? (
          <form
            onSubmit={handleManualSubmit}
            className="flex shrink-0 items-center gap-2 border-b border-m-divider bg-m-inset px-3 py-2"
          >
            <Input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="输入条码编号"
              aria-label="输入条码编号"
              className="h-9 min-w-0 flex-1 rounded-md border-m-border bg-m-surface text-[13px] tabular-nums"
            />
            <Button
              type="submit"
              variant="default"
              size="sm"
              className="h-9 shrink-0 rounded-md bg-brand px-3.5 text-[12px] font-semibold text-white hover:bg-brand/90"
            >
              添加
            </Button>
          </form>
        ) : null}

        <div className="scrollbar-none min-h-0 flex-1 space-y-2 overflow-y-auto px-3 py-2.5">
          {items.length === 0 ? (
            <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-m-border bg-m-inset text-[13px] text-m-secondary">
              清单为空，请点击上方取景框扫码
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={item.id}
                className={cn(
                  'flex items-center gap-2.5 rounded-lg border bg-m-surface px-3 py-2.5',
                  idx === 0 ? 'border-brand' : 'border-m-border'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-m-primary">
                    {item.name}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-m-secondary">
                    {item.code} {item.scannedAt}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <div className="flex h-7 items-center rounded-md border border-m-border bg-m-surface">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => adjustQty(item.id, -1)}
                      aria-label={`减少 ${item.name} 数量`}
                      data-mobile-interactive="true"
                      className="flex h-7 w-7 items-center justify-center rounded-none rounded-l-md p-0 text-m-primary hover:bg-m-inset"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="w-7 text-center text-[12px] font-semibold tabular-nums text-m-primary">
                      {item.qty}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => adjustQty(item.id, 1)}
                      aria-label={`增加 ${item.name} 数量`}
                      data-mobile-interactive="true"
                      className="flex h-7 w-7 items-center justify-center rounded-none rounded-r-md p-0 text-m-primary hover:bg-m-inset"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(item.id)}
                    aria-label={`移除 ${item.name}`}
                    data-mobile-interactive="true"
                    className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-md p-0 text-m-secondary hover:bg-m-inset hover:text-h5-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="safe-pb flex shrink-0 items-center justify-between gap-3 border-t border-m-border bg-m-chrome px-3 py-2.5">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold tabular-nums text-m-primary">
              共 {items.length} 项 合计 {totalUnits} 件
            </div>
            <div className="mt-0.5 text-[11px] text-m-secondary">可继续扫码累加</div>
          </div>

          <MobileButton
            tone="primary"
            size="medium"
            onClick={handleConfirmSubmit}
            className="h-10 min-w-[132px] shrink-0 rounded-lg px-5 text-[14px] font-semibold"
          >
            确认提交
          </MobileButton>
        </div>
      </div>
    </div>
  );
}
