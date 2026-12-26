import React from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface MobileCardProps {
  title?: React.ReactNode;
  extra?: React.ReactNode;
  compact?: boolean;
  interactive?: boolean;
  selected?: boolean;
  onClick?: () => void;
  testId?: string;
  className?: string;
  children: React.ReactNode;
}

export function MobileCard({
  title,
  extra,
  compact = false,
  interactive = false,
  selected = false,
  onClick,
  testId,
  className = '',
  children
}: MobileCardProps) {
  const isClickable = Boolean(interactive || onClick);
  const paddingClass = compact ? 'p-3' : 'p-4';

  const header =
    title || extra ? (
      <div className="mb-2.5 flex items-center justify-between gap-2">
        {title ? (
          <div className="min-w-0 flex-1 truncate text-base font-semibold text-m-primary">
            {title}
          </div>
        ) : (
          <span />
        )}
        {extra ? <div className="shrink-0">{extra}</div> : null}
      </div>
    ) : null;

  const surfaceClass = cn(
    'rounded-m-card border bg-m-surface text-m-primary shadow-m-card',
    selected ? 'border-brand' : 'border-m-border',
    paddingClass,
    className
  );

  if (isClickable) {
    return (
      <Button
        type="button"
        variant="ghost"
        data-testid={testId}
        data-mobile-interactive="true"
        data-selected={selected ? 'true' : undefined}
        onClick={onClick}
        className={cn(
          surfaceClass,
          'block h-auto w-full whitespace-normal text-left font-normal hover:bg-m-surface active:opacity-80'
        )}
      >
        {header}
        {children}
      </Button>
    );
  }

  return (
    <Card
      data-testid={testId}
      data-selected={selected ? 'true' : undefined}
      className={surfaceClass}
    >
      {header}
      {children}
    </Card>
  );
}
