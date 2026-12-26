'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Bot,
  Check,
  Copy,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Square
} from 'lucide-react';
import { Button, Select } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';
import {
  ReasoningBlock,
  SourceCitation,
  type CitationItem,
  type ReasoningStep
} from '@/components/agent';
import { cn } from '@/lib/utils';

interface SummaryMetric {
  label: string;
  value: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  reasoning?: {
    elapsed: string;
    steps: ReasoningStep[];
  };
  summaryTitle?: string;
  summaryMetrics?: SummaryMetric[];
  citations?: CitationItem[];
}

interface ChatSession {
  id: string;
  title: string;
  mode: string;
  group: '今天' | '昨天';
  updatedAt: string;
  messages: ChatMessage[];
}

const INITIAL_SESSIONS: ChatSession[] = [
  {
    id: 'session-ops-anomaly',
    title: '月度经营异常排查',
    mode: '经营洞察',
    group: '今天',
    updatedAt: '14时20分',
    messages: [
      {
        id: 'm-101',
        role: 'user',
        content: '帮我排查华东大区本月毛利率环比下滑超过两个百分点的原因',
        timestamp: '14时18分'
      },
      {
        id: 'm-102',
        role: 'assistant',
        content:
          '已完成华东大区近两个月订单与成本交叉核验。下滑主要集中在二号店与三号店的渠道促销叠加，以及冷链干线运价上调。建议优先收紧高补贴商品的券后折扣上限，并复核大宗配送对账单。',
        timestamp: '14时20分',
        reasoning: {
          elapsed: '2.4秒',
          steps: [
            {
              id: 'r-1',
              title: '拆解大区与门店口径',
              detail: '定位华东大区下属四家活跃门店，排除已停用节点避免均值偏移',
              duration: '0.6秒',
              status: '已完成'
            },
            {
              id: 'r-2',
              title: '核对促销补贴与运价变动',
              detail: '对比本月与上月客单价、券补贴占比及干线物流成本占比',
              duration: '1.1秒',
              status: '已完成'
            },
            {
              id: 'r-3',
              title: '汇总异常因子与优先级',
              detail: '按影响幅度排序输出可执行调整建议并附数据依据',
              duration: '0.7秒',
              status: '已完成'
            }
          ]
        },
        summaryTitle: '华东大区毛利差异核验摘要',
        summaryMetrics: [
          { label: '综合毛利变动', value: '下滑 2.64%' },
          { label: '促销补贴影响', value: '拉低 1.71%' },
          { label: '干线运价影响', value: '拉低 0.93%' },
          { label: '重点异常门店', value: '示例门店二号' }
        ],
        citations: [
          {
            id: 'c-1',
            title: '华东月度经营快报',
            module: '数据看板',
            excerpt: '示例门店二号本月券后成交占比升至38%，拉低大区综合毛利约1.71个百分点。'
          },
          {
            id: 'c-2',
            title: '冷链运价调价通知',
            module: '仓储履约',
            excerpt: '自12月5日起，华东跨城冷链干线每单均价由14.2元调整为16.8元。'
          }
        ]
      }
    ]
  },
  {
    id: 'session-key-renewal',
    title: '大客户续约方案起草',
    mode: '方案起草',
    group: '今天',
    updatedAt: '11时05分',
    messages: [
      {
        id: 'm-201',
        role: 'user',
        content: '针对星辰供应链集团准备年度续约沟通要点与阶梯报价建议',
        timestamp: '11时02分'
      },
      {
        id: 'm-202',
        role: 'assistant',
        content:
          '已结合星辰供应链过去十二个月的使用活跃度与工单响应记录生成续约建议。推荐主推年度专业版加增购二十个坐席包，给予九二折续约优惠并附赠季度巡检报告服务。',
        timestamp: '11时05分',
        reasoning: {
          elapsed: '1.9秒',
          steps: [
            {
              id: 'r-21',
              title: '读取历史合同与账期表现',
              detail: '确认过去四期账单全部按期结清，无逾期与争议退款',
              duration: '0.8秒',
              status: '已完成'
            },
            {
              id: 'r-22',
              title: '匹配续约阶梯权益方案',
              detail: '基于当前坐席峰值利用率推荐更稳妥的弹性增购包',
              duration: '1.1秒',
              status: '已完成'
            }
          ]
        },
        summaryTitle: '年度续约报价建议',
        summaryMetrics: [
          { label: '推荐方案', value: '专业版加增购包' },
          { label: '年度参考报价', value: '168000元' },
          { label: '续约折扣', value: '92折' },
          { label: '坐席峰值占比', value: '94%' }
        ],
        citations: [
          {
            id: 'c-21',
            title: '客户健康度评分表',
            module: '客户档案',
            excerpt: '近九十天核心成员周活跃率保持在89%以上，工单满意度4.8分。'
          }
        ]
      }
    ]
  },
  {
    id: 'session-ticket-root',
    title: '工单积压根因分析',
    mode: '数据查询',
    group: '昨天',
    updatedAt: '17时42分',
    messages: [
      {
        id: 'm-301',
        role: 'user',
        content: '总结本周二客服工单积压翻倍的集中问题与排班优化建议',
        timestamp: '17时40分'
      },
      {
        id: 'm-302',
        role: 'assistant',
        content:
          '本周二工单峰值出现在10时至12时与14时至16时，其中发票重开与配送改址占比达63%。建议在早高峰前增加两名机动专员，并把发票自助修改入口前置到小程序订单页。',
        timestamp: '17时42分',
        reasoning: {
          elapsed: '1.6秒',
          steps: [
            {
              id: 'r-31',
              title: '聚合工单类型与时段分布',
              detail: '按小时统计进线量、首次响应时长与二次转派比率',
              duration: '0.9秒',
              status: '已完成'
            },
            {
              id: 'r-32',
              title: '生成分流与排班建议',
              detail: '将重复咨询导入自助快捷入口并建议弹性增班时段',
              duration: '0.7秒',
              status: '已完成'
            }
          ]
        },
        summaryTitle: '工单峰值结构摘要',
        summaryMetrics: [
          { label: '峰值工单数', value: '186 单' },
          { label: '核心问题类型', value: '发票重开与改址' },
          { label: '问题集中占比', value: '63%' },
          { label: '高峰时段', value: '10时至12时' }
        ],
        citations: [
          {
            id: 'c-31',
            title: '本周客服排班报表',
            module: '客服工单',
            excerpt: '周二午间并发会话量达人均16条，高于常规均值10条。'
          }
        ]
      }
    ]
  }
];

