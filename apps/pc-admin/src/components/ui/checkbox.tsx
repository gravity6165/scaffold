'use client';

import * as React from 'react';
import * as CheckboxRadix from '@radix-ui/react-checkbox';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxRadix.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxRadix.Root>
>(({ className, ...rest }, ref) => (
  <CheckboxRadix.Root
    ref={ref}
    className={cn(
      'peer h-4 w-4 shrink-0 rounded-[4px] border border-[var(--border-color)] bg-[var(--surface-card)] transition-colors hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-[var(--brand-primary)] data-[state=checked]:bg-[var(--brand-primary)] data-[state=checked]:text-white',
      className
    )}
    {...rest}
  >
    <CheckboxRadix.Indicator className="flex items-center justify-center text-current">
      <Check className="h-3 w-3 stroke-[2.5]" />
    </CheckboxRadix.Indicator>
  </CheckboxRadix.Root>
));
Checkbox.displayName = 'Checkbox';
