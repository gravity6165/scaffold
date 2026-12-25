'use client';

import * as React from 'react';
import * as TooltipRadix from '@radix-ui/react-tooltip';
import { cn } from '@/lib/utils';

export const TooltipProvider = TooltipRadix.Provider;
export const Tooltip = TooltipRadix.Root;
export const TooltipTrigger = TooltipRadix.Trigger;

export const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipRadix.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipRadix.Content>
>(({ className, sideOffset = 6, ...rest }, ref) => (
  <TooltipRadix.Portal>
    <TooltipRadix.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        'z-50 overflow-hidden rounded-[6px] bg-black/85 px-2 py-1.5 text-[14px] leading-[22px] text-white shadow-antd-popup animate-in fade-in-0 zoom-in-95',
        className
      )}
      {...rest}
    />
  </TooltipRadix.Portal>
));
TooltipContent.displayName = 'TooltipContent';
