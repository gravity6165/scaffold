'use client';

import { useState } from 'react';
import { Archive, CheckCheck, MailOpen, Send } from 'lucide-react';
import { Button, Input, PageHeader } from '@/components/ui/primitives';

type CategoryKey = 'all' | 'unread' | 'approval' | 'system';

interface InboxMessage {
  id: string;
  title: string;
  sender: string;
  category: 'approval' | 'system';
  time: string;
  preview: string;
  body: string;
  unread: boolean;
  archived: boolean;
}

const INITIAL_MESSAGES: InboxMessage[] = [
  {
    id: 'msg-1',
    title: '华东仓储温控设备采购单待您复核',
    sender: '财务审核组',
    category: 'approval',
    time: '15分钟前',
    preview: '请于本周五前完成采购预算复核并确认排期意见',
    body: '周明轩提交的华东仓储温控设备采购单已完成初审，预算总计128,400元。请结合本季度固定资产额度进行复核，确认无误后点击进入审批环节。',
    unread: true,
    archived: false
  },
  {
    id: 'msg-2',
    title: '月度经营指标快照已生成',
    sender: '系统通知中心',
    category: 'system',
    time: '2小时前',
    preview: '11月全渠道履约汇总报告已更新至看板',
    body: '2026年11月全渠道订单履约与成本汇总数据已完成自动归集。您可以前往数据分析看板查看各大区同比变化与异常波动明细。',
    unread: true,
    archived: false
  },
  {
    id: 'msg-3',
    title: '华北客服中心工位扩容申请补充材料',
    sender: '许嘉禾',
    category: 'approval',
    time: '昨天',
    preview: '物业施工许可与消防评估说明已上传请查收',
    body: '关于新增24席坐席工位的改造申请，行政保障部已按此前评审意见补充了物业施工许可证明与夜间施工排班表，请协助推进下一步审批。',
    unread: true,
    archived: false
  },
  {
    id: 'msg-4',
    title: '新设备登录安全提醒',
    sender: '安全中心',
    category: 'system',
    time: '2026年12月20日',
    preview: '检测到您的账号在新的桌面浏览器完成身份验证',
    body: '您的管理账号于2026年12月20日在上海市办公网络环境下完成了新设备登录。如非本人操作，请及时前往安全策略页面重置密码并开启双因素验证。',
    unread: false,
    archived: false
  },
  {
    id: 'msg-5',
    title: '季度线下门店物料配送完成通知',
    sender: '仓储物流组',
    category: 'system',
    time: '2026年12月18日',
    preview: '华南区32家重点门店均已完成签收确认',
    body: '批次号ORD-20261202的门店物料已全部配送到位，签收凭据已自动归档至单据详情页，感谢各区域运营同事配合。',
    unread: false,
    archived: false
  }
];

const CATEGORY_TABS: { key: CategoryKey; label: string }[] = [
  { key: 'all', label: '全部消息' },
  { key: 'unread', label: '未读消息' },
  { key: 'approval', label: '审批提醒' },
  { key: 'system', label: '系统通知' }
];

export default function InboxMessagesPage() {
  const [messages, setMessages] = useState<InboxMessage[]>(INITIAL_MESSAGES);
  const [activeTab, setActiveTab] = useState<CategoryKey>('all');
  const [selectedId, setSelectedId] = useState<string>('msg-1');
  const [replyText, setReplyText] = useState('');
  const [feedback, setFeedback] = useState('');

  const visibleList = messages.filter((msg) => {
    if (msg.archived) {
      return false;
    }
    if (activeTab === 'unread') {
      return msg.unread;
    }
    if (activeTab === 'approval') {
      return msg.category === 'approval';
    }
    if (activeTab === 'system') {
      return msg.category === 'system';
    }
    return true;
  });

  const selectedMessage =
    visibleList.find((m) => m.id === selectedId) ?? visibleList[0] ?? null;

  const unreadCount = messages.filter((m) => !m.archived && m.unread).length;

  const handleSelectMessage = (id: string) => {
    setSelectedId(id);
    setFeedback('');
    setReplyText('');
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, unread: false } : m))
    );
  };

  const handleMarkAllRead = () => {
    setMessages((prev) => prev.map((m) => ({ ...m, unread: false })));
    setFeedback('已将所有消息标记为已读');
  };

  const handleArchive = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, archived: true, unread: false } : m))
    );
    setFeedback('消息已归档移出收件箱');
  };

  const handleSendReply = () => {
    if (!replyText.trim() || !selectedMessage) {
      return;
    }
    setFeedback(`已向${selectedMessage.sender}发送快捷回复`);
    setReplyText('');
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="消息管理"
        actions={
          <Button variant="default" onClick={handleMarkAllRead}>
            <CheckCheck className="h-4 w-4" />
            <span>全部已读</span>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {CATEGORY_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setFeedback('');
                }}
                className={`rounded-[var(--control-radius)] px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {tab.label}
                {tab.key === 'unread' && unreadCount > 0 && (
                  <span className="ml-1.5 rounded-full bg-blue-600 px-1.5 py-0.5 text-[11px] text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="text-[12px] text-slate-500 tabular-nums">
          当前未读{unreadCount}条
        </div>
      </div>

      {feedback && (
        <div className="rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-4 py-2 text-[13px] text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 overflow-hidden rounded-[var(--control-radius)] border border-slate-200 bg-white lg:grid-cols-12">
        <div className="divide-y divide-slate-100 border-b border-slate-200 lg:col-span-4 lg:border-b-0 lg:border-r">
          {visibleList.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center text-[13px] text-slate-400">
              <MailOpen className="h-6 w-6 text-slate-300" />
              <span>当前分类暂无消息</span>
            </div>
          ) : (
            visibleList.map((msg) => {
              const isSelected = selectedMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => handleSelectMessage(msg.id)}
                  className={`flex w-full items-start gap-2.5 px-4 py-3.5 text-left transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      msg.unread ? 'bg-blue-600' : 'bg-transparent'
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate text-[13px] ${
                          msg.unread
                            ? 'font-semibold text-slate-900'
                            : 'font-medium text-slate-700'
                        }`}
                      >
                        {msg.title}
                      </span>
                    </div>
                    <div className="truncate text-[12px] text-slate-500">
                      {msg.preview}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{msg.sender}</span>
                      <span className="tabular-nums">{msg.time}</span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex min-h-[420px] flex-col justify-between p-6 lg:col-span-8">
          {selectedMessage ? (
            <>
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h2 className="text-[18px] font-semibold text-slate-900">
                      {selectedMessage.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-3 text-[12px] text-slate-500">
                      <span>发送人 {selectedMessage.sender}</span>
                      <span className="tabular-nums">{selectedMessage.time}</span>
                      <span className="rounded-[var(--control-radius)] bg-slate-100 px-2 py-0.5 text-slate-600">
                        {selectedMessage.category === 'approval' ? '审批提醒' : '系统通知'}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => handleArchive(selectedMessage.id)}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>归档</span>
                  </Button>
                </div>

                <div className="text-[14px] leading-7 text-slate-700">
                  {selectedMessage.body}
                </div>
              </div>

              <div className="mt-8 space-y-2 border-t border-slate-100 pt-4">
                <div className="text-[12px] font-medium text-slate-600">快捷回复</div>
                <div className="flex items-center gap-2">
                  <Input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="输入简短回复内容"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        handleSendReply();
                      }
                    }}
                  />
                  <Button variant="primary" onClick={handleSendReply}>
                    <Send className="h-4 w-4" />
                    <span>发送</span>
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-[13px] text-slate-400">
              请在左侧选择一条消息进行阅读
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
