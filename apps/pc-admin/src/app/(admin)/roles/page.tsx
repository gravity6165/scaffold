'use client';

import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useDemoStore, RoleItem } from '@/store/demoStore';
import { Button, Drawer, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { CrudWorkspace, DataTable, ColumnDef } from '@/components/ui/DataTable';
import { CheckableTree, FormField, type CheckableTreeGroup } from '@/components/archetypes';

const GROUP_ORDER = ['列表与台账', '详情与流程', '表单与向导', '视图与排程', '总览与系统', '智能协作', '结果与异常', '基础组件'];

export default function RolesPage() {
  const { state, addRole, updateRoleMenus } = useDemoStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [permRole, setPermRole] = useState<RoleItem | null>(null);
  const [checkedMenus, setCheckedMenus] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    code: '',
    name: '',
    dataScope: '仅本门店'
  });

  const menuGroups = useMemo<CheckableTreeGroup[]>(() => {
    const bucket = new Map<string, CheckableTreeGroup>();
    for (const groupName of GROUP_ORDER) {
      bucket.set(groupName, { id: groupName, label: groupName, children: [] });
    }
    for (const menu of state.menus) {
      if (!bucket.has(menu.group)) {
        bucket.set(menu.group, { id: menu.group, label: menu.group, children: [] });
      }
      bucket.get(menu.group)?.children.push({
        id: menu.id,
        label: menu.name,
        meta: menu.code
      });
    }
    return Array.from(bucket.values()).filter((g) => g.children.length > 0);
  }, [state.menus]);

  const openPermDrawer = (role: RoleItem) => {
    setPermRole(role);
    setCheckedMenus(role.menuIds);
  };

  const handleSavePerms = () => {
    if (!permRole) {
      return;
    }
    updateRoleMenus(permRole.id, checkedMenus);
    setPermRole(null);
  };

  const handleCreateRole = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) {
      nextErrors.name = '请输入角色名称';
    }
    if (!form.code.trim()) {
      nextErrors.code = '请输入角色编码';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    addRole({
      code: form.code.trim(),
      name: form.name.trim(),
      dataScope: form.dataScope,
      menuIds: ['menu-profile'],
      status: '启用'
    });
    setCreateOpen(false);
    setForm({ code: '', name: '', dataScope: '仅本门店' });
  };

  const columns: ColumnDef<RoleItem>[] = [
    { key: 'name', title: '角色名称', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'code', title: '角色编码', sortable: true, render: (r) => <span className="font-mono text-slate-600">{r.code}</span> },
    { key: 'scope', title: '数据权限范围', sortable: true, sortValue: (r) => r.dataScope, render: (r) => r.dataScope },
    { key: 'menus', title: '已绑菜单数', sortable: true, sortValue: (r) => r.menuIds.length, render: (r) => <span className="tabular-nums">{r.menuIds.length}</span> },
    {
      key: 'users',
      title: '关联账号',
      sortable: true,
      sortValue: (r) => state.users.filter((u) => u.roleId === r.id).length,
      render: (r) => <span className="tabular-nums">{state.users.filter((u) => u.roleId === r.id).length}</span>
    },
    { key: 'status', title: '状态', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
    { key: 'updated', title: '更新时间', sortable: true, sortValue: (r) => r.updatedAt, render: (r) => <span className="text-slate-500">{r.updatedAt}</span> }
  ];

  return (
    <CrudWorkspace
      title="角色管理"
      actions={
        <Button
          variant="primary"
          onClick={() => {
            setErrors({});
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          新增角色
        </Button>
      }
    >
      <DataTable
        columns={columns}
        data={state.roles}
        rowActions={(row) => (
          <Button variant="link" onClick={() => openPermDrawer(row)}>
            分配权限
          </Button>
        )}
      />

      <Drawer
        open={Boolean(permRole)}
        title={permRole ? `${permRole.name} 菜单权限` : '菜单权限'}
        onClose={() => setPermRole(null)}
        footer={
          <>
            <Button onClick={() => setPermRole(null)}>取消</Button>
            <Button variant="primary" onClick={handleSavePerms}>
              保存权限
            </Button>
          </>
        }
      >
        <CheckableTree
          groups={menuGroups}
          checkedIds={checkedMenus}
          onChange={setCheckedMenus}
        />
      </Drawer>

      <Drawer
        open={createOpen}
        title="新增角色策略"
        onClose={() => setCreateOpen(false)}
        footer={
          <>
            <Button onClick={() => setCreateOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleCreateRole}>
              保存角色
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="角色名称" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="例如区域督导"
            />
          </FormField>
          <FormField label="角色编码" required error={errors.code}>
            <Input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="例如 AREA_SUPERVISOR"
            />
          </FormField>
          <FormField label="数据权限范围" required>
            <Select value={form.dataScope} onChange={(e) => setForm({ ...form, dataScope: e.target.value })}>
              <option value="全部组织">全部组织</option>
              <option value="本大区及下属门店">本大区及下属门店</option>
              <option value="仅本门店">仅本门店</option>
              <option value="仅本人数据">仅本人数据</option>
            </Select>
          </FormField>
        </div>
      </Drawer>
    </CrudWorkspace>
  );
}
