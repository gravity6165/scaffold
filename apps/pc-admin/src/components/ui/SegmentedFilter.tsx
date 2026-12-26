'use client';

export interface SegmentedFilterOption<T extends string = string> {
  value: T;
  label: string;
  dotClassName?: string;
  count?: number;
}

export interface SegmentedFilterProps<T extends string = string> {
  options: Array<SegmentedFilterOption<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedFilter<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = ''
}: SegmentedFilterProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      data-ui="segmented-filter"
      className={`inline-flex h-[var(--control-height)] items-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-subtle)] p-0.5 ${className}`}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-[calc(var(--control-radius)-2px)] px-2.5 text-[12px] font-medium whitespace-nowrap transition-all ${
              active
                ? 'bg-[var(--surface-card)] text-[var(--brand-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {option.dotClassName ? (
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${option.dotClassName}`} />
            ) : null}
            <span>{option.label}</span>
            {typeof option.count === 'number' ? (
              <span className="tabular-nums opacity-75">{option.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
