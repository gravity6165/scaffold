'use client';

import * as React from 'react';
import * as DialogRadix from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Dialog = DialogRadix.Root;
export const DialogTrigger = DialogRadix.Trigger;
export const DialogPortal = DialogRadix.Portal;
export const DialogClose = DialogRadix.Close;

export const DialogOverlay = React.forwardRef<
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
DialogOverlay.displayName = 'DialogOverlay';

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogRadix.Content>,
  React.ComponentPropsWithoutRef<typeof DialogRadix.Content>
>(({ className, children, ...rest }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogRadix.Content
      ref={ref}
      className={cn(
        'fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-6 py-5 text-[var(--text-primary)] shadow-antd-popup duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className
      )}
      {...rest}
    >
      {children}
      <DialogRadix.Close className="absolute right-4 top-4 rounded-[4px] p-1 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] focus:outline-none">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogRadix.Close>
    </DialogRadix.Content>
  </DialogPortal>
));
DialogContent.displayName = 'DialogContent';

export function DialogHeader({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-1.5 text-left', className)} {...rest} />;
}

export function DialogFooter({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-row justify-end gap-2 pt-2', className)} {...rest} />;
}

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogRadix.Title>,
  React.ComponentPropsWithoutRef<typeof DialogRadix.Title>
>(({ className, ...rest }, ref) => (
  <DialogRadix.Title
    ref={ref}
    className={cn('text-[16px] leading-[24px] font-semibold text-[var(--text-primary)]', className)}
    {...rest}
  />
));
DialogTitle.displayName = 'DialogTitle';

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogRadix.Description>,
  React.ComponentPropsWithoutRef<typeof DialogRadix.Description>
>(({ className, ...rest }, ref) => (
  <DialogRadix.Description
    ref={ref}
    className={cn('text-[14px] leading-[22px] text-[var(--text-secondary)]', className)}
    {...rest}
  />
));
DialogDescription.displayName = 'DialogDescription';
