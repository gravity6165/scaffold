'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes';

interface ConfigItem {
  id: string;
  name: string;
  group: string;
  routeKey: string;
  level: number;
  enabled: boolean;
}

const INITIAL_CONFIGS: ConfigItem[] = [
  { id: 'cfg-1', name: '业务工作台', group: '核心导航', routeKey: 'workspace', level: 0, enabled: true },
  { id: 'cfg-2', name: '标准筛选列表', group: '核心导航', routeKey: 'list-table', level: 1, enabled: true },
  { id: 'cfg-3', name: '树形组织台账', group: '核心导航', routeKey: 'tree-ledger', level: 1, enabled: true },
  { id: 'cfg-4', name: '单据流转中心', group: '业务协作', routeKey: 'order-hub', level: 0, enabled: true },
  { id: 'cfg-5', name: '排程视图配置', group: '业务协作', routeKey: 'schedule-view', level: 1, enabled: false },
  { id: 'cfg-6', name: '安全与留痕', group: '系统管理', routeKey: 'security', level: 0, enabled: true }
];

export default function ConfigTreeTemplatePage() {
  const [items, setItems] = useState<ConfigItem[]>(INITIAL_CONFIGS);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState('');
  const [group, setGroup] = useState('核心导航');
  const [routeKey, setRouteKey] = useState('');
  const [level, setLevel] = useState('1');
  const [error, setError] = useState('');
  const [seq, setSeq] = useState(7);

  const toggleEnabled = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) {
      return;
    }
    setItems((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleAdd = () => {
    if (!name.trim()) {
      setError('请输入配置项名称');
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        id: `cfg-${seq}`,
        name: name.trim(),
        group,
        routeKey: routeKey.trim() || `custom-${seq}`,
        level: Number(level) || 0,
        enabled: true
      }
    ]);
    setSeq((n) => n + 1);
    setName('');
    setRouteKey('');
    setLevel('1');
    setError('');
    setDrawerOpen(false);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="树形配置管理样板"
        actions={
          <Button
            variant="primary"
            onClick={() => {
              setError('');
              setDrawerOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            新增配置项
          </Button>
        }
      />

      <div className="overflow-x-auto rounded-[var(--control-radius)] border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th className="px-4 py-2.5 font-medium text-slate-600">层级名称</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">所属分组</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">标识键</th>
              <th className="px-4 py-2.5 font-medium text-slate-600">状态</th>
              <th className="px-4 py-2.5 text-right font-medium text-slate-600">排序与启停</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item, idx) => (
              <tr key={item.id} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-medium text-slate-900">
                  <span style={{ paddingLeft: `${item.level * 24}px` }}>
                    {item.level > 0 ? '└ ' : ''}
                    {item.name}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">{item.group}</td>
                <td className="px-4 py-3 font-mono text-[12px] text-slate-500">{item.routeKey}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={item.enabled ? '启用' : '停用'} />
                </td>
                <td className="px-4 py-3">
                  <div className="inline-flex w-full items-center justify-end gap-1.5">
                    <Button
                      size="sm"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      aria-label="上移"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      aria-label="下移"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="link" onClick={() => toggleEnabled(item.id)}>
                      {item.enabled ? '停用' : '启用'}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Drawer
        open={drawerOpen}
        title="新增配置项"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button onClick={() => setDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleAdd}>
              保存配置
            </Button>
          </>
        }
      >
        <FormField label="配置名称" required error={error}>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="请输入配置名称"
          />
        </FormField>
        <FormField label="所属分组">
          <Select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="核心导航">核心导航</option>
            <option value="业务协作">业务协作</option>
            <option value="系统管理">系统管理</option>
          </Select>
        </FormField>
        <FormField label="层级深度">
          <Select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="0">一级目录</option>
            <option value="1">二级子项</option>
          </Select>
        </FormField>
        <FormField label="标识键">
          <Input
            value={routeKey}
            onChange={(e) => setRouteKey(e.target.value)}
            placeholder="请输入英文标识键"
          />
        </FormField>
      </Drawer>
    </div>
  );
}
