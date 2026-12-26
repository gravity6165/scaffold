'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { useDemoStore, AuditLogItem } from '@/store/demoStore';
import { Button, Drawer, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { CrudWorkspace, DataTable, ColumnDef } from '@/components/ui/DataTable';

export default function AuditPage() {
  const { state } = useDemoStore();
  const [moduleFilter, setModuleFilter] = useState('全部');
  const [keyword, setKeyword] = useState('');
  const [activeEntry, setActiveEntry] = useState<AuditLogItem | null>(null);

  const modules = Array.from(new Set(state.auditLogs.map((l) => l.module)));

  const filtered = state.auditLogs.filter((l) => {
    const matchMod = moduleFilter === '全部' || l.module === moduleFilter;
    const matchText =
      !keyword.trim() ||
      l.actorName.includes(keyword.trim()) ||
      l.target.includes(keyword.trim()) ||
      l.summary.includes(keyword.trim());
    return matchMod && matchText;
  });

  const columns: ColumnDef<AuditLogItem>[] = [
    { key: 'time', title: '操作时间', sortable: true, render: (r) => <span className="tabular-nums text-slate-600">{r.time}</span> },
    { key: 'actor', title: '操作人', sortable: true, sortValue: (r) => r.actorName, render: (r) => <span className="font-medium text-slate-900">{r.actorName}</span> },
    { key: 'role', title: '角色', sortable: true, sortValue: (r) => r.actorRole, render: (r) => r.actorRole },
    { key: 'org', title: '所属组织', sortable: true, sortValue: (r) => r.orgName, render: (r) => r.orgName },
    { key: 'module', title: '功能模块', sortable: true, render: (r) => r.module },
    { key: 'action', title: '动作', sortable: true, render: (r) => r.action },
    {
      key: 'target',
      title: '变更对象',
      sortable: true,
      render: (r) => (
        <button
          type="button"
          onClick={() => setActiveEntry(r)}
          className="cursor-pointer font-medium text-[var(--brand-primary)] hover:underline"
        >
          {r.target}
        </button>
      )
    },
    { key: 'summary', title: '变更摘要', render: (r) => r.summary },
    { key: 'result', title: '结果', sortable: true, render: (r) => <StatusBadge status={r.result} /> }
  ];

  return (
    <CrudWorkspace
      title="操作日志"
      actions={
        <span className="inline-flex h-[var(--control-height)] items-center gap-1.5 rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 px-3 text-[13px] font-medium text-slate-600 whitespace-nowrap">
          <Lock className="h-3.5 w-3.5" />
          只读留痕视图
        </span>
      }
    >
      <DataTable
        columns={columns}
        data={filtered}
        filterToolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-60">
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索操作人对象或摘要"
              />
            </div>
            <div className="w-40">
              <Select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)}>
                <option value="全部">全部模块</option>
                {modules.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        }
        rowActions={(row) => (
          <Button variant="link" onClick={() => setActiveEntry(row)}>
            查看快照
          </Button>
        )}
      />

      <Drawer
        open={Boolean(activeEntry)}
        title="变更快照详情"
        onClose={() => setActiveEntry(null)}
        footer={<Button onClick={() => setActiveEntry(null)}>关闭</Button>}
      >
        {activeEntry && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 gap-3 rounded-[var(--control-radius)] bg-slate-50 p-3">
              <div>
                <div className="text-[12px] text-slate-500">记录编号</div>
                <div className="mt-0.5 font-mono font-medium text-slate-900">{activeEntry.id}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">执行结果</div>
                <div className="mt-0.5">
                  <StatusBadge status={activeEntry.result} />
                </div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">功能模块</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeEntry.module}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">操作人</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeEntry.actorName}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">所属角色</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeEntry.actorRole}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">所属组织</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeEntry.orgName}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[12px] text-slate-500">操作时间</div>
                <div className="mt-0.5 tabular-nums font-medium text-slate-900">{activeEntry.time}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[12px] font-medium text-slate-500">变更摘要</div>
              <div className="rounded-[var(--control-radius)] border border-slate-200 p-3 text-slate-800">
                {activeEntry.summary}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <div className="text-[12px] font-medium text-slate-500">变更前内容</div>
                <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-3 text-slate-700">
                  {activeEntry.target} 变更前状态记录
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="text-[12px] font-medium text-slate-500">变更后内容</div>
                <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50/50 p-3 text-emerald-800">
                  {activeEntry.action} {activeEntry.result} {activeEntry.summary}
                </div>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </CrudWorkspace>
  );
}
