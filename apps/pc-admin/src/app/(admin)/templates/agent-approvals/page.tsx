'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Search,
  ShieldAlert,
  XCircle
} from 'lucide-react';
import { Button, Input, Select, StatusBadge } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

type RiskLevel = '高风险' | '中风险' | '低风险';
type ApprovalStatus = '待处理' | '已批准' | '已驳回' | '已退回';
type QueueTab = '待我审批' | '已处理' | '全部';

interface DiffRow {
  fieldLabel: string;
  beforeVal: string;
  afterVal: string;
}

interface FlowStep {
  nodeName: string;
  approver: string;
  status: '已完成' | '审批中' | '待流转' | '已驳回' | '已退回';
  time: string;
}

interface ApprovalItem {
  id: string;
  serialNo: string;
  title: string;
  proposer: string;
  target: string;
  impactScope: string;
  risk: RiskLevel;
  status: ApprovalStatus;
  createdAt: string;
  decidedAt?: string;
  reason: string;
  diffs: DiffRow[];
  flow: FlowStep[];
  remark?: string;
}

const INITIAL_APPROVALS: ApprovalItem[] = [
  {
    id: 'apr-01',
    serialNo: 'SP2026122401',
    title: '批量调整渠道返点',
    proposer: '经营优化助手',
    target: '华东十二家核心渠道商',
    impactScope: '影响华东大区12家合作渠道，预计次月一日统一切换生效',
    risk: '高风险',
    status: '待处理',
    createdAt: '今天 14时05分',
    reason: '近两周华东渠道补贴超预算，建议下调超额档位返点两个百分点以守住毛利底线',
    diffs: [
      { fieldLabel: '黄金档返点比例', beforeVal: '8.5%', afterVal: '6.5%' },
      { fieldLabel: '年度封顶预算', beforeVal: '240万元', afterVal: '185万元' },
      { fieldLabel: '生效周期', beforeVal: '即时生效', afterVal: '次月一日生效' }
    ],
    flow: [
      { nodeName: '发起申请', approver: '经营优化助手', status: '已完成', time: '14时05分' },
      { nodeName: '业务复核', approver: '陈思远', status: '审批中', time: '待处理' },
      { nodeName: '财务终审', approver: '林若曦', status: '待流转', time: '未开始' }
    ]
  },
  {
    id: 'apr-02',
    serialNo: 'SP2026122402',
    title: '自动发送大客户续约邮件',
    proposer: '客户成功助手',
    target: '星辰供应链等八家企业',
    impactScope: '涉及8家即将到期企业客户，将随函附带阶梯续约报价方案并抄送客户经理',
    risk: '中风险',
    status: '待处理',
    createdAt: '今天 13时42分',
    reason: '距合同到期不足四十五天，已根据各客户历史使用峰值生成阶梯续约方案邮件',
    diffs: [
      { fieldLabel: '发送状态', beforeVal: '草稿待审', afterVal: '立即投递' },
      { fieldLabel: '默认报价折扣', beforeVal: '标准刊例价', afterVal: '92折' },
      { fieldLabel: '抄送对象', beforeVal: '无', afterVal: '对应客户经理' }
    ],
    flow: [
      { nodeName: '发起申请', approver: '客户成功助手', status: '已完成', time: '13时42分' },
      { nodeName: '业务复核', approver: '周景明', status: '审批中', time: '待处理' },
      { nodeName: '财务终审', approver: '林若曦', status: '待流转', time: '未开始' }
    ]
  },
  {
    id: 'apr-03',
    serialNo: 'SP2026122403',
    title: '触发异常账单退款',
    proposer: '财务风控助手',
    target: '账单编号 INV202612098',
    impactScope: '涉及原路退回重复扣费4800元，批准后将同步更新对账流水状态',
    risk: '高风险',
    status: '待处理',
    createdAt: '今天 11时30分',
    reason: '系统检测到重复扣费流水，两笔金额均为4800元且支付时间间隔九秒',
    diffs: [
      { fieldLabel: '实收累计金额', beforeVal: '9600元', afterVal: '4800元' },
      { fieldLabel: '账单结算状态', beforeVal: '异常待核', afterVal: '已原路退差' },
      { fieldLabel: '对账标记', beforeVal: '重复扣费疑点', afterVal: '已完成平账' }
    ],
    flow: [
      { nodeName: '发起申请', approver: '财务风控助手', status: '已完成', time: '11时30分' },
      { nodeName: '业务复核', approver: '赵雨泽', status: '已完成', time: '11时46分' },
      { nodeName: '财务终审', approver: '林若曦', status: '审批中', time: '待处理' }
    ]
  },
  {
    id: 'apr-04',
    serialNo: 'SP2026122404',
    title: '更新华东区库存预警阈值',
    proposer: '仓储补货助手',
    target: '上海与杭州中心仓',
    impactScope: '调整36款冷链畅销单品安全库存天数，仅变更预警提醒规则',
    risk: '低风险',
    status: '已批准',
    createdAt: '今天 09时15分',
    decidedAt: '今天 09时28分',
    reason: '根据节前订单预测增速，提前抬高冷链畅销单品安全库存天数',
    diffs: [
      { fieldLabel: '安全库存天数', beforeVal: '5天', afterVal: '10天' },
      { fieldLabel: '预警推送频次', beforeVal: '每日一次', afterVal: '每日两次' }
    ],
    flow: [
      { nodeName: '发起申请', approver: '仓储补货助手', status: '已完成', time: '09时15分' },
      { nodeName: '业务复核', approver: '陈思远', status: '已完成', time: '09时22分' },
      { nodeName: '财务终审', approver: '林若曦', status: '已完成', time: '09时28分' }
    ],
    remark: '节前备货需求明确，已批准执行'
  },
  {
    id: 'apr-05',
    serialNo: 'SP2026122305',
    title: '冻结疑似异常账号',
    proposer: '安全巡检助手',
    target: '合作方账号 8821',
    impactScope: '临时冻结目标账号并注销当前会话，需主管人工复核后方可恢复',
    risk: '中风险',
    status: '待处理',
    createdAt: '昨天 19时50分',
    reason: '一小时内从三个陌生城市触发高频导出操作，超出常态访问阈值',
    diffs: [
      { fieldLabel: '账号状态', beforeVal: '正常启用', afterVal: '临时冻结' },
      { fieldLabel: '会话令牌', beforeVal: '有效', afterVal: '全部失效' },
      { fieldLabel: '恢复条件', beforeVal: '无', afterVal: '主管人工复核' }
    ],
    flow: [
      { nodeName: '发起申请', approver: '安全巡检助手', status: '已完成', time: '19时50分' },
      { nodeName: '业务复核', approver: '周景明', status: '审批中', time: '待处理' },
      { nodeName: '财务终审', approver: '林若曦', status: '待流转', time: '未开始' }
    ]
  }
];

