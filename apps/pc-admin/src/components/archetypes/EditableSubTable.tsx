'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import type { EditableSubTableProps } from './types';

export function EditableSubTable<Row extends { id: string }>({
  meta,
  columns,
  rows,
  minRows = 1,
  maxRows,
  addLabel = '新增一行',
  removeLabel = '删除',
  emptyText = '暂无明细行',
  onAddRow,
  onRemoveRow,
  summary,
  className = ''
}: EditableSubTableProps<Row>) {
  const canAdd = typeof maxRows === 'number' ? rows.length < maxRows : true;
  const disableRemove = rows.length <= minRows;

  return (
    <div
      data-archetype={meta.id}
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`space-y-3 ${className}`}
    >
      <div className="w-full overflow-x-auto rounded-[var(--control-radius)] border border-[var(--surface-border)] bg-[var(--surface-card)]">
        <table className="w-full min-w-[720px] border-collapse text-left text-[var(--control-font-size)]">
          <thead>
            <tr className="border-b border-[var(--surface-border)] bg-slate-50 text-[13px] font-medium text-slate-600">
              <th className="w-14 whitespace-nowrap px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-center">
                序号
              </th>
              {columns.map((col) => {
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';
                return (
                  <th
                    key={col.key}
                    style={col.width ? { width: col.width } : undefined}
                    className={`whitespace-nowrap px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] ${alignClass}`}
                  >
                    {col.title}
                  </th>
                );
              })}
              <th className="w-20 px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-center">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 2}
                  className="px-[var(--antd-table-cell-padding-x)] py-8 text-center text-slate-400"
                >
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={row.id}
                  data-slot="subtable-row"
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-center text-slate-500 tabular-nums">
                    {index + 1}
                  </td>
                  {columns.map((col) => {
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                    return (
                      <td
                        key={col.key}
                        className={`px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] align-middle ${alignClass}`}
                      >
                        {col.render(row, index)}
                      </td>
                    );
                  })}
                  <td className="px-[var(--antd-table-cell-padding-x)] py-[var(--antd-table-cell-padding-y)] text-center align-middle">
                    <Button
                      variant="ghost"
                      size="sm"
                      data-slot="subtable-remove-row"
                      disabled={disableRemove}
                      onClick={() => onRemoveRow(row.id, index)}
                      aria-label={removeLabel}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700 disabled:text-slate-300 disabled:hover:bg-transparent"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{removeLabel}</span>
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="default"
          data-slot="subtable-add-row"
          disabled={!canAdd}
          onClick={onAddRow}
          className="border-dashed border-slate-300 text-slate-700 hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
        >
          <Plus className="h-4 w-4" />
          <span>{addLabel}</span>
        </Button>

        {summary && (
          <div className="flex flex-wrap items-center gap-4 rounded-[var(--control-radius)] border border-[var(--surface-border)] bg-slate-50 px-4 py-2 text-[var(--control-font-size)]">
            {summary}
          </div>
        )}
      </div>
    </div>
  );
}
