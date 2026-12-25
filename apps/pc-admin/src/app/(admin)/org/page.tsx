'use client';

import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useDemoStore, OrgNode } from '@/store/demoStore';
import { Button, Drawer, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, ColumnDef } from '@/components/ui/DataTable';
import { FormField, TreeTableShell, type TreeNodeItem } from '@/components/archetypes';

const ALL_ORG_ID = '__all__';

function collectDescendantIds(orgs: OrgNode[], rootId: string): Set<string> {
  const result = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const org of orgs) {
      if (org.parentId === current && !result.has(org.id)) {
        result.add(org.id);
        queue.push(org.id);
      }
    }
  }
  return result;
}

function buildOrgTree(orgs: OrgNode[], parentId: string | null): TreeNodeItem[] {
  return orgs
    .filter((o) => o.parentId === parentId)
    .map((o) => {
      const children = buildOrgTree(orgs, o.id);
      const count = collectDescendantIds(orgs, o.id).size;
      return {
        id: o.id,
        label: o.name,
        badge: count,
        children: children.length > 0 ? children : undefined
      };
    });
}

export default function OrgPage() {
  const { state, addOrg, updateOrg, toggleOrgStatus } = useDemoStore();
  const [selectedOrgId, setSelectedOrgId] = useState(ALL_ORG_ID);
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState('全部');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<OrgNode | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    code: '',
    name: '',
    type: '门店',
    parentId: 'org-east',
    managerName: '',
    region: '',
    memberCount: 10
  });

  const treeNodes = useMemo<TreeNodeItem[]>(() => {
    const hierarchy = buildOrgTree(state.organizations, null);
    return [
      {
        id: ALL_ORG_ID,
        label: '全部组织',
        badge: state.organizations.length,
        children: hierarchy
      }
    ];
  }, [state.organizations]);

  const scopedIds = useMemo(() => {
    if (selectedOrgId === ALL_ORG_ID) {
      return null;
    }
    return collectDescendantIds(state.organizations, selectedOrgId);
  }, [state.organizations, selectedOrgId]);

  const filtered = state.organizations.filter((o) => {
    const matchScope = !scopedIds || scopedIds.has(o.id);
    const matchText =
      !keyword.trim() ||
      o.name.includes(keyword.trim()) ||
      o.code.toLowerCase().includes(keyword.trim().toLowerCase()) ||
      o.managerName.includes(keyword.trim());
    const matchType = typeFilter === '全部' || o.type === typeFilter;
    return matchScope && matchText && matchType;
  });

  const openCreate = () => {
    setEditing(null);
    setErrors({});
    setForm({
      code: `ST-${Math.floor(300 + Math.random() * 600)}`,
      name: '',
      type: '门店',
      parentId:
        selectedOrgId !== ALL_ORG_ID &&
        state.organizations.find((o) => o.id === selectedOrgId)?.type !== '门店'
          ? selectedOrgId
          : 'org-east',
      managerName: '',
      region: '华东',
      memberCount: 12
    });
    setDrawerOpen(true);
  };

  const openEdit = (row: OrgNode) => {
    setEditing(row);
    setErrors({});
    setForm({
      code: row.code,
      name: row.name,
      type: row.type,
      parentId: row.parentId || 'org-hq',
      managerName: row.managerName,
      region: row.region,
      memberCount: row.memberCount
    });
    setDrawerOpen(true);
  };

  const handleSave = () => {
    const nextErrors: Record<string, string> = {};
    if (!form.code.trim()) {
      nextErrors.code = '请输入组织编码';
    }
    if (!form.name.trim()) {
      nextErrors.name = '请输入组织名称';
    }
    if (!form.managerName.trim()) {
      nextErrors.managerName = '请输入负责人';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    if (editing) {
      updateOrg(editing.id, {
        name: form.name.trim(),
        type: form.type,
        parentId: form.type === '总部' ? null : form.parentId,
        managerName: form.managerName.trim(),
        region: form.region.trim() || '全国',
        memberCount: Number(form.memberCount) || 0
      });
    } else {
      addOrg({
        code: form.code.trim(),
        name: form.name.trim(),
        type: form.type,
        parentId: form.type === '总部' ? null : form.parentId,
        managerName: form.managerName.trim(),
        region: form.region.trim() || '全国',
        status: '启用',
        memberCount: Number(form.memberCount) || 0
      });
    }
    setDrawerOpen(false);
  };

  const columns: ColumnDef<OrgNode>[] = [
    { key: 'code', title: '组织编码', sortable: true, render: (r) => <span className="font-mono text-slate-600">{r.code}</span> },
    { key: 'name', title: '组织名称', sortable: true, render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
    { key: 'type', title: '层级类型', sortable: true, render: (r) => r.type },
    {
      key: 'parent',
      title: '上级组织',
      sortable: true,
      sortValue: (r) => state.organizations.find((p) => p.id === r.parentId)?.name || '顶级节点',
      render: (r) => state.organizations.find((p) => p.id === r.parentId)?.name || '顶级节点'
    },
    { key: 'manager', title: '负责人', sortable: true, sortValue: (r) => r.managerName, render: (r) => r.managerName },
    { key: 'region', title: '区域', sortable: true, render: (r) => r.region },
    { key: 'members', title: '人员数', sortable: true, sortValue: (r) => r.memberCount, render: (r) => <span className="tabular-nums">{r.memberCount}</span> },
    { key: 'status', title: '状态', sortable: true, render: (r) => <StatusBadge status={r.status} /> }
  ];

  return (
    <TreeTableShell
      meta={{ id: 'tree-table', entity: 'organization', surface: 'page' }}
      title="组织架构"
      treeTitle="组织层级树"
      treeSearchPlaceholder="搜索组织名称"
      treeNodes={treeNodes}
      selectedTreeId={selectedOrgId}
      onSelectTreeNode={setSelectedOrgId}
      actions={
        <Button variant="primary" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          新增组织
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
                placeholder="搜索组织名称编码或负责人"
              />
            </div>
            <div className="w-36">
              <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="全部">全部类型</option>
                <option value="总部">总部</option>
                <option value="大区">大区</option>
                <option value="门店">门店</option>
              </Select>
            </div>
          </div>
        }
        rowActions={(row) => (
          <>
            <Button variant="link" onClick={() => openEdit(row)}>
              编辑
            </Button>
            <Button variant="link" onClick={() => toggleOrgStatus(row.id)}>
              {row.status === '启用' ? '停用' : '启用'}
            </Button>
          </>
        )}
      />

      <Drawer
        open={drawerOpen}
        title={editing ? '编辑组织节点' : '新增组织节点'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleSave}>
              保存提交
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="组织编码" required error={errors.code}>
            <Input
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
          </FormField>
          <FormField label="组织名称" required error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="例如示例门店五号"
            />
          </FormField>
          <FormField label="层级类型" required>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="总部">总部</option>
              <option value="大区">大区</option>
              <option value="门店">门店</option>
            </Select>
          </FormField>
          <FormField label="上级组织" required>
            <Select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
              {state.organizations
                .filter((o) => o.type !== '门店')
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </Select>
          </FormField>
          <FormField label="负责人" required error={errors.managerName}>
            <Input
              value={form.managerName}
              onChange={(e) => setForm({ ...form, managerName: e.target.value })}
              placeholder="输入负责人姓名"
            />
          </FormField>
          <FormField label="所属区域">
            <Input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} />
          </FormField>
        </div>
      </Drawer>
    </TreeTableShell>
  );
}
