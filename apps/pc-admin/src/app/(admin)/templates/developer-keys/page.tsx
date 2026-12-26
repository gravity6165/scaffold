'use client';

import React, { useMemo, useState } from 'react';
import { Copy, Plus } from 'lucide-react';
import { DataTable, KpiRow, type ColumnDef, type KpiMetric } from '@/components/ui/DataTable';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

interface ApiKeyRow {
  id: string;
  name: string;
  maskedKey: string;
  scope: string;
  lastUsed: string;
  status: string;
}

interface WebhookRow {
  id: string;
  endpointName: string;
  url: string;
  eventCount: number;
  status: string;
  lastDelivery: string;
}

const INITIAL_KEYS: ApiKeyRow[] = [
  {
    id: 'key-1',
    name: '总部报表同步密钥',
    maskedKey: 'sk_live_****8f2a',
    scope: '只读报表',
    lastUsed: '今天 14时10分',
    status: '启用'
  },
  {
    id: 'key-2',
    name: '门店订单推送密钥',
    maskedKey: 'sk_live_****3d91',
    scope: '读写订单',
    lastUsed: '今天 13时52分',
    status: '启用'
  },
  {
    id: 'key-3',
    name: '财务对账归档密钥',
    maskedKey: 'sk_live_****7c04',
    scope: '只读账单',
    lastUsed: '昨天 22时15分',
    status: '启用'
  },
  {
    id: 'key-4',
    name: '旧版联调测试密钥',
    maskedKey: 'sk_test_****1a55',
    scope: '沙箱测试',
    lastUsed: '2026年11月30日',
    status: '停用'
  }
];

const INITIAL_WEBHOOKS: WebhookRow[] = [
  {
    id: 'wh-1',
    endpointName: '订单状态变更通知',
    url: 'https://ops.example.com/hooks/orders',
    eventCount: 4,
    status: '启用',
    lastDelivery: '今天 14时15分 成功'
  },
  {
    id: 'wh-2',
    endpointName: '审批结果回调',
    url: 'https://ops.example.com/hooks/approvals',
    eventCount: 3,
    status: '启用',
    lastDelivery: '今天 12时40分 成功'
  },
  {
    id: 'wh-3',
    endpointName: '库存预警推送',
    url: 'https://wms.example.com/hooks/alerts',
    eventCount: 2,
    status: '待处理',
    lastDelivery: '昨天 18时05分 重试中'
  }
];

const DELIVERY_LOGS = [
  { id: 'log-1', time: '今天 14时15分', eventName: '订单已确认', result: '成功', cost: '142毫秒' },
  { id: 'log-2', time: '今天 13时50分', eventName: '订单已发货', result: '成功', cost: '168毫秒' },
  { id: 'log-3', time: '今天 11时22分', eventName: '退款已提交', result: '成功', cost: '195毫秒' }
];

