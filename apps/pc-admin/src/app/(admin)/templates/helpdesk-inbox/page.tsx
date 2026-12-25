'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageSquareText,
  Plus,
  Search,
  Send,
  UserCheck,
  X
} from 'lucide-react';
import { Button, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

type TicketStatus = '待回复' | '处理中' | '已解决';
type ChannelType = '小程序' | '网页客服' | '企业微信';
type PriorityType = '高优' | '中优' | '低优';
type CategoryType = '开票售后' | '物流配送' | '营销核销' | '对账结算';

interface TicketMessage {
  id: string;
  sender: 'customer' | 'agent' | 'note';
  author: string;
  text: string;
  time: string;
}

interface TicketItem {
  id: string;
  code: string;
  customerName: string;
  maskedPhone: string;
  memberTier: string;
  orderCount: number;
  subject: string;
  channel: ChannelType;
  priority: PriorityType;
  category: CategoryType;
  status: TicketStatus;
  unread: boolean;
  updatedAt: string;
  tags: string[];
  messages: TicketMessage[];
}

const INITIAL_TICKETS: TicketItem[] = [
  {
    id: 'tk-101',
    code: 'GD2026122301',
    customerName: '林语嫣',
    maskedPhone: '138****6214',
    memberTier: '黑金会员',
    orderCount: 28,
    subject: '订单发票抬头需要变更为公司全称',
    channel: '小程序',
    priority: '高优',
    category: '开票售后',
    status: '待回复',
    unread: true,
    updatedAt: '14时12分',
    tags: ['高频复购', '发票加急'],
    messages: [
      {
        id: 'tm-1',
        sender: 'customer',
        author: '林语嫣',
        text: '你好，我昨天下的三单需要统一开具公司专票，刚才提交误填成了个人抬头，麻烦帮忙退回重开。',
        time: '14时08分'
      },
      {
        id: 'tm-2',
        sender: 'note',
        author: '值班专员陈航',
        text: '已核对后台三笔订单均处于可作废状态，确认税号无误后即可重新开票。',
        time: '14时10分'
      }
    ]
  },
  {
    id: 'tk-102',
    code: 'GD2026122302',
    customerName: '周明轩',
    maskedPhone: '139****4408',
    memberTier: '铂金会员',
    orderCount: 15,
    subject: '预约上门配送时间申请顺延两天',
    channel: '企业微信',
    priority: '中优',
    category: '物流配送',
    status: '处理中',
    unread: false,
    updatedAt: '13时35分',
    tags: ['冷链配送'],
    messages: [
      {
        id: 'tm-3',
        sender: 'customer',
        author: '周明轩',
        text: '临时出差两天，想把原定明天的冷链包裹改到本周五下午送达。',
        time: '13时20分'
      },
      {
        id: 'tm-4',
        sender: 'agent',
        author: '我',
        text: '收到，已帮您通知华东中心仓拦截改期，确认新配送时间后第一时间回复您。',
        time: '13时35分'
      }
    ]
  },
  {
    id: 'tk-103',
    code: 'GD2026122303',
    customerName: '苏念安',
    maskedPhone: '186****9051',
    memberTier: '普通会员',
    orderCount: 3,
    subject: '新客专享券结算时未自动抵扣',
    channel: '网页客服',
    priority: '低优',
    category: '营销核销',
    status: '已解决',
    unread: false,
    updatedAt: '11时02分',
    tags: ['优惠券'],
    messages: [
      {
        id: 'tm-5',
        sender: 'customer',
        author: '苏念安',
        text: '领了满两百减三十的券，为什么付款页没有勾选上。',
        time: '10时55分'
      },
      {
        id: 'tm-6',
        sender: 'agent',
        author: '我',
        text: '该商品为特价活动款不参与叠加，已为您补发一张通用立减券，请注意查收。',
        time: '11时02分'
      }
    ]
  },
  {
    id: 'tk-104',
    code: 'GD2026122304',
    customerName: '顾景行',
    maskedPhone: '150****7123',
    memberTier: '黑金会员',
    orderCount: 41,
    subject: '企业采购对账单需要补盖电子章',
    channel: '企业微信',
    priority: '高优',
    category: '对账结算',
    status: '待回复',
    unread: true,
    updatedAt: '10时40分',
    tags: ['大客户', '财务对账'],
    messages: [
      {
        id: 'tm-7',
        sender: 'customer',
        author: '顾景行',
        text: '第四季度结算资料需要一份带电子公章的汇总对账单，烦请今天下班前发出。',
        time: '10时40分'
      }
    ]
  }
];

const STATUS_TABS: Array<'全部' | TicketStatus> = ['全部', '待回复', '处理中', '已解决'];
const PRIORITY_OPTIONS: PriorityType[] = ['高优', '中优', '低优'];
const CATEGORY_OPTIONS: CategoryType[] = ['开票售后', '物流配送', '营销核销', '对账结算'];
const STATUS_OPTIONS: TicketStatus[] = ['待回复', '处理中', '已解决'];
const QUICK_REPLIES = [
  '已收到您的反馈，正在为您加急核实处理。',
  '麻烦补充一下具体订单编号，方便我为您快速定位。',
  '已完成变更操作，请刷新页面确认最新状态。'
];

export default function HelpdeskInboxPage() {
  const toast = useToast();
  const [tickets, setTickets] = useState<TicketItem[]>(INITIAL_TICKETS);
  const [activeId, setActiveId] = useState<string>(INITIAL_TICKETS[0].id);
  const [statusTab, setStatusTab] = useState<'全部' | TicketStatus>('全部');
  const [keyword, setKeyword] = useState('');
  const [replyMode, setReplyMode] = useState<'回复客户' | '内部备注'>('回复客户');
  const [replyDraft, setReplyDraft] = useState('');
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [newTag, setNewTag] = useState('');

  const filteredTickets = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusTab !== '全部' && ticket.status !== statusTab) {
        return false;
      }
      if (
        q &&
        !ticket.customerName.toLowerCase().includes(q) &&
        !ticket.subject.toLowerCase().includes(q) &&
        !ticket.code.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tickets, statusTab, keyword]);

  const activeTicket =
    filteredTickets.find((t) => t.id === activeId) ||
    tickets.find((t) => t.id === activeId) ||
    filteredTickets[0] ||
    null;

  const handleSelectTicket = (id: string) => {
    setActiveId(id);
    setQuickReplyOpen(false);
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, unread: false } : t)));
  };

  const updateActiveTicket = (patch: Partial<TicketItem>) => {
    if (!activeTicket) {
      return;
    }
    setTickets((prev) => prev.map((t) => (t.id === activeTicket.id ? { ...t, ...patch } : t)));
  };

  const handleSendMessage = () => {
    const text = replyDraft.trim();
    if (!activeTicket || !text) {
      return;
    }
    const newMsg: TicketMessage = {
      id: `tm-${Date.now()}`,
      sender: replyMode === '内部备注' ? 'note' : 'agent',
      author: replyMode === '内部备注' ? '内部备注' : '我',
      text,
      time: '刚刚'
    };
    setTickets((prev) =>
      prev.map((t) =>
        t.id === activeTicket.id
          ? {
              ...t,
              unread: false,
              updatedAt: '刚刚',
              status: replyMode === '回复客户' && t.status === '待回复' ? '处理中' : t.status,
              messages: [...t.messages, newMsg]
            }
          : t
      )
    );
    setReplyDraft('');
    setQuickReplyOpen(false);
    toast.success(replyMode === '内部备注' ? '已添加内部备注' : '回复已发送');
  };

  const handleMarkResolved = () => {
    if (!activeTicket) {
      return;
    }
    updateActiveTicket({ status: '已解决', unread: false });
    toast.success('工单已标记为已解决');
  };

  const handleAssign = () => {
    if (!activeTicket) {
      return;
    }
    toast.info(`已转派工单 ${activeTicket.code} 给资深专员`);
  };

  const handleAddTag = () => {
    const clean = newTag.trim();
    if (!clean || !activeTicket) {
      return;
    }
    if (activeTicket.tags.includes(clean)) {
      setNewTag('');
      return;
    }
    updateActiveTicket({ tags: [...activeTicket.tags, clean] });
    setNewTag('');
  };

  const handleRemoveTag = (tag: string) => {
    if (!activeTicket) {
      return;
    }
    updateActiveTicket({ tags: activeTicket.tags.filter((item) => item !== tag) });
  };

  const priorityDot = (p: PriorityType) =>
    p === '高优' ? 'bg-rose-500' : p === '中优' ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div
      data-testid="helpdesk-workspace"
      className="grid h-[calc(100vh-144px)] min-h-[560px] grid-cols-1 divide-y divide-[var(--border-split)] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card lg:grid-cols-[272px_minmax(0,1fr)_272px] lg:divide-x lg:divide-y-0"
    >
      <div className="flex min-h-0 flex-col overflow-hidden bg-[var(--surface-card)]">
        <div className="shrink-0 space-y-2 border-b border-[var(--border-split)] p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索客户或工单号"
              className="h-8 pl-8 text-[12px]"
            />
          </div>
          <div className="grid h-8 grid-cols-4 rounded-[6px] bg-[var(--surface-subtle)] p-0.5">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={cn(
                    'rounded-[4px] text-[12px] leading-[16px] transition-colors',
                    active
                      ? 'bg-[var(--surface-card)] font-medium text-[var(--brand-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 divide-y divide-[var(--border-split)] overflow-y-auto">
          {filteredTickets.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[var(--text-secondary)]">
              暂无匹配会话
            </div>
          ) : (
            filteredTickets.map((ticket) => {
              const active = activeTicket?.id === ticket.id;
              return (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => handleSelectTicket(ticket.id)}
                  className={cn(
                    'w-full px-3 py-2.5 text-left transition-colors',
                    active ? 'bg-[var(--brand-primary-soft)]' : 'hover:bg-[var(--surface-subtle)]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-[var(--text-primary)]">
                      {ticket.unread && (
                        <span
                          className="h-2 w-2 shrink-0 rounded-full bg-[var(--brand-primary)]"
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{ticket.customerName}</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {ticket.updatedAt}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[12px] text-[var(--text-secondary)]">
                    {ticket.subject}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span className="rounded-[4px] bg-[var(--surface-subtle)] px-1.5 py-0.5">
                      {ticket.channel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${priorityDot(ticket.priority)}`}
                        aria-hidden="true"
                      />
                      <span>{ticket.priority}</span>
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--surface-card)]">
        {!activeTicket ? (
          <div className="flex flex-1 items-center justify-center text-[14px] text-[var(--text-secondary)]">
            请选择左侧会话
          </div>
        ) : (
          <>
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-split)] px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                    {activeTicket.subject}
                  </span>
                  <StatusBadge status={activeTicket.status} />
                </div>
                <div className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                  工单编号 {activeTicket.code} 来自 {activeTicket.channel}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button size="sm" onClick={handleAssign} className="h-8 text-[12px]">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>转派专员</span>
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={handleMarkResolved}
                  className="h-8 text-[12px]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>标记已解决</span>
                </Button>
              </div>
            </div>

            <div className="scrollbar-thin min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {activeTicket.messages.map((msg) => {
                if (msg.sender === 'note') {
                  return (
                    <div
                      key={msg.id}
                      className="rounded-[8px] border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] text-[var(--text-primary)]"
                    >
                      <div className="mb-1 flex items-center justify-between text-[11px] text-amber-700">
                        <span>内部协作备注 {msg.author}</span>
                        <span className="tabular-nums">{msg.time}</span>
                      </div>
                      <div>{msg.text}</div>
                    </div>
                  );
                }
                const isAgent = msg.sender === 'agent';
                return (
                  <div
                    key={msg.id}
                    className={cn('flex flex-col gap-1', isAgent ? 'items-end' : 'items-start')}
                  >
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {msg.author} {msg.time}
                    </div>
                    <div
                      className={cn(
                        'max-w-[78%] rounded-[10px] px-3.5 py-2 text-[14px] leading-[22px]',
                        isAgent
                          ? 'bg-[var(--brand-primary)] text-white'
                          : 'border border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                      )}
                    >
                      {msg.text}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative shrink-0 border-t border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="inline-flex h-8 rounded-[6px] bg-[var(--surface-subtle)] p-0.5">
                  {(['回复客户', '内部备注'] as const).map((mode) => {
                    const active = replyMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setReplyMode(mode)}
                        className={cn(
                          'rounded-[4px] px-2.5 text-[12px] transition-colors',
                          active
                            ? 'bg-[var(--surface-card)] font-medium text-[var(--brand-primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        )}
                      >
                        {mode}
                      </button>
                    );
                  })}
                </div>

                <div className="relative">
                  <Button
                    size="sm"
                    onClick={() => setQuickReplyOpen((prev) => !prev)}
                    className="h-8 text-[12px]"
                  >
                    <MessageSquareText className="h-3.5 w-3.5" />
                    <span>常用话术</span>
                  </Button>

                  {quickReplyOpen && (
                    <div className="absolute bottom-10 right-0 z-20 w-[300px] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card">
                      <div className="flex items-center justify-between border-b border-[var(--border-split)] px-3 py-2 text-[12px] font-medium text-[var(--text-primary)]">
                        <span>选择常用话术</span>
                        <button
                          type="button"
                          onClick={() => setQuickReplyOpen(false)}
                          aria-label="关闭常用话术"
                          className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="divide-y divide-[var(--border-split)]">
                        {QUICK_REPLIES.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              setReplyDraft(item);
                              setQuickReplyOpen(false);
                            }}
                            className="block w-full px-3 py-2 text-left text-[12px] leading-[18px] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div
                className={cn(
                  'rounded-[8px] border px-3 py-2',
                  replyMode === '内部备注'
                    ? 'border-amber-200 bg-amber-50'
                    : 'border-[var(--border-color)] bg-[var(--surface-card)] focus-within:border-[var(--brand-primary)]'
                )}
              >
                <textarea
                  rows={2}
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={
                    replyMode === '内部备注'
                      ? '输入仅内部可见的协作备注'
                      : '输入回复内容 按回车发送'
                  }
                  className="w-full resize-none bg-transparent text-[13px] leading-[20px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
                />
                <div className="mt-1.5 flex justify-end">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={!replyDraft.trim()}
                    onClick={handleSendMessage}
                    className="h-8 text-[12px]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{replyMode === '内部备注' ? '保存备注' : '发送回复'}</span>
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="scrollbar-thin min-h-0 overflow-y-auto bg-[var(--surface-card)] p-4">
        {!activeTicket ? (
          <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">
            暂无客户信息
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 border-b border-[var(--border-split)] pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[14px] font-semibold text-[var(--brand-primary)]">
                {activeTicket.customerName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                  {activeTicket.customerName}
                </div>
                <div className="mt-0.5 inline-flex items-center rounded-[4px] bg-[var(--brand-primary-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--brand-primary)]">
                  {activeTicket.memberTier}
                </div>
              </div>
            </div>

            <div className="space-y-3 border-b border-[var(--border-split)] pb-4">
              <div className="space-y-1">
                <label className="text-[12px] text-[var(--text-secondary)]">优先级</label>
                <Select
                  aria-label="优先级"
                  value={activeTicket.priority}
                  onChange={(e) =>
                    updateActiveTicket({ priority: e.target.value as PriorityType })
                  }
                  className="h-8 text-[12px]"
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[12px] text-[var(--text-secondary)]">工单分类</label>
                <Select
                  aria-label="工单分类"
                  value={activeTicket.category}
                  onChange={(e) =>
                    updateActiveTicket({ category: e.target.value as CategoryType })
                  }
                  className="h-8 text-[12px]"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-[12px] text-[var(--text-secondary)]">当前状态</label>
                <Select
                  aria-label="当前状态"
                  value={activeTicket.status}
                  onChange={(e) =>
                    updateActiveTicket({ status: e.target.value as TicketStatus })
                  }
                  className="h-8 text-[12px]"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-2.5 border-b border-[var(--border-split)] pb-4 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">脱敏电话</span>
                <span className="font-mono text-[var(--text-primary)]">
                  {activeTicket.maskedPhone}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">累计订单</span>
                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                  {activeTicket.orderCount} 单
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">进线渠道</span>
                <span className="text-[var(--text-primary)]">{activeTicket.channel}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[var(--text-primary)]">客户标签</div>
              <div className="flex flex-wrap gap-1.5">
                {activeTicket.tags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleRemoveTag(tag)}
                    title="点击移除标签"
                    className="rounded-full border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-[12px] text-[var(--brand-primary)] hover:opacity-80"
                  >
                    {tag}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="新增标签"
                  className="h-8 text-[12px]"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                />
                <Button size="sm" onClick={handleAddTag} className="h-8 w-8 shrink-0 p-0">
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
