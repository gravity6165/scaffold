'use client';

import { useMemo, useState } from 'react';
import { Check, CheckCircle2, FileWarning, RotateCcw, Search } from 'lucide-react';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes';

type MatchStatus = '未勾稽' | '已勾稽' | '差异挂账';

interface LedgerRow {
  id: string;
  docNo: string;
  counterparty: string;
  bizDate: string;
  summary: string;
  amount: number;
  status: MatchStatus;
  matchGroupId?: string;
  diffNote?: string;
}

const INITIAL_INTERNAL_ROWS: LedgerRow[] = [
  { id: 'int-1', docNo: 'AR-202612-001', counterparty: '华东精密组件有限公司', bizDate: '2026-12-03', summary: '12月首批次线束交付结算', amount: 128600, status: '未勾稽' },
  { id: 'int-2', docNo: 'AR-202612-002', counterparty: '星辰新能源科技集团', bizDate: '2026-12-06', summary: 'PACK 模组辅材供货结算', amount: 84200, status: '未勾稽' },
  { id: 'int-3', docNo: 'AR-202612-003', counterparty: '博远供应链管理中心', bizDate: '2026-12-10', summary: '干线冷链运费代垫结算', amount: 36500, status: '未勾稽' },
  { id: 'int-4', docNo: 'AR-202612-004', counterparty: '恒泰实业制造基地', bizDate: '2026-12-12', summary: '模具维保服务费结算', amount: 52000, status: '已勾稽', matchGroupId: 'MG-01' },
  { id: 'int-5', docNo: 'AR-202612-005', counterparty: '华东精密组件有限公司', bizDate: '2026-12-18', summary: '急单加急插单附加费', amount: 19450, status: '差异挂账', diffNote: '对方暂扣质保尾差 ¥450' }
];

const INITIAL_EXTERNAL_ROWS: LedgerRow[] = [
  { id: 'ext-1', docNo: 'STMT-9901', counterparty: '华东精密组件有限公司', bizDate: '2026-12-04', summary: '网银回单 / 货款结算', amount: 128600, status: '未勾稽' },
  { id: 'ext-2', docNo: 'STMT-9902', counterparty: '星辰新能源科技集团', bizDate: '2026-12-07', summary: '分笔付款 / 第一笔', amount: 50000, status: '未勾稽' },
  { id: 'ext-3', docNo: 'STMT-9903', counterparty: '星辰新能源科技集团', bizDate: '2026-12-08', summary: '分笔付款 / 尾款', amount: 34200, status: '未勾稽' },
  { id: 'ext-4', docNo: 'STMT-9904', counterparty: '博远供应链管理中心', bizDate: '2026-12-11', summary: '月度运费对账回款', amount: 36200, status: '未勾稽' },
  { id: 'ext-5', docNo: 'STMT-9905', counterparty: '恒泰实业制造基地', bizDate: '2026-12-13', summary: '服务费对公转账', amount: 52000, status: '已勾稽', matchGroupId: 'MG-01' },
  { id: 'ext-6', docNo: 'STMT-9906', counterparty: '华东精密组件有限公司', bizDate: '2026-12-19', summary: '加急费实付回单', amount: 19000, status: '差异挂账', diffNote: '扣减质保尾差 ¥450' }
];

