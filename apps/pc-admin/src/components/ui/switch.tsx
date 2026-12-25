'use client';

import * as React from 'react';
import * as SwitchRadix from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

export const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchRadix.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchRadix.Root>
>(({ className, ...rest }, ref) => (
  <SwitchRadix.Root
    ref={ref}
    className={cn(
      'peer inline-flex h-[22px] w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-[var(--brand-primary)] data-[state=unchecked]:bg-black/25',
      className
    )}
    {...rest}
  >
    <SwitchRadix.Thumb className="pointer-events-none block h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[22px] data-[state=unchecked]:translate-x-0" />
  </SwitchRadix.Root>
));
Switch.displayName = 'Switch';
