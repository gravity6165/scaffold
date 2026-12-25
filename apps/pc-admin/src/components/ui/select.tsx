'use client';

import * as React from 'react';
import * as SelectRadix from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Select = SelectRadix.Root;
export const SelectGroup = SelectRadix.Group;
export const SelectValue = SelectRadix.Value;

export const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectRadix.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.Trigger>
>(({ className, children, ...rest }, ref) => (
  <SelectRadix.Trigger
    ref={ref}
    className={cn(
      'flex h-8 w-full items-center justify-between gap-2 rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-[14px] leading-[22px] text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] focus:outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1',
      className
    )}
    {...rest}
  >
    {children}
    <SelectRadix.Icon asChild>
      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
    </SelectRadix.Icon>
  </SelectRadix.Trigger>
));
SelectTrigger.displayName = 'SelectTrigger';

export const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectRadix.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.ScrollUpButton>
>(({ className, ...rest }, ref) => (
  <SelectRadix.ScrollUpButton
    ref={ref}
    className={cn('flex items-center justify-center py-1 text-[var(--text-secondary)]', className)}
    {...rest}
  >
    <ChevronUp className="h-3.5 w-3.5" />
  </SelectRadix.ScrollUpButton>
));
SelectScrollUpButton.displayName = 'SelectScrollUpButton';

export const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectRadix.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.ScrollDownButton>
>(({ className, ...rest }, ref) => (
  <SelectRadix.ScrollDownButton
    ref={ref}
    className={cn('flex items-center justify-center py-1 text-[var(--text-secondary)]', className)}
    {...rest}
  >
    <ChevronDown className="h-3.5 w-3.5" />
  </SelectRadix.ScrollDownButton>
));
SelectScrollDownButton.displayName = 'SelectScrollDownButton';

export const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectRadix.Content>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.Content>
>(({ className, children, position = 'popper', ...rest }, ref) => (
  <SelectRadix.Portal>
    <SelectRadix.Content
      ref={ref}
      position={position}
      className={cn(
        'relative z-[60] max-h-96 min-w-[8rem] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--popover)] text-[var(--popover-foreground)] shadow-antd-popup data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        position === 'popper' && 'data-[side=bottom]:translate-y-1 data-[side=top]:-translate-y-1',
        className
      )}
      {...rest}
    >
      <SelectScrollUpButton />
      <SelectRadix.Viewport
        className={cn(
          'p-1',
          position === 'popper' && 'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]'
        )}
      >
        {children}
      </SelectRadix.Viewport>
      <SelectScrollDownButton />
    </SelectRadix.Content>
  </SelectRadix.Portal>
));
SelectContent.displayName = 'SelectContent';

export const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectRadix.Label>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.Label>
>(({ className, ...rest }, ref) => (
  <SelectRadix.Label
    ref={ref}
    className={cn('px-3 py-[5px] text-[12px] leading-[20px] font-normal text-[var(--text-secondary)]', className)}
    {...rest}
  />
));
SelectLabel.displayName = 'SelectLabel';

export const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectRadix.Item>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.Item>
>(({ className, children, ...rest }, ref) => (
  <SelectRadix.Item
    ref={ref}
    className={cn(
      'relative flex w-full cursor-pointer select-none items-center rounded-[4px] py-[5px] pl-3 pr-8 text-[14px] leading-[22px] outline-none data-[highlighted]:bg-[var(--surface-subtle)] data-[state=checked]:bg-[var(--brand-primary-soft)] data-[state=checked]:font-semibold data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...rest}
  >
    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center text-[var(--brand-primary)]">
      <SelectRadix.ItemIndicator>
        <Check className="h-3.5 w-3.5" />
      </SelectRadix.ItemIndicator>
    </span>
    <SelectRadix.ItemText>{children}</SelectRadix.ItemText>
  </SelectRadix.Item>
));
SelectItem.displayName = 'SelectItem';

export const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectRadix.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectRadix.Separator>
>(({ className, ...rest }, ref) => (
  <SelectRadix.Separator ref={ref} className={cn('-mx-1 my-1 h-px bg-[var(--border-split)]', className)} {...rest} />
));
SelectSeparator.displayName = 'SelectSeparator';

export type NativeSelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const NativeSelect = React.forwardRef<HTMLSelectElement, NativeSelectProps>(
  ({ className, children, ...rest }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-8 w-full rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-[14px] leading-[22px] text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:border-[var(--brand-primary)] focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...rest}
    >
      {children}
    </select>
  )
);
NativeSelect.displayName = 'NativeSelect';
