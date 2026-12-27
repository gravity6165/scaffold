import React from 'react';
import { MobileButton } from './ui';

export type MobileTilePalette = 'blue' | 'teal' | 'amber' | 'coral' | 'indigo' | 'violet';

export interface MobileTileGridItem {
  key: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  palette: MobileTilePalette;
  badge?: number;
  badgeTone?: 'danger' | 'indigo';
  testId?: string;
  onClick: () => void;
}

export interface MobileTileGridProps {
  items: MobileTileGridItem[];
  className?: string;
}

export function MobileTileGrid({ items, className = '' }: MobileTileGridProps) {
  return (
    <div className={`grid grid-cols-4 gap-x-2 gap-y-4 ${className}`}>
      {items.map((item) => {
        const badgeCount = item.badge || 0;
        const badgeClass =
          item.badgeTone === 'indigo'
            ? 'm-squircle-badge m-squircle-badge-indigo'
            : 'm-squircle-badge';

        return (
          <MobileButton
            key={item.key}
            tone="ghost"
            size="small"
            data-testid={item.testId}
            onClick={item.onClick}
            className="h-auto w-full flex-col gap-1.5 bg-transparent px-0.5 py-1 transition-transform active:scale-95"
          >
            <span className={`m-squircle m-squircle-${item.palette}`}>
              {badgeCount > 0 ? <span className={badgeClass}>{badgeCount}</span> : null}
              <span className="flex h-5 w-5 items-center justify-center">{item.icon}</span>
            </span>
            <span className="line-clamp-2 w-full whitespace-normal break-words text-center text-[11px] font-medium leading-[15px] text-[var(--m-text-primary)]">
              {item.shortLabel || item.label}
            </span>
          </MobileButton>
        );
      })}
    </div>
  );
}
