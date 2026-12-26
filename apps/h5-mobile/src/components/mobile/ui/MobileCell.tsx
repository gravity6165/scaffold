import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface MobileCellGroupProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function MobileCellGroup({ title, children, className = '' }: MobileCellGroupProps) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <section className={cn('space-y-1.5', className)}>
      {title ? (
        <div className="px-1 m-type-micro text-m-tertiary">
          {title}
        </div>
      ) : null}
      <div className="overflow-hidden rounded-m-card border border-m-border bg-m-surface">
        {items.map((child, idx) => (
          <div
            key={idx}
            className={cn(idx > 0 && 'border-t border-m-border')}
          >
            {child}
          </div>
        ))}
      </div>
    </section>
  );
}

export interface MobileCellProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  extra?: React.ReactNode;
  leading?: React.ReactNode;
  chevron?: boolean;
  onClick?: () => void;
  testId?: string;
  active?: boolean;
  className?: string;
}

export function MobileCell({
  title,
  description,
  extra,
  leading,
  chevron = false,
  onClick,
  testId,
  active = false,
  className = ''
}: MobileCellProps) {
  const content = (
    <div className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left">
      {leading ? <div className="shrink-0">{leading}</div> : null}
      <div className="min-w-0 flex-1">
        <div className="m-type-body font-medium break-words text-m-primary">
          {title}
        </div>
        {description ? (
          <div className="mt-0.5 m-type-meta break-words text-m-secondary">
            {description}
          </div>
        ) : null}
      </div>
      {extra ? (
        <div className="shrink-0 m-type-meta tabular-nums text-m-secondary">
          {extra}
        </div>
      ) : null}
      {chevron ? (
        <ChevronRight className="h-4 w-4 shrink-0 text-m-tertiary" />
      ) : null}
    </div>
  );

  if (onClick) {
    return (
      <Button
        type="button"
        variant="ghost"
        data-testid={testId}
        data-mobile-interactive="true"
        onClick={onClick}
        className={cn(
          'flex h-auto min-h-[48px] w-full items-center justify-start whitespace-normal rounded-none border-0 p-0 font-normal transition-opacity hover:bg-m-inset active:opacity-75',
          active ? 'bg-brand-soft hover:bg-brand-soft' : 'bg-transparent',
          className
        )}
      >
        {content}
      </Button>
    );
  }

  return (
    <div
      data-testid={testId}
      className={cn(
        'flex min-h-[48px] w-full items-center',
        active ? 'bg-brand-soft' : 'bg-transparent',
        className
      )}
    >
      {content}
    </div>
  );
}
