'use client';

import * as React from 'react';
import * as AlertRadix from '@radix-ui/react-alert-dialog';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

export const AlertDialog = AlertRadix.Root;
export const AlertDialogTrigger = AlertRadix.Trigger;
export const AlertDialogPortal = AlertRadix.Portal;

export const AlertDialogOverlay = React.forwardRef<
  React.ElementRef<typeof AlertRadix.Overlay>,
  React.ComponentPropsWithoutRef<typeof AlertRadix.Overlay>
>(({ className, ...rest }, ref) => (
  <AlertRadix.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-black/45 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className
    )}
    {...rest}
  />
));
AlertDialogOverlay.displayName = 'AlertDialogOverlay';

export const AlertDialogContent = React.forwardRef<
  React.ElementRef<typeof AlertRadix.Content>,
  React.ComponentPropsWithoutRef<typeof AlertRadix.Content>
>(({ className, ...rest }, ref) => (
  <AlertDialogPortal>
    <AlertDialogOverlay />
    <AlertRadix.Content
      ref={ref}
      className={cn(
        'fixed left-[50%] top-[50%] z-50 grid w-full max-w-[416px] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-6 py-5 text-[var(--text-primary)] shadow-antd-popup duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        className
      )}
      {...rest}
    />
  </AlertDialogPortal>
));
AlertDialogContent.displayName = 'AlertDialogContent';

export function AlertDialogHeader({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-2 text-left', className)} {...rest} />;
}

export function AlertDialogFooter({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-row justify-end gap-2 pt-2', className)} {...rest} />;
}

export const AlertDialogTitle = React.forwardRef<
  React.ElementRef<typeof AlertRadix.Title>,
  React.ComponentPropsWithoutRef<typeof AlertRadix.Title>
>(({ className, ...rest }, ref) => (
  <AlertRadix.Title
    ref={ref}
    className={cn('text-[16px] leading-[24px] font-semibold text-[var(--text-primary)]', className)}
    {...rest}
  />
));
AlertDialogTitle.displayName = 'AlertDialogTitle';

export const AlertDialogDescription = React.forwardRef<
  React.ElementRef<typeof AlertRadix.Description>,
  React.ComponentPropsWithoutRef<typeof AlertRadix.Description>
>(({ className, ...rest }, ref) => (
  <AlertRadix.Description
    ref={ref}
    className={cn('text-[14px] leading-[22px] text-[var(--text-secondary)]', className)}
    {...rest}
  />
));
AlertDialogDescription.displayName = 'AlertDialogDescription';

export const AlertDialogAction = React.forwardRef<
  React.ElementRef<typeof AlertRadix.Action>,
  React.ComponentPropsWithoutRef<typeof AlertRadix.Action>
>(({ className, ...rest }, ref) => (
  <AlertRadix.Action ref={ref} className={cn(buttonVariants({ variant: 'primary' }), className)} {...rest} />
));
AlertDialogAction.displayName = 'AlertDialogAction';

export const AlertDialogCancel = React.forwardRef<
  React.ElementRef<typeof AlertRadix.Cancel>,
  React.ComponentPropsWithoutRef<typeof AlertRadix.Cancel>
>(({ className, ...rest }, ref) => (
  <AlertRadix.Cancel ref={ref} className={cn(buttonVariants({ variant: 'default' }), className)} {...rest} />
));
AlertDialogCancel.displayName = 'AlertDialogCancel';
