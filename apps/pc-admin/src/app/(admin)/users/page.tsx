'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useDemoStore, UserItem } from '@/store/demoStore';
import { Button, Drawer, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { CrudWorkspace, DataTable, ColumnDef } from '@/components/ui/DataTable';
import { FormField } from '@/components/archetypes';

export default function UsersPage() {
  const { state, addUser, toggleUserStatus } = useDemoStore();
  const [keyword, setKeyword] = useState('');
  const [orgFilter, setOrgFilter] = useState('全部');
  const [createOpen, setCreateOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<UserItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    account: '',
    name: '',
    phone: '',
    email: '',
    orgId: state.organizations[0]?.id || 'org-hq',
    roleId: state.roles[2]?.id || 'role-store',
    title: '运营专员'
  });

  const filtered = state.users.filter((u) => {
    const matchText =
      !keyword.trim() ||
      u.name.includes(keyword.trim()) ||
      u.account.includes(keyword.trim()) ||
      u.phone.includes(keyword.trim());
    const matchOrg = orgFilter === '全部' || u.orgId === orgFilter;
    return matchText && matchOrg;
  });

  const handleCreate = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.account.trim()) {
      nextErrors.account = '请输入登录账号';
    }
    if (!form.name.trim()) {
      nextErrors.name = '请输入姓名';
    }
    if (!form.phone.trim()) {
      nextErrors.phone = '请输入手机号';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    addUser({
      account: form.account.trim(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || `${form.account.trim()}@example.com`,
      orgId: form.orgId,
      roleId: form.roleId,
      title: form.title.trim() || '运营专员',
      status: '启用'
    });
    setCreateOpen(false);
    setForm({
      account: '',
      name: '',
      phone: '',
      email: '',
      orgId: state.organizations[0]?.id || 'org-hq',
      roleId: state.roles[2]?.id || 'role-store',
      title: '运营专员'
    });
  };

  const columns: ColumnDef<UserItem>[] = [
    { key: 'name', title: '姓名', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'account', title: '登录账号', sortable: true, render: (r) => <span className="font-mono text-slate-600">{r.account}</span> },
    {
      key: 'org',
      title: '所属组织',
      sortable: true,
      sortValue: (r) => state.organizations.find((o) => o.id === r.orgId)?.name || '未分配',
      render: (r) => state.organizations.find((o) => o.id === r.orgId)?.name || '未分配'
    },
    {
      key: 'role',
      title: '角色',
      sortable: true,
      sortValue: (r) => state.roles.find((role) => role.id === r.roleId)?.name || '未分配',
      render: (r) => state.roles.find((role) => role.id === r.roleId)?.name || '未分配'
    },
    { key: 'title', title: '职位', sortable: true, render: (r) => r.title },
    { key: 'phone', title: '手机号', render: (r) => <span className="tabular-nums">{r.phone}</span> },
    { key: 'status', title: '状态', sortable: true, render: (r) => <StatusBadge status={r.status} /> }
  ];

  return (
    <CrudWorkspace
      title="用户管理"
      actions={
        <Button
          variant="primary"
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          新增账号
        </Button>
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
                placeholder="搜索姓名账号或手机号"
              />
            </div>
            <div className="w-44">
              <Select value={orgFilter} onChange={(e) => setOrgFilter(e.target.value)}>
                <option value="全部">全部组织</option>
                {state.organizations.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        }
        rowActions={(row) => (
          <>
            <Button variant="link" onClick={() => setDetailUser(row)}>
              档案
            </Button>
            <Button variant="link" onClick={() => toggleUserStatus(row.id)}>
              {row.status === '启用' ? '停用' : '启用'}
            </Button>
          </>
        )}
      />

      <Drawer
        open={Boolean(detailUser)}
        title="用户 360 档案"
        onClose={() => setDetailUser(null)}
        footer={<Button onClick={() => setDetailUser(null)}>关闭</Button>}
      >
        {detailUser && (
          <div className="space-y-4">
            <div className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <div className="text-[16px] font-semibold text-slate-900">{detailUser.name}</div>
                <StatusBadge status={detailUser.status} />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[13px] text-slate-600">
                <div>账号 {detailUser.account}</div>
                <div>职位 {detailUser.title}</div>
                <div>手机 {detailUser.phone}</div>
                <div>邮箱 {detailUser.email}</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-[14px] font-semibold text-slate-900">归属与权限</div>
              <div className="rounded-[var(--control-radius)] border border-slate-200 p-3 space-y-1.5 text-[13px] text-slate-700">
                <div>
                  组织 {state.organizations.find((o) => o.id === detailUser.orgId)?.name || '未分配'}
                </div>
                <div>
                  角色 {state.roles.find((r) => r.id === detailUser.roleId)?.name || '未分配'}
                </div>
                <div>最近登录 {detailUser.lastLogin}</div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-[14px] font-semibold text-slate-900">近期审计记录</div>
              <div className="space-y-2">
                {state.auditLogs
                  .filter((l) => l.actorName === detailUser.name)
                  .slice(0, 4)
                  .map((log) => (
                    <div
                      key={log.id}
                      className="rounded-[var(--control-radius)] border border-slate-200 p-2.5 text-[13px]"
                    >
                      <div className="flex justify-between font-medium text-slate-800">
                        <span>{log.module} {log.action}</span>
                        <span className="text-[12px] text-slate-400">{log.time}</span>
                      </div>
                      <div className="mt-1 text-slate-600">{log.summary}</div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>

      <Drawer
        open={createOpen}
        title="新增用户账号"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleCreate}>
              创建账号
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="登录账号" required error={errors.account}>
            <Input
              value={form.account}
              onChange={(e) => setForm({ ...form, account: e.target.value })}
            />
          </FormField>
          <FormField label="姓名" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </FormField>
          <FormField label="手机号" required error={errors.phone}>
            <Input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </FormField>
          <FormField label="所属组织" required>
            <Select value={form.orgId} onChange={(e) => setForm({ ...form, orgId: e.target.value })}>
              {state.organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="角色" required>
            <Select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })}>
              {state.roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="职位">
            <Input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </FormField>
        </div>
      </Drawer>
    </CrudWorkspace>
  );
}