export default function DeveloperKeysPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<'密钥列表' | '回调端点'>('密钥列表');
  const [keys, setKeys] = useState<ApiKeyRow[]>(INITIAL_KEYS);
  const [webhooks] = useState<WebhookRow[]>(INITIAL_WEBHOOKS);

  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyScope, setKeyScope] = useState('只读报表');
  const [keyExpiry, setKeyExpiry] = useState('长期有效');
  const [keyRemark, setKeyRemark] = useState('');

  const [logDrawerOpen, setLogDrawerOpen] = useState(false);
  const [selectedWebhook, setSelectedWebhook] = useState<WebhookRow | null>(null);

  const kpis: KpiMetric[] = useMemo(
    () => [
      { label: '活跃密钥数', value: keys.filter((k) => k.status === '启用').length },
      { label: '今日调用次数', value: '18.4万' },
      { label: '回调成功率', value: '99.6%' },
      { label: '近七日异常', value: 2 }
    ],
    [keys]
  );

  const handleCopyKey = async (masked: string) => {
    try {
      await navigator.clipboard.writeText(masked);
    } catch {
      return;
    }
    toast.success('已复制密钥标识');
  };

  const handleRotate = (id: string) => {
    const suffix = Math.random().toString(16).slice(2, 6);
    setKeys((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, maskedKey: `sk_live_****${suffix}`, status: '启用', lastUsed: '刚刚轮换' } : item
      )
    );
    toast.success('密钥已轮换更新');
  };

  const handleRevoke = (id: string) => {
    setKeys((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: '停用' } : item))
    );
    toast.warning('密钥已吊销失效');
  };

  const handleCreateKey = () => {
    if (!keyName.trim()) {
      toast.warning('请输入密钥名称');
      return;
    }
    const suffix = Math.random().toString(16).slice(2, 6);
    setKeys((prev) => [
      {
        id: `key-${Date.now()}`,
        name: keyName.trim(),
        maskedKey: `sk_live_****${suffix}`,
        scope: keyScope,
        lastUsed: '尚未调用',
        status: '启用'
      },
      ...prev
    ]);
    setKeyName('');
    setKeyRemark('');
    setCreateOpen(false);
    setActiveTab('密钥列表');
    toast.success('已创建新密钥');
  };

  const keyColumns: ColumnDef<ApiKeyRow>[] = [
    { key: 'name', title: '密钥名称', render: (r) => <span className="font-medium">{r.name}</span>, sortable: true, sortValue: (r) => r.name },
    {
      key: 'maskedKey',
      title: '密钥标识',
      render: (r) => (
        <span className="inline-flex items-center gap-2 font-mono text-[13px]">
          <span>{r.maskedKey}</span>
          <button
            type="button"
            onClick={() => handleCopyKey(r.maskedKey)}
            aria-label="复制密钥"
            className="text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </span>
      )
    },
    { key: 'scope', title: '权限范围', render: (r) => r.scope },
    { key: 'lastUsed', title: '最近调用', render: (r) => r.lastUsed },
    { key: 'status', title: '状态', render: (r) => <StatusBadge status={r.status} /> }
  ];

  const webhookColumns: ColumnDef<WebhookRow>[] = [
    { key: 'endpointName', title: '端点名称', render: (r) => <span className="font-medium">{r.endpointName}</span> },
    { key: 'url', title: '回调地址', render: (r) => <span className="font-mono text-[12px]">{r.url}</span> },
    { key: 'eventCount', title: '订阅事件', render: (r) => `${r.eventCount} 项` },
    { key: 'status', title: '状态', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'lastDelivery', title: '最近投递', render: (r) => r.lastDelivery }
  ];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="开发者密钥"
        actions={
          <Button variant="primary" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>创建密钥</span>
          </Button>
        }
      />

      <KpiRow items={kpis} variant="strip" className="mb-0" />

      <div className="overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)]">
        <div className="flex gap-1 border-b border-[var(--border-split)] px-4 pt-2">
          {(['密钥列表', '回调端点'] as const).map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'border-b-2 px-3 py-2.5 text-[14px] transition-colors',
                  active
                    ? 'border-[var(--brand-primary)] font-medium text-[var(--brand-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {activeTab === '密钥列表' ? (
            <DataTable
              data={keys}
              columns={keyColumns}
              rowKey={(r) => r.id}
              rowActions={(r) => (
                <div className="flex items-center gap-3">
                  <Button variant="link" onClick={() => handleRotate(r.id)}>
                    轮换
                  </Button>
                  <Button
                    variant="danger-link"
                    disabled={r.status === '停用'}
                    onClick={() => handleRevoke(r.id)}
                  >
                    吊销
                  </Button>
                </div>
              )}
            />
          ) : (
            <DataTable
              data={webhooks}
              columns={webhookColumns}
              rowKey={(r) => r.id}
              rowActions={(r) => (
                <Button
                  variant="link"
                  onClick={() => {
                    setSelectedWebhook(r);
                    setLogDrawerOpen(true);
                  }}
                >
                  投递日志
                </Button>
              )}
            />
          )}
        </div>
      </div>

      <Drawer
        open={createOpen}
        title="创建访问密钥"
        onClose={() => setCreateOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setCreateOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleCreateKey}>确认创建</Button>
          </div>
        }
      >
        <FormField label="密钥名称" required>
          <Input value={keyName} onChange={(e) => setKeyName(e.target.value)} placeholder="输入用途标识" />
        </FormField>
        <FormField label="权限范围">
          <Select value={keyScope} onChange={(e) => setKeyScope(e.target.value)}>
            <option value="只读报表">只读报表</option>
            <option value="读写订单">读写订单</option>
            <option value="只读账单">只读账单</option>
            <option value="沙箱测试">沙箱测试</option>
          </Select>
        </FormField>
        <FormField label="有效期">
          <Select value={keyExpiry} onChange={(e) => setKeyExpiry(e.target.value)}>
            <option value="长期有效">长期有效</option>
            <option value="九十天">九十天</option>
            <option value="三十天">三十天</option>
          </Select>
        </FormField>
        <FormField label="用途说明">
          <Input value={keyRemark} onChange={(e) => setKeyRemark(e.target.value)} placeholder="可选填写负责人或用途" />
        </FormField>
      </Drawer>

      <Drawer
        open={logDrawerOpen}
        title={selectedWebhook ? `投递日志 ${selectedWebhook.endpointName}` : '投递日志'}
        onClose={() => setLogDrawerOpen(false)}
        footer={
          <div className="flex justify-end">
            <Button onClick={() => setLogDrawerOpen(false)}>关闭</Button>
          </div>
        }
      >
        <div className="divide-y divide-[var(--border-split)] rounded-[6px] border border-[var(--border-split)]">
          {DELIVERY_LOGS.map((log) => (
            <div key={log.id} className="flex items-center justify-between px-3.5 py-3 text-[13px]">
              <div>
                <div className="font-medium text-[var(--text-primary)]">{log.eventName}</div>
                <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">{log.time}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">{log.cost}</span>
                <StatusBadge status={log.result} />
              </div>
            </div>
          ))}
        </div>
      </Drawer>
    </div>
  );
}
