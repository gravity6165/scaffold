'use client';

import React, { useState } from 'react';
import { BrainCircuit, ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ReasoningStep {
  id: string;
  title: string;
  detail: string;
  duration: string;
  status: '已完成' | '执行中' | '待处理';
}

export interface ReasoningBlockProps {
  title?: string;
  elapsed?: string;
  steps: ReasoningStep[];
  defaultOpen?: boolean;
  className?: string;
}

export function ReasoningBlock({
  title = '思考过程',
  elapsed,
  steps,
  defaultOpen = false,
  className
}: ReasoningBlockProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      data-agent-reasoning="true"
      className={cn(
        'overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-subtle)]',
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-[13px] leading-[20px] text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
      >
        <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
          <BrainCircuit className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          <span>{title}</span>
          {elapsed && (
            <span className="ml-1 text-[12px] font-normal text-[var(--text-secondary)] tabular-nums">
              {elapsed}
            </span>
          )}
        </span>
        <span className="inline-flex items-center gap-1 text-[12px] text-[var(--text-secondary)]">
          <span>{steps.length} 步</span>
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </span>
      </button>
      {open && (
        <div className="divide-y divide-[var(--border-split)] border-t border-[var(--border-split)] bg-[var(--surface-card)] px-3 py-1">
          {steps.map((step, index) => {
            const dotClass =
              step.status === '已完成'
                ? 'bg-emerald-500'
                : step.status === '执行中'
                  ? 'bg-[var(--brand-primary)]'
                  : 'bg-slate-400';
            return (
              <div key={step.id} className="flex items-start gap-2.5 py-2.5">
                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {index + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-primary)]">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
                      <span>{step.title}</span>
                    </span>
                    <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">{step.duration}</span>
                  </div>
                  <div className="mt-1 text-[12px] leading-[18px] text-[var(--text-secondary)]">{step.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