function formatCny(amount: number) {
  return `¥${amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function ReconciliationSplitTemplatePage() {
  const [internalRows, setInternalRows] = useState<LedgerRow[]>(INITIAL_INTERNAL_ROWS);
  const [externalRows, setExternalRows] = useState<LedgerRow[]>(INITIAL_EXTERNAL_ROWS);
  const [selectedLeft, setSelectedLeft] = useState<string[]>(['int-1']);
  const [selectedRight, setSelectedRight] = useState<string[]>(['ext-1']);
  const [statusFilter, setStatusFilter] = useState<'全部' | MatchStatus>('全部');
  const [keyword, setKeyword] = useState('');
  const [diffDrawerOpen, setDiffDrawerOpen] = useState(false);
  const [diffCategory, setDiffCategory] = useState('税率尾差');
  const [diffReason, setDiffReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [groupSeq, setGroupSeq] = useState(2);

  const filterRow = (row: LedgerRow) => {
    if (statusFilter !== '全部' && row.status !== statusFilter) return false;
    const kw = keyword.trim();
    if (!kw) return true;
    return row.docNo.includes(kw) || row.counterparty.includes(kw) || row.summary.includes(kw);
  };

  const visibleLeft = useMemo(() => internalRows.filter(filterRow), [internalRows, statusFilter, keyword]);
  const visibleRight = useMemo(() => externalRows.filter(filterRow), [externalRows, statusFilter, keyword]);

  const leftSum = useMemo(
    () => internalRows.filter((r) => selectedLeft.includes(r.id)).reduce((acc, r) => acc + r.amount, 0),
    [internalRows, selectedLeft]
  );
  const rightSum = useMemo(
    () => externalRows.filter((r) => selectedRight.includes(r.id)).reduce((acc, r) => acc + r.amount, 0),
    [externalRows, selectedRight]
  );
  const selectedDiff = leftSum - rightSum;
  const canExactMatch = selectedLeft.length > 0 && selectedRight.length > 0 && selectedDiff === 0;
  const canRecordDiff = selectedLeft.length > 0 && selectedRight.length > 0 && selectedDiff !== 0;

  const kpis = useMemo(() => {
    const pendingCount = internalRows.filter((r) => r.status === '未勾稽').length;
    const internalTotal = internalRows.reduce((acc, r) => acc + r.amount, 0);
    const externalTotal = externalRows.reduce((acc, r) => acc + r.amount, 0);
    return {
      pendingCount,
      internalTotal,
      externalTotal,
      netDiff: internalTotal - externalTotal
    };
  }, [internalRows, externalRows]);

  const toggleSelect = (id: string, side: 'left' | 'right', status: MatchStatus) => {
    if (status === '已勾稽') return;
    if (side === 'left') {
      setSelectedLeft((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    } else {
      setSelectedRight((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    }
    setFeedback('');
  };

  const handleConfirmMatch = () => {
    if (!canExactMatch) return;
    const gid = `MG-${String(groupSeq).padStart(2, '0')}`;
    setInternalRows((prev) =>
      prev.map((r) => (selectedLeft.includes(r.id) ? { ...r, status: '已勾稽', matchGroupId: gid } : r))
    );
    setExternalRows((prev) =>
      prev.map((r) => (selectedRight.includes(r.id) ? { ...r, status: '已勾稽', matchGroupId: gid } : r))
    );
    setSelectedLeft([]);
    setSelectedRight([]);
    setGroupSeq((n) => n + 1);
    setFeedback(`已完成 ${gid} 勾稽核销 (金额 ${formatCny(leftSum)})`);
  };

  const handleSubmitDiff = () => {
    const note = `${diffCategory}${diffReason.trim() ? `：${diffReason.trim()}` : ''} (差额 ${formatCny(selectedDiff)})`;
    setInternalRows((prev) =>
      prev.map((r) => (selectedLeft.includes(r.id) ? { ...r, status: '差异挂账', diffNote: note } : r))
    );
    setExternalRows((prev) =>
      prev.map((r) => (selectedRight.includes(r.id) ? { ...r, status: '差异挂账', diffNote: note } : r))
    );
    setSelectedLeft([]);
    setSelectedRight([]);
    setDiffReason('');
    setDiffDrawerOpen(false);
    setFeedback(`已登记差异挂账：${note}`);
  };

  const handleReset = () => {
    setInternalRows(INITIAL_INTERNAL_ROWS);
    setExternalRows(INITIAL_EXTERNAL_ROWS);
    setSelectedLeft(['int-1']);
    setSelectedRight(['ext-1']);
    setStatusFilter('全部');
    setKeyword('');
    setFeedback('');
    setGroupSeq(2);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="对账结算双栏页"
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              重置样本
            </Button>
            <Button variant="primary" disabled={!canExactMatch} onClick={handleConfirmMatch}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              确认勾稽核销
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
          <div className="text-[12px] text-slate-500">待核销单据</div>
          <div className="mt-1 text-[20px] font-semibold tabular-nums text-slate-900">{kpis.pendingCount}</div>
        </div>
        <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
          <div className="text-[12px] text-slate-500">我方业务台账总额</div>
          <div className="mt-1 text-[20px] font-semibold tabular-nums text-slate-900">{formatCny(kpis.internalTotal)}</div>
        </div>
        <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
          <div className="text-[12px] text-slate-500">对方回单/账单总额</div>
          <div className="mt-1 text-[20px] font-semibold tabular-nums text-slate-900">{formatCny(kpis.externalTotal)}</div>
        </div>
        <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-3">
          <div className="text-[12px] text-slate-500">累计轧差金额</div>
          <div className={`mt-1 text-[20px] font-semibold tabular-nums ${kpis.netDiff === 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
            {formatCny(kpis.netDiff)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {(['全部', '未勾稽', '已勾稽', '差异挂账'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition-colors ${
                statusFilter === tab
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="relative w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索单号、往来单位或摘要"
            className="pl-8"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-blue-200 bg-blue-50/60 px-4 py-2.5 text-[13px]">
        <div className="flex flex-wrap items-center gap-4 text-slate-700">
          <span>
            已选我方 <strong className="tabular-nums text-slate-900">{selectedLeft.length}</strong> 笔：
            <strong className="tabular-nums text-slate-900">{formatCny(leftSum)}</strong>
          </span>
          <span>
            已选对方 <strong className="tabular-nums text-slate-900">{selectedRight.length}</strong> 笔：
            <strong className="tabular-nums text-slate-900">{formatCny(rightSum)}</strong>
          </span>
          <span>
            当前差额：
            <strong className={`tabular-nums ${selectedDiff === 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
              {formatCny(selectedDiff)}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          {feedback && <span className="text-[12px] text-emerald-700">{feedback}</span>}
          <Button
            size="sm"
            disabled={!canRecordDiff}
            onClick={() => setDiffDrawerOpen(true)}
          >
            <FileWarning className="h-3.5 w-3.5" />
            登记差异挂账
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-[var(--control-radius)] border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-slate-800">我方业务台账 (应收/应付)</h2>
            <span className="text-[12px] text-slate-500">支持多笔合并勾稽</span>
          </div>
          <div className="divide-y divide-slate-100" role="list">
            {visibleLeft.map((row) => {
              const checked = selectedLeft.includes(row.id);
              const locked = row.status === '已勾稽';
              return (
                <div
                  key={row.id}
                  role="listitem"
                  onClick={() => toggleSelect(row.id, 'left', row.status)}
                  className={`flex cursor-pointer items-start justify-between gap-3 px-4 py-3 transition-colors ${
                    locked ? 'cursor-default bg-slate-50/60 opacity-80' : checked ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-medium text-slate-900">{row.docNo}</span>
                        <StatusBadge status={row.status} />
                        {row.matchGroupId && (
                          <span className="font-mono text-[11px] text-slate-400">{row.matchGroupId}</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[13px] font-medium text-slate-800">{row.counterparty}</div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {row.bizDate} / {row.summary}
                      </div>
                      {row.diffNote && <div className="mt-1 text-[12px] text-amber-700">{row.diffNote}</div>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-semibold tabular-nums text-slate-900">
                    {formatCny(row.amount)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-[var(--control-radius)] border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <h2 className="text-[13px] font-semibold text-slate-800">对方对账单 / 银行回单</h2>
            <span className="text-[12px] text-slate-500">支持一笔拆多笔核销</span>
          </div>
          <div className="divide-y divide-slate-100" role="list">
            {visibleRight.map((row) => {
              const checked = selectedRight.includes(row.id);
              const locked = row.status === '已勾稽';
              return (
                <div
                  key={row.id}
                  role="listitem"
                  onClick={() => toggleSelect(row.id, 'right', row.status)}
                  className={`flex cursor-pointer items-start justify-between gap-3 px-4 py-3 transition-colors ${
                    locked ? 'cursor-default bg-slate-50/60 opacity-80' : checked ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-medium text-slate-900">{row.docNo}</span>
                        <StatusBadge status={row.status} />
                        {row.matchGroupId && (
                          <span className="font-mono text-[11px] text-slate-400">{row.matchGroupId}</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[13px] font-medium text-slate-800">{row.counterparty}</div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {row.bizDate} / {row.summary}
                      </div>
                      {row.diffNote && <div className="mt-1 text-[12px] text-amber-700">{row.diffNote}</div>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-semibold tabular-nums text-slate-900">
                    {formatCny(row.amount)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <Drawer
        open={diffDrawerOpen}
        title="登记对账差异挂账"
        onClose={() => setDiffDrawerOpen(false)}
        footer={
          <>
            <Button onClick={() => setDiffDrawerOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleSubmitDiff}>
              确认挂账
            </Button>
          </>
        }
      >
        <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
          当前选中差额：{formatCny(selectedDiff)} (我方 {formatCny(leftSum)} vs 对方 {formatCny(rightSum)})
        </div>
        <FormField label="差异原因分类" required>
          <Select value={diffCategory} onChange={(e) => setDiffCategory(e.target.value)}>
            <option value="税率尾差">税率尾差</option>
            <option value="跨期入账">跨期入账</option>
            <option value="运费/质保扣减">运费/质保扣减</option>
            <option value="汇兑损益">汇兑损益</option>
          </Select>
        </FormField>
        <FormField label="补充说明">
          <Input
            value={diffReason}
            onChange={(e) => setDiffReason(e.target.value)}
            placeholder="请输入差异核实依据或后续跟进计划"
          />
        </FormField>
      </Drawer>
    </div>
  );
}
