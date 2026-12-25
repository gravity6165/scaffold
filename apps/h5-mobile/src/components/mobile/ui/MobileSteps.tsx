import React from 'react';
import { cn } from '@/lib/utils';

export type MobileStepState = 'done' | 'current' | 'warning' | 'pending';

export interface MobileStepItem {
  id: string;
  title: string;
  description?: string;
  meta?: string;
  note?: string;
  state: MobileStepState;
}

export interface MobileStepsProps {
  steps: MobileStepItem[];
  direction?: 'vertical' | 'horizontal';
  className?: string;
}

function stepDotClass(state: MobileStepState): string {
  if (state === 'done') {
    return 'bg-[var(--brand-primary)]';
  }
  if (state === 'warning') {
    return 'bg-h5-danger';
  }
  if (state === 'current') {
    return 'bg-[var(--brand-primary)]';
  }
  return 'bg-m-border-strong';
}

export function MobileSteps({
  steps,
  direction = 'vertical',
  className = ''
}: MobileStepsProps) {
  if (direction === 'horizontal') {
    return (
      <div className={cn('flex items-start', className)}>
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          const prevDone = idx > 0 && steps[idx - 1].state === 'done';
          const isDone = step.state === 'done';
          return (
            <div key={step.id} className="flex min-w-0 flex-1 flex-col items-center">
              <div className="flex w-full items-center">
                <span
                  className={cn(
                    'h-[1px] flex-1',
                    idx === 0
                      ? 'bg-transparent'
                      : prevDone
                        ? 'bg-[var(--brand-primary)]'
                        : 'bg-m-border'
                  )}
                />
                <span
                  className={cn('h-2.5 w-2.5 shrink-0 rounded-full', stepDotClass(step.state))}
                />
                <span
                  className={cn(
                    'h-[1px] flex-1',
                    isLast
                      ? 'bg-transparent'
                      : isDone
                        ? 'bg-[var(--brand-primary)]'
                        : 'bg-m-border'
                  )}
                />
              </div>
              <div
                className={cn(
                  'mt-1.5 w-full truncate px-1 text-center text-11',
                  step.state === 'current'
                    ? 'font-semibold text-[var(--brand-primary)]'
                    : step.state === 'done'
                      ? 'font-medium text-[var(--brand-primary)]'
                      : 'font-normal text-m-secondary'
                )}
              >
                {step.title}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <div key={step.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', stepDotClass(step.state))}
              />
              {!isLast ? (
                <span
                  className={cn(
                    'mt-1 w-[1px] flex-1',
                    step.state === 'done' ? 'bg-[var(--brand-primary)]' : 'bg-m-border'
                  )}
                />
              ) : null}
            </div>
            <div className="min-w-0 flex-1 pb-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-13 font-semibold text-m-primary">
                  {step.title}
                </span>
                {step.meta ? (
                  <span className="shrink-0 font-mono text-11 tabular-nums text-m-tertiary">
                    {step.meta}
                  </span>
                ) : null}
              </div>
              {step.description ? (
                <div className="mt-0.5 text-sm text-m-secondary">
                  {step.description}
                </div>
              ) : null}
              {step.note ? (
                <div className="mt-1 text-sm leading-relaxed text-m-primary">
                  {step.note}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
