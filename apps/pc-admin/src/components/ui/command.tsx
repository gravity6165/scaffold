'use client';

import * as React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';

export const Command = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive>
>(({ className, ...rest }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={cn(
      'flex h-full w-full flex-col overflow-hidden rounded-[8px] bg-[var(--popover)] text-[var(--popover-foreground)]',
      className
    )}
    {...rest}
  />
));
Command.displayName = 'Command';

export function CommandDialog({ children, ...rest }: React.ComponentProps<typeof Dialog>) {
  return (
    <Dialog {...rest}>
      <DialogContent className="overflow-hidden p-0 shadow-antd-popup">
        <Command className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:leading-[20px] [&_[cmdk-group-heading]]:font-normal [&_[cmdk-group-heading]]:text-[var(--text-secondary)] [&_[cmdk-group]]:px-2 [&_[cmdk-input]]:h-8 [&_[cmdk-item]]:px-3 [&_[cmdk-item]]:py-[5px]">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
}

export const CommandInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>
>(({ className, ...rest }, ref) => (
  <div className="flex h-11 items-center border-b border-[var(--border-split)] pl-3 pr-10" cmdk-input-wrapper="">
    <Search className="mr-2 h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-[6px] bg-transparent py-1 text-[14px] leading-[22px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...rest}
    />
  </div>
));
CommandInput.displayName = 'CommandInput';

export const CommandList = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(({ className, ...rest }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn('max-h-[300px] overflow-y-auto overflow-x-hidden', className)}
    {...rest}
  />
));
CommandList.displayName = 'CommandList';

export const CommandEmpty = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Empty>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>
>((props, ref) => (
  <CommandPrimitive.Empty ref={ref} className="py-6 text-center text-[14px] leading-[22px] text-[var(--text-secondary)]" {...props} />
));
CommandEmpty.displayName = 'CommandEmpty';

export const CommandGroup = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>
>(({ className, ...rest }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(
      'overflow-hidden p-1 text-[var(--text-primary)] [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[12px] [&_[cmdk-group-heading]]:leading-[20px] [&_[cmdk-group-heading]]:font-normal [&_[cmdk-group-heading]]:text-[var(--text-secondary)]',
      className
    )}
    {...rest}
  />
));
CommandGroup.displayName = 'CommandGroup';

export const CommandSeparator = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>
>(({ className, ...rest }, ref) => (
  <CommandPrimitive.Separator
    ref={ref}
    className={cn('-mx-1 h-px bg-[var(--border-split)]', className)}
    {...rest}
  />
));
CommandSeparator.displayName = 'CommandSeparator';

export const CommandItem = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>
>(({ className, ...rest }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-pointer select-none items-center gap-2 rounded-[4px] px-3 py-[5px] text-[14px] leading-[22px] outline-none data-[selected=true]:bg-[var(--brand-primary-soft)] data-[selected=true]:text-[var(--brand-primary)] data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50',
      className
    )}
    {...rest}
  />
));
CommandItem.displayName = 'CommandItem';

export function CommandShortcut({ className, ...rest }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn('ml-auto text-[12px] leading-[20px] tracking-widest text-[var(--text-secondary)]', className)} {...rest} />;
}
