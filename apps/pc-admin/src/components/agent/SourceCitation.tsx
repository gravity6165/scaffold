'use client';

import React, { useState } from 'react';
import { FileText, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CitationItem {
  id: string;
  title: string;
  module: string;
  excerpt: string;
}

export interface SourceCitationProps {
  items: CitationItem[];
  className?: string;
}

export function SourceCitation({ items, className }: SourceCitationProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const activeItem = items.find((item) => item.id === activeId) || null;

  if (!items.length) {
    return null;
  }

  return (
    <div data-agent-citations="true" className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[12px] text-[var(--text-secondary)]">引用依据</span>
        {items.map((item, idx) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveId(isActive ? null : item.id)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] leading-[18px] transition-colors',
                isActive
                  ? 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                  : 'border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:border-[var(--brand-primary-border)] hover:text-[var(--brand-primary)]'
              )}
            >
              <span className="font-mono text-[11px]">{idx + 1}</span>
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>
      {activeItem && (
        <div className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
              <FileText className="h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]" />
              <span>{activeItem.title}</span>
              <span className="rounded-[4px] bg-[var(--surface-card)] px-1.5 py-0.5 text-[11px] font-normal text-[var(--text-secondary)]">
                {activeItem.module}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveId(null)}
              aria-label="关闭引用详情"
              className="rounded-[4px] p-0.5 text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-[12px] leading-[19px] text-[var(--text-secondary)]">{activeItem.excerpt}</p>
        </div>
      )}
    </div>
  );
}
