'use client';

import React, { useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { Button, Drawer, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { FormField } from '@/components/archetypes';
import { useToast } from '@/components/ui/ToastProvider';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';
import { cn } from '@/lib/utils';

interface PlanCard {
  id: string;
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  tagline: string;
  features: string[];
}

interface InvoiceRow {
  id: string;
  invoiceNo: string;
  period: string;
  planName: string;
  amount: string;
  status: string;
}

const PLANS: PlanCard[] = [
  {
    id: 'standard',
    name: '标准版',
    monthlyPrice: '1980元',
    annualPrice: '19800元',
    tagline: '适合单区域小型团队日常运营',
    features: ['最多15个成员坐席', '每月10万次自动化调用', '100GB共享资料空间']
  },
  {
    id: 'pro',
    name: '专业版',
    monthlyPrice: '4980元',
    annualPrice: '49800元',
    tagline: '适合多门店多部门协同管理',
    features: ['最多50个成员坐席', '每月50万次自动化调用', '500GB共享资料空间']
  },
  {
    id: 'enterprise',
    name: '企业版',
    monthlyPrice: '12800元',
    annualPrice: '128000元',
    tagline: '适合集团级定制权限与专属保障',
    features: ['不限基础坐席扩展', '每月300万次自动化调用', '2TB独立归档存储空间']
  }
];

const USAGE_ITEMS = [
  { label: '坐席配额', used: '42', total: '50 人', percent: 84 },
  { label: '月度调用量', used: '31.5万', total: '50万 次', percent: 63 },
  { label: '存储容量', used: '240', total: '500 GB', percent: 48 }
];

const INVOICE_ROWS: InvoiceRow[] = [
  { id: 'inv-1', invoiceNo: 'ZD202612001', period: '2026年12月', planName: '专业版', amount: '4980元', status: '待结算' },
  { id: 'inv-2', invoiceNo: 'ZD202611001', period: '2026年11月', planName: '专业版', amount: '4980元', status: '已结算' },
  { id: 'inv-3', invoiceNo: 'ZD202610001', period: '2026年10月', planName: '专业版', amount: '4980元', status: '已结算' },
  { id: 'inv-4', invoiceNo: 'ZD202609001', period: '2026年09月', planName: '标准版', amount: '1980元', status: '已结算' }
];

export default function BillingCenterPage() {
  const toast = useToast();
  const [billingCycle, setBillingCycle] = useState<'月付' | '年付'>('月付');
  const [currentPlanId, setCurrentPlanId] = useState<string>('pro');
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [targetPlanId, setTargetPlanId] = useState<string>('enterprise');
  const [targetCycle, setTargetCycle] = useState<string>('年付');

  const currentPlan = PLANS.find((p) => p.id === currentPlanId) || PLANS[1];

  const columns: ColumnDef<InvoiceRow>[] = [
    { key: 'invoiceNo', title: '账单编号', render: (r) => <span className="font-mono">{r.invoiceNo}</span>, sortable: true, sortValue: (r) => r.invoiceNo },
    { key: 'period', title: '账期', render: (r) => r.period },
    { key: 'planName', title: '套餐名称', render: (r) => r.planName },
    { key: 'amount', title: '实付金额', render: (r) => <span className="tabular-nums font-medium">{r.amount}</span> },
    { key: 'status', title: '状态', render: (r) => <StatusBadge status={r.status} /> }
  ];

  const handleConfirmUpgrade = () => {
    setCurrentPlanId(targetPlanId);
    setBillingCycle(targetCycle as '月付' | '年付');
    setUpgradeOpen(false);
    const chosen = PLANS.find((p) => p.id === targetPlanId);
    toast.success(`已切换至${chosen?.name || '目标套餐'}`);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="订阅账单"
        actions={
          <Button variant="primary" onClick={() => setUpgradeOpen(true)}>
            <ArrowUpRight className="h-4 w-4" />
            <span>升级套餐</span>
          </Button>
        }
      />

      <div className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                当前方案 {currentPlan.name}
              </h2>
              <StatusBadge status="已生效" />
            </div>
            <div className="mt-1 text-[13px] text-[var(--text-secondary)]">
              当前为{billingCycle}周期 下次续费日期 2027年01月01日
            </div>
          </div>
          <div className="text-[24px] font-semibold text-[var(--text-primary)] tabular-nums">
            {billingCycle === '月付' ? currentPlan.monthlyPrice : currentPlan.annualPrice}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-[var(--layout-gap)] border-t border-[var(--border-split)] pt-5 md:grid-cols-3">
          {USAGE_ITEMS.map((item) => (
            <div key={item.label} className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[var(--text-secondary)]">{item.label}</span>
                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                  {item.used} / {item.total}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${item.percent}%`, backgroundColor: 'var(--brand-primary)' }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-semibold text-[var(--text-primary)]">套餐方案对比</div>
          <SegmentedFilter<'月付' | '年付'>
            ariaLabel="结算周期切换"
            value={billingCycle}
            onChange={setBillingCycle}
            options={[
              { value: '月付', label: '月付' },
              { value: '年付', label: '年付' }
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-3">
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentPlanId;
            return (
              <div
                key={plan.id}
                className={cn(
                  'flex flex-col rounded-[8px] border bg-[var(--surface-card)] p-5',
                  isCurrent ? 'border-[var(--brand-primary)]' : 'border-[var(--border-split)]'
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[16px] font-semibold text-[var(--text-primary)]">{plan.name}</span>
                  {isCurrent && (
                    <span className="rounded-full bg-[var(--brand-primary-soft)] px-2.5 py-0.5 text-[12px] text-[var(--brand-primary)]">
                      当前套餐
                    </span>
                  )}
                </div>
                <div className="mt-1 text-[12px] text-[var(--text-secondary)]">{plan.tagline}</div>
                <div className="mt-4 text-[26px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {billingCycle === '月付' ? plan.monthlyPrice : plan.annualPrice}
                </div>
                <ul className="mt-4 flex-1 space-y-2 border-t border-[var(--border-split)] pt-4 text-[13px] text-[var(--text-primary)]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  variant={isCurrent ? 'default' : 'primary'}
                  disabled={isCurrent}
                  className="mt-5 w-full"
                  onClick={() => {
                    setCurrentPlanId(plan.id);
                    toast.success(`已切换至${plan.name}`);
                  }}
                >
                  {isCurrent ? '正在使用' : '切换至该方案'}
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      <DataTable
        data={INVOICE_ROWS}
        columns={columns}
        rowKey={(r) => r.id}
        rowActions={(r) => (
          <Button variant="link" onClick={() => toast.info(`正在下载凭证 ${r.invoiceNo}`)}>
            下载凭证
          </Button>
        )}
      />

      <Drawer
        open={upgradeOpen}
        title="升级订阅套餐"
        onClose={() => setUpgradeOpen(false)}
        footer={
          <div className="flex justify-end gap-2">
            <Button onClick={() => setUpgradeOpen(false)}>取消</Button>
            <Button variant="primary" onClick={handleConfirmUpgrade}>确认变更</Button>
          </div>
        }
      >
        <FormField label="目标套餐">
          <Select value={targetPlanId} onChange={(e) => setTargetPlanId(e.target.value)}>
            <option value="standard">标准版</option>
            <option value="pro">专业版</option>
            <option value="enterprise">企业版</option>
          </Select>
        </FormField>
        <FormField label="结算周期">
          <Select value={targetCycle} onChange={(e) => setTargetCycle(e.target.value)}>
            <option value="月付">月付</option>
            <option value="年付">年付</option>
          </Select>
        </FormField>
      </Drawer>
    </div>
  );
}
