import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface MobileNavBarProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  right?: React.ReactNode;
  className?: string;
}

export function MobileNavBar({
  title,
  subtitle,
  onBack,
  backLabel = '返回',
  right,
  className = ''
}: MobileNavBarProps) {
  if (onBack) {
    return (
      <header
        className={cn(
          'relative flex h-11 shrink-0 items-center justify-between border-b border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3',
          className
        )}
      >
        <div className="z-10 flex shrink-0 items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onBack}
            aria-label={backLabel}
            data-mobile-interactive="true"
            className="min-h-[44px] min-w-[44px] shrink-0 rounded-full text-[var(--m-text-primary)] transition-opacity active:opacity-75"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </div>

        <div className="pointer-events-none absolute inset-x-12 flex flex-col items-center justify-center text-center">
          <div className="max-w-full truncate text-[16px] font-semibold leading-tight text-[var(--m-text-primary)]">
            {title}
          </div>
          {subtitle ? (
            <div className="mt-0.5 max-w-full truncate text-11 leading-tight text-[var(--m-text-secondary)]">
              {subtitle}
            </div>
          ) : null}
        </div>

        <div className="z-10 flex shrink-0 items-center gap-1.5">
          {right}
        </div>
      </header>
    );
  }

  return (
    <header
      className={cn(
        'relative flex h-11 shrink-0 items-center justify-between gap-2 border-b border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-4',
        className
      )}
    >
      <div className="min-w-0">
        <div className="truncate text-[16px] font-semibold leading-tight tracking-tight text-[var(--m-text-primary)]">
          {title}
        </div>
        {subtitle ? (
          <div className="mt-0.5 truncate text-11 leading-tight text-[var(--m-text-secondary)]">
            {subtitle}
          </div>
        ) : null}
      </div>
      {right ? <div className="z-10 flex shrink-0 items-center gap-1.5">{right}</div> : null}
    </header>
  );
}
