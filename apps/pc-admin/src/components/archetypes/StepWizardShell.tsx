'use client';

import { Check } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import type { StepWizardShellProps } from './types';

export function StepWizardShell({
  meta,
  title,
  subtitle,
  orientation = 'horizontal',
  steps,
  currentIndex,
  onStepClick,
  headerExtra,
  errorBanner,
  children,
  footerLeft,
  footerActions,
  className = ''
}: StepWizardShellProps) {
  const isVertical = orientation === 'vertical';

  const renderStepNav = () => (
    <nav
      aria-label="步骤导航"
      className={
        isVertical
          ? 'flex flex-col gap-2'
          : 'grid grid-cols-1 gap-3 sm:grid-cols-3 lg:flex lg:items-center lg:gap-4'
      }
    >
      {steps.map((step, idx) => {
        const isActive = idx === currentIndex;
        const isDone = idx < currentIndex;
        const clickable = typeof onStepClick === 'function';

        const circleClass = isDone
          ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] border-[var(--brand-primary)]'
          : isActive
            ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
            : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-color)]';

        const titleClass = isActive
          ? 'text-[var(--text-primary)] font-semibold'
          : isDone
            ? 'text-[var(--text-primary)] font-normal'
            : 'text-[var(--text-secondary)] font-normal';

        return (
          <div
            key={step.key}
            className={
              isVertical
                ? 'flex flex-col'
                : 'flex min-w-0 flex-1 items-center gap-3'
            }
          >
            <button
              type="button"
              data-slot="wizard-step"
              data-active={isActive ? 'true' : 'false'}
              onClick={clickable ? () => onStepClick(idx) : undefined}
              disabled={!clickable}
              className={`flex w-full items-start gap-3 rounded-[var(--control-radius)] border px-3 py-2.5 text-left transition-colors ${
                isActive
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                  : 'border-transparent hover:bg-[var(--surface-subtle)]'
              } ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <span
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[12px] leading-[20px] font-semibold tabular-nums ${circleClass}`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[14px] leading-[22px] ${titleClass}`}>
                  {step.title}
                </span>
                {step.description && (
                  <span className="mt-0.5 block truncate text-[12px] leading-[20px] text-[var(--text-secondary)]">
                    {step.description}
                  </span>
                )}
              </span>
            </button>
            {!isVertical && idx < steps.length - 1 && (
              <div
                className={`hidden h-px w-8 shrink-0 lg:block ${
                  idx < currentIndex ? 'bg-[var(--brand-primary)]' : 'bg-[var(--border-split)]'
                }`}
              />
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div
      data-archetype={meta.id}
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`flex min-h-[calc(100vh-112px)] flex-col gap-[var(--layout-gap)] ${className}`}
    >
      <div
        data-slot="archetype-header"
        className="flex flex-wrap items-start justify-between gap-3 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-[var(--antd-card-padding)] py-3.5"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-[18px] leading-[26px] font-semibold text-[var(--text-primary)]">{title}</h1>
          {subtitle && (
            <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{subtitle}</p>
          )}
        </div>
        {headerExtra && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{headerExtra}</div>
        )}
      </div>

      {errorBanner && <div>{errorBanner}</div>}

      {isVertical ? (
        <div className="grid flex-1 grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="h-fit bg-[var(--surface-card)]">
            {renderStepNav()}
          </Card>
          <Card className="bg-[var(--surface-card)]">
            <div className="mx-auto w-full max-w-[680px]">{children}</div>
          </Card>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-[var(--layout-gap)]">
          <Card className="bg-[var(--surface-card)]">
            {renderStepNav()}
          </Card>
          <Card className="flex-1 bg-[var(--surface-card)]">
            <div className="mx-auto w-full max-w-[760px]">{children}</div>
          </Card>
        </div>
      )}

      <div
        data-slot="archetype-footer"
        className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-[var(--antd-card-padding)] py-3"
      >
        <div className="flex flex-wrap items-center gap-2">{footerLeft}</div>
        <div className="flex flex-wrap items-center gap-2">{footerActions}</div>
      </div>
    </div>
  );
}
