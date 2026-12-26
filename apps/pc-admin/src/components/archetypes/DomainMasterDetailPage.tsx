'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Pencil, Printer } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { Button, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { AdvancedDetailShell } from './AdvancedDetailShell';
import { FormPageShell } from './FormPageShell';
import { FormField, FormGrid } from './FormField';
import { EditableSubTable } from './EditableSubTable';
import type {
  DetailMetaItem,
  DetailWorkflowStep,
  EditableSubTableColumn
} from './types';
import type { LineItemsSchema } from './DomainCrudPage';

export type MasterDetailPageMode = 'new' | 'edit' | 'detail';

export interface MasterDetailHeaderValues {
  title: string;
  category: string;
  owner: string;
  metric: string;
  status: string;
  remark: string;
}

export interface MasterDetailLineRecord {
  id: string;
  [key: string]: string | number;
}

export interface MasterDetailActivityItem {
  id: string;
  time: string;
  actor: string;
  action: string;
  detail: string;
}

export interface DomainMasterDetailPageProps {
  title: string;
  entity: string;
  backHref: string;
  backLabel?: string;
  mode?: MasterDetailPageMode;
  editHref?: string;
  code?: string;
  updatedAt?: string;
  headerColumns?: 2 | 3;
  labels: {
    title: string;
    category: string;
    owner: string;
    metric: string;
    status: string;
    remark: string;
  };
  statusOptions?: string[];
  initialValues?: Partial<MasterDetailHeaderValues>;
  initialLines?: MasterDetailLineRecord[];
  lineItemsSchema: LineItemsSchema;
  activityLog?: MasterDetailActivityItem[];
  headerActions?: React.ReactNode;
  footerLeft?: React.ReactNode;
  readOnly?: boolean;
  onSave?: (header: MasterDetailHeaderValues, lines: MasterDetailLineRecord[]) => void;
  onSaveDraft?: (header: MasterDetailHeaderValues, lines: MasterDetailLineRecord[]) => void;
  onCancel?: () => void;
}

function createEmptyLine(schema: LineItemsSchema, index: number): MasterDetailLineRecord {
  const row: MasterDetailLineRecord = { id: `line-${Date.now()}-${index}` };
  for (const col of schema.columns) {
    if (col.type === 'number') {
      row[col.key] = 0;
    } else if (col.type === 'select' && col.options && col.options.length > 0) {
      row[col.key] = col.options[0];
    } else {
      row[col.key] = '';
    }
  }
  return row;
}

function buildWorkflowSteps(status: string): DetailWorkflowStep[] {
  if (status === '已完成' || status === '已归档') {
    return [
      { key: 'create', title: '创建单据', status: 'finish' },
      { key: 'review', title: '审核确认', status: 'finish' },
      { key: 'active', title: '执行生效', status: 'finish' },
      { key: 'archive', title: '归档完成', status: 'finish' }
    ];
  }
  if (status === '已生效' || status === '启用' || status === '执行中') {
    return [
      { key: 'create', title: '创建单据', status: 'finish' },
      { key: 'review', title: '审核确认', status: 'finish' },
      { key: 'active', title: '执行生效', status: 'process' },
      { key: 'archive', title: '归档完成', status: 'wait' }
    ];
  }
  if (status === '审核中' || status === '待审核') {
    return [
      { key: 'create', title: '创建单据', status: 'finish' },
      { key: 'review', title: '审核确认', status: 'process' },
      { key: 'active', title: '执行生效', status: 'wait' },
      { key: 'archive', title: '归档完成', status: 'wait' }
    ];
  }
  return [
    { key: 'create', title: '创建单据', status: 'process' },
    { key: 'review', title: '审核确认', status: 'wait' },
    { key: 'active', title: '执行生效', status: 'wait' },
    { key: 'archive', title: '归档完成', status: 'wait' }
  ];
}

