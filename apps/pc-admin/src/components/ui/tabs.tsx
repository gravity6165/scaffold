'use client';

import * as React from 'react';
import * as TabsRadix from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

export const Tabs = TabsRadix.Root;

export const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsRadix.List>,
  React.ComponentPropsWithoutRef<typeof TabsRadix.List>
>(({ className, ...rest }, ref) => (
  <TabsRadix.List
    ref={ref}
    className={cn(
      'inline-flex h-10 items-center gap-6 border-b border-[var(--border-split)] bg-transparent text-[var(--text-secondary)]',
      className
    )}
    {...rest}
  />
));
TabsList.displayName = 'TabsList';

export const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsRadix.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsRadix.Trigger>
>(({ className, ...rest }, ref) => (
  <TabsRadix.Trigger
    ref={ref}
    className={cn(
      'relative inline-flex h-10 items-center justify-center whitespace-nowrap border-b-2 border-transparent bg-transparent px-1 text-[14px] leading-[22px] font-normal text-[var(--text-secondary)] transition-colors hover:text-[var(--brand-primary)] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:border-[var(--brand-primary)] data-[state=active]:text-[var(--brand-primary)]',
      className
    )}
    {...rest}
  />
));
TabsTrigger.displayName = 'TabsTrigger';

export const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsRadix.Content>,
  React.ComponentPropsWithoutRef<typeof TabsRadix.Content>
>(({ className, ...rest }, ref) => (
  <TabsRadix.Content
    ref={ref}
    className={cn('mt-4 focus-visible:outline-none', className)}
    {...rest}
  />
));
TabsContent.displayName = 'TabsContent';
