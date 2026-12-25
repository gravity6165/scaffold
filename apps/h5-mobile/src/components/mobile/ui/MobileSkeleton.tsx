import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export interface MobileSkeletonProps {
  rows?: number;
  title?: boolean;
  avatar?: boolean;
  delay?: number;
  loading?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export function MobileSkeleton({
  rows = 3,
  title = true,
  avatar = false,
  delay = 0,
  loading = true,
  children,
  className = ''
}: MobileSkeletonProps) {
  const [visible, setVisible] = useState(delay <= 0);

  useEffect(() => {
    if (!loading) {
      setVisible(false);
      return;
    }
    if (delay <= 0) {
      setVisible(true);
      return;
    }
    setVisible(false);
    const timer = window.setTimeout(() => {
      setVisible(true);
    }, delay);
    return () => {
      window.clearTimeout(timer);
    };
  }, [loading, delay]);

  if (!loading) {
    return <>{children}</>;
  }

  if (!visible) {
    return null;
  }

  const rowCount = Math.max(0, rows);

  return (
    <div
      data-mobile-skeleton="true"
      aria-busy="true"
      className={cn(
        'flex gap-3 rounded-m-card border border-m-border bg-m-surface p-4',
        className
      )}
    >
      {avatar ? (
        <div className="m-skeleton-block h-10 w-10 shrink-0 rounded-full" />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        {title ? <div className="m-skeleton-block h-4 w-[45%]" /> : null}
        {Array.from({ length: rowCount }).map((_, idx) => {
          const isLast = idx === rowCount - 1 && rowCount > 1;
          return (
            <div
              key={idx}
              className={cn('m-skeleton-block h-3', isLast ? 'w-[65%]' : 'w-full')}
            />
          );
        })}
      </div>
    </div>
  );
}
