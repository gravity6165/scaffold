'use client';

import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useDemoStore, MenuItem } from '@/store/demoStore';
import { Button, Drawer, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { CrudWorkspace, DataTable, ColumnDef } from '@/components/ui/DataTable';

export default function MenusPage() {
  const { state, addMenu, toggleMenuVisible } = useDemoStore();
  const [groupFilter, setGroupFilter] = useState('全部');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    group: '列表与台账',
    path: '/templates/custom',
    terminal: 'PC',
    icon: 'LayoutGrid',
    sort: 150
  });

  const filtered = state.menus
    .filter((m) => groupFilter === '全部' || m.group === groupFilter)
    .sort((a, b) => a.sort - b.sort);

  const handleSave = () => {
    if (!form.name.trim() || !form.path.trim()) {
      return;
    }
    addMenu({
      code: form.code.trim() || `custom.${Date.now().toString().slice(-3)}`,
      name: form.name.trim(),
      group: form.group,
      path: form.path.trim(),
      terminal: form.terminal,
      icon: form.icon,
      sort: Number(form.sort) || 150,
      visible: true,
      status: '启用'
    });
    setDrawerOpen(false);
    setForm({
      code: '',
      name: '',
      group: '列表与台账',
      path: '/templates/custom',
      terminal: 'PC',
      icon: 'LayoutGrid',
      sort: 150
    });
  };

  const columns: ColumnDef<MenuItem>[] = [
    { key: 'name', title: '菜单名称', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'code', title: '权限标识', sortable: true, render: (r) => <span className="font-mono text-slate-600">{r.code}</span> },
    { key: 'group', title: '所属分组', sortable: true, render: (r) => r.group },
    { key: 'path', title: '路由地址', sortable: true, render: (r) => <span className="font-mono text-slate-600">{r.path}</span> },
    { key: 'terminal', title: '适用终端', sortable: true, render: (r) => r.terminal },
    { key: 'sort', title: '排序', sortable: true, render: (r) => <span className="tabular-nums">{r.sort}</span> },
    { key: 'visible', title: '导航显隐', sortable: true, sortValue: (r) => (r.visible ? 1 : 0), render: (r) => <StatusBadge status={r.visible ? '可见' : '停用'} /> }
  ];

  return (
    <CrudWorkspace
      title="菜单管理"
      actions={
        <Button variant="primary" onClick={() => setDrawerOpen(true)}>
          <Plus className="h-4 w-4" />
          注册菜单
        </Button>
      }
    >
      <DataTable
        columns={columns}
        data={filtered}
        filterToolbar={
          <div className="w-40">
            <Select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)}>
              <option value="全部">全部分组</option>
              <option value="列表与台账">列表与台账</option>
              <option value="详情与流程">详情与流程</option>
              <option value="表单与向导">表单与向导</option>
              <option value="视图与排程">视图与排程</option>
              <option value="总览与系统">总览与系统</option>
              <option value="智能协作">智能协作</option>
              <option value="结果与异常">结果与异常</option>
              <option value="基础组件">基础组件</option>
            </Select>
          </div>
        }
        rowActions={(row) => (
          <Button variant="link" onClick={() => toggleMenuVisible(row.id)}>
            {row.visible ? '隐藏' : '显示'}
          </Button>
        )}
      />

      <Drawer
        open={drawerOpen}
        title="注册新菜单"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleSave}>
              保存注册
            </Button>
          </>
        }
      >
        <div className="space-y-1.5">
          <label className="text-[var(--control-font-size)] font-medium text-slate-700">菜单名称</label>
          <Input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="例如巡店任务"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[var(--control-font-size)] font-medium text-slate-700">权限标识</label>
          <Input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="例如 biz.inspect"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[var(--control-font-size)] font-medium text-slate-700">所属分组</label>
          <Select value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })}>
            <option value="列表与台账">列表与台账</option>
            <option value="详情与流程">详情与流程</option>
            <option value="表单与向导">表单与向导</option>
            <option value="视图与排程">视图与排程</option>
            <option value="总览与系统">总览与系统</option>
            <option value="智能协作">智能协作</option>
            <option value="结果与异常">结果与异常</option>
            <option value="基础组件">基础组件</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-[var(--control-font-size)] font-medium text-slate-700">路由地址</label>
          <Input value={form.path} onChange={(e) => setForm({ ...form, path: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <label className="text-[var(--control-font-size)] font-medium text-slate-700">适用终端</label>
          <Select value={form.terminal} onChange={(e) => setForm({ ...form, terminal: e.target.value })}>
            <option value="PC">PC</option>
            <option value="双端">双端</option>
            <option value="大屏">大屏</option>
          </Select>
        </div>
      </Drawer>
    </CrudWorkspace>
  );
}
