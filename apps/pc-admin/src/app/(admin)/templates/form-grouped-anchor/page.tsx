'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import {
  Button,
  Card,
  Input,
  PageHeader,
  Select
} from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

interface AnchorSection {
  id: string;
  label: string;
  collapsible?: boolean;
}

const ANCHOR_SECTIONS: AnchorSection[] = [
  { id: 'section-basic', label: '基本信息' },
  { id: 'section-rules', label: '业务规则' },
  { id: 'section-notify', label: '归属与通知', collapsible: true },
  { id: 'section-risk', label: '风控与备注', collapsible: true }
];

export default function FormGroupedAnchorPage() {
  const toast = useToast();
  const [activeAnchor, setActiveAnchor] = useState('section-basic');
  const [collapsedPanels, setCollapsedPanels] = useState<Record<string, boolean>>({
    'section-notify': false,
    'section-risk': true
  });

  const [planName, setPlanName] = useState('2026年第四季度渠道激励方案');
  const [planCode, setPlanCode] = useState('PLN-2026-Q4-018');
  const [region, setRegion] = useState('east');
  const [effectiveDate, setEffectiveDate] = useState('2026-10-01');
  const [summary, setSummary] = useState(
    '面向华东区重点合作伙伴的分级返利与履约激励规则'
  );

  const [budgetLimit, setBudgetLimit] = useState('500000');
  const [approvalLevel, setApprovalLevel] = useState('two-step');
  const [settleCycle, setSettleCycle] = useState('monthly');
  const [autoRenew, setAutoRenew] = useState(false);
  const [allowException, setAllowException] = useState(true);

  const [ownerDept, setOwnerDept] = useState('渠道运营部');
  const [ownerName, setOwnerName] = useState('林致远');
  const [notifyChannel, setNotifyChannel] = useState('inbox-email');
  const [ccList, setCcList] = useState('finance@example.com');

  const [riskLevel, setRiskLevel] = useState('low');
  const [auditCycle, setAuditCycle] = useState('quarterly');
  const [internalNote, setInternalNote] = useState(
    '涉及跨大区联合促销时需补充财务会签记录'
  );

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    ANCHOR_SECTIONS.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (!el) {
        return;
      }
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveAnchor(sec.id);
            }
          });
        },
        {
          rootMargin: '-20% 0px -65% 0px',
          threshold: 0.05
        }
      );
      observer.observe(el);
      observers.push(observer);
    });
    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  const handleJump = (id: string) => {
    setActiveAnchor(id);
    if (collapsedPanels[id]) {
      setCollapsedPanels((prev) => ({ ...prev, [id]: false }));
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const togglePanel = (id: string) => {
    setCollapsedPanels((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReset = () => {
    setPlanName('2026年第四季度渠道激励方案');
    setPlanCode('PLN-2026-Q4-018');
    setRegion('east');
    setEffectiveDate('2026-10-01');
    setSummary('面向华东区重点合作伙伴的分级返利与履约激励规则');
    setBudgetLimit('500000');
    setApprovalLevel('two-step');
    setSettleCycle('monthly');
    setAutoRenew(false);
    setAllowException(true);
    setOwnerDept('渠道运营部');
    setOwnerName('林致远');
    setNotifyChannel('inbox-email');
    setCcList('finance@example.com');
    setRiskLevel('low');
    setAuditCycle('quarterly');
    setInternalNote('涉及跨大区联合促销时需补充财务会签记录');
    toast.info('已还原表单默认值');
  };

  const handleSave = () => {
    if (!planName.trim()) {
      handleJump('section-basic');
      toast.warning('请先填写方案名称');
      return;
    }
    toast.success(`锚点式表单「${planName.trim()}」已保存`);
  };

  const renderCollapsibleHeader = (id: string, title: string) => {
    const isCollapsed = collapsedPanels[id];
    return (
      <button
        type="button"
        onClick={() => togglePanel(id)}
        aria-expanded={!isCollapsed}
        className="flex w-full cursor-pointer items-center justify-between text-left"
      >
        <span className="text-[14px] font-semibold text-[var(--text-primary)]">
          {title}
        </span>
        {isCollapsed ? (
          <ChevronRight className="h-4 w-4 text-[var(--text-secondary)]" />
        ) : (
          <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)] pb-20">
      <PageHeader
        title="锚点式表单页"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="default" onClick={handleReset}>
              取消
            </Button>
            <Button variant="primary" onClick={handleSave}>
              保存配置
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <div className="flex flex-col gap-[var(--layout-gap)] lg:col-span-9">
          <div id="section-basic" className="scroll-mt-4">
            <Card title="基本信息">
              <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    <span data-slot="required-mark" className="mr-1 text-[#ff4d4f]">
                      *
                    </span>
                    方案名称
                  </label>
                  <Input
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                    placeholder="请输入方案名称"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    方案编号
                  </label>
                  <Input
                    value={planCode}
                    onChange={(e) => setPlanCode(e.target.value)}
                    placeholder="请输入方案编号"
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    适用大区
                  </label>
                  <Select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  >
                    <option value="east">华东大区</option>
                    <option value="south">华南大区</option>
                    <option value="north">华北大区</option>
                    <option value="all">全国通用</option>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    生效日期
                  </label>
                  <Input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    方案说明
                  </label>
                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="请简要说明适用对象与背景"
                    className="w-full rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 py-2 text-[var(--control-font-size)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--brand-primary)] focus:outline-none"
                  />
                </div>
              </div>
            </Card>
          </div>

          <div id="section-rules" className="scroll-mt-4">
            <Card title="业务规则">
              <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    预算上限元
                  </label>
                  <Input
                    type="number"
                    value={budgetLimit}
                    onChange={(e) => setBudgetLimit(e.target.value)}
                    className="tabular-nums"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    审批层级
                  </label>
                  <Select
                    value={approvalLevel}
                    onChange={(e) => setApprovalLevel(e.target.value)}
                  >
                    <option value="one-step">一级直属主管审批</option>
                    <option value="two-step">二级主管与财务会签</option>
                    <option value="three-step">三级总经理终审</option>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                    结算周期
                  </label>
                  <Select
                    value={settleCycle}
                    onChange={(e) => setSettleCycle(e.target.value)}
                  >
                    <option value="monthly">按月结算</option>
                    <option value="quarterly">按季结算</option>
                    <option value="yearly">按年结算</option>
                  </Select>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border-split)] pt-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={autoRenew}
                    onChange={(e) => setAutoRenew(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]"
                  />
                  <span>到期后无异议自动顺延一个周期</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={allowException}
                    onChange={(e) => setAllowException(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-[var(--brand-primary)]"
                  />
                  <span>允许特殊项目申请临时额度例外</span>
                </label>
              </div>
            </Card>
          </div>

          <div id="section-notify" className="scroll-mt-4">
            <Card>
              {renderCollapsibleHeader('section-notify', '归属与通知')}
              {!collapsedPanels['section-notify'] && (
                <div className="mt-4 grid grid-cols-1 gap-[var(--layout-gap)] border-t border-[var(--border-split)] pt-4 md:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      归属部门
                    </label>
                    <Input
                      value={ownerDept}
                      onChange={(e) => setOwnerDept(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      主负责人
                    </label>
                    <Input
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      通知方式
                    </label>
                    <Select
                      value={notifyChannel}
                      onChange={(e) => setNotifyChannel(e.target.value)}
                    >
                      <option value="inbox-email">站内信与邮件</option>
                      <option value="inbox">仅站内信</option>
                      <option value="email">仅邮件</option>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      抄送邮箱
                    </label>
                    <Input
                      value={ccList}
                      onChange={(e) => setCcList(e.target.value)}
                      placeholder="多个邮箱以逗号分隔"
                    />
                  </div>
                </div>
              )}
            </Card>
          </div>

          <div id="section-risk" className="scroll-mt-4">
            <Card>
              {renderCollapsibleHeader('section-risk', '风控与备注')}
              {!collapsedPanels['section-risk'] && (
                <div className="mt-4 grid grid-cols-1 gap-[var(--layout-gap)] border-t border-[var(--border-split)] pt-4 md:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      风险等级
                    </label>
                    <Select
                      value={riskLevel}
                      onChange={(e) => setRiskLevel(e.target.value)}
                    >
                      <option value="low">低风险</option>
                      <option value="medium">中风险</option>
                      <option value="high">高风险</option>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      复盘周期
                    </label>
                    <Select
                      value={auditCycle}
                      onChange={(e) => setAuditCycle(e.target.value)}
                    >
                      <option value="monthly">按月复盘</option>
                      <option value="quarterly">按季复盘</option>
                      <option value="half-year">半年度复盘</option>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="block text-[13px] font-medium text-[var(--text-primary)]">
                      补充备注
                    </label>
                    <textarea
                      rows={3}
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      className="w-full rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 py-2 text-[var(--control-font-size)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--brand-primary)] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </Card>
          </div>
        </div>

        <aside className="lg:col-span-3">
          <div className="sticky top-4 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-card)] p-3">
            <div className="mb-2 px-2 text-[12px] font-semibold text-[var(--text-secondary)]">
              章节锚点
            </div>
            <div className="flex flex-col gap-1 border-l border-[var(--border-split)] pl-2">
              {ANCHOR_SECTIONS.map((sec) => {
                const active = activeAnchor === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    data-slot="anchor-link"
                    data-active={active ? 'true' : 'false'}
                    onClick={() => handleJump(sec.id)}
                    className={`block w-full cursor-pointer rounded-[var(--control-radius)] px-2.5 py-1.5 text-left text-[13px] transition-colors ${
                      active
                        ? 'bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sec.label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3">
        <span className="text-[12px] text-[var(--text-secondary)]">
          修改后请点击右侧按钮保存配置
        </span>
        <div className="flex items-center gap-2">
          <Button variant="default" onClick={handleReset}>
            取消
          </Button>
          <Button variant="primary" onClick={handleSave}>
            保存配置
          </Button>
        </div>
      </div>
    </div>
  );
}
