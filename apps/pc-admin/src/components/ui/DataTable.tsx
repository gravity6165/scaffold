'use client';

import React, { useMemo, useState } from 'react';
import {
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef as TanStackColumnDef,
  type ColumnFiltersState,
  type FilterFn,
  type PaginationState,
  type SortingState
} from '@tanstack/react-table';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Inbox,
  ListFilter,
  RefreshCw,
  X
} from 'lucide-react';
import { Button } from './button';
import { Checkbox } from './checkbox';
import { Input } from './input';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from './command';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from './select';
import { Skeleton } from './skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from './table';
import { PageHeader } from './primitives';

export type FilterOption = string | { label: string; value: string };

export interface ColumnDef<T> {
  key: string;
  title: string;
  render: (row: T) => React.ReactNode;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  exportValue?: (row: T) => string | number;
  filterOptions?: FilterOption[];
  filterValue?: (row: T) => string;
}

export interface KpiMetric {
  label: string;
  value: string | number;
}

export const TableFilterSlotContext = React.createContext<React.ReactNode>(null);

export function TableFilterSlotProvider({
  filters,
  children
}: {
  filters: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <TableFilterSlotContext.Provider value={filters}>
      {children}
    </TableFilterSlotContext.Provider>
  );
}

export function KpiRow({
  items,
  className = '',
  variant = 'cards'
}: {
  items: KpiMetric[];
  className?: string;
  variant?: 'cards' | 'strip';
}) {
  if (variant === 'strip') {
    return (
      <div
        data-kpi-variant="strip"
        className={`${className} grid grid-cols-2 divide-y divide-[var(--border-split)] rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card sm:divide-y-0 sm:divide-x lg:grid-cols-4`}
      >
        {items.map((item) => (
          <div key={item.label} className="px-5 py-3">
            <div className="text-[12px] leading-[18px] text-[var(--text-secondary)]">{item.label}</div>
            <div className="mt-0.5 text-[20px] leading-[26px] font-semibold text-[var(--text-primary)] tabular-nums">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div
      data-kpi-variant="cards"
      className={`${className} grid grid-cols-2 gap-[var(--layout-gap)] lg:grid-cols-4`}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-6 shadow-antd-card"
        >
          <div className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{item.label}</div>
          <div className="mt-1.5 text-[24px] leading-[32px] font-semibold text-[var(--text-primary)] tabular-nums">
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

function buildPageItems(currentPage: number, totalPages: number): (number | 'ellipsis-left' | 'ellipsis-right')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, 'ellipsis-right', totalPages];
  }
  if (currentPage >= totalPages - 3) {
    return [1, 'ellipsis-left', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis-left', currentPage - 1, currentPage, currentPage + 1, 'ellipsis-right', totalPages];
}

function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = String(raw ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

function normalizeFilterOption(opt: FilterOption): { label: string; value: string } {
  if (typeof opt === 'string') {
    return { label: opt, value: opt };
  }
  return opt;
}

const multiSelectFilterFn: FilterFn<unknown> = (row, columnId, filterValue) => {
  if (!Array.isArray(filterValue) || filterValue.length === 0) {
    return true;
  }
  const value = row.getValue(columnId);
  return filterValue.includes(String(value ?? ''));
};

export function DataTable<T extends { id: string }>({
  columns,
  data,
  rowKey,
  rowActions,
  emptyText = '暂无匹配记录',
  filterToolbar,
  toolbarExtra,
  onRefresh,
  exportFilename,
  selectable = false,
  selectedRowKeys,
  onSelectionChange,
  batchActions,
  paginated,
  pageSizeOptions = [10, 20, 50],
  defaultPageSize = 10,
  loading = false
}: {
  columns: ColumnDef<T>[];
  data: T[];
  rowKey?: (row: T) => string;
  rowActions?: (row: T) => React.ReactNode;
  emptyText?: string;
  filterToolbar?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  onRefresh?: () => void;
  exportFilename?: string;
  selectable?: boolean;
  selectedRowKeys?: string[];
  onSelectionChange?: (keys: string[]) => void;
  batchActions?: React.ReactNode;
  paginated?: boolean;
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  loading?: boolean;
}) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [internalSelected, setInternalSelected] = useState<string[]>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize
  });
  const [jumpInput, setJumpInput] = useState('');
  const inheritedFilters = React.useContext(TableFilterSlotContext);
  const leftFilters = filterToolbar ?? inheritedFilters;

  const getKey = (row: T) => (rowKey ? rowKey(row) : row.id);
  const activeSelectedKeys = selectedRowKeys ?? internalSelected;

  const setSelectedKeys = (next: string[]) => {
    if (onSelectionChange) {
      onSelectionChange(next);
    } else {
      setInternalSelected(next);
    }
  };

  const facetedColumns = useMemo(
    () => columns.filter((col) => Array.isArray(col.filterOptions) && col.filterOptions.length > 0),
    [columns]
  );

  const tanstackColumns = useMemo<TanStackColumnDef<T>[]>(
    () =>
      columns.map((col) => ({
        id: col.key,
        header: () => col.title,
        accessorFn: (row) => {
          if (col.filterValue) {
            return col.filterValue(row);
          }
          if (col.sortValue) {
            return col.sortValue(row);
          }
          const raw = (row as Record<string, unknown>)[col.key];
          if (typeof raw === 'number' || typeof raw === 'string') {
            return raw;
          }
          return String(raw ?? '');
        },
        enableSorting: Boolean(col.sortable),
        filterFn: multiSelectFilterFn as FilterFn<T>,
        sortingFn: (rowA, rowB) => {
          const readSortValue = (row: T): string | number => {
            if (col.sortValue) {
              return col.sortValue(row);
            }
            const raw = (row as Record<string, unknown>)[col.key];
            if (typeof raw === 'number' || typeof raw === 'string') {
              return raw;
            }
            return String(raw ?? '');
          };
          const va = readSortValue(rowA.original);
          const vb = readSortValue(rowB.original);
          if (typeof va === 'number' && typeof vb === 'number') {
            return va - vb;
          }
          return String(va).localeCompare(String(vb), 'zh-CN', { numeric: true });
        },
        cell: (info) => col.render(info.row.original)
      })),
    [columns]
  );

  const shouldPaginate = paginated ?? data.length > 10;

  const table = useReactTable({
    data,
    columns: tanstackColumns,
    state: {
      sorting,
      columnFilters,
      pagination
    },
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: !shouldPaginate
  });

  const sortedRows = table.getSortedRowModel().rows;
  const visibleRows = shouldPaginate ? table.getPaginationRowModel().rows : sortedRows;
  const totalPages = Math.max(1, shouldPaginate ? table.getPageCount() : 1);
  const safePageIndex = Math.min(pagination.pageIndex, totalPages - 1);

  const pagedKeys = visibleRows.map((r) => getKey(r.original));
  const selectedOnPageCount = pagedKeys.filter((key) => activeSelectedKeys.includes(key)).length;
  const allPageSelected = pagedKeys.length > 0 && selectedOnPageCount === pagedKeys.length;
  const somePageSelected = selectedOnPageCount > 0 && !allPageSelected;

  const toggleAllOnPage = () => {
    if (allPageSelected) {
      setSelectedKeys(activeSelectedKeys.filter((k) => !pagedKeys.includes(k)));
    } else {
      const merged = new Set([...activeSelectedKeys, ...pagedKeys]);
      setSelectedKeys(Array.from(merged));
    }
  };

  const toggleRow = (key: string) => {
    if (activeSelectedKeys.includes(key)) {
      setSelectedKeys(activeSelectedKeys.filter((k) => k !== key));
    } else {
      setSelectedKeys([...activeSelectedKeys, key]);
    }
  };

  const handleSortClick = (columnId: string) => {
    const column = table.getColumn(columnId);
    if (!column || !column.getCanSort()) {
      return;
    }
    const current = column.getIsSorted();
    if (!current) {
      setSorting([{ id: columnId, desc: false }]);
    } else if (current === 'asc') {
      setSorting([{ id: columnId, desc: true }]);
    } else {
      setSorting([]);
    }
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  const getFacetedValues = (columnId: string): string[] => {
    const found = columnFilters.find((item) => item.id === columnId);
    return Array.isArray(found?.value) ? (found.value as string[]) : [];
  };

  const toggleFacetedOption = (columnId: string, optionValue: string) => {
    const current = getFacetedValues(columnId);
    const next = current.includes(optionValue)
      ? current.filter((v) => v !== optionValue)
      : [...current, optionValue];
    const column = table.getColumn(columnId);
    if (column) {
      column.setFilterValue(next.length > 0 ? next : undefined);
    }
  };

  const hasActiveFacetedFilters = columnFilters.some(
    (item) => Array.isArray(item.value) && item.value.length > 0
  );

  const handleExportCsv = () => {
    const header = columns.map((col) => escapeCsvCell(col.title)).join(',');
    const lines = sortedRows.map((tableRow) => {
      const row = tableRow.original;
      return columns
        .map((col) => {
          if (col.exportValue) {
            return escapeCsvCell(col.exportValue(row));
          }
          const raw = (row as Record<string, unknown>)[col.key];
          if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
            return escapeCsvCell(String(raw));
          }
          return escapeCsvCell('');
        })
        .join(',');
    });
    const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const baseName = exportFilename || '数据导出';
    link.download = baseName.endsWith('.csv') ? baseName : `${baseName}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasToolbarContent = Boolean(
    leftFilters ||
      toolbarExtra ||
      facetedColumns.length > 0 ||
      onRefresh ||
      exportFilename ||
      (selectable && activeSelectedKeys.length > 0)
  );

  const totalColSpan = columns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0);

  return (
    <div className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)]">
      {hasToolbarContent && (
        <div
          data-slot="table-toolbar"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-split)] px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            {leftFilters}
            {facetedColumns.map((col) => {
              const options = (col.filterOptions ?? []).map(normalizeFilterOption);
              const selected = getFacetedValues(col.key);
              return (
                <Popover key={col.key}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="default"
                      data-slot="faceted-filter"
                      data-column-key={col.key}
                      className={
                        selected.length > 0
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                          : ''
                      }
                    >
                      <ListFilter className="h-3.5 w-3.5" />
                      <span>{col.title}</span>
                      {selected.length > 0 && (
                        <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-[4px] bg-[var(--brand-primary)] px-1 text-[12px] leading-[20px] font-normal text-white tabular-nums">
                          {selected.length}
                        </span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[210px] p-0">
                    <Command>
                      <CommandInput placeholder={`筛选${col.title}`} />
                      <CommandList>
                        <CommandEmpty>无匹配选项</CommandEmpty>
                        <CommandGroup>
                          {options.map((opt) => {
                            const isChecked = selected.includes(opt.value);
                            return (
                              <CommandItem
                                key={opt.value}
                                onSelect={() => toggleFacetedOption(col.key, opt.value)}
                              >
                                <Checkbox
                                  checked={isChecked}
                                  aria-label={opt.label}
                                  className="pointer-events-none"
                                />
                                <span className="truncate">{opt.label}</span>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                        {selected.length > 0 && (
                          <>
                            <CommandSeparator />
                            <CommandGroup>
                              <CommandItem
                                onSelect={() => table.getColumn(col.key)?.setFilterValue(undefined)}
                                className="justify-center text-center text-[var(--text-secondary)]"
                              >
                                清空此项
                              </CommandItem>
                            </CommandGroup>
                          </>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              );
            })}
            {hasActiveFacetedFilters && (
              <Button
                variant="ghost"
                data-slot="faceted-filter-reset"
                onClick={() => setColumnFilters([])}
              >
                重置筛选
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
            {selectable && activeSelectedKeys.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-[6px] bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-[14px] leading-[22px] text-[var(--brand-primary)]">
                <span className="tabular-nums">已选 {activeSelectedKeys.length} 项</span>
                {batchActions}
              </div>
            )}
          </div>
          {(toolbarExtra || onRefresh || exportFilename) && (
            <div className="flex items-center gap-2">
              {toolbarExtra}
              {onRefresh && (
                <Button onClick={onRefresh}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  刷新
                </Button>
              )}
              {exportFilename && (
                <Button onClick={handleExportCsv}>
                  <Download className="h-3.5 w-3.5" />
                  导出
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      <Table className="scrollbar-thin">
        <TableHeader className="sticky top-0 z-10 bg-[var(--surface-subtle)]">
          <TableRow className="hover:bg-[var(--surface-subtle)]">
            {selectable && (
              <TableHead className="w-10">
                <Checkbox
                  aria-label="全选当前页"
                  checked={allPageSelected ? true : somePageSelected ? 'indeterminate' : false}
                  onCheckedChange={toggleAllOnPage}
                />
              </TableHead>
            )}
            {columns.map((col) => {
              const column = table.getColumn(col.key);
              const sortState = column?.getIsSorted();
              return (
                <TableHead key={col.key}>
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSortClick(col.key)}
                      className="inline-flex items-center gap-1 text-[14px] leading-[22px] font-semibold text-[var(--text-primary)] hover:text-[var(--brand-primary)]"
                    >
                      <span>{col.title}</span>
                      {sortState === 'asc' ? (
                        <ArrowUp className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                      ) : sortState === 'desc' ? (
                        <ArrowDown className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      )}
                    </button>
                  ) : (
                    col.title
                  )}
                </TableHead>
              );
            })}
            {rowActions && (
              <TableHead className="sticky right-0 w-px bg-[var(--surface-subtle)] text-left">
                操作
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            Array.from({ length: 5 }).map((_, idx) => (
              <TableRow key={idx}>
                <TableCell colSpan={totalColSpan}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              </TableRow>
            ))
          ) : visibleRows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={totalColSpan} className="px-4 py-12 text-center">
                <div className="inline-flex flex-col items-center gap-2 text-[var(--text-secondary)]">
                  <Inbox className="h-8 w-8 stroke-[1.5]" />
                  <span className="text-[14px] leading-[22px]">{emptyText}</span>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            visibleRows.map((tableRow) => {
              const row = tableRow.original;
              const key = getKey(row);
              const checked = activeSelectedKeys.includes(key);
              return (
                <TableRow
                  key={key}
                  data-state={checked ? 'selected' : undefined}
                >
                  {selectable && (
                    <TableCell className="w-10">
                      <Checkbox
                        aria-label={`选择 ${key}`}
                        checked={checked}
                        onCheckedChange={() => toggleRow(key)}
                      />
                    </TableCell>
                  )}
                  {columns.map((col) => (
                    <TableCell key={col.key} className="whitespace-nowrap">
                      {col.render(row)}
                    </TableCell>
                  ))}
                  {rowActions && (
                    <TableCell className="sticky right-0 w-px whitespace-nowrap bg-[var(--surface-card)] text-left transition-colors group-hover:bg-[var(--surface-subtle)] group-data-[state=selected]:bg-[var(--brand-primary-soft)]">
                      <div className="inline-flex items-center justify-start gap-4">
                        {rowActions(row)}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {shouldPaginate && sortedRows.length > 0 && (
        <div
          data-slot="table-pagination"
          className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-split)] px-4 py-3 text-[14px] leading-[22px] text-[var(--text-secondary)]"
        >
          <span className="tabular-nums">共 {sortedRows.length} 条</span>
          <button
            type="button"
            aria-label="上一页"
            disabled={safePageIndex <= 0}
            onClick={() => table.previousPage()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--border-color)] disabled:hover:text-[var(--text-primary)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1">
            {buildPageItems(safePageIndex + 1, totalPages).map((item) => {
              if (item === 'ellipsis-left' || item === 'ellipsis-right') {
                return (
                  <span
                    key={item}
                    className="inline-flex h-8 min-w-[24px] items-center justify-center px-1 text-[12px] text-[var(--text-secondary)]"
                  >
                    ...
                  </span>
                );
              }
              const isActive = item === safePageIndex + 1;
              return (
                <button
                  key={item}
                  type="button"
                  data-slot="pagination-item"
                  data-active={isActive ? 'true' : 'false'}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => setPagination((prev) => ({ ...prev, pageIndex: item - 1 }))}
                  className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-[var(--control-radius)] border px-2 text-[14px] leading-[22px] tabular-nums transition-colors ${
                    isActive
                      ? 'border-[var(--brand-primary)] bg-[var(--surface-card)] font-semibold text-[var(--brand-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            aria-label="下一页"
            disabled={safePageIndex >= totalPages - 1}
            onClick={() => table.nextPage()}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[var(--border-color)] disabled:hover:text-[var(--text-primary)]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <Select
            value={String(pagination.pageSize)}
            onValueChange={(val) => {
              setPagination({ pageIndex: 0, pageSize: Number(val) });
            }}
          >
            <SelectTrigger aria-label="每页条数" className="h-8 w-[104px] text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {size} 条每页
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 text-[14px] leading-[22px] text-[var(--text-secondary)]">
              <span>跳至</span>
              <Input
                type="text"
                inputMode="numeric"
                aria-label="跳转页码"
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value.replace(/[^\d]/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const target = Number(jumpInput);
                    if (Number.isFinite(target) && target >= 1) {
                      const clamped = Math.min(totalPages, Math.max(1, target));
                      setPagination((prev) => ({ ...prev, pageIndex: clamped - 1 }));
                    }
                    setJumpInput('');
                  }
                }}
                onBlur={() => {
                  const target = Number(jumpInput);
                  if (Number.isFinite(target) && target >= 1) {
                    const clamped = Math.min(totalPages, Math.max(1, target));
                    setPagination((prev) => ({ ...prev, pageIndex: clamped - 1 }));
                  }
                  setJumpInput('');
                }}
                className="h-8 w-[52px] px-1 text-center tabular-nums"
              />
              <span>页</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CrudWorkspace({
  title,
  actions,
  kpis,
  filters,
  children
}: {
  title: string;
  actions?: React.ReactNode;
  kpis?: KpiMetric[];
  filters?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title={title} actions={actions} />
      {kpis && kpis.length > 0 && <KpiRow items={kpis} variant="strip" />}
      <TableFilterSlotProvider filters={filters}>
        {children}
      </TableFilterSlotProvider>
    </div>
  );
}
