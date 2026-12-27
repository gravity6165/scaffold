'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, Plus } from 'lucide-react';
import { CrudWorkspace, DataTable, type ColumnDef, type KpiMetric } from '@/components/ui/DataTable';
import { Button, Drawer, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes/FormField';

export interface DomainCrudRow {
  id: string;
  code: string;
  title: string;
  category: string;
  owner: string;
  metric: string;
  status: string;
  updatedAt: string;
  remark: string;
  [key: string]: unknown;
}

export interface LineItemColumnDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select';
  options?: string[];
}

export interface LineItemsSchema {
  collectionKey: string;
  title: string;
  minRows?: number;
  columns: LineItemColumnDef[];
  summaryKey?: string;
  summaryLabel?: string;
}

export interface DomainCrudColumn {
  title: string;
  category: string;
  owner: string;
  metric: string;
  status: string;
  updatedAt: string;
  remark: string;
}

export interface DomainGuardRule {
  prerequisiteMet?: boolean;
  blockedStatuses?: string[];
  allowedTransitions?: Record<string, string[]>;
  message: string;
}

export interface KpiMetricSpec {
  label: string;
  mode: 'count' | 'statusMatch' | 'statusExclude' | 'sum' | 'distinct';
  field?: string;
  matchValues?: string[];
  unit?: string;
  prefix?: string;
}

export interface DomainCrudPageProps {
  title: string;
  entityLabel?: string;
  columns: DomainCrudColumn;
  rows: DomainCrudRow[];
  readOnly?: boolean;
  guardRule?: DomainGuardRule;
  statusOptions?: string[];
  activeStatuses?: string[];
  kpis?: KpiMetric[];
  kpiSpecs?: KpiMetricSpec[];
  emptyText?: string;
  cardinality?: '1:1' | '1:N';
  newHref?: string;
  editBaseHref?: string;
  detailBaseHref?: string;
  lineItemsSchema?: LineItemsSchema;
  onCreate?: (row: Omit<DomainCrudRow, 'id' | 'code' | 'updatedAt'>) => void;
  onUpdate?: (id: string, patch: Partial<DomainCrudRow>) => void;
  onDelete?: (id: string) => void;
}

type DrawerMode = 'create' | 'edit' | 'view';

const EMPTY_FORM = {
  title: '',
  category: '',
  owner: '',
  metric: '',
  status: '',
  remark: ''
};

function parseNumericValue(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  const text = String(raw ?? '').replaceAll(',', '');
  const matched = text.match(/-?\d+(?:\.\d+)?/);
  if (!matched) {
    return 0;
  }
  const parsed = Number(matched[0]);
  return Number.isFinite(parsed) ? parsed : 0;
}

function computeKpiFromSpec(rows: DomainCrudRow[], spec: KpiMetricSpec): KpiMetric {
  const fieldKey = spec.field || 'status';
  const matchSet = new Set(spec.matchValues || []);
  let numericValue = 0;

  if (spec.mode === 'count') {
    numericValue = rows.length;
  } else if (spec.mode === 'statusMatch') {
    numericValue = rows.filter((row) => matchSet.has(String(row[fieldKey] ?? ''))).length;
  } else if (spec.mode === 'statusExclude') {
    numericValue = rows.filter((row) => !matchSet.has(String(row[fieldKey] ?? ''))).length;
  } else if (spec.mode === 'sum') {
    numericValue = rows.reduce((acc, row) => acc + parseNumericValue(row[fieldKey]), 0);
  } else if (spec.mode === 'distinct') {
    const distinct = new Set<string>();
    for (const row of rows) {
      const value = row[fieldKey];
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        distinct.add(String(value).trim());
      }
    }
    numericValue = distinct.size;
  }

  const formattedNumber =
    spec.mode === 'sum' && !Number.isInteger(numericValue)
      ? numericValue.toFixed(2)
      : String(numericValue);
  const valueText = `${spec.prefix || ''}${formattedNumber}${spec.unit || ''}`;

  return {
    label: spec.label,
    value: valueText
  };
}

