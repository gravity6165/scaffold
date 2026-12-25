'use client';

import { useState } from 'react';
import { RotateCcw, Save, ShieldCheck } from 'lucide-react';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';

interface RoleOption {
  id: string;
  name: string;
  scope: string;
  status: string;
}

const ROLES: RoleOption[] = [
  { id: 'role-admin', name: '系统管理员', scope: '全部数据', status: '启用' },
  { id: 'role-ops', name: '运营主管', scope: '大区数据', status: '启用' },
  { id: 'role-audit', name: '合规审阅员', scope: '只读数据', status: '启用' },
  { id: 'role-guest', name: '外部协作方', scope: '本人数据', status: '停用' }
];

const MODULES = [
  { key: 'ledger', label: '台账档案' },
  { key: 'order', label: '主从单据' },
  { key: 'schedule', label: '排期计划' },
  { key: 'config', label: '系统配置' },
  { key: 'audit', label: '审计记录' }
];

const ACTIONS = [
  { key: 'view', label: '查看' },
  { key: 'create', label: '新增' },
  { key: 'edit', label: '编辑' },
  { key: 'remove', label: '删除' },
  { key: 'export', label: '导出' }
];

type MatrixState = Record<string, Record<string, string[]>>;

const INITIAL_MATRIX: MatrixState = {
  'role-admin': {
    ledger: ['view', 'create', 'edit', 'remove', 'export'],
    order: ['view', 'create', 'edit', 'remove', 'export'],
    schedule: ['view', 'create', 'edit', 'remove', 'export'],
    config: ['view', 'create', 'edit', 'remove', 'export'],
    audit: ['view', 'export']
  },
  'role-ops': {
    ledger: ['view', 'create', 'edit', 'export'],
    order: ['view', 'create', 'edit', 'export'],
    schedule: ['view', 'create', 'edit'],
    config: ['view'],
    audit: ['view']
  },
  'role-audit': {
    ledger: ['view', 'export'],
    order: ['view', 'export'],
    schedule: ['view'],
    config: ['view'],
    audit: ['view', 'export']
  },
  'role-guest': {
    ledger: ['view'],
    order: ['view'],
    schedule: ['view'],
    config: [],
    audit: []
  }
};

function cloneMatrix(src: MatrixState): MatrixState {
  const next: MatrixState = {};
  for (const roleId of Object.keys(src)) {
    next[roleId] = {};
    for (const modKey of Object.keys(src[roleId])) {
      next[roleId][modKey] = [...src[roleId][modKey]];
    }
  }
  return next;
}

export default function PermissionMatrixTemplatePage() {
  const [selectedRoleId, setSelectedRoleId] = useState(ROLES[0].id);
  const [savedMatrix, setSavedMatrix] = useState<MatrixState>(() => cloneMatrix(INITIAL_MATRIX));
  const [draftMatrix, setDraftMatrix] = useState<MatrixState>(() => cloneMatrix(INITIAL_MATRIX));
  const [notice, setNotice] = useState('');

  const currentRole = ROLES.find((r) => r.id === selectedRoleId) ?? ROLES[0];
  const currentMap = draftMatrix[selectedRoleId] ?? {};

  const toggleAction = (modKey: string, actionKey: string) => {
    setDraftMatrix((prev) => {
      const next = cloneMatrix(prev);
      const list = next[selectedRoleId]?.[modKey] ?? [];
      next[selectedRoleId] = next[selectedRoleId] ?? {};
      next[selectedRoleId][modKey] = list.includes(actionKey)
        ? list.filter((item) => item !== actionKey)
        : [...list, actionKey];
      return next;
    });
    setNotice('');
  };

  const toggleRowAll = (modKey: string) => {
    const allKeys = ACTIONS.map((a) => a.key);
    const current = currentMap[modKey] ?? [];
    const hasAll = current.length === allKeys.length;
    setDraftMatrix((prev) => {
      const next = cloneMatrix(prev);
      next[selectedRoleId] = next[selectedRoleId] ?? {};
      next[selectedRoleId][modKey] = hasAll ? [] : allKeys;
      return next;
    });
    setNotice('');
  };

  const handleSave = () => {
    setSavedMatrix(cloneMatrix(draftMatrix));
    setNotice(`已保存 ${currentRole.name} 权限配置`);
  };

  const handleReset = () => {
    setDraftMatrix(cloneMatrix(savedMatrix));
    setNotice('已重置为上次保存配置');
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="权限矩阵"
        actions={
          <>
            <Button onClick={handleReset}>
              <RotateCcw className="h-4 w-4" />
              重置
            </Button>
            <Button variant="primary" onClick={handleSave}>
              <Save className="h-4 w-4" />
              保存授权
            </Button>
          </>
        }
      />

      {notice && (
        <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white p-3 lg:col-span-4 xl:col-span-3">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2 text-[14px] font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-[#1677FF]" />
            <span>角色列表</span>
          </div>
          <div className="space-y-1.5">
            {ROLES.map((role) => {
              const active = role.id === selectedRoleId;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoleId(role.id);
                    setNotice('');
                  }}
                  className={`flex w-full items-center justify-between rounded-[var(--control-radius)] border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-blue-300 bg-blue-50 text-[#1677FF]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium">{role.name}</div>
                    <div className="text-[12px] text-slate-500">{role.scope}</div>
                  </div>
                  <StatusBadge status={role.status} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 rounded-[var(--control-radius)] border border-slate-200 bg-white lg:col-span-8 xl:col-span-9">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="text-[14px] font-semibold text-slate-900">
              {currentRole.name} 模块授权矩阵
            </div>
            <span className="text-[12px] text-slate-500">数据范围 {currentRole.scope}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-2.5 font-medium text-slate-600">功能模块</th>
                  {ACTIONS.map((action) => (
                    <th key={action.key} className="px-4 py-2.5 text-center font-medium text-slate-600">
                      {action.label}
                    </th>
                  ))}
                  <th className="px-4 py-2.5 text-right font-medium text-slate-600">快捷操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {MODULES.map((mod) => {
                  const granted = currentMap[mod.key] ?? [];
                  const allChecked = granted.length === ACTIONS.length;
                  return (
                    <tr key={mod.key} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-slate-900">{mod.label}</td>
                      {ACTIONS.map((action) => (
                        <td key={action.key} className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`${mod.label} ${action.label}`}
                            checked={granted.includes(action.key)}
                            onChange={() => toggleAction(mod.key, action.key)}
                            className="h-4 w-4 cursor-pointer accent-[#1677FF]"
                          />
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right">
                        <Button variant="link" onClick={() => toggleRowAll(mod.key)}>
                          {allChecked ? '清空' : '全选'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
