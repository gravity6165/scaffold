'use client';

import * as React from 'react';
import { Root as LabelRoot } from '@radix-ui/react-label';
import { cn } from '@/lib/utils';

type LabelProps = React.ComponentPropsWithoutRef<typeof LabelRoot>;

export const Label = React.forwardRef<React.ElementRef<typeof LabelRoot>, LabelProps>(
  ({ className, ...rest }, ref) => (
    <LabelRoot
      ref={ref}
      className={cn(
        'text-[14px] leading-[22px] font-normal text-[var(--text-primary)] peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
        className
      )}
      {...rest}
    />
  )
);

Label.displayName = 'Label';
