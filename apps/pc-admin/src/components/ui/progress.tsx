'use client';

import * as React from 'react';
import * as ProgressRadix from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';

export const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressRadix.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressRadix.Root>
>(({ className, value, ...rest }, ref) => (
  <ProgressRadix.Root
    ref={ref}
    className={cn('relative h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]', className)}
    {...rest}
  >
    <ProgressRadix.Indicator
      className="h-full w-full flex-1 bg-[var(--brand-primary)] transition-all"
      style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
    />
  </ProgressRadix.Root>
));
Progress.displayName = 'Progress';
