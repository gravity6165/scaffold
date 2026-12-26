'use client';

import React, { useMemo, useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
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

type ProfileTab = '跟进记录' | '关联订单' | '历史工单' | '权限备注';

interface FollowUpItem {
  id: string;
  time: string;
  owner: string;
  channel: string;
  summary: string;
}

interface OrderRow {
  id: string;
  orderNo: string;
  productName: string;
  amount: string;
  status: string;
  createdAt: string;
}

interface TicketRow {
  id: string;
  ticketNo: string;
  subject: string;
  owner: string;
  status: string;
  updatedAt: string;
}

const INITIAL_FOLLOW_UPS: FollowUpItem[] = [
  {
    id: 'fu-1',
    time: '今天 11时20分',
    owner: '林致远',
    channel: '企业微信',
    summary: '已确认下季度增购二十个坐席包意向，对方采购部将于周五前完成内部会签'
  },
  {
    id: 'fu-2',
    time: '2026年12月18日',
    owner: '苏晴',
    channel: '线上会议',
    summary: '完成第四季度使用复盘，重点演示了跨区库存预警与审批自动化能力'
  },
  {
    id: 'fu-3',
    time: '2026年12月05日',
    owner: '林致远',
    channel: '电话回访',
    summary: '核实华东三仓接入稳定性，客户对响应效率反馈良好'
  }
];

const ORDER_ROWS: OrderRow[] = [
  {
    id: 'ord-1',
    orderNo: 'SO202612018',
    productName: '专业版年度订阅',
    amount: '128000元',
    status: '已确认',
    createdAt: '2026年12月01日'
  },
  {
    id: 'ord-2',
    orderNo: 'SO202609044',
    productName: '坐席弹性扩容包',
    amount: '24000元',
    status: '已完成',
    createdAt: '2026年09月15日'
  },
  {
    id: 'ord-3',
    orderNo: 'SO202606012',
    productName: '专属巡检服务',
    amount: '18500元',
    status: '已完成',
    createdAt: '2026年06月10日'
  },
  {
    id: 'ord-4',
    orderNo: 'SO202603007',
    productName: '数据备份增强包',
    amount: '12000元',
    status: '已完成',
    createdAt: '2026年03月22日'
  }
];

const TICKET_ROWS: TicketRow[] = [
  {
    id: 'tk-1',
    ticketNo: 'GD2026121902',
    subject: '新增财务对账人员只读账号',
    owner: '陈明远',
    status: '已完成',
    updatedAt: '2026年12月19日'
  },
  {
    id: 'tk-2',
    ticketNo: 'GD2026121208',
    subject: '月度报表导出格式调整',
    owner: '许嘉宁',
    status: '待处理',
    updatedAt: '2026年12月12日'
  },
  {
    id: 'tk-3',
    ticketNo: 'GD2026112805',
    subject: '发票抬头信息变更备案',
    owner: '苏晴',
    status: '已完成',
    updatedAt: '2026年11月28日'
  }
];

const TABS: ProfileTab[] = ['跟进记录', '关联订单', '历史工单', '权限备注'];

export default function EntityProfilePage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<ProfileTab>('跟进记录');
  const [followUps, setFollowUps] = useState<FollowUpItem[]>(INITIAL_FOLLOW_UPS);
  const [entity, setEntity] = useState({
    name: '星辰供应链集团',
    tier: '战略客户',
    status: '启用',
    contactName: '陆知行',
    phone: '138****9021',
    region: '华东大区',
    owner: '林致远',
    industry: '冷链物流与商贸'
  });

  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [draftEntity, setDraftEntity] = useState(entity);

  const [followDrawerOpen, setFollowDrawerOpen] = useState(false);
  const [followChannel, setFollowChannel] = useState('企业微信');
  const [followSummary, setFollowSummary] = useState('');

  const kpis: KpiMetric[] = useMemo(
    () => [
      { label: '累计成交额', value: '18.25万' },
      { label: '在途订单数', value: 1 },
      { label: '活跃工单数', value: 1 },
      { label: '服务满意度', value: '4.9分' }
    ],
    []
  );

  const orderColumns: ColumnDef<OrderRow>[] = [
    { key: 'orderNo', title: '订单编号', render: (r) => <span className="font-mono">{r.orderNo}</span>, sortable: true, sortValue: (r) => r.orderNo },
    { key: 'productName', title: '订阅项目', render: (r) => r.productName },
    { key: 'amount', title: '订单金额', render: (r) => <span className="tabular-nums">{r.amount}</span> },
    { key: 'status', title: '状态', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'createdAt', title: '下单日期', render: (r) => r.createdAt }
  ];

  const ticketColumns: ColumnDef<TicketRow>[] = [
    { key: 'ticketNo', title: '工单编号', render: (r) => <span className="font-mono">{r.ticketNo}</span> },
    { key: 'subject', title: '问题摘要', render: (r) => r.subject },
    { key: 'owner', title: '跟进人', render: (r) => r.owner },
    { key: 'status', title: '状态', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'updatedAt', title: '更新时间', render: (r) => r.updatedAt }
  ];

  const handleSaveProfile = () => {
    setEntity(draftEntity);
    setEditDrawerOpen(false);
    toast.success('客户档案已更新');
  };

  const handleAddFollowUp = () => {
    if (!followSummary.trim()) {
      toast.warning('请填写跟进内容');
      return;
    }
    setFollowUps((prev) => [
      {
        id: `fu-${Date.now()}`,
        time: '刚刚',
        owner: entity.owner,
        channel: followChannel,
        summary: followSummary.trim()
      },
      ...prev
    ]);
    setFollowSummary('');
    setFollowDrawerOpen(false);
    setActiveTab('跟进记录');
    toast.success('已新增跟进记录');
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="客户档案页"
        actions={
          <>
            <Button
              onClick={() => {
                setDraftEntity(entity);
                setEditDrawerOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              <span>编辑档案</span>
            </Button>
            <Button variant="primary" onClick={() => setFollowDrawerOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>新增跟进</span>
            </Button>
          </>
        }
      />

      <div className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-5">
        <div className="flex flex-col gap-[var(--layout-gap)] md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[16px] font-semibold text-[var(--brand-primary)]">
              {entity.name.slice(0, 2)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">{entity.name}</h2>
                <StatusBadge status={entity.status} />
                <span className="rounded-full border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-[12px] text-[var(--brand-primary)]">
                  {entity.tier}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-[13px] text-[var(--text-secondary)]">
                <span>主联系人 {entity.contactName}</span>
                <span>联系电话 {entity.phone}</span>
                <span>所属区域 {entity.region}</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:flex sm:items-center">
            <div>
              <div className="text-[12px] text-[var(--text-secondary)]">客户经理</div>
              <div className="font-medium text-[var(--text-primary)]">{entity.owner}</div>
            </div>
            <div>
              <div className="text-[12px] text-[var(--text-secondary)]">所属行业</div>
              <div className="font-medium text-[var(--text-primary)]">{entity.industry}</div>
            </div>
          </div>
        </div>
      </div>

      <KpiRow items={kpis} className="mb-0" />

      <div className="overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)]">
        <div className="flex flex-wrap gap-1 border-b border-[var(--border-split)] px-4 pt-2">
          {TABS.map((tab) => {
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

        <div className="p-5">
          {activeTab === '跟进记录' && (
            <div className="divide-y divide-[var(--border-split)]">
              {followUps.map((item) => (
                <div key={item.id} className="flex items-start gap-3 py-3.5 first:pt-0 last:pb-0">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--brand-primary)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-2">
                        <span className="font-medium text-[var(--text-primary)]">{item.owner}</span>
                        <span className="rounded-[4px] bg-[var(--surface-subtle)] px-1.5 py-0.5">{item.channel}</span>
                      </span>
                      <span className="tabular-nums">{item.time}</span>
                    </div>
                    <p className="text-[14px] leading-[22px] text-[var(--text-primary)]">{item.summary}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === '关联订单' && (
            <DataTable
              data={ORDER_ROWS}
              columns={orderColumns}
              rowKey={(r) => r.id}
              rowActions={(r) => (
                <Button variant="link" onClick={() => toast.info(`查看订单 ${r.orderNo}`)}>
                  查看
                </Button>
              )}
            />
          )}

          {activeTab === '历史工单' && (
            <DataTable
              data={TICKET_ROWS}
              columns={ticketColumns}
              rowKey={(r) => r.id}
              rowActions={(r) => (
                <Button variant="link" onClick={() => toast.info(`打开工单 ${r.ticketNo}`)}>
                  详情
                </Button>
              )}
            />
          )}

          {activeTab === '权限备注' && (
            <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
              <div className="border-b border-[var(--border-split)] pb-3">
                <div className="text-[12px] text-[var(--text-secondary)]">数据可见范围</div>
                <div className="mt-1 text-[14px] text-[var(--text-primary)]">华东大区及下属三个中心仓</div>
              </div>
              <div className="border-b border-[var(--border-split)] pb-3">
                <div className="text-[12px] text-[var(--text-secondary)]">对账账期约定</div>
                <div className="mt-1 text-[14px] text-[var(--text-primary)]">次月十五日前完成公户结算</div>
              </div>
              <div className="border-b border-[var(--border-split)] pb-3">
                <div className="text-[12px] text-[var(--text-secondary)]">开票资质状态</div>
                <div className="mt-1 text-[14px] text-[var(--text-primary)]">已通过增值税专用发票核验</div>
              </div>
              <div className="border-b border-[var(--border-split)] pb-3">
                <div className="text-[12px] text-[var(--text-secondary)]">专项服务备注</div>
                <div className="mt-1 text-[14px] text-[var(--text-primary)]">节假日前需提前三天同步排班保障名单</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={editDrawerOpen}
        title="编辑客户档案"
        onClose={() => setEditDrawerOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setEditDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleSaveProfile}>保存</Button>
          </div>
        }
      >
        <FormField label="客户名称" required>
          <Input
            value={draftEntity.name}
            onChange={(e) => setDraftEntity((p) => ({ ...p, name: e.target.value }))}
          />
        </FormField>
        <FormField label="客户等级">
          <Select
            value={draftEntity.tier}
            onChange={(e) => setDraftEntity((p) => ({ ...p, tier: e.target.value }))}
          >
            <option value="战略客户">战略客户</option>
            <option value="核心客户">核心客户</option>
            <option value="成长客户">成长客户</option>
          </Select>
        </FormField>
        <FormField label="主联系人">
          <Input
            value={draftEntity.contactName}
            onChange={(e) => setDraftEntity((p) => ({ ...p, contactName: e.target.value }))}
          />
        </FormField>
        <FormField label="所属区域">
          <Select
            value={draftEntity.region}
            onChange={(e) => setDraftEntity((p) => ({ ...p, region: e.target.value }))}
          >
            <option value="华东大区">华东大区</option>
            <option value="华北大区">华北大区</option>
            <option value="华南大区">华南大区</option>
          </Select>
        </FormField>
        <FormField label="客户经理">
          <Input
            value={draftEntity.owner}
            onChange={(e) => setDraftEntity((p) => ({ ...p, owner: e.target.value }))}
          />
        </FormField>
      </Drawer>

      <Drawer
        open={followDrawerOpen}
        title="新增跟进记录"
        onClose={() => setFollowDrawerOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setFollowDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleAddFollowUp}>保存跟进</Button>
          </div>
        }
      >
        <FormField label="沟通渠道">
          <Select value={followChannel} onChange={(e) => setFollowChannel(e.target.value)}>
            <option value="企业微信">企业微信</option>
            <option value="线上会议">线上会议</option>
            <option value="电话回访">电话回访</option>
            <option value="上门拜访">上门拜访</option>
          </Select>
        </FormField>
        <FormField label="跟进摘要" required>
          <Input
            value={followSummary}
            onChange={(e) => setFollowSummary(e.target.value)}
            placeholder="简述本次沟通结论与下一步安排"
          />
        </FormField>
      </Drawer>
    </div>
  );
}