const RISK_OPTIONS: Array<'全部风险' | RiskLevel> = ['全部风险', '高风险', '中风险', '低风险'];

export default function AgentApprovalsPage() {
  const toast = useToast();
  const [items, setItems] = useState<ApprovalItem[]>(INITIAL_APPROVALS);
  const [activeId, setActiveId] = useState<string>(INITIAL_APPROVALS[0].id);
  const [queueTab, setQueueTab] = useState<QueueTab>('待我审批');
  const [riskFilter, setRiskFilter] = useState<'全部风险' | RiskLevel>('全部风险');
  const [keyword, setKeyword] = useState('');
  const [remarkDraft, setRemarkDraft] = useState('');

  const pendingCount = useMemo(
    () => items.filter((item) => item.status === '待处理').length,
    [items]
  );
  const handledCount = useMemo(
    () => items.filter((item) => item.status !== '待处理').length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (queueTab === '待我审批' && item.status !== '待处理') {
        return false;
      }
      if (queueTab === '已处理' && item.status === '待处理') {
        return false;
      }
      if (riskFilter !== '全部风险' && item.risk !== riskFilter) {
        return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.serialNo.toLowerCase().includes(q) &&
        !item.target.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, queueTab, riskFilter, keyword]);

  const activeItem =
    filteredItems.find((item) => item.id === activeId) ||
    filteredItems[0] ||
    items.find((item) => item.id === activeId) ||
    null;

  const handleDecision = (targetId: string, nextStatus: ApprovalStatus) => {
    const cleanRemark = remarkDraft.trim();
    const defaultRemark =
      nextStatus === '已批准'
        ? '已确认风险并同意通过'
        : nextStatus === '已退回'
          ? '请补充变更依据后重新提交'
          : '风险评估未通过已驳回';

    const nextFlowStatus: FlowStep['status'] =
      nextStatus === '已批准'
        ? '已完成'
        : nextStatus === '已退回'
          ? '已退回'
          : '已驳回';

    setItems((prev) =>
      prev.map((item) =>
        item.id === targetId
          ? {
              ...item,
              status: nextStatus,
              decidedAt: '刚刚',
              remark: cleanRemark || defaultRemark,
              flow: item.flow.map((step) =>
                step.status === '审批中'
                  ? { ...step, status: nextFlowStatus, time: '刚刚' }
                  : step
              )
            }
          : item
      )
    );
    setRemarkDraft('');
    if (nextStatus === '已批准') {
      toast.success('已同意通过该审批');
    } else if (nextStatus === '已退回') {
      toast.info('已退回修改');
    } else {
      toast.warning('已驳回该审批');
    }
  };

  const riskDotClass = (risk: RiskLevel) =>
    risk === '高风险' ? 'bg-rose-500' : risk === '中风险' ? 'bg-amber-500' : 'bg-emerald-500';

  const stepToneClass = (status: FlowStep['status']) => {
    if (status === '已完成') {
      return 'bg-emerald-700 text-white';
    }
    if (status === '审批中') {
      return 'bg-[var(--brand-primary)] text-white';
    }
    if (status === '已驳回') {
      return 'bg-rose-600 text-white';
    }
    if (status === '已退回') {
      return 'bg-amber-700 text-white';
    }
    return 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-split)]';
  };

  const tabs: Array<{ key: QueueTab; label: string; count: number }> = [
    { key: '待我审批', label: '待我审批', count: pendingCount },
    { key: '已处理', label: '已处理', count: handledCount },
    { key: '全部', label: '全部', count: items.length }
  ];

  return (
    <div className="grid h-[calc(100vh-144px)] min-h-[560px] grid-cols-1 divide-y divide-[var(--border-split)] overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card lg:grid-cols-[340px_minmax(0,1fr)] lg:divide-x lg:divide-y-0">
      <div className="flex min-h-0 flex-col overflow-hidden bg-[var(--surface-card)]">
        <div className="shrink-0 space-y-2.5 border-b border-[var(--border-split)] p-3">
          <div className="grid h-8 grid-cols-3 rounded-[6px] bg-[var(--surface-subtle)] p-0.5">
            {tabs.map((tab) => {
              const active = queueTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setQueueTab(tab.key)}
                  className={cn(
                    'flex items-center justify-center gap-1 rounded-[4px] text-[12px] leading-[16px] transition-colors',
                    active
                      ? 'bg-[var(--surface-card)] font-medium text-[var(--brand-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="tabular-nums opacity-80">{tab.count}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索标题或单号"
                className="h-8 pl-8 text-[12px]"
              />
            </div>
            <div className="w-[104px] shrink-0">
              <Select
                aria-label="筛选风险等级"
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value as '全部风险' | RiskLevel)}
                className="h-8 text-[12px]"
              >
                {RISK_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        <div className="scrollbar-thin min-h-0 flex-1 divide-y divide-[var(--border-split)] overflow-y-auto">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-[13px] text-[var(--text-secondary)]">
              暂无匹配审批单
            </div>
          ) : (
            filteredItems.map((item) => {
              const active = activeItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-approval-item={item.id}
                  onClick={() => {
                    setActiveId(item.id);
                    setRemarkDraft('');
                  }}
                  className={cn(
                    'w-full px-3.5 py-3 text-left transition-colors',
                    active ? 'bg-[var(--brand-primary-soft)]' : 'hover:bg-[var(--surface-subtle)]'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-1 truncate text-[12px] text-[var(--text-secondary)]">
                    {item.proposer} 涉及 {item.target}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[12px]">
                    <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${riskDotClass(item.risk)}`}
                        aria-hidden="true"
                      />
                      <span>{item.risk}</span>
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums">
                      {item.createdAt}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--surface-card)]">
        {!activeItem ? (
          <div className="flex flex-1 items-center justify-center text-[14px] text-[var(--text-secondary)]">
            请选择左侧审批单
          </div>
        ) : (
          <>
            <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-[var(--border-split)] px-6 py-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {activeItem.title}
                  </h2>
                  <StatusBadge status={activeItem.status} />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--text-secondary)]">
                  <span className="font-mono">{activeItem.serialNo}</span>
                  <span>发起人 {activeItem.proposer}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${riskDotClass(activeItem.risk)}`}
                      aria-hidden="true"
                    />
                    <span>{activeItem.risk}</span>
                  </span>
                </div>
              </div>
              <span className="shrink-0 text-[12px] text-[var(--text-secondary)] tabular-nums">
                提交于 {activeItem.createdAt}
              </span>
            </div>

            <div className="scrollbar-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
              <div
                className={cn(
                  'rounded-[8px] border px-4 py-3 text-[13px] leading-[21px]',
                  activeItem.risk === '高风险'
                    ? 'border-rose-200 bg-rose-50 text-[var(--text-primary)]'
                    : activeItem.risk === '中风险'
                      ? 'border-amber-200 bg-amber-50 text-[var(--text-primary)]'
                      : 'border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                )}
              >
                <div className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold">
                  <ShieldAlert
                    className={cn(
                      'h-4 w-4',
                      activeItem.risk === '高风险'
                        ? 'text-rose-500'
                        : activeItem.risk === '中风险'
                          ? 'text-amber-500'
                          : 'text-[var(--brand-primary)]'
                    )}
                  />
                  <span>风险预审提示</span>
                </div>
                <div>{activeItem.reason}</div>
                <div className="mt-1 text-[12px] text-[var(--text-secondary)]">
                  影响范围 {activeItem.impactScope}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                  变更前后对照
                </div>
                <div className="overflow-hidden rounded-[8px] border border-[var(--border-split)]">
                  <div className="grid grid-cols-3 border-b border-[var(--border-split)] bg-[var(--surface-subtle)] px-4 py-2 text-[12px] font-medium text-[var(--text-secondary)]">
                    <span>变更项</span>
                    <span>变更前</span>
                    <span>变更后</span>
                  </div>
                  <div className="divide-y divide-[var(--border-split)]">
                    {activeItem.diffs.map((row) => (
                      <div key={row.fieldLabel} className="grid grid-cols-3 px-4 py-2.5 text-[13px]">
                        <span className="text-[var(--text-secondary)]">{row.fieldLabel}</span>
                        <span className="text-[var(--text-primary)] line-through opacity-70">
                          {row.beforeVal}
                        </span>
                        <span className="font-medium text-[var(--brand-primary)]">
                          {row.afterVal}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                  审批流转节点
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {activeItem.flow.map((step, index) => (
                    <div
                      key={step.nodeName}
                      className="flex items-start gap-2.5 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-3.5 py-3"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium',
                          stepToneClass(step.status)
                        )}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-[var(--text-primary)]">
                            {step.nodeName}
                          </span>
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            {step.status}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                          {step.approver}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {step.time}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-[var(--border-split)] bg-[var(--surface-card)] px-6 py-3">
              {activeItem.status === '待处理' ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Input
                    value={remarkDraft}
                    onChange={(e) => setRemarkDraft(e.target.value)}
                    placeholder="填写审批意见 选填"
                    className="h-8 min-w-[200px] flex-1 text-[13px]"
                  />
                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDecision(activeItem.id, '已驳回')}
                      className="h-8 text-[12px]"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>驳回</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleDecision(activeItem.id, '已退回')}
                      className="h-8 text-[12px]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>退回修改</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleDecision(activeItem.id, '已批准')}
                      className="h-8 text-[12px]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>同意通过</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
                  <div className="flex items-center gap-2 text-[var(--text-primary)]">
                    <StatusBadge status={activeItem.status} />
                    <span>{activeItem.remark || '已完成审批处理'}</span>
                  </div>
                  <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                    处理时间 {activeItem.decidedAt || activeItem.createdAt}
                  </span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
