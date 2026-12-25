'use client';

import { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/primitives';
import type { SplitMasterDetailShellProps } from './types';

export function SplitMasterDetailShell({
  meta,
  title,
  searchValue,
  searchPlaceholder = '搜索关键词',
  onSearchChange,
  listHeaderExtra,
  items,
  selectedId,
  onSelect,
  emptyListText = '未找到匹配记录',
  detailContent,
  className = ''
}: SplitMasterDetailShellProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [masterPct, setMasterPct] = useState(28);

  const handleResizeStart = (event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const containerWidth = containerRef.current?.getBoundingClientRect().width || 1000;
    const startPct = masterPct;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaPct = ((moveEvent.clientX - startX) / containerWidth) * 100;
      const next = Math.min(50, Math.max(18, startPct + deltaPct));
      setMasterPct(next);
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div
      ref={containerRef}
      data-archetype={meta.id}
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`flex min-h-[calc(100vh-140px)] flex-col gap-[var(--layout-gap)] lg:flex-row lg:gap-0 ${className}`}
    >
      <div
        style={{ width: undefined }}
        className="flex min-w-0 flex-col lg:shrink-0 lg:basis-[var(--split-master-width)]"
      >
        <style>{`@media (min-width: 1024px) { [data-archetype="${meta.id}"] { --split-master-width: ${masterPct}%; } }`}</style>
        <aside className="flex h-full flex-col overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card">
          <div className="space-y-3 border-b border-[var(--border-split)] p-6">
            {(title || listHeaderExtra) && (
              <div className="flex items-center justify-between gap-2">
                {title ? (
                  <h2 className="truncate text-[16px] leading-[24px] font-semibold text-[var(--text-primary)]">{title}</h2>
                ) : (
                  <div />
                )}
                {listHeaderExtra}
              </div>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="pl-8"
              />
            </div>
          </div>

          <div className="flex-1 divide-y divide-[var(--border-split)] overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-10 text-center text-[14px] leading-[22px] text-[var(--text-secondary)]">
                {emptyListText}
              </div>
            ) : (
              items.map((item) => {
                const isActive = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-slot="split-list-item"
                    data-active={isActive ? 'true' : 'false'}
                    onClick={() => onSelect(item.id)}
                    className={`flex w-full flex-col gap-1 px-6 py-3 text-left transition-colors ${
                      isActive
                        ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`truncate text-[14px] leading-[22px] font-normal ${
                          isActive ? 'text-[var(--brand-primary)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {item.title}
                      </span>
                      {item.badge}
                    </div>
                    {item.subtitle && (
                      <span className="truncate text-[12px] leading-[20px] text-[var(--text-secondary)]">{item.subtitle}</span>
                    )}
                    {item.meta && (
                      <span className="text-[12px] leading-[20px] text-[var(--text-secondary)] tabular-nums">{item.meta}</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        tabIndex={0}
        onMouseDown={handleResizeStart}
        className="hidden lg:mx-2 lg:block lg:w-1 lg:shrink-0 lg:cursor-col-resize lg:rounded lg:bg-[var(--border-split)] lg:transition-colors lg:hover:bg-[var(--brand-primary)] lg:focus:bg-[var(--brand-primary)] lg:focus:outline-none"
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <section
          data-slot="split-detail-pane"
          className="flex h-full min-w-0 flex-col rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-6 shadow-antd-card"
        >
          {detailContent}
        </section>
      </div>
    </div>
  );
}
