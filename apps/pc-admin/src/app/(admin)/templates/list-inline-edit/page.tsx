'use client';

import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Button, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastProvider';

interface QuotaRow {
  id: string;
  name: string;
  category: string;
  quota: number;
  status: string;
  updatedAt: string;
}

const INITIAL_ROWS: QuotaRow[] = [
  { id: 'IE001', name: '华东渠道推广预算', category: '营销投放', quota: 120000, status: '启用', updatedAt: '2026-12-20' },
  { id: 'IE002', name: '华南门店装修额度', category: '门店建设', quota: 260000, status: '启用', updatedAt: '2026-12-19' },
  { id: 'IE003', name: '华北政企接待专款', category: '商务拓展', quota: 85000, status: '审核中', updatedAt: '2026-12-18' },
  { id: 'IE004', name: '西南区域培训经费', category: '人员培训', quota: 45000, status: '停用', updatedAt: '2026-12-17' },
  { id: 'IE005', name: '总部数字化采购项', category: '日常运营', quota: 180000, status: '启用', updatedAt: '2026-12-15' },
];

const CATEGORIES = ['营销投放', '门店建设', '商务拓展', '人员培训', '日常运营'];
const STATUSES = ['启用', '审核中', '停用'];

export default function ListInlineEditPage() {
  const toast = useToast();
  const [rows, setRows] = useState<QuotaRow[]>(INITIAL_ROWS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuotaRow | null>(null);
  const [nextSeq, setNextSeq] = useState(6);

  const startEdit = (row: QuotaRow) => {
    setEditingId(row.id);
    setDraft({ ...row });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraft(null);
  };

  const saveEdit = () => {
    if (!draft) return;
    const trimmed = draft.name.trim();
    if (!trimmed) {
      toast.warning('名称不能为空');
      return;
    }
    const normalizedQuota = Number.isFinite(Number(draft.quota)) ? Math.max(0, Number(draft.quota)) : 0;
    const updatedRow: QuotaRow = {
      ...draft,
      name: trimmed,
      quota: normalizedQuota,
      updatedAt: '2026-12-22',
    };
    setRows((prev) => prev.map((item) => (item.id === updatedRow.id ? updatedRow : item)));
    setEditingId(null);
    setDraft(null);
    toast.success(`已保存 ${updatedRow.name}`);
  };

  const addRow = () => {
    const id = `IE${String(nextSeq).padStart(3, '0')}`;
    const newRow: QuotaRow = {
      id,
      name: `新增预算项${nextSeq}`,
      category: '日常运营',
      quota: 50000,
      status: '启用',
      updatedAt: '2026-12-22',
    };
    setNextSeq((s) => s + 1);
    setRows((prev) => [newRow, ...prev]);
    setEditingId(id);
    setDraft({ ...newRow });
    toast.info('已新增一行并进入编辑');
  };

  const removeRow = (row: QuotaRow) => {
    if (editingId === row.id) {
      cancelEdit();
    }
    setRows((prev) => prev.filter((item) => item.id !== row.id));
    toast.success(`已移除 ${row.name}`);
  };

  const columns: ColumnDef<QuotaRow>[] = [
    {
      key: 'id',
      title: '编号',
      render: (row) => <span className="tabular-nums text-slate-500">{row.id}</span>,
    },
    {
      key: 'name',
      title: '名称',
      render: (row) => {
        if (editingId === row.id && draft) {
          return (
            <Input
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="min-w-[180px]"
            />
          );
        }
        return <span className="font-medium text-slate-900">{row.name}</span>;
      },
    },
    {
      key: 'category',
      title: '类别',
      render: (row) => {
        if (editingId === row.id && draft) {
          return (
            <Select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className="min-w-[120px]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </Select>
          );
        }
        return row.category;
      },
    },
    {
      key: 'quota',
      title: '额度元',
      sortable: true,
      sortValue: (row) => row.quota,
      render: (row) => {
        if (editingId === row.id && draft) {
          return (
            <Input
              type="number"
              min={0}
              value={String(draft.quota)}
              onChange={(e) => setDraft({ ...draft, quota: Number(e.target.value) })}
              className="w-[120px] tabular-nums"
            />
          );
        }
        return <span className="tabular-nums text-slate-800">{row.quota.toLocaleString('zh-CN')}</span>;
      },
    },
    {
      key: 'status',
      title: '状态',
      render: (row) => {
        if (editingId === row.id && draft) {
          return (
            <Select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              className="w-[100px]"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </Select>
          );
        }
        return <StatusBadge status={row.status} />;
      },
    },
    {
      key: 'updatedAt',
      title: '更新日期',
      render: (row) => <span className="tabular-nums text-slate-500">{row.updatedAt}</span>,
    },
  ];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="行内编辑"
        actions={
          <Button variant="primary" onClick={addRow}>
            <Plus className="h-3.5 w-3.5" />
            新增行
          </Button>
        }
      />

      <DataTable
        columns={columns}
        data={rows}
        exportFilename="行内编辑数据"
        toolbarExtra={
          <span className="text-[12px] text-slate-500 tabular-nums">
            共 {rows.length} 行记录
          </span>
        }
        rowActions={(row) => {
          if (editingId === row.id) {
            return (
              <>
                <Button variant="link" onClick={saveEdit}>
                  <Check className="h-3.5 w-3.5" />
                  保存
                </Button>
                <Button variant="link" onClick={cancelEdit}>
                  <X className="h-3.5 w-3.5" />
                  取消
                </Button>
              </>
            );
          }
          return (
            <>
              <Button variant="link" onClick={() => startEdit(row)}>
                <Pencil className="h-3.5 w-3.5" />
                编辑
              </Button>
              <Button variant="danger-link" onClick={() => removeRow(row)}>
                <Trash2 className="h-3.5 w-3.5" />
                删除
              </Button>
            </>
          );
        }}
      />
    </div>
  );
}
