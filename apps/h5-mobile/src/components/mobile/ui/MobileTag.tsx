import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type MobileTagTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

export interface MobileTagProps {
  tone?: MobileTagTone;
  dot?: boolean;
  testId?: string;
  className?: string;
  children: React.ReactNode;
}

const TONE_TO_VARIANT = {
  neutral: 'neutral',
  brand: 'default',
  success: 'success',
  warning: 'warning',
  danger: 'destructive'
} as const;

const DOT_CLASS: Record<MobileTagTone, string> = {
  neutral: 'bg-[var(--m-text-secondary)]',
  brand: 'bg-[var(--brand-primary)]',
  success: 'bg-[var(--h5-success)]',
  warning: 'bg-[var(--h5-warning)]',
  danger: 'bg-[var(--h5-danger)]'
};

export function MobileTag({
  tone = 'neutral',
  dot = false,
  testId,
  className = '',
  children
}: MobileTagProps) {
  return (
    <Badge
      data-testid={testId}
      variant={TONE_TO_VARIANT[tone]}
      className={cn(className)}
    >
      {dot ? (
        <span aria-hidden="true" className={cn('h-1.5 w-1.5 shrink-0 rounded-full', DOT_CLASS[tone])} />
      ) : null}
      {children}
    </Badge>
  );
}
