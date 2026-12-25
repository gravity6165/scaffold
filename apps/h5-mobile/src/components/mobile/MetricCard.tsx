import React from 'react';
import { MobileCard } from './ui';

interface MetricCardProps {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
  onClick?: () => void;
}

export function MetricCard({ label, value, delta, positive = true, onClick }: MetricCardProps) {
  return (
    <MobileCard compact onClick={onClick} className="flex w-full flex-col text-left">
      <div className="text-[12px] text-[var(--m-text-secondary)]">
        {label}
      </div>
      <div className="mt-2 text-[22px] font-bold leading-none tracking-tight tabular-nums text-[var(--m-text-primary)]">
        {value}
      </div>
      {delta ? (
        <div
          className={`mt-2 text-[11px] font-semibold tabular-nums ${
            positive ? 'text-[var(--h5-success)]' : 'text-[var(--h5-danger)]'
          }`}
        >
          {delta}
        </div>
      ) : null}
    </MobileCard>
  );
}
