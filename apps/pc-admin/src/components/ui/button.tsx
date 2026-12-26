'use client';

import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-[14px] leading-[22px] font-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/20 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] active:bg-[var(--brand-primary-active)]',
        default: 'border border-[var(--border-color)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]',
        secondary: 'border border-[var(--border-color)] bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]',
        outline: 'border border-[var(--border-color)] bg-transparent text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]',
        ghost: 'bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]',
        danger: 'bg-[#ff4d4f] text-white hover:bg-[#ff7875] active:bg-[#d9363e]',
        destructive: 'bg-[#ff4d4f] text-white hover:bg-[#ff7875] active:bg-[#d9363e]',
        link: 'bg-transparent text-[var(--brand-primary)] hover:text-[var(--brand-primary-hover)] h-auto px-0 py-0',
        'danger-link': 'bg-transparent text-[#ff4d4f] hover:text-[#ff7875] h-auto px-0 py-0'
      },
      size: {
        sm: 'h-6 px-2 text-[12px] leading-[20px] rounded-[4px]',
        md: 'h-8 px-[15px] text-[14px] leading-[22px] rounded-[6px]',
        default: 'h-8 px-[15px] text-[14px] leading-[22px] rounded-[6px]',
        lg: 'h-10 px-4 text-[16px] leading-[24px] rounded-[6px]',
        icon: 'h-8 w-8 p-0 rounded-[6px]'
      }
    },
    compoundVariants: [
      { variant: 'link', className: 'h-auto px-0 py-0' },
      { variant: 'danger-link', className: 'h-auto px-0 py-0' }
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && !asChild ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {children}
      </Comp>
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
