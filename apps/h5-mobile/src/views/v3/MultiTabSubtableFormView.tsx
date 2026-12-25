import React, { useMemo, useState } from 'react';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { MobileBottomSheet, MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

import type { UniversalEntitySchema } from '../runtime/UniversalMobileEngine';

type SubtableKey = string;

interface SubtableRow {
  id: string;
  title: string;
  meta: string;
  status: string;
  amount: number;
}

const DEFAULT_TAB_KEYS: Array<{ key: SubtableKey; label: string; addLabel: string }> = [
  { key: 'resources', label: '资源明细', addLabel: '新增资源明细' },
  { key: 'members', label: '参与人员', addLabel: '新增参与人员' },
  { key: 'milestones', label: '交付里程碑', addLabel: '新增交付里程碑' }
];

const INITIAL_DATA: Record<SubtableKey, SubtableRow[]> = {
  resources: [
    {
      id: 'res-1',
      title: '云端测试环境包 标准型',
      meta: '规格 4核8G  数量 2 套  周期 3 个月',
      status: '已校验',
      amount: 24000
    },
    {
      id: 'res-2',
      title: '自动化联调工具授权',
      meta: '规格 企业版  数量 5 席位  周期 12 个月',
      status: '已校验',
      amount: 18500
    }
  ],
  members: [
    { id: 'mem-1', title: '陈明', meta: '华东区域服务组  项目负责人', status: '已确认', amount: 0 },
    { id: 'mem-2', title: '林嘉禾', meta: '华东区域服务组  项目统筹', status: '已确认', amount: 0 },
    { id: 'mem-3', title: '赵敏', meta: '财务协同组  预算复核', status: '待确认', amount: 0 }
  ],
  milestones: [
    {
      id: 'ms-1',
      title: '一期联调验收',
      meta: '计划日期 2027-02-28  责任人 林嘉禾',
      status: '已校验',
      amount: 0
    }
  ]
};

function buildSchemaSubtableState(
  schema?: UniversalEntitySchema
): {
  tabDefs: Array<{ key: SubtableKey; label: string; addLabel: string }>;
  seedData: Record<SubtableKey, SubtableRow[]>;
} {
  if (!schema || !schema.subTables || schema.subTables.length === 0) {
    return { tabDefs: DEFAULT_TAB_KEYS, seedData: INITIAL_DATA };
  }
  const tabDefs = schema.subTables.map((sub) => ({
    key: sub.key,
    label: sub.label,
    addLabel: `新增${sub.label}`
  }));
  const seedData: Record<SubtableKey, SubtableRow[]> = {};
  for (const sub of schema.subTables) {
    seedData[sub.key] = [
      {
        id: `${sub.key}-1`,
        title: `${sub.label}示例条目`,
        meta: sub.columns.map((col) => col.label).join('  '),
        status: '待完善',
        amount: 0
      }
    ];
  }
  return { tabDefs, seedData };
}

export interface MultiTabSubtableFormViewProps {
  onBack: () => void;
  schema?: UniversalEntitySchema;
}

export function MultiTabSubtableFormView({ onBack, schema }: MultiTabSubtableFormViewProps) {
  const { showToast } = useMobileToast();
  const resolved = useMemo(() => buildSchemaSubtableState(schema), [schema]);
  const [activeTab, setActiveTab] = useState<SubtableKey>(resolved.tabDefs[0]?.key ?? 'resources');
  const [data, setData] = useState<Record<SubtableKey, SubtableRow[]>>(resolved.seedData);
  const [editingRow, setEditingRow] = useState<SubtableRow | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('0');

  const totalEntries = useMemo(
    () => Object.values(data).reduce((sum, list) => sum + list.length, 0),
    [data]
  );

  const primaryTabKey = resolved.tabDefs[0]?.key ?? 'resources';
  const totalAmount = useMemo(
    () => (data[primaryTabKey] ?? []).reduce((sum, item) => sum + item.amount, 0),
    [data, primaryTabKey]
  );

  const openEditor = (row: SubtableRow) => {
    setEditingRow(row);
    setEditTitle(row.title);
    setEditAmount(String(row.amount));
  };

  const handleSaveRow = () => {
    if (!editingRow || !editTitle.trim()) {
      showToast('请输入分录名称', 'warning');
      return;
    }
    const parsedAmount = Math.max(0, Number(editAmount) || 0);
    setData((prev) => ({
      ...prev,
      [activeTab]: (prev[activeTab] ?? []).map((item) =>
        item.id === editingRow.id ? { ...item, title: editTitle.trim(), amount: parsedAmount } : item
      )
    }));
    setEditingRow(null);
    showToast('分录已更新', 'success');
  };

  const handleDeleteRow = () => {
    if (!editingRow) return;
    setData((prev) => ({
      ...prev,
      [activeTab]: (prev[activeTab] ?? []).filter((item) => item.id !== editingRow.id)
    }));
    setEditingRow(null);
    showToast('已删除分录', 'info');
  };

  const handleAddRow = () => {
    const newId = `${activeTab}-${Date.now()}`;
    const labelMap: Record<string, SubtableRow> = {
      resources: {
        id: newId,
        title: '新增云资源条目',
        meta: '规格 标准型  数量 1 套  周期 1 个月',
        status: '待完善',
        amount: 3200
      },
      members: {
        id: newId,
        title: '新增协作人员',
        meta: '华东区域服务组  执行成员',
        status: '待确认',
        amount: 0
      },
      milestones: {
        id: newId,
        title: '新增交付里程碑',
        meta: '计划日期 2027-03-31  责任人 陈明',
        status: '待完善',
        amount: 0
      }
    };
    const activeTabDef = resolved.tabDefs.find((t) => t.key === activeTab);
    const nextRow: SubtableRow = labelMap[activeTab] ?? {
      id: newId,
      title: activeTabDef ? `新增${activeTabDef.label}` : '新增条目',
      meta: '待填写明细参数',
      status: '待完善',
      amount: 0
    };
    setData((prev) => ({
      ...prev,
      [activeTab]: [...(prev[activeTab] ?? []), nextRow]
    }));
    openEditor(nextRow);
  };

  const activeTabDef = resolved.tabDefs.find((t) => t.key === activeTab) ?? resolved.tabDefs[0];
  const tabs: { key: SubtableKey; label: string; count: number }[] = resolved.tabDefs.map(
    (item) => ({
      key: item.key,
      label: item.label,
      count: (data[item.key] ?? []).length
    })
  );

  const activeRows = data[activeTab] ?? [];

  return (
    <div
      data-archetype="multi-tab-form"
      data-topology={schema?.topology ?? '1:N:M'}
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title={schema?.label ?? '复合协作申请单'}
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-mobile-interactive="true"
            onClick={() => showToast('草稿已保存', 'info')}
            className="h-8 px-2 text-[13px] font-normal text-[var(--m-text-secondary)]"
          >
            存草稿
          </Button>
        }
      />

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto">
        <section className="m-3 divide-y divide-[var(--m-border-subtle)] rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3">
          <div className="flex h-11 items-center justify-between text-[13px]">
            <span className="text-[var(--m-text-secondary)]">关联项目</span>
            <span className="flex items-center gap-1 font-medium text-[var(--m-text-primary)]">
              华东协作平台二期
              <ChevronRight className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
            </span>
          </div>
          <div className="flex h-11 items-center justify-between text-[13px]">
            <span className="text-[var(--m-text-secondary)]">申请部门</span>
            <span className="flex items-center gap-1 font-medium text-[var(--m-text-primary)]">
              华东区域服务组
              <ChevronRight className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
            </span>
          </div>
          <div className="flex h-11 items-center justify-between text-[13px]">
            <span className="text-[var(--m-text-secondary)]">期望日期</span>
            <span className="font-medium tabular-nums text-[var(--m-text-primary)]">2027-01-20</span>
          </div>
        </section>

        <div className="flex h-[42px] items-center border-y border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-1">
          {tabs.map((item) => {
            const active = activeTab === item.key;
            return (
              <Button
                key={item.key}
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                onClick={() => setActiveTab(item.key)}
                className={cn(
                  'h-full flex-1 rounded-none px-1 text-[13px] hover:bg-transparent',
                  active
                    ? 'border-0 border-b-2 border-b-[var(--brand-primary)] font-semibold text-[var(--m-text-primary)]'
                    : 'border-0 border-b-2 border-b-transparent font-normal text-[var(--m-text-secondary)]'
                )}
              >
                {item.label} <span className="ml-0.5 tabular-nums">{item.count}</span>
              </Button>
            );
          })}
        </div>

        <div className="space-y-3 p-3">
          {activeRows.map((row) => (
            <Button
              key={row.id}
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => openEditor(row)}
              className="flex h-auto w-full flex-col items-stretch rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3 text-left font-normal hover:bg-[var(--m-surface-inset)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-[var(--m-text-primary)]">
                  {row.title}
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
              </div>
              <div className="mt-1.5 text-xs tabular-nums text-[var(--m-text-secondary)]">
                {row.meta}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-[var(--m-border-subtle)] pt-2">
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[11px] font-medium',
                    row.status === '已校验' || row.status === '已确认'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  )}
                >
                  {row.status}
                </span>
                {activeTab === 'resources' ? (
                  <span className="text-sm font-semibold tabular-nums text-[var(--m-text-primary)]">
                    ¥{row.amount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
                  </span>
                ) : null}
              </div>
            </Button>
          ))}

          <Button
            type="button"
            variant="ghost"
            data-mobile-interactive="true"
            onClick={handleAddRow}
            className="flex h-11 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--brand-primary)] bg-[var(--m-surface)] text-[13px] font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
          >
            <Plus className="h-4 w-4" />
            <span>{activeTabDef?.addLabel ?? '新增分录'}</span>
          </Button>
        </div>
      </main>

      <footer className="safe-pb flex shrink-0 items-center justify-between gap-3 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div>
          <div className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
            总计 共 {totalEntries} 条分录
          </div>
          <div className="text-base font-semibold tabular-nums text-[var(--m-text-primary)]">
            ¥{totalAmount.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <Button
          type="button"
          data-mobile-interactive="true"
          onClick={() => showToast(`已提交审批 共 ${totalEntries} 条分录`, 'success')}
          className="h-[42px] w-[132px] rounded-lg bg-[var(--brand-primary)] text-sm font-semibold text-white hover:bg-[var(--brand-primary)]/90"
        >
          提交审批
        </Button>
      </footer>

      <MobileBottomSheet
        open={Boolean(editingRow)}
        title="编辑分录详情"
        onOpenChange={(open) => {
          if (!open) setEditingRow(null);
        }}
        heightMode="content"
      >
        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <label htmlFor="subtable-edit-title" className="block text-xs font-medium text-[var(--m-text-secondary)]">
              分录名称
            </label>
            <Input
              id="subtable-edit-title"
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              data-mobile-interactive="true"
              className="h-10 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-sm text-[var(--m-text-primary)]"
            />
          </div>

          {activeTab === 'resources' ? (
            <div className="space-y-1.5">
              <label htmlFor="subtable-edit-amount" className="block text-xs font-medium text-[var(--m-text-secondary)]">
                分录小计 元
              </label>
              <Input
                id="subtable-edit-amount"
                type="number"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                data-mobile-interactive="true"
                className="h-10 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-sm tabular-nums text-[var(--m-text-primary)]"
              />
            </div>
          ) : null}

          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={handleDeleteRow}
              className="h-10 rounded-md border border-[var(--m-border-subtle)] px-3 text-[13px] text-red-600 hover:bg-red-50"
            >
              <Trash2 className="mr-1 h-4 w-4" />
              删除
            </Button>
            <Button
              type="button"
              data-mobile-interactive="true"
              onClick={handleSaveRow}
              className="h-10 flex-1 rounded-md bg-[var(--brand-primary)] text-sm font-semibold text-white hover:bg-[var(--brand-primary)]/90"
            >
              保存分录
            </Button>
          </div>
        </div>
      </MobileBottomSheet>
    </div>
  );
}
