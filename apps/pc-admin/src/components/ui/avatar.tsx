'use client';

import * as React from 'react';
import * as AvatarRadix from '@radix-ui/react-avatar';
import { cn } from '@/lib/utils';

export const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarRadix.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarRadix.Root>
>(({ className, ...rest }, ref) => (
  <AvatarRadix.Root
    ref={ref}
    className={cn('relative flex h-8 w-8 shrink-0 overflow-hidden rounded-full', className)}
    {...rest}
  />
));
Avatar.displayName = 'Avatar';

export const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarRadix.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarRadix.Image>
>(({ className, ...rest }, ref) => (
  <AvatarRadix.Image ref={ref} className={cn('aspect-square h-full w-full', className)} {...rest} />
));
AvatarImage.displayName = 'AvatarImage';

export const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarRadix.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarRadix.Fallback>
>(({ className, ...rest }, ref) => (
  <AvatarRadix.Fallback
    ref={ref}
    className={cn(
      'flex h-full w-full items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[12px] leading-[20px] font-semibold text-[var(--brand-primary)]',
      className
    )}
    {...rest}
  />
));
AvatarFallback.displayName = 'AvatarFallback';