export function DomainMasterDetailPage({
  title,
  entity,
  backHref,
  backLabel = '返回',
  mode,
  editHref,
  code,
  updatedAt,
  headerColumns = 3,
  labels,
  statusOptions = ['草稿', '审核中', '已生效', '已完成'],
  initialValues,
  initialLines,
  lineItemsSchema,
  activityLog,
  headerActions,
  footerLeft,
  readOnly = false,
  onSave,
  onSaveDraft,
  onCancel
}: DomainMasterDetailPageProps) {
  const resolvedMode: MasterDetailPageMode =
    mode ?? (readOnly ? 'detail' : code ? 'edit' : 'new');
  const isNewMode = resolvedMode === 'new';
  const isEditMode = resolvedMode === 'edit';
  const isDetailMode = resolvedMode === 'detail';

  const initialHeaderState: MasterDetailHeaderValues = {
    title: initialValues?.title ?? '',
    category: initialValues?.category ?? '',
    owner: initialValues?.owner ?? '',
    metric: initialValues?.metric ?? '',
    status: initialValues?.status ?? statusOptions[0] ?? '草稿',
    remark: initialValues?.remark ?? ''
  };

  const [header, setHeader] = useState<MasterDetailHeaderValues>(initialHeaderState);
  const [lines, setLines] = useState<MasterDetailLineRecord[]>(() => {
    if (initialLines && initialLines.length > 0) {
      return initialLines;
    }
    const min = Math.max(1, lineItemsSchema.minRows ?? 1);
    return Array.from({ length: min }, (_, idx) => createEmptyLine(lineItemsSchema, idx));
  });
  const [isDirty, setIsDirty] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const updateHeader = (key: keyof MasterDetailHeaderValues, value: string) => {
    setHeader((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
    setErrorMsg('');
    setNoticeMsg('');
  };

  const updateLine = (rowId: string, key: string, value: string | number) => {
    setLines((prev) =>
      prev.map((item) => (item.id === rowId ? { ...item, [key]: value } : item))
    );
    setIsDirty(true);
    setErrorMsg('');
    setNoticeMsg('');
  };

  const summaryTotal = useMemo(() => {
    if (!lineItemsSchema.summaryKey) {
      return null;
    }
    return lines.reduce(
      (sum, item) => sum + (Number(item[lineItemsSchema.summaryKey!]) || 0),
      0
    );
  }, [lines, lineItemsSchema.summaryKey]);

  const subTableColumns: EditableSubTableColumn<MasterDetailLineRecord>[] = useMemo(
    () =>
      lineItemsSchema.columns.map((col) => ({
        key: col.key,
        title: col.label,
        render: (row) => {
          if (col.type === 'select') {
            return (
              <Select
                value={String(row[col.key] ?? '')}
                onChange={(e) => updateLine(row.id, col.key, e.target.value)}
              >
                {(col.options ?? []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            );
          }
          if (col.type === 'number') {
            return (
              <Input
                type="number"
                value={row[col.key] ?? 0}
                onChange={(e) => updateLine(row.id, col.key, Number(e.target.value) || 0)}
              />
            );
          }
          return (
            <Input
              value={String(row[col.key] ?? '')}
              placeholder={`请输入${col.label}`}
              onChange={(e) => updateLine(row.id, col.key, e.target.value)}
            />
          );
        }
      })),
    [lineItemsSchema.columns]
  );

  const readonlyColumns: ColumnDef<MasterDetailLineRecord>[] = useMemo(
    () =>
      lineItemsSchema.columns.map((col) => ({
        key: col.key,
        title: col.label,
        render: (row) => (
          <span className={col.type === 'number' ? 'tabular-nums text-slate-900' : 'text-slate-800'}>
            {String(row[col.key] ?? '') || '未填写'}
          </span>
        )
      })),
    [lineItemsSchema.columns]
  );

  const resolvedActivity: MasterDetailActivityItem[] = useMemo(() => {
    if (activityLog && activityLog.length > 0) {
      return activityLog;
    }
    return [
      {
        id: 'act-1',
        time: updatedAt || '2026-06-20 10:30',
        actor: header.owner || '系统管理员',
        action: '更新单据',
        detail: `当前状态为 ${header.status}`
      },
      {
        id: 'act-2',
        time: '2026-06-18 09:15',
        actor: header.owner || '系统管理员',
        action: '创建单据',
        detail: `录入初始明细 ${lines.length} 行`
      }
    ];
  }, [activityLog, updatedAt, header.owner, header.status, lines.length]);

  const handleSave = () => {
    if (!header.title.trim()) {
      setErrorMsg(`请填写${labels.title}`);
      return;
    }
    if (lines.length === 0) {
      setErrorMsg('请至少保留一行明细记录');
      return;
    }
    setErrorMsg('');
    if (onSave) {
      onSave(header, lines);
    }
    setIsDirty(false);
    setNoticeMsg(isEditMode ? '修改已保存' : '单据已提交新建');
  };

  const handleSaveDraft = () => {
    setErrorMsg('');
    if (onSaveDraft) {
      onSaveDraft(header, lines);
    }
    setIsDirty(false);
    setNoticeMsg('草稿已保存');
  };

  if (isDetailMode) {
    const headerMeta: DetailMetaItem[] = [
      { label: labels.category, value: header.category || '未填写' },
      { label: labels.owner, value: header.owner || '待指派' },
      { label: labels.metric, value: header.metric || '待核算' },
      { label: labels.status, value: header.status || '草稿' },
      { label: '最近更新', value: updatedAt || '2026-06-20' },
      { label: labels.remark, value: header.remark || '暂无备注' }
    ];

    return (
      <div data-slot="master-detail-readonly">
        <AdvancedDetailShell
          meta={{ id: 'advanced-detail', entity, surface: 'page' }}
          title={header.title || title}
          code={code}
          backHref={backHref}
          backLabel={backLabel}
          statusBadge={<StatusBadge status={header.status} />}
          headerActions={
            <>
              {headerActions}
              {!readOnly && editHref && (
                <Link
                  href={editHref}
                  className="inline-flex h-[var(--control-height)] items-center justify-center gap-1.5 rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-3.5 text-[var(--control-font-size)] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)] whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  编辑
                </Link>
              )}
              <Button onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                打印
              </Button>
            </>
          }
          headerMeta={headerMeta}
          statusSteps={buildWorkflowSteps(header.status)}
          defaultTabKey="items"
          tabs={[
            {
              key: 'items',
              label: '明细清单',
              badge: lines.length,
              content: (
                <div className="space-y-3">
                  <DataTable columns={readonlyColumns} data={lines} />
                  <div className="flex flex-wrap items-center justify-end gap-6 rounded-[var(--control-radius)] bg-slate-50 px-4 py-2.5 text-[13px]">
                    <span className="text-slate-600">
                      明细行数{' '}
                      <strong className="font-semibold text-slate-900 tabular-nums">
                        {lines.length}
                      </strong>
                    </span>
                    {summaryTotal !== null && (
                      <span className="text-slate-600">
                        {lineItemsSchema.summaryLabel || '合计'}{' '}
                        <strong className="font-semibold text-[var(--brand-primary)] tabular-nums">
                          {summaryTotal}
                        </strong>
                      </span>
                    )}
                  </div>
                </div>
              )
            },
            {
              key: 'history',
              label: '流转记录',
              badge: resolvedActivity.length,
              content: (
                <div className="divide-y divide-slate-100 rounded-[var(--control-radius)] border border-slate-200 bg-white">
                  {resolvedActivity.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-[13px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-slate-900">{item.action}</span>
                          <span className="text-slate-500">{item.actor}</span>
                        </div>
                        <div className="text-slate-600">{item.detail}</div>
                      </div>
                      <span className="shrink-0 text-[12px] text-slate-400 tabular-nums">
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              )
            }
          ]}
        />
      </div>
    );
  }

  const hasBanner = isEditMode || Boolean(errorMsg) || Boolean(noticeMsg);

  return (
    <FormPageShell
      meta={{ id: 'form-master-detail', entity, surface: 'page' }}
      title={title}
      backHref={backHref}
      backLabel={backLabel}
      statusBadge={
        isEditMode ? (
          <div className="flex items-center gap-2">
            <StatusBadge status={header.status} />
            {isDirty && (
              <span className="inline-flex items-center rounded-[var(--control-radius)] border border-amber-200 bg-amber-50 px-2 py-0.5 text-[12px] font-medium text-amber-700 whitespace-nowrap">
                有未保存修改
              </span>
            )}
          </div>
        ) : undefined
      }
      headerActions={headerActions}
      errorBanner={
        hasBanner ? (
          <div className="space-y-3">
            {isEditMode && (
              <div
                data-slot="edit-identity-bar"
                className="flex flex-wrap items-center gap-x-8 gap-y-2 rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 px-4 py-3 text-[13px]"
              >
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">单据编号</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {code || '待分配编号'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">当前状态</span>
                  <StatusBadge status={header.status} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">最近更新</span>
                  <span className="tabular-nums text-slate-700">{updatedAt || '2026-06-20'}</span>
                </div>
              </div>
            )}
            {errorMsg && (
              <div className="rounded-[var(--control-radius)] border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
                {errorMsg}
              </div>
            )}
            {!errorMsg && noticeMsg && (
              <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-700">
                {noticeMsg}
              </div>
            )}
          </div>
        ) : undefined
      }
      sections={[
        {
          id: 'header',
          title: '主表信息',
          content: (
            <FormGrid columns={headerColumns}>
              <FormField label={labels.title} required>
                <Input
                  value={header.title}
                  placeholder={`请输入${labels.title}`}
                  onChange={(e) => updateHeader('title', e.target.value)}
                />
              </FormField>
              <FormField label={labels.category}>
                <Input
                  value={header.category}
                  placeholder={`请输入${labels.category}`}
                  onChange={(e) => updateHeader('category', e.target.value)}
                />
              </FormField>
              <FormField label={labels.owner}>
                <Input
                  value={header.owner}
                  placeholder={`请输入${labels.owner}`}
                  onChange={(e) => updateHeader('owner', e.target.value)}
                />
              </FormField>
              <FormField label={labels.metric}>
                <Input
                  value={header.metric}
                  placeholder={`请输入${labels.metric}`}
                  onChange={(e) => updateHeader('metric', e.target.value)}
                />
              </FormField>
              <FormField label={labels.status}>
                <Select
                  value={header.status}
                  onChange={(e) => updateHeader('status', e.target.value)}
                >
                  {statusOptions.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label={labels.remark}>
                <Input
                  value={header.remark}
                  placeholder={`请输入${labels.remark}`}
                  onChange={(e) => updateHeader('remark', e.target.value)}
                />
              </FormField>
            </FormGrid>
          )
        },
        {
          id: 'lines',
          title: lineItemsSchema.title,
          content: (
            <EditableSubTable
              meta={{
                id: 'editable-subtable',
                entity: lineItemsSchema.collectionKey,
                surface: 'page'
              }}
              columns={subTableColumns}
              rows={lines}
              minRows={lineItemsSchema.minRows ?? 1}
              onAddRow={() => {
                setLines((prev) => [...prev, createEmptyLine(lineItemsSchema, prev.length)]);
                setIsDirty(true);
                setNoticeMsg('');
              }}
              onRemoveRow={(id) => {
                setLines((prev) => prev.filter((item) => item.id !== id));
                setIsDirty(true);
                setNoticeMsg('');
              }}
              summary={
                <div className="flex flex-wrap items-center gap-4 text-[14px] leading-[22px]">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[var(--text-secondary)]">明细行数</span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">{lines.length}</span>
                  </div>
                  {summaryTotal !== null && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[var(--text-secondary)]">
                        {lineItemsSchema.summaryLabel || '合计'}
                      </span>
                      <span className="font-semibold text-[var(--brand-primary)] tabular-nums">
                        {summaryTotal}
                      </span>
                    </div>
                  )}
                </div>
              }
            />
          )
        }
      ]}
      footerLeft={
        footerLeft ?? (
          <div className="flex flex-wrap items-center gap-6 text-[14px] leading-[22px]">
            <div className="flex items-center gap-1.5">
              <span className="text-[var(--text-secondary)]">明细行数</span>
              <span className="font-semibold text-[var(--text-primary)] tabular-nums">{lines.length}</span>
            </div>
            {summaryTotal !== null && (
              <div className="flex items-center gap-1.5">
                <span className="text-[var(--text-secondary)]">
                  {lineItemsSchema.summaryLabel || '合计'}
                </span>
                <span className="font-semibold text-[var(--brand-primary)] tabular-nums">
                  {summaryTotal}
                </span>
              </div>
            )}
          </div>
        )
      }
      footerActions={
        <>
          {onCancel ? (
            <Button onClick={onCancel}>取消</Button>
          ) : (
            <Link
              href={backHref}
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3.5 text-[var(--control-font-size)] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] whitespace-nowrap"
            >
              取消
            </Link>
          )}
          {isNewMode && (
            <>
              <Button onClick={handleSaveDraft}>保存草稿</Button>
              <Button variant="primary" onClick={handleSave}>
                提交新建
              </Button>
            </>
          )}
          {isEditMode && (
            <Button variant="primary" onClick={handleSave}>
              保存修改
            </Button>
          )}
        </>
      }
    />
  );
}
