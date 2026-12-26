import * as React from 'react';
import { cn } from '@/lib/utils';

export function Skeleton({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-skeleton="true"
      className={cn('animate-pulse rounded-[4px] bg-[var(--surface-subtle)]', className)}
      {...rest}
    />
  );
}
