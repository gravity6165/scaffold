'use client';

import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { SegmentedFilter, type SegmentedFilterOption } from '@/components/ui/SegmentedFilter';
import { Button, Input, Select } from '@/components/ui/primitives';
import type { DateQuickRange, DerivedListFilters } from './listFilterHelpers';

export interface BlueprintListFilterToolbarProps {
  entityLabel: string;
  keyword: string;
  onKeywordChange: (next: string) => void;
  segmentedOptions: SegmentedFilterOption[];
  statusFilter: string;
  onStatusFilterChange: (next: string) => void;
  derivedListFilters: DerivedListFilters;
  enumFilters: Record<string, string>;
  onEnumFilterChange: (key: string, value: string) => void;
  dateQuickRange: DateQuickRange;
  onDateQuickRangeChange: (next: DateQuickRange) => void;
  dateFrom: string;
  onDateFromChange: (next: string) => void;
  dateTo: string;
  onDateToChange: (next: string) => void;
  showMoreFilters: boolean;
  onToggleMoreFilters: () => void;
  extraActiveFilterCount: number;
  hasAnyActiveFilter: boolean;
  onResetFilters: () => void;
}

export function BlueprintListFilterToolbar({
  entityLabel,
  keyword,
  onKeywordChange,
  segmentedOptions,
  statusFilter,
  onStatusFilterChange,
  derivedListFilters,
  enumFilters,
  onEnumFilterChange,
  dateQuickRange,
  onDateQuickRangeChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  showMoreFilters,
  onToggleMoreFilters,
  extraActiveFilterCount,
  hasAnyActiveFilter,
  onResetFilters
}: BlueprintListFilterToolbarProps) {
  const hasMoreFiltersPanel =
    derivedListFilters.extraEnums.length > 0 || Boolean(derivedListFilters.primaryDate);

  return (
    <div className="flex w-full flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-52">
          <Input
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder={`搜索${entityLabel}`}
          />
        </div>
        <SegmentedFilter
          options={segmentedOptions}
          value={statusFilter}
          onChange={onStatusFilterChange}
          ariaLabel="状态筛选"
        />
        {derivedListFilters.primaryEnum && (
          <div className="w-36" data-testid="list-primary-enum-filter">
            <Select
              aria-label={derivedListFilters.primaryEnum.label}
              value={enumFilters[derivedListFilters.primaryEnum.key] ?? '__all__'}
              onChange={(e) => onEnumFilterChange(derivedListFilters.primaryEnum!.key, e.target.value)}
            >
              <option value="__all__">全部{derivedListFilters.primaryEnum.label}</option>
              {derivedListFilters.primaryEnum.options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          </div>
        )}
        {derivedListFilters.primaryDate && (
          <div className="w-32" data-testid="list-primary-date-filter">
            <Select
              aria-label={derivedListFilters.primaryDate.label}
              value={dateQuickRange}
              onChange={(e) => onDateQuickRangeChange(e.target.value as DateQuickRange)}
            >
              <option value="__all__">全部时间</option>
              <option value="7d">近7天</option>
              <option value="30d">近30天</option>
              <option value="month">本月</option>
            </Select>
          </div>
        )}
        {hasMoreFiltersPanel && (
          <Button
            variant="default"
            size="sm"
            data-testid="list-more-filters-toggle"
            onClick={onToggleMoreFilters}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>
              更多筛选{extraActiveFilterCount > 0 ? `(${extraActiveFilterCount})` : ''}
            </span>
          </Button>
        )}
        {hasAnyActiveFilter && (
          <Button
            variant="link"
            size="sm"
            data-testid="list-reset-filters"
            onClick={onResetFilters}
          >
            重置筛选
          </Button>
        )}
      </div>
      {showMoreFilters && hasMoreFiltersPanel && (
        <div
          data-testid="list-more-filters-panel"
          className="flex flex-wrap items-end gap-3 rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-subtle)] p-3"
        >
          {derivedListFilters.extraEnums.map((extra) => (
            <div key={extra.key} className="flex flex-col gap-1">
              <span className="text-[12px] text-[var(--text-secondary)]">{extra.label}</span>
              <div className="w-36">
                <Select
                  aria-label={extra.label}
                  value={enumFilters[extra.key] ?? '__all__'}
                  onChange={(e) => onEnumFilterChange(extra.key, e.target.value)}
                >
                  <option value="__all__">全部{extra.label}</option>
                  {extra.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          ))}
          {derivedListFilters.primaryDate && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-[12px] text-[var(--text-secondary)]">
                  {derivedListFilters.primaryDate.label}起
                </span>
                <div className="w-36">
                  <Input
                    type="date"
                    aria-label={`${derivedListFilters.primaryDate.label}起`}
                    value={dateFrom}
                    onChange={(e) => onDateFromChange(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[12px] text-[var(--text-secondary)]">
                  {derivedListFilters.primaryDate.label}至
                </span>
                <div className="w-36">
                  <Input
                    type="date"
                    aria-label={`${derivedListFilters.primaryDate.label}至`}
                    value={dateTo}
                    onChange={(e) => onDateToChange(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