const STARTER_PROMPTS = [
  { title: '汇总本周高风险异常', desc: '梳理各业务线预警并按紧急度排序' },
  { title: '对比华东与华北增速', desc: '拆解成交额、毛利与门店活跃差异' },
  { title: '起草门店复盘简报', desc: '生成可直接同步管理层的周度要点' },
  { title: '排查库存预警触发源', desc: '定位低库存单品与中心仓补货缺口' }
];

const MODE_OPTIONS = ['经营洞察', '数据查询', '方案起草'];

function ResultSummaryCard({
  title,
  metrics,
  copyText
}: {
  title: string;
  metrics: SummaryMetric[];
  copyText: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      return;
    }
  };

  return (
    <div data-agent-tool-card="true" className="overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-subtle)]">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-split)] px-3.5 py-2">
        <span className="text-[12px] font-medium text-[var(--text-primary)]">{title}</span>
        <Button size="sm" onClick={handleCopy} className="h-8 px-2.5 text-[12px]">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? '已复制' : '复制结论'}</span>
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-px bg-[var(--border-split)] sm:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-[var(--surface-card)] px-3.5 py-2.5">
            <div className="text-[12px] text-[var(--text-secondary)]">{metric.label}</div>
            <div className="mt-1 text-[13px] font-medium text-[var(--text-primary)] tabular-nums">
              {metric.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AgentChatPage() {
  const toast = useToast();
  const [sessions, setSessions] = useState<ChatSession[]>(INITIAL_SESSIONS);
  const [activeId, setActiveId] = useState<string>(INITIAL_SESSIONS[0].id);
  const [selectedMode, setSelectedMode] = useState<string>(MODE_OPTIONS[0]);
  const [draft, setDraft] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const timerRef = useRef<number | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0];
  const todaySessions = sessions.filter((s) => s.group === '今天');
  const yesterdaySessions = sessions.filter((s) => s.group === '昨天');
  const isEmpty = activeSession.messages.length === 0;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession.messages.length]);

  const handleNewSession = () => {
    const newId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: '新对话',
      mode: selectedMode,
      group: '今天',
      updatedAt: '刚刚',
      messages: []
    };
    setSessions((prev) => [newSession, ...prev]);
    setActiveId(newId);
    setDraft('');
  };

  const handleStop = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setIsGenerating(false);
    toast.info('已停止当前生成');
  };

  const handleSubmit = (rawText?: string) => {
    const text = (rawText ?? draft).trim();
    if (!text || isGenerating) {
      return;
    }
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: '刚刚'
    };

    const targetSessionId = activeSession.id;
    setDraft('');
    setSessions((prev) =>
      prev.map((session) =>
        session.id === targetSessionId
          ? {
              ...session,
              mode: selectedMode,
              updatedAt: '刚刚',
              title: session.messages.length === 0 ? text.slice(0, 14) : session.title,
              messages: [...session.messages, userMessage]
            }
          : session
      )
    );
    setIsGenerating(true);

    timerRef.current = window.setTimeout(() => {
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: `已基于${selectedMode}模式完成对「${text}」的分析核验。核心指标波动均在可控区间，建议优先推进华东重点门店复核并同步相关负责人确认执行计划。`,
        timestamp: '刚刚',
        reasoning: {
          elapsed: '1.3秒',
          steps: [
            {
              id: `rs-1-${Date.now()}`,
              title: '识别问题范围与时间窗口',
              detail: `按${selectedMode}口径定位关联组织与最近三十天经营数据`,
              duration: '0.5秒',
              status: '已完成'
            },
            {
              id: `rs-2-${Date.now()}`,
              title: '执行交叉汇总与证据挂载',
              detail: '对比历史基线值并筛选最具解释力的关键差异项',
              duration: '0.8秒',
              status: '已完成'
            }
          ]
        },
        summaryTitle: `${selectedMode}核验结果`,
        summaryMetrics: [
          { label: '匹配记录', value: '14 条' },
          { label: '风险等级', value: '低风险' },
          { label: '核验置信度', value: '96%' },
          { label: '数据范围', value: '活跃组织' }
        ],
        citations: [
          {
            id: `cit-${Date.now()}`,
            title: '运营中心实时摘要',
            module: '智能协作',
            excerpt: '最近三十天全大区指标稳定，待关注项已同步至审批队列。'
          }
        ]
      };

      setSessions((prev) =>
        prev.map((session) =>
          session.id === targetSessionId
            ? {
                ...session,
                updatedAt: '刚刚',
                messages: [...session.messages, assistantMessage]
              }
            : session
        )
      );
      setIsGenerating(false);
      timerRef.current = null;
    }, 320);
  };

  const renderSessionGroup = (label: string, items: ChatSession[]) => {
    if (items.length === 0) {
      return null;
    }
    return (
      <div className="space-y-1">
        <div className="px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)]">{label}</div>
        {items.map((session) => {
          const active = session.id === activeSession.id;
          return (
            <button
              key={session.id}
              type="button"
              onClick={() => {
                setActiveId(session.id);
                setSelectedMode(session.mode);
              }}
              className={cn(
                'block w-full truncate rounded-[6px] px-2.5 py-2 text-left text-[13px] transition-colors',
                active
                  ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--surface-card)]'
              )}
            >
              {session.title}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex h-[calc(100vh-144px)] min-h-[560px] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card">
      {sidebarOpen && (
        <aside
          data-testid="agent-chat-sidebar"
          className="flex w-[248px] shrink-0 flex-col border-r border-[var(--border-split)] bg-[var(--surface-subtle)]"
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-[var(--border-split)] p-3">
            <Button
              variant="default"
              size="sm"
              onClick={handleNewSession}
              className="h-8 flex-1 justify-center text-[12px]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>新建对话</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              data-testid="agent-chat-sidebar-toggle"
              aria-label="收起历史会话"
              title="收起历史会话"
              onClick={() => setSidebarOpen(false)}
              className="h-8 w-8 shrink-0 p-0"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          </div>

          <div className="scrollbar-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-2.5 py-3">
            {renderSessionGroup('今天', todaySessions)}
            {renderSessionGroup('昨天', yesterdaySessions)}
          </div>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col bg-[var(--surface-card)]">
        <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-[var(--border-split)] px-4">
          <div className="flex min-w-0 items-center gap-2">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="sm"
                data-testid="agent-chat-sidebar-toggle"
                aria-label="展开历史会话"
                title="展开历史会话"
                onClick={() => setSidebarOpen(true)}
                className="h-8 w-8 shrink-0 p-0"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            )}
            <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
              {activeSession.title}
            </span>
          </div>

          <div className="w-[128px] shrink-0">
            <Select
              aria-label="选择分析模式"
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="h-8 text-[12px]"
            >
              {MODE_OPTIONS.map((mode) => (
                <option key={mode} value={mode}>
                  {mode}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-6 py-4">
          {isEmpty ? (
            <div className="mx-auto flex h-full w-full max-w-[720px] flex-col items-center justify-center gap-6 py-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--brand-primary)]">
                  <Bot className="h-5 w-5" />
                </div>
                <h2 className="text-[18px] font-semibold text-[var(--text-primary)]">
                  今天有什么可以帮您
                </h2>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  输入经营问题、数据查询或方案起草需求，我会自动汇整业务依据
                </p>
              </div>

              <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handleSubmit(item.title)}
                    className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3 text-left transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
                  >
                    <div className="text-[14px] font-medium text-[var(--text-primary)]">
                      {item.title}
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--text-secondary)]">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[780px] space-y-5">
              {activeSession.messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} data-agent-message="user" className="flex justify-end">
                      <div className="max-w-[76%] rounded-[12px] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-4 py-2.5 text-[14px] leading-[22px] text-[var(--text-primary)]">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                const copySummaryText = msg.summaryMetrics
                  ? `${msg.summaryTitle ?? '分析结果'}\n${msg.content}\n${msg.summaryMetrics.map((m) => `${m.label} ${m.value}`).join('，')}`
                  : msg.content;

                return (
                  <div
                    key={msg.id}
                    data-agent-message="assistant"
                    className="flex items-start gap-3"
                  >
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--brand-primary)]">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-3">
                      {msg.reasoning && (
                        <ReasoningBlock
                          elapsed={msg.reasoning.elapsed}
                          steps={msg.reasoning.steps}
                          defaultOpen={false}
                        />
                      )}
                      <div className="text-[14px] leading-[24px] text-[var(--text-primary)]">
                        {msg.content}
                      </div>
                      {msg.summaryMetrics && msg.summaryTitle && (
                        <ResultSummaryCard
                          title={msg.summaryTitle}
                          metrics={msg.summaryMetrics}
                          copyText={copySummaryText}
                        />
                      )}
                      {msg.citations && <SourceCitation items={msg.citations} />}
                      <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                        {msg.timestamp}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="shrink-0 px-6 pb-4 pt-2">
          <div data-agent-prompt-input="true" className="mx-auto w-full max-w-[780px] rounded-[12px] border border-[var(--border-color)] bg-[var(--surface-card)] px-3.5 py-2.5 focus-within:border-[var(--brand-primary)]">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="输入分析问题或工作指令 按回车发送"
              className="w-full resize-none bg-transparent text-[14px] leading-[22px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="inline-flex h-6 items-center rounded-[4px] bg-[var(--surface-subtle)] px-2 text-[12px] text-[var(--text-secondary)]">
                {selectedMode}
              </span>
              {isGenerating ? (
                <Button size="sm" onClick={handleStop} className="h-8 px-3 text-[12px]">
                  <Square className="h-3 w-3" />
                  <span>停止生成</span>
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!draft.trim()}
                  onClick={() => handleSubmit()}
                  className="h-8 px-3 text-[12px]"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>发送</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
