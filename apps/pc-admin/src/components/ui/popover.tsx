'use client';

import * as React from 'react';
import * as PopoverRadix from '@radix-ui/react-popover';
import { cn } from '@/lib/utils';

export const Popover = PopoverRadix.Root;
export const PopoverTrigger = PopoverRadix.Trigger;
export const PopoverAnchor = PopoverRadix.Anchor;

export const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverRadix.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverRadix.Content>
>(({ className, align = 'center', sideOffset = 4, ...rest }, ref) => (
  <PopoverRadix.Portal>
    <PopoverRadix.Content
      ref={ref}
      align={align}
      sideOffset={sideOffset}
      className={cn(
        'z-50 w-72 rounded-[8px] border border-[var(--border-split)] bg-[var(--popover)] p-3 text-[var(--popover-foreground)] shadow-antd-popup outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className
      )}
      {...rest}
    />
  </PopoverRadix.Portal>
));
PopoverContent.displayName = 'PopoverContent';
