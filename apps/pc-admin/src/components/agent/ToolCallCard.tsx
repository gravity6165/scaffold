'use client';

import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToolCallStatus = '已完成' | '待审批' | '执行中' | '已驳回';

export interface ToolCallCardProps {
  toolName: string;
  summary?: string;
  status: ToolCallStatus;
  latency?: string;
  inputPayload?: Record<string, string | number | boolean> | string;
  outputPayload?: Record<string, string | number | boolean> | string;
  defaultOpen?: boolean;
  className?: string;
}

function PayloadBlock({
  label,
  payload
}: {
  label: string;
  payload: Record<string, string | number | boolean> | string;
}) {
  const [copied, setCopied] = useState(false);

  const rawText = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      return;
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-[var(--text-secondary)]">{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[12px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--brand-primary)]"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      {typeof payload === 'string' ? (
        <pre className="scrollbar-thin overflow-x-auto rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-2.5 font-mono text-[12px] leading-[18px] text-[var(--text-primary)]">
          {payload}
        </pre>
      ) : (
        <div className="divide-y divide-[var(--border-split)] rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)]">
          {Object.entries(payload).map(([key, val]) => (
            <div key={key} className="grid grid-cols-[120px_1fr] gap-2 px-3 py-1.5 text-[12px] leading-[18px]">
              <span className="truncate text-[var(--text-secondary)]">{key}</span>
              <span className="break-all font-mono text-[var(--text-primary)]">{String(val)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ToolCallCard({
  toolName,
  summary,
  status,
  latency,
  inputPayload,
  outputPayload,
  defaultOpen = false,
  className
}: ToolCallCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  const dotClass =
    status === '已完成'
      ? 'bg-emerald-500'
      : status === '待审批'
        ? 'bg-amber-500'
        : status === '已驳回'
          ? 'bg-rose-500'
          : 'bg-[var(--brand-primary)]';

  return (
    <div
      data-agent-tool-card="true"
      className={cn(
        'overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)]',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-subtle)]"
      >
        <div className="flex min-w-0 items-center gap-2">
          <Wrench className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
          <span className="truncate font-mono text-[13px] font-medium text-[var(--text-primary)]">{toolName}</span>
          {summary && (
            <span className="hidden truncate text-[12px] text-[var(--text-secondary)] sm:inline">{summary}</span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-3 text-[12px]">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)]">
            <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
            <span>{status}</span>
          </span>
          {latency && <span className="text-[var(--text-secondary)] tabular-nums">{latency}</span>}
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
          )}
        </div>
      </button>
      {open && (inputPayload || outputPayload) && (
        <div className="space-y-3 border-t border-[var(--border-split)] p-3">
          {inputPayload && <PayloadBlock label="调用参数" payload={inputPayload} />}
          {outputPayload && <PayloadBlock label="返回结果" payload={outputPayload} />}
        </div>
      )}
    </div>
  );
}
