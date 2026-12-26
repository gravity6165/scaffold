import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex h-5 shrink-0 items-center gap-1 rounded-m-tag border px-1.5 py-0 text-[11px] font-medium leading-none transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]',
        neutral: 'border-[var(--m-border-default)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]',
        success: 'border-[var(--m-border-default)] bg-[var(--h5-success-soft)] text-[var(--h5-success)]',
        warning: 'border-[var(--m-border-default)] bg-[var(--h5-warning-soft)] text-[var(--h5-warning)]',
        destructive: 'border-[var(--m-border-default)] bg-[var(--h5-danger-soft)] text-[var(--h5-danger)]'
      }
    },
    defaultVariants: {
      variant: 'neutral'
    }
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
