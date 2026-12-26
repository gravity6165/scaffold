'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FolderTree, Plus } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes';

interface OrgTreeNode {
  id: string;
  name: string;
  parentId: string | null;
  level: string;
  manager: string;
  status: string;
}

interface LedgerMember {
  id: string;
  code: string;
  name: string;
  orgId: string;
  position: string;
  contact: string;
  status: string;
  updatedAt: string;
}

const INITIAL_NODES: OrgTreeNode[] = [
  { id: 'n-root', name: '集团总部', parentId: null, level: '一级', manager: '陆沉舟', status: '启用' },
  { id: 'n-east', name: '华东运营中心', parentId: 'n-root', level: '二级', manager: '陈思远', status: '启用' },
  { id: 'n-east-sh', name: '上海业务组', parentId: 'n-east', level: '三级', manager: '苏婉晴', status: '启用' },
  { id: 'n-east-hz', name: '杭州业务组', parentId: 'n-east', level: '三级', manager: '顾行之', status: '启用' },
  { id: 'n-south', name: '华南运营中心', parentId: 'n-root', level: '二级', manager: '林嘉禾', status: '启用' },
  { id: 'n-south-sz', name: '深圳保障组', parentId: 'n-south', level: '三级', manager: '何予初', status: '启用' },
  { id: 'n-north', name: '华北运营中心', parentId: 'n-root', level: '二级', manager: '周明哲', status: '启用' }
];

const INITIAL_MEMBERS: LedgerMember[] = [
  { id: 'm-1', code: 'MBR-001', name: '陆沉舟', orgId: 'n-root', position: '运营总监', contact: '13800001001', status: '启用', updatedAt: '2026-06-18' },
  { id: 'm-2', code: 'MBR-002', name: '陈思远', orgId: 'n-east', position: '区域负责人', contact: '13800001002', status: '启用', updatedAt: '2026-06-17' },
  { id: 'm-3', code: 'MBR-003', name: '苏婉晴', orgId: 'n-east-sh', position: '项目主管', contact: '13800001003', status: '启用', updatedAt: '2026-06-16' },
  { id: 'm-4', code: 'MBR-004', name: '顾行之', orgId: 'n-east-hz', position: '业务专员', contact: '13800001004', status: '启用', updatedAt: '2026-06-15' },
  { id: 'm-5', code: 'MBR-005', name: '林嘉禾', orgId: 'n-south', position: '区域负责人', contact: '13800001005', status: '启用', updatedAt: '2026-06-14' },
  { id: 'm-6', code: 'MBR-006', name: '何予初', orgId: 'n-south-sz', position: '现场协调', contact: '13800001006', status: '停用', updatedAt: '2026-06-11' },
  { id: 'm-7', code: 'MBR-007', name: '周明哲', orgId: 'n-north', position: '区域负责人', contact: '13800001007', status: '启用', updatedAt: '2026-06-10' }
];

