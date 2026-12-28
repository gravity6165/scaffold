'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Columns2, FileDiff, ListFilter, RotateCcw } from 'lucide-react';
import {
  Button,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';

type DiffType = '修改' | '新增' | '删减' | '无变更';
type RiskLevel = '高风险' | '中风险' | '常规';
type ReviewDecision = '待审阅' | '已接受' | '已退回';

interface ClauseDiffItem {
  id: string;
  clauseNo: string;
  title: string;
  diffType: DiffType;
  risk: RiskLevel;
  beforeText: string;
  afterText: string;
  decision: ReviewDecision;
  comment: string;
}

const INITIAL_CLAUSES: ClauseDiffItem[] = [
  {
    id: 'cl-1',
    clauseNo: '第 3.2 条',
    title: '付款节点与账期约定',
    diffType: '修改',
    risk: '高风险',
    beforeText: '甲方应在收到乙方合规增值税专用发票后 30 个自然日内完成全额对公付款。',
    afterText: '甲方应在收到乙方合规增值税专用发票并经终端客户回款后 60 个工作日内分期支付货款。',
    decision: '待审阅',
    comment: '背靠背回款条款叠加账期拉长，建议法务与财务联合复核。'
  },
  {
    id: 'cl-2',
    clauseNo: '第 5.1 条',
    title: '逾期交付违约金上限',
    diffType: '修改',
    risk: '高风险',
    beforeText: '每逾期一日按延迟交付部分货款的 0.1% 支付违约金，累计违约金不超过合同总金额的 5%。',
    afterText: '每逾期一日按合同总金额的 0.3% 支付违约金，且不设累计赔偿上限，甲方有权直接从应付账款中扣减。',
    decision: '待审阅',
    comment: '取消违约金封顶风险过高，建议恢复 5%–10% 上限。'
  },
  {
    id: 'cl-3',
    clauseNo: '第 7.4 条',
    title: '定制工装与工艺数据归属',
    diffType: '新增',
    risk: '中风险',
    beforeText: '',
    afterText: '本项目履约期间形成的专用治具设计图、工艺参数及检测脚本，其全部知识产权自验收之日起归甲方独占所有。',
    decision: '待审阅',
    comment: ''
  },
  {
    id: 'cl-4',
    clauseNo: '第 9.1 条',
    title: '原材料价格大幅波动调价机制',
    diffType: '删减',
    risk: '中风险',
    beforeText: '若铜材、锂盐等核心大宗原料市场均价较签约基准波动超过 ±8%，双方应启动季度调价协商。',
    afterText: '',
    decision: '待审阅',
    comment: '删除大宗原料调价保护条款。'
  },
  {
    id: 'cl-5',
    clauseNo: '第 11.3 条',
    title: '争议解决与管辖法院',
    diffType: '无变更',
    risk: '常规',
    beforeText: '因本合同引起的或与本合同有关的任何争议，双方应先友好协商；协商不成的，提交合同签订地有管辖权的人民法院诉讼解决。',
    afterText: '因本合同引起的或与本合同有关的任何争议，双方应先友好协商；协商不成的，提交合同签订地有管辖权的人民法院诉讼解决。',
    decision: '已接受',
    comment: ''
  }
];

export default function ContractDiffTemplatePage() {
  const [clauses, setClauses] = useState<ClauseDiffItem[]>(INITIAL_CLAUSES);
  const [baseVersion, setBaseVersion] = useState('v1.2 (标准范本)');
  const [targetVersion, setTargetVersion] = useState('v2.0 (客户回传修订版)');
  const [viewMode, setViewMode] = useState<'split' | 'inline'>('split');
  const [filterMode, setFilterMode] = useState<'all' | 'changed' | 'high-risk'>('all');
  const [summaryMsg, setSummaryMsg] = useState('');

  const visibleClauses = useMemo(() => {
    return clauses.filter((c) => {
      if (filterMode === 'changed') return c.diffType !== '无变更';
      if (filterMode === 'high-risk') return c.risk === '高风险';
      return true;
    });
  }, [clauses, filterMode]);

  const stats = useMemo(() => {
    const changed = clauses.filter((c) => c.diffType !== '无变更').length;
    const highRisk = clauses.filter((c) => c.risk === '高风险').length;
    const reviewed = clauses.filter((c) => c.decision !== '待审阅').length;
    return { changed, highRisk, reviewed, total: clauses.length };
  }, [clauses]);

  const setDecision = (id: string, decision: ReviewDecision) => {
    setClauses((prev) => prev.map((c) => (c.id === id ? { ...c, decision } : c)));
    setSummaryMsg('');
  };

  const handleFinalize = () => {
    const accepted = clauses.filter((c) => c.decision === '已接受').length;
    const rejected = clauses.filter((c) => c.decision === '已退回').length;
    const pending = clauses.filter((c) => c.decision === '待审阅').length;
    setSummaryMsg(`审阅结论已保存：已接受 ${accepted} 条，已退回 ${rejected} 条，待审阅 ${pending} 条。`);
  };

  const handleReset = () => {
    setClauses(INITIAL_CLAUSES);
    setFilterMode('all');
    setViewMode('split');
    setSummaryMsg('');
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="合同版本对比页"
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              重置审阅
            </Button>
            <Button variant="primary" onClick={handleFinalize}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              保存审阅结论
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-slate-500">基线版本</span>
          <Select value={baseVersion} onChange={(e) => setBaseVersion(e.target.value)} className="w-48">
            <option value="v1.0 (初稿)">v1.0 (初稿)</option>
            <option value="v1.2 (标准范本)">v1.2 (标准范本)</option>
          </Select>
          <span className="px-1 text-slate-400">对比</span>
          <Select value={targetVersion} onChange={(e) => setTargetVersion(e.target.value)} className="w-56">
            <option value="v2.0 (客户回传修订版)">v2.0 (客户回传修订版)</option>
            <option value="v2.1 (法务复核版)">v2.1 (法务复核版)</option>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[12px]">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium ${
                viewMode === 'split' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              并排对比
            </button>
            <button
              type="button"
              onClick={() => setViewMode('inline')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium ${
                viewMode === 'inline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <FileDiff className="h-3.5 w-3.5" />
              行内红线
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-2.5 text-[12px]">
        <div className="flex flex-wrap items-center gap-4 text-slate-600">
          <span>
            实质变更 <strong className="tabular-nums text-slate-900">{stats.changed}</strong> 处
          </span>
          <span>
            高风险条款 <strong className="tabular-nums text-rose-600">{stats.highRisk}</strong> 处
          </span>
          <span>
            审阅进度 <strong className="tabular-nums text-blue-600">{stats.reviewed}/{stats.total}</strong>
          </span>
          {summaryMsg && <span className="font-medium text-emerald-700">{summaryMsg}</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <ListFilter className="h-3.5 w-3.5 text-slate-400" />
          {[
            { key: 'all', label: '全部条款' },
            { key: 'changed', label: '仅看差异' },
            { key: 'high-risk', label: '仅看高风险' }
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterMode(opt.key as 'all' | 'changed' | 'high-risk')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                filterMode === opt.key ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {visibleClauses.map((clause) => (
          <article key={clause.id} className="overflow-hidden rounded-[var(--control-radius)] border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[12px] font-semibold text-slate-700">{clause.clauseNo}</span>
                <span className="text-[13px] font-semibold text-slate-900">{clause.title}</span>
                <StatusBadge status={clause.diffType === '无变更' ? '正常' : clause.diffType} />
                {clause.risk === '高风险' && <StatusBadge status="预警" />}
                <StatusBadge status={clause.decision} />
              </div>
              {clause.diffType !== '无变更' && (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant={clause.decision === '已接受' ? 'primary' : 'default'}
                    onClick={() => setDecision(clause.id, '已接受')}
                  >
                    接受修订
                  </Button>
                  <Button
                    size="sm"
                    variant={clause.decision === '已退回' ? 'danger' : 'default'}
                    onClick={() => setDecision(clause.id, '已退回')}
                  >
                    退回重拟
                  </Button>
                </div>
              )}
            </div>

            {viewMode === 'split' ? (
              <div className="grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0">
                <div className="p-4">
                  <div className="mb-1.5 text-[11px] font-medium text-slate-400">{baseVersion}</div>
                  {clause.beforeText ? (
                    <p
                      className={`text-[13px] leading-relaxed ${
                        clause.diffType === '删减' || clause.diffType === '修改'
                          ? 'rounded bg-rose-50/80 px-2.5 py-2 text-rose-900 line-through decoration-rose-400'
                          : 'text-slate-700'
                      }`}
                    >
                      {clause.beforeText}
                    </p>
                  ) : (
                    <p className="text-[12px] italic text-slate-400">原版本无此条款</p>
                  )}
                </div>
                <div className="p-4">
                  <div className="mb-1.5 text-[11px] font-medium text-slate-400">{targetVersion}</div>
                  {clause.afterText ? (
                    <p
                      className={`text-[13px] leading-relaxed ${
                        clause.diffType === '新增' || clause.diffType === '修改'
                          ? 'rounded bg-emerald-50/80 px-2.5 py-2 text-emerald-950'
                          : 'text-slate-700'
                      }`}
                    >
                      {clause.afterText}
                    </p>
                  ) : (
                    <p className="text-[12px] italic text-rose-500">修订版已删除该条款</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2 p-4 text-[13px] leading-relaxed">
                {clause.beforeText && clause.diffType !== '无变更' && (
                  <div className="rounded bg-rose-50/80 px-3 py-2 text-rose-900 line-through decoration-rose-400">
                    - {clause.beforeText}
                  </div>
                )}
                {clause.afterText && (
                  <div
                    className={`rounded px-3 py-2 ${
                      clause.diffType !== '无变更'
                        ? 'bg-emerald-50/80 text-emerald-950'
                        : 'text-slate-700'
                    }`}
                  >
                    {clause.diffType !== '无变更' ? `+ ${clause.afterText}` : clause.afterText}
                  </div>
                )}
              </div>
            )}

            {clause.comment && (
              <div className="border-t border-slate-100 bg-amber-50/50 px-4 py-2 text-[12px] text-amber-900">
                法务提示：{clause.comment}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
