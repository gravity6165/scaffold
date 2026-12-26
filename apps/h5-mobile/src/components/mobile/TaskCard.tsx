import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { RiskLevel } from '../../store/h5Store';
import { MobileCard, MobileTag, type MobileTagTone } from './ui';

interface TaskCardProps {
  title: string;
  subtitle: string;
  meta: string;
  statusLabel: string;
  severity?: RiskLevel;
  onClick?: () => void;
  children?: React.ReactNode;
}

const SEVERITY_TEXT: Record<RiskLevel, string> = {
  low: '低风险',
  medium: '中风险',
  high: '高关注'
};

const SEVERITY_TONE: Record<RiskLevel, MobileTagTone> = {
  low: 'brand',
  medium: 'warning',
  high: 'danger'
};

export function TaskCard({
  title,
  subtitle,
  meta,
  statusLabel,
  severity = 'low',
  onClick,
  children
}: TaskCardProps) {
  const metaToneClass =
    severity === 'high'
      ? 'text-h5-danger'
      : severity === 'medium'
        ? 'text-h5-warning'
        : 'text-brand';

  const headerContent = (
    <div className="flex w-full items-start justify-between gap-2">
      <div className="min-w-0 flex-1 text-left">
        <div className="flex items-center gap-1.5">
          <MobileTag tone={SEVERITY_TONE[severity]}>{SEVERITY_TEXT[severity]}</MobileTag>
          <span className="truncate text-base font-semibold tracking-tight text-m-primary">
            {title}
          </span>
        </div>
        <div className="mt-1 text-sm text-m-secondary">
          {subtitle}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <MobileTag tone="neutral">{statusLabel}</MobileTag>
        {onClick ? <ChevronRight className="h-4 w-4 text-m-tertiary" /> : null}
      </div>
    </div>
  );

  return (
    <MobileCard>
      {onClick ? (
        <Button
          type="button"
          variant="ghost"
          onClick={onClick}
          className="block h-auto w-full whitespace-normal border-0 bg-transparent p-0 text-left font-normal hover:bg-transparent active:opacity-80"
        >
          {headerContent}
        </Button>
      ) : (
        headerContent
      )}
      <div className={cn('mt-2.5 text-sm font-semibold tabular-nums', metaToneClass)}>
        {meta}
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </MobileCard>
  );
}
