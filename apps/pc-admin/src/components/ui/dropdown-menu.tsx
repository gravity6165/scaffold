'use client';

import * as React from 'react';
import * as MenuRadix from '@radix-ui/react-dropdown-menu';
import { Check, ChevronRight, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

export const DropdownMenu = MenuRadix.Root;
export const DropdownMenuTrigger = MenuRadix.Trigger;
export const DropdownMenuGroup = MenuRadix.Group;
export const DropdownMenuPortal = MenuRadix.Portal;
export const DropdownMenuSub = MenuRadix.Sub;
export const DropdownMenuRadioGroup = MenuRadix.RadioGroup;

export const DropdownMenuSubTrigger = React.forwardRef<
  React.ElementRef<typeof MenuRadix.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.SubTrigger> & { inset?: boolean }
>(({ className, inset, children, ...rest }, ref) => (
  <MenuRadix.SubTrigger
    ref={ref}
    className={cn(
      'flex cursor-pointer select-none items-center rounded-[4px] px-3 py-[5px] text-[14px] leading-[22px] outline-none focus:bg-[var(--surface-subtle)] data-[state=open]:bg-[var(--surface-subtle)]',
      inset && 'pl-8',
      className
    )}
    {...rest}
  >
    {children}
    <ChevronRight className="ml-auto h-4 w-4 text-[var(--text-secondary)]" />
  </MenuRadix.SubTrigger>
));
DropdownMenuSubTrigger.displayName = 'DropdownMenuSubTrigger';

export const DropdownMenuSubContent = React.forwardRef<
  React.ElementRef<typeof MenuRadix.SubContent>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.SubContent>
>(({ className, ...rest }, ref) => (
  <MenuRadix.SubContent
    ref={ref}
    className={cn(
      'z-50 min-w-[8rem] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--popover)] p-1 text-[var(--popover-foreground)] shadow-antd-popup',
      className
    )}
    {...rest}
  />
));
DropdownMenuSubContent.displayName = 'DropdownMenuSubContent';

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof MenuRadix.Content>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.Content>
>(({ className, sideOffset = 4, ...rest }, ref) => (
  <MenuRadix.Portal>
    <MenuRadix.Content
      ref={ref}
      sideOffset={sideOffset}
      className={cn(
        'z-50 min-w-[8rem] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--popover)] p-1 text-[var(--popover-foreground)] shadow-antd-popup data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className
      )}
      {...rest}
    />
  </MenuRadix.Portal>
));
DropdownMenuContent.displayName = 'DropdownMenuContent';

export const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof MenuRadix.Item>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.Item> & { inset?: boolean }
>(({ className, inset, ...rest }, ref) => (
  <MenuRadix.Item
    ref={ref}
    className={cn(
      'relative flex cursor-pointer select-none items-center gap-2 rounded-[4px] px-3 py-[5px] text-[14px] leading-[22px] outline-none transition-colors focus:bg-[var(--surface-subtle)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      inset && 'pl-8',
      className
    )}
    {...rest}
  />
));
DropdownMenuItem.displayName = 'DropdownMenuItem';

export const DropdownMenuCheckboxItem = React.forwardRef<
  React.ElementRef<typeof MenuRadix.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.CheckboxItem>
>(({ className, children, checked, ...rest }, ref) => (
  <MenuRadix.CheckboxItem
    ref={ref}
    checked={checked}
    className={cn(
      'relative flex cursor-pointer select-none items-center rounded-[4px] py-[5px] pl-8 pr-3 text-[14px] leading-[22px] outline-none transition-colors focus:bg-[var(--surface-subtle)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...rest}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center text-[var(--brand-primary)]">
      <MenuRadix.ItemIndicator>
        <Check className="h-3.5 w-3.5" />
      </MenuRadix.ItemIndicator>
    </span>
    {children}
  </MenuRadix.CheckboxItem>
));
DropdownMenuCheckboxItem.displayName = 'DropdownMenuCheckboxItem';

export const DropdownMenuRadioItem = React.forwardRef<
  React.ElementRef<typeof MenuRadix.RadioItem>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.RadioItem>
>(({ className, children, ...rest }, ref) => (
  <MenuRadix.RadioItem
    ref={ref}
    className={cn(
      'relative flex cursor-pointer select-none items-center rounded-[4px] py-[5px] pl-8 pr-3 text-[14px] leading-[22px] outline-none transition-colors focus:bg-[var(--surface-subtle)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...rest}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center text-[var(--brand-primary)]">
      <MenuRadix.ItemIndicator>
        <Circle className="h-2 w-2 fill-current" />
      </MenuRadix.ItemIndicator>
    </span>
    {children}
  </MenuRadix.RadioItem>
));
DropdownMenuRadioItem.displayName = 'DropdownMenuRadioItem';

export const DropdownMenuLabel = React.forwardRef<
  React.ElementRef<typeof MenuRadix.Label>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.Label> & { inset?: boolean }
>(({ className, inset, ...rest }, ref) => (
  <MenuRadix.Label
    ref={ref}
    className={cn('px-3 py-[5px] text-[12px] leading-[20px] font-normal text-[var(--text-secondary)]', inset && 'pl-8', className)}
    {...rest}
  />
));
DropdownMenuLabel.displayName = 'DropdownMenuLabel';

export const DropdownMenuSeparator = React.forwardRef<
  React.ElementRef<typeof MenuRadix.Separator>,
  React.ComponentPropsWithoutRef<typeof MenuRadix.Separator>
>(({ className, ...rest }, ref) => (
  <MenuRadix.Separator ref={ref} className={cn('-mx-1 my-1 h-px bg-[var(--border-split)]', className)} {...rest} />
));
DropdownMenuSeparator.displayName = 'DropdownMenuSeparator';

export function DropdownMenuShortcut({ className, ...rest }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('ml-auto text-[12px] leading-[20px] tracking-widest text-[var(--text-secondary)]', className)} {...rest} />;
}