export function DomainCrudPage({
  title,
  entityLabel = '记录',
  columns: columnLabels,
  rows,
  readOnly = false,
  guardRule,
  statusOptions: providedStatusOptions,
  kpis: providedKpis,
  kpiSpecs,
  emptyText = '暂无匹配记录',
  cardinality,
  newHref,
  editBaseHref,
  detailBaseHref,
  lineItemsSchema,
  onCreate,
  onUpdate,
  onDelete
}: DomainCrudPageProps) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('全部');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('view');
  const [editingRow, setEditingRow] = useState<DomainCrudRow | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [guardError, setGuardError] = useState('');
  const [bannerError, setBannerError] = useState('');

  const effectiveReadOnly = Boolean(readOnly);
  const isOneToMany = cardinality === '1:N';

  const statusOptions = useMemo(() => {
    if (providedStatusOptions && providedStatusOptions.length > 0) {
      return providedStatusOptions;
    }
    const unique = new Set<string>();
    for (const row of rows) {
      if (row.status) {
        unique.add(row.status);
      }
    }
    return Array.from(unique);
  }, [providedStatusOptions, rows]);

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return rows.filter((row) => {
      const matchStatus = statusFilter === '全部' || row.status === statusFilter;
      if (!matchStatus) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        row.code.toLowerCase().includes(q) ||
        row.title.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.owner.toLowerCase().includes(q) ||
        row.remark.toLowerCase().includes(q)
      );
    });
  }, [rows, keyword, statusFilter]);

  const kpis = useMemo<KpiMetric[] | undefined>(() => {
    if (providedKpis && providedKpis.length > 0) {
      return providedKpis;
    }
    if (!kpiSpecs || kpiSpecs.length === 0) {
      return undefined;
    }
    return kpiSpecs.map((spec) => computeKpiFromSpec(rows, spec));
  }, [providedKpis, kpiSpecs, rows]);

  const validateGuard = (mode: DrawerMode, nextStatus: string, prevStatus?: string): string => {
    if (!guardRule) {
      return '';
    }
    if (guardRule.prerequisiteMet === false) {
      return guardRule.message;
    }
    if (guardRule.blockedStatuses && guardRule.blockedStatuses.includes(nextStatus)) {
      return guardRule.message;
    }
    if (
      mode === 'edit' &&
      prevStatus &&
      guardRule.allowedTransitions &&
      guardRule.allowedTransitions[prevStatus] &&
      !guardRule.allowedTransitions[prevStatus].includes(nextStatus)
    ) {
      return guardRule.message;
    }
    return '';
  };

  const openCreate = () => {
    if (effectiveReadOnly || isOneToMany) {
      return;
    }
    const defaultStatus = statusOptions[0] || '启用';
    const precheckError = validateGuard('create', defaultStatus);
    if (precheckError && guardRule?.prerequisiteMet === false) {
      setBannerError(precheckError);
      return;
    }
    setBannerError('');
    setDrawerMode('create');
    setEditingRow(null);
    setForm({
      ...EMPTY_FORM,
      status: defaultStatus
    });
    setFormError('');
    setGuardError('');
    setDrawerOpen(true);
  };

  const openEdit = (row: DomainCrudRow) => {
    if (effectiveReadOnly || isOneToMany) {
      return;
    }
    setBannerError('');
    setDrawerMode('edit');
    setEditingRow(row);
    setForm({
      title: row.title,
      category: row.category,
      owner: row.owner,
      metric: row.metric,
      status: row.status,
      remark: row.remark
    });
    setFormError('');
    setGuardError('');
    setDrawerOpen(true);
  };

  const openView = (row: DomainCrudRow) => {
    if (isOneToMany) {
      return;
    }
    setDrawerMode('view');
    setEditingRow(row);
    setForm({
      title: row.title,
      category: row.category,
      owner: row.owner,
      metric: row.metric,
      status: row.status,
      remark: row.remark
    });
    setFormError('');
    setGuardError('');
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setFormError('');
    setGuardError('');
  };

  const handleSave = () => {
    if (effectiveReadOnly || isOneToMany) {
      return;
    }
    if (!form.title.trim()) {
      setFormError(`请填写${columnLabels.title}`);
      return;
    }
    const nextStatus = form.status || statusOptions[0] || '启用';
    const blockedMessage = validateGuard(
      drawerMode,
      nextStatus,
      drawerMode === 'edit' ? editingRow?.status : undefined
    );
    if (blockedMessage) {
      setGuardError(blockedMessage);
      return;
    }
    setGuardError('');
    if (drawerMode === 'create' && onCreate) {
      onCreate({
        title: form.title.trim(),
        category: form.category.trim() || '标准分类',
        owner: form.owner.trim() || '待指派',
        metric: form.metric.trim() || '待核算',
        status: nextStatus,
        remark: form.remark.trim() || '暂无备注'
      });
    } else if (drawerMode === 'edit' && editingRow && onUpdate) {
      onUpdate(editingRow.id, {
        title: form.title.trim(),
        category: form.category.trim() || editingRow.category,
        owner: form.owner.trim() || editingRow.owner,
        metric: form.metric.trim() || editingRow.metric,
        status: form.status || editingRow.status,
        remark: form.remark.trim()
      });
    }
    closeDrawer();
  };

  const columns: ColumnDef<DomainCrudRow>[] = [
    {
      key: 'code',
      title: '编号',
      sortable: true,
      render: (row) => {
        if (isOneToMany && detailBaseHref) {
          return (
            <Link
              href={`${detailBaseHref}?id=${encodeURIComponent(row.id)}`}
              className="font-mono text-[12px] text-[#1677FF] hover:underline"
            >
              {row.code}
            </Link>
          );
        }
        return (
          <button
            type="button"
            onClick={() => openView(row)}
            className="cursor-pointer font-mono text-[12px] text-[#1677FF] hover:underline"
          >
            {row.code}
          </button>
        );
      }
    },
    {
      key: 'title',
      title: columnLabels.title,
      sortable: true,
      render: (row) => <span className="font-medium text-slate-900">{row.title}</span>
    },
    {
      key: 'category',
      title: columnLabels.category,
      sortable: true,
      render: (row) => row.category
    },
    {
      key: 'owner',
      title: columnLabels.owner,
      sortable: true,
      render: (row) => row.owner
    },
    {
      key: 'metric',
      title: columnLabels.metric,
      sortable: true,
      sortValue: (row) => parseNumericValue(row.metric),
      render: (row) => <span className="tabular-nums">{row.metric}</span>
    },
    ...(isOneToMany && lineItemsSchema
      ? [
          {
            key: '__lineCount',
            title: '明细数',
            sortable: true,
            sortValue: (row: DomainCrudRow) => {
              const items = row[lineItemsSchema.collectionKey];
              return Array.isArray(items) ? items.length : 0;
            },
            render: (row: DomainCrudRow) => {
              const items = row[lineItemsSchema.collectionKey];
              const count = Array.isArray(items) ? items.length : 0;
              return <span className="tabular-nums text-slate-700">{count}</span>;
            }
          }
        ]
      : []),
    {
      key: 'status',
      title: columnLabels.status,
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'updatedAt',
      title: columnLabels.updatedAt,
      sortable: true,
      render: (row) => <span className="tabular-nums text-slate-500">{row.updatedAt}</span>
    },
    {
      key: 'remark',
      title: columnLabels.remark,
      render: (row) => (
        <span className="block max-w-[260px] truncate text-slate-600">{row.remark}</span>
      )
    }
  ];

  const isViewOnly = effectiveReadOnly || drawerMode === 'view';
  const drawerTitle =
    drawerMode === 'create'
      ? `新增${entityLabel}`
      : drawerMode === 'edit'
        ? `编辑${entityLabel}`
        : `查看${entityLabel}`;

  const renderPrimaryAction = () => {
    if (effectiveReadOnly) {
      return (
        <span className="inline-flex h-[var(--control-height)] items-center gap-1.5 whitespace-nowrap rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 px-3 text-[13px] font-medium text-slate-600">
          <Lock className="h-3.5 w-3.5" />
          只读归档视图
        </span>
      );
    }
    if (isOneToMany && newHref) {
      return (
        <Link
          href={newHref}
          className="inline-flex h-[var(--control-height)] items-center justify-center gap-1.5 whitespace-nowrap rounded-[var(--control-radius)] bg-[#1677FF] px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-[#4096ff]"
        >
          <Plus className="h-4 w-4" />
          新建{entityLabel}
        </Link>
      );
    }
    if (!isOneToMany && onCreate) {
      return (
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          新增{entityLabel}
        </Button>
      );
    }
    return undefined;
  };

  return (
    <>
      <CrudWorkspace
        title={title}
        actions={renderPrimaryAction()}
        kpis={kpis}
        filters={
          <>
            <div className="w-64">
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="检索编号名称或负责人"
              />
            </div>
            <div className="w-40">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="全部">全部状态</option>
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </Select>
            </div>
            {(keyword || statusFilter !== '全部') && (
              <Button
                onClick={() => {
                  setKeyword('');
                  setStatusFilter('全部');
                }}
              >
                重置筛选
              </Button>
            )}
          </>
        }
      >
        {(bannerError || (guardRule?.prerequisiteMet === false && guardRule.message)) && (
          <div className="mb-3 rounded-[var(--control-radius)] border border-amber-200 bg-amber-50 px-4 py-2.5 text-[13px] text-amber-800">
            {bannerError || guardRule?.message}
          </div>
        )}
        <DataTable
          columns={columns}
          data={filteredRows}
          emptyText={emptyText}
          exportFilename={title}
          rowActions={(row) => (
            <>
              {!effectiveReadOnly && isOneToMany && (editBaseHref || newHref) && (
                <Link
                  href={`${editBaseHref || newHref}?id=${encodeURIComponent(row.id)}`}
                  className="inline-flex items-center whitespace-nowrap px-1.5 text-[12px] font-medium text-[#1677FF] hover:underline"
                >
                  编辑
                </Link>
              )}
              {!effectiveReadOnly && !isOneToMany && onUpdate && (
                <Button variant="link" onClick={() => openEdit(row)}>
                  编辑
                </Button>
              )}
              {!effectiveReadOnly && onDelete && (
                <Button variant="danger-link" onClick={() => onDelete(row.id)}>
                  删除
                </Button>
              )}
            </>
          )}
        />
      </CrudWorkspace>

      {!isOneToMany && (
        <Drawer
          open={drawerOpen}
          title={drawerTitle}
          onClose={closeDrawer}
          footer={
            isViewOnly ? (
              <Button onClick={closeDrawer}>关闭</Button>
            ) : (
              <>
                <Button onClick={closeDrawer}>取消</Button>
                <Button variant="primary" onClick={handleSave}>
                  保存
                </Button>
              </>
            )
          }
        >
          {guardError && (
            <div className="rounded-[var(--control-radius)] border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
              {guardError}
            </div>
          )}
          {editingRow && (
            <div className="rounded-[var(--control-radius)] bg-slate-50 px-3 py-2 text-[13px] text-slate-600">
              记录编号 {editingRow.code}
            </div>
          )}
          <FormField label={columnLabels.title} required error={formError}>
            <Input
              value={form.title}
              disabled={isViewOnly}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, title: e.target.value }));
                setFormError('');
              }}
            />
          </FormField>
          <FormField label={columnLabels.category}>
            <Input
              value={form.category}
              disabled={isViewOnly}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
            />
          </FormField>
          <FormField label={columnLabels.owner}>
            <Input
              value={form.owner}
              disabled={isViewOnly}
              onChange={(e) => setForm((prev) => ({ ...prev, owner: e.target.value }))}
            />
          </FormField>
          <FormField label={columnLabels.metric}>
            <Input
              value={form.metric}
              disabled={isViewOnly}
              onChange={(e) => setForm((prev) => ({ ...prev, metric: e.target.value }))}
            />
          </FormField>
          <FormField label={columnLabels.status}>
            <Select
              value={form.status}
              disabled={isViewOnly}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, status: e.target.value }));
                setGuardError('');
              }}
            >
              {(statusOptions.length > 0 ? statusOptions : ['启用', '待处理', '已完成']).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label={columnLabels.remark}>
            <Input
              value={form.remark}
              disabled={isViewOnly}
              onChange={(e) => setForm((prev) => ({ ...prev, remark: e.target.value }))}
            />
          </FormField>
        </Drawer>
      )}
    </>
  );
}
