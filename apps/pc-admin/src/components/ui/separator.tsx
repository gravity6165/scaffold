'use client';

import * as React from 'react';
import * as SeparatorRadix from '@radix-ui/react-separator';
import { cn } from '@/lib/utils';

export const Separator = React.forwardRef<
  React.ElementRef<typeof SeparatorRadix.Root>,
  React.ComponentPropsWithoutRef<typeof SeparatorRadix.Root>
>(({ className, orientation = 'horizontal', decorative = true, ...rest }, ref) => (
  <SeparatorRadix.Root
    ref={ref}
    decorative={decorative}
    orientation={orientation}
    className={cn(
      'shrink-0 bg-[var(--border-split)]',
      orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
      className
    )}
    {...rest}
  />
));
Separator.displayName = 'Separator';
