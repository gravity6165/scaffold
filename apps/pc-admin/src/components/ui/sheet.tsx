'use client';

import * as React from 'react';
import * as DialogRadix from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Sheet = DialogRadix.Root;
export const SheetTrigger = DialogRadix.Trigger;
export const SheetClose = DialogRadix.Close;
export const SheetPortal = DialogRadix.Portal;

export const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof DialogRadix.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogRadix.Overlay>
>(({ className, ...rest }, ref) => (
  <DialogRadix.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-black/45 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
    {...rest}
  />
));
SheetOverlay.displayName = 'SheetOverlay';

const sheetPanelVariants = cva(
  'fixed z-50 flex flex-col bg-[var(--surface-card)] text-[var(--text-primary)] shadow-antd-drawer transition ease-in-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=open]:duration-300',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 border-b border-[var(--border-split)] data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
        bottom: 'inset-x-0 bottom-0 border-t border-[var(--border-split)] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
        left: 'inset-y-0 left-0 h-full w-3/4 max-w-md border-r border-[var(--border-split)] data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left',
        right: 'inset-y-0 right-0 h-full w-full max-w-[560px] border-l border-[var(--border-split)] data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right'
      }
    },
    defaultVariants: {
      side: 'right'
    }
  }
);

export interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogRadix.Content>,
    VariantProps<typeof sheetPanelVariants> {}

export const SheetContent = React.forwardRef<React.ElementRef<typeof DialogRadix.Content>, SheetContentProps>(
  ({ side = 'right', className, children, ...rest }, ref) => (
    <SheetPortal>
      <SheetOverlay data-testid="drawer-backdrop" />
      <DialogRadix.Content ref={ref} className={cn(sheetPanelVariants({ side }), className)} {...rest}>
        {children}
        <DialogRadix.Close className="absolute right-4 top-4 rounded-[4px] p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] focus:outline-none">
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DialogRadix.Close>
      </DialogRadix.Content>
    </SheetPortal>
  )
);
SheetContent.displayName = 'SheetContent';

export function SheetHeader({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col space-y-1 border-b border-[var(--border-split)] px-6 py-4 text-left', className)}
      {...rest}
    />
  );
}

export function SheetBody({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex-1 overflow-y-auto p-6', className)} {...rest} />;
}

export function SheetFooter({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-row justify-end gap-2 border-t border-[var(--border-split)] px-6 py-4', className)}
      {...rest}
    />
  );
}

export const SheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogRadix.Title>,
  React.ComponentPropsWithoutRef<typeof DialogRadix.Title>
>(({ className, ...rest }, ref) => (
  <DialogRadix.Title
    ref={ref}
    className={cn('text-[16px] leading-[24px] font-semibold text-[var(--text-primary)]', className)}
    {...rest}
  />
));
SheetTitle.displayName = 'SheetTitle';

export const SheetDescription = React.forwardRef<
  React.ElementRef<typeof DialogRadix.Description>,
  React.ComponentPropsWithoutRef<typeof DialogRadix.Description>
>(({ className, ...rest }, ref) => (
  <DialogRadix.Description
    ref={ref}
    className={cn('text-[14px] leading-[22px] text-[var(--text-secondary)]', className)}
    {...rest}
  />
));
SheetDescription.displayName = 'SheetDescription';