export default function TreeLedgerTemplatePage() {
  const [nodes, setNodes] = useState<OrgTreeNode[]>(INITIAL_NODES);
  const [members] = useState<LedgerMember[]>(INITIAL_MEMBERS);
  const [selectedNodeId, setSelectedNodeId] = useState('n-root');
  const [expandedIds, setExpandedIds] = useState<string[]>(['n-root', 'n-east', 'n-south']);
  const [keyword, setKeyword] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [childName, setChildName] = useState('');
  const [childManager, setChildManager] = useState('');
  const [childStatus, setChildStatus] = useState('启用');
  const [formError, setFormError] = useState('');
  const [seq, setSeq] = useState(1);

  const nodeMap = useMemo(() => {
    const map = new Map<string, OrgTreeNode>();
    for (const node of nodes) {
      map.set(node.id, node);
    }
    return map;
  }, [nodes]);

  const collectDescendantIds = (rootId: string): Set<string> => {
    const result = new Set<string>([rootId]);
    const queue = [rootId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const node of nodes) {
        if (node.parentId === current && !result.has(node.id)) {
          result.add(node.id);
          queue.push(node.id);
        }
      }
    }
    return result;
  };

  const filteredMembers = useMemo(() => {
    const allowedIds = collectDescendantIds(selectedNodeId);
    const q = keyword.trim().toLowerCase();
    return members.filter((member) => {
      if (!allowedIds.has(member.orgId)) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        member.code.toLowerCase().includes(q) ||
        member.name.toLowerCase().includes(q) ||
        member.position.toLowerCase().includes(q)
      );
    });
  }, [members, selectedNodeId, keyword, nodes]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const renderTree = (parentId: string | null, depth: number) => {
    const children = nodes.filter((n) => n.parentId === parentId);
    return children.map((node) => {
      const hasChildren = nodes.some((n) => n.parentId === node.id);
      const isExpanded = expandedIds.includes(node.id);
      const isSelected = selectedNodeId === node.id;
      const count = members.filter((m) => collectDescendantIds(node.id).has(m.orgId)).length;
      return (
        <div key={node.id}>
          <div
            className={`flex items-center justify-between rounded-[var(--control-radius)] px-2 py-1.5 text-[13px] transition-colors cursor-pointer ${
              isSelected
                ? 'bg-blue-50 font-medium text-[#1677FF]'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
            style={{ paddingLeft: `${depth * 14 + 8}px` }}
            onClick={() => setSelectedNodeId(node.id)}
          >
            <div className="flex min-w-0 items-center gap-1.5">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.id);
                  }}
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded hover:bg-slate-200/70"
                >
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" />
                  )}
                </button>
              ) : (
                <span className="inline-block h-4 w-4 shrink-0" />
              )}
              <span className="truncate">{node.name}</span>
            </div>
            <span className="ml-2 shrink-0 text-[12px] text-slate-400 tabular-nums">{count}</span>
          </div>
          {hasChildren && isExpanded && renderTree(node.id, depth + 1)}
        </div>
      );
    });
  };

  const handleAddChild = () => {
    if (!childName.trim()) {
      setFormError('请输入子级名称');
      return;
    }
    const parent = nodeMap.get(selectedNodeId);
    const nextLevel = parent?.level === '一级' ? '二级' : parent?.level === '二级' ? '三级' : '四级';
    const nextId = `n-custom-${seq}`;
    setNodes((prev) => [
      ...prev,
      {
        id: nextId,
        name: childName.trim(),
        parentId: selectedNodeId,
        level: nextLevel,
        manager: childManager.trim() || '待指派',
        status: childStatus
      }
    ]);
    setExpandedIds((prev) => (prev.includes(selectedNodeId) ? prev : [...prev, selectedNodeId]));
    setSeq((n) => n + 1);
    setChildName('');
    setChildManager('');
    setChildStatus('启用');
    setFormError('');
    setDrawerOpen(false);
  };

  const columns: ColumnDef<LedgerMember>[] = [
    {
      key: 'code',
      title: '编号',
      sortable: true,
      render: (row) => <span className="font-mono text-[13px] text-[#1677FF]">{row.code}</span>
    },
    {
      key: 'name',
      title: '姓名',
      sortable: true,
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>
    },
    {
      key: 'orgId',
      title: '所属节点',
      sortable: true,
      sortValue: (row) => nodeMap.get(row.orgId)?.name ?? '未分配',
      render: (row) => nodeMap.get(row.orgId)?.name ?? '未分配'
    },
    {
      key: 'position',
      title: '岗位',
      sortable: true,
      render: (row) => row.position
    },
    {
      key: 'contact',
      title: '联系方式',
      render: (row) => <span className="tabular-nums text-slate-600">{row.contact}</span>
    },
    {
      key: 'status',
      title: '状态',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'updatedAt',
      title: '更新日期',
      sortable: true,
      render: (row) => <span className="tabular-nums text-slate-500">{row.updatedAt}</span>
    }
  ];

  const activeNode = nodeMap.get(selectedNodeId);

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="左树右表页"
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setFormError('');
              setDrawerOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            新增子节点
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white p-3 lg:col-span-4 xl:col-span-3">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2 text-[14px] font-semibold text-slate-900">
            <FolderTree className="h-4 w-4 text-[#1677FF]" />
            <span>组织层级树</span>
          </div>
          <div className="space-y-0.5">{renderTree(null, 0)}</div>
        </div>

        <div className="min-w-0 lg:col-span-8 xl:col-span-9">
          <DataTable
            columns={columns}
            data={filteredMembers}
            filterToolbar={
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-60">
                  <Input
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="检索编号姓名或岗位"
                  />
                </div>
                <div className="flex items-center gap-2 text-[13px] text-slate-600">
                  <span>当前节点</span>
                  <span className="font-semibold text-slate-900">{activeNode?.name}</span>
                  {activeNode && <StatusBadge status={activeNode.status} />}
                </div>
              </div>
            }
          />
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        title="新增子节点"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleAddChild}>
              确定添加
            </Button>
          </>
        }
      >
        <div className="rounded-[var(--control-radius)] bg-slate-50 px-3 py-2 text-[13px] text-slate-600">
          上级节点 {activeNode?.name}
        </div>
        <FormField label="节点名称" required error={formError}>
          <Input
            value={childName}
            onChange={(e) => {
              setChildName(e.target.value);
              setFormError('');
            }}
            placeholder="请输入节点名称"
          />
        </FormField>
        <FormField label="负责人">
          <Input
            value={childManager}
            onChange={(e) => setChildManager(e.target.value)}
            placeholder="请输入负责人姓名"
          />
        </FormField>
        <FormField label="状态">
          <Select value={childStatus} onChange={(e) => setChildStatus(e.target.value)}>
            <option value="启用">启用</option>
            <option value="停用">停用</option>
          </Select>
        </FormField>
      </Drawer>
    </div>
  );
}
