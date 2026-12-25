'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileCheck2,
  Paperclip,
  RotateCcw,
  Upload,
  Wallet
} from 'lucide-react';
import type React from 'react';
import {
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

type TabKey = 'basic' | 'qualification' | 'settlement' | 'approval';

interface NavTab {
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_TABS: NavTab[] = [
  { key: 'basic', label: '基本信息', icon: Building2 },
  { key: 'qualification', label: '资质与证照', icon: FileCheck2 },
  { key: 'settlement', label: '商务与结算', icon: Wallet },
  { key: 'approval', label: '附件与审批', icon: Paperclip }
];

interface FormData {
  supplierName: string;
  supplierCode: string;
  category: string;
  region: string;
  contactName: string;
  contactPhone: string;
  address: string;
  creditCode: string;
  legalPerson: string;
  licenseExpiry: string;
  certLevel: string;
  taxpayerType: string;
  registeredCapital: string;
  currency: string;
  paymentTerm: string;
  taxRate: string;
  bankName: string;
  bankAccount: string;
  contractAmount: string;
  attachmentNames: string;
  reviewer: string;
  department: string;
  priority: string;
  remark: string;
}

const INITIAL_FORM: FormData = {
  supplierName: '华瑞精密供应链有限公司',
  supplierCode: 'SUP-2026-084',
  category: '生产耗材',
  region: '华东大区',
  contactName: '林致远',
  contactPhone: '13816249012',
  address: '上海市闵行区漕河泾开发区宜山路 900 号',
  creditCode: '91310112MA1G8K4X2P',
  legalPerson: '周明辉',
  licenseExpiry: '2029-06-30',
  certLevel: 'ISO9001',
  taxpayerType: 'general',
  registeredCapital: '2000',
  currency: 'CNY',
  paymentTerm: 'net30',
  taxRate: '13',
  bankName: '招商银行上海分行漕河泾支行',
  bankAccount: '1219 3842 0110 802',
  contractAmount: '1500000',
  attachmentNames: '营业执照副本.pdf、开户许可证.pdf',
  reviewer: '许嘉宁',
  department: '采购管理部',
  priority: 'normal',
  remark: '年度重点备选供应商，已完成初步实地考察。'
};

type FormErrors = Partial<Record<keyof FormData, string>>;

function validateTab(tab: TabKey, form: FormData): FormErrors {
  const errors: FormErrors = {};
  if (tab === 'basic') {
    if (!form.supplierName.trim()) {
      errors.supplierName = '请输入供应商全称';
    }
    if (!form.contactName.trim()) {
      errors.contactName = '请输入联系人姓名';
    }
    if (!form.contactPhone.trim()) {
      errors.contactPhone = '请输入联系电话';
    }
  }
  if (tab === 'qualification') {
    if (!form.creditCode.trim()) {
      errors.creditCode = '请输入统一社会信用代码';
    }
    if (!form.legalPerson.trim()) {
      errors.legalPerson = '请输入法定代表人';
    }
    if (!form.licenseExpiry.trim()) {
      errors.licenseExpiry = '请选择证照有效期';
    }
  }
  if (tab === 'settlement') {
    if (!form.bankName.trim()) {
      errors.bankName = '请输入开户银行';
    }
    if (!form.bankAccount.trim()) {
      errors.bankAccount = '请输入银行账号';
    }
  }
  if (tab === 'approval') {
    if (!form.reviewer.trim()) {
      errors.reviewer = '请指定审批负责人';
    }
  }
  return errors;
}

function FieldLabel({
  htmlFor,
  label,
  required
}: {
  htmlFor: string;
  label: string;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-[13px] font-medium text-[var(--text-primary)]"
    >
      {required && (
        <span data-slot="required-mark" className="mr-1 text-[#ff4d4f]">
          *
        </span>
      )}
      {label}
    </label>
  );
}

export default function FormSettingsTabsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>('basic');
  const [form, setForm] = useState<FormData>(INITIAL_FORM);
  const [touchedTabs, setTouchedTabs] = useState<Record<TabKey, boolean>>({
    basic: true,
    qualification: true,
    settlement: true,
    approval: true
  });
  const [docStatus, setDocStatus] = useState<'草稿' | '待审核'>('草稿');

  const tabErrors = useMemo<Record<TabKey, FormErrors>>(
    () => ({
      basic: validateTab('basic', form),
      qualification: validateTab('qualification', form),
      settlement: validateTab('settlement', form),
      approval: validateTab('approval', form)
    }),
    [form]
  );

  const activeIndex = NAV_TABS.findIndex((t) => t.key === activeTab);
  const activeErrors = tabErrors[activeTab];

  const updateField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setDocStatus('草稿');
    setActiveTab('basic');
    toast.info('已重置登记单内容');
  };

  const handleSaveDraft = () => {
    setDocStatus('草稿');
    toast.success(`已保存草稿 ${form.supplierCode}`);
  };

  const handlePrev = () => {
    if (activeIndex > 0) {
      setActiveTab(NAV_TABS[activeIndex - 1].key);
    }
  };

  const handleNext = () => {
    setTouchedTabs((prev) => ({ ...prev, [activeTab]: true }));
    if (Object.keys(activeErrors).length > 0) {
      toast.warning('当前页签存在未填必填项，请补充后再切换');
      return;
    }
    if (activeIndex < NAV_TABS.length - 1) {
      setActiveTab(NAV_TABS[activeIndex + 1].key);
    }
  };

  const handleSubmit = () => {
    setTouchedTabs({
      basic: true,
      qualification: true,
      settlement: true,
      approval: true
    });
    const firstInvalidTab = NAV_TABS.find(
      (t) => Object.keys(tabErrors[t.key]).length > 0
    );
    if (firstInvalidTab) {
      setActiveTab(firstInvalidTab.key);
      toast.warning(`请先完善「${firstInvalidTab.label}」页签中的必填信息`);
      return;
    }
    setDocStatus('待审核');
    toast.success(`企业供应商准入登记单 ${form.supplierCode} 已提交审核`);
  };

  const completedTabCount = NAV_TABS.filter(
    (t) => Object.keys(tabErrors[t.key]).length === 0
  ).length;

  return (
    <div className="flex flex-col gap-[var(--layout-gap)] pb-20">
      <PageHeader
        title="纵向页签表单页"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={docStatus} />
            <Button variant="default" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              重置
            </Button>
            <Button variant="primary" onClick={handleSubmit}>
              提交表单
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <aside className="rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-card)] p-3 lg:col-span-3 lg:self-start">
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-split)] pb-2">
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              企业供应商准入登记单
            </span>
            <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
              {completedTabCount}/{NAV_TABS.length}
            </span>
          </div>
          <nav aria-label="表单页签导航" className="flex flex-col gap-1">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              const errorCount = Object.keys(tabErrors[tab.key]).length;
              const showError = touchedTabs[tab.key] && errorCount > 0;
              return (
                <button
                  key={tab.key}
                  type="button"
                  data-slot="vertical-tab"
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--control-radius)] px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? 'text-[var(--brand-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    />
                    <span className="truncate text-[13px] font-medium">
                      {tab.label}
                    </span>
                  </div>
                  {showError ? (
                    <span
                      title={`待完善 ${errorCount} 项`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-[#ff4d4f] tabular-nums"
                    >
                      <AlertCircle className="h-3 w-3" />
                      {errorCount}
                    </span>
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex flex-col gap-[var(--layout-gap)] lg:col-span-9">
          {activeTab === 'basic' && (
            <Card title="基本信息">
              <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-name" label="供应商全称" required />
                  <Input
                    id="sup-name"
                    value={form.supplierName}
                    onChange={(e) => updateField('supplierName', e.target.value)}
                    placeholder="请输入工商注册全称"
                  />
                  {touchedTabs.basic && activeErrors.supplierName && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.supplierName}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-code" label="登记单号" />
                  <Input
                    id="sup-code"
                    value={form.supplierCode}
                    disabled
                    className="tabular-nums"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-category" label="供应品类" />
                  <Select
                    id="sup-category"
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                  >
                    <option value="生产耗材">生产耗材</option>
                    <option value="设备维保">设备维保</option>
                    <option value="仓储物流">仓储物流</option>
                    <option value="信息技术">信息技术</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-region" label="所属大区" />
                  <Select
                    id="sup-region"
                    value={form.region}
                    onChange={(e) => updateField('region', e.target.value)}
                  >
                    <option value="华东大区">华东大区</option>
                    <option value="华南大区">华南大区</option>
                    <option value="华北大区">华北大区</option>
                    <option value="西南大区">西南大区</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-contact" label="业务联系人" required />
                  <Input
                    id="sup-contact"
                    value={form.contactName}
                    onChange={(e) => updateField('contactName', e.target.value)}
                    placeholder="请输入联系人姓名"
                  />
                  {touchedTabs.basic && activeErrors.contactName && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.contactName}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-phone" label="联系电话" required />
                  <Input
                    id="sup-phone"
                    value={form.contactPhone}
                    onChange={(e) => updateField('contactPhone', e.target.value)}
                    placeholder="请输入手机或座机号码"
                    className="tabular-nums"
                  />
                  {touchedTabs.basic && activeErrors.contactPhone && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.contactPhone}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <FieldLabel htmlFor="sup-addr" label="办公地址" />
                  <Input
                    id="sup-addr"
                    value={form.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="请输入详细办公或注册地址"
                  />
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'qualification' && (
            <Card title="资质与证照">
              <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel
                    htmlFor="sup-credit"
                    label="统一社会信用代码"
                    required
                  />
                  <Input
                    id="sup-credit"
                    value={form.creditCode}
                    onChange={(e) => updateField('creditCode', e.target.value)}
                    placeholder="请输入18位信用代码"
                    className="font-mono"
                  />
                  {touchedTabs.qualification && activeErrors.creditCode && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.creditCode}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-legal" label="法定代表人" required />
                  <Input
                    id="sup-legal"
                    value={form.legalPerson}
                    onChange={(e) => updateField('legalPerson', e.target.value)}
                    placeholder="请输入法定代表人姓名"
                  />
                  {touchedTabs.qualification && activeErrors.legalPerson && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.legalPerson}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel
                    htmlFor="sup-expiry"
                    label="营业执照有效期"
                    required
                  />
                  <Input
                    id="sup-expiry"
                    type="date"
                    value={form.licenseExpiry}
                    onChange={(e) => updateField('licenseExpiry', e.target.value)}
                  />
                  {touchedTabs.qualification && activeErrors.licenseExpiry && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.licenseExpiry}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-cert" label="质量体系认证" />
                  <Select
                    id="sup-cert"
                    value={form.certLevel}
                    onChange={(e) => updateField('certLevel', e.target.value)}
                  >
                    <option value="ISO9001">ISO9001 质量管理体系</option>
                    <option value="ISO14001">ISO14001 环境管理体系</option>
                    <option value="ISO27001">ISO27001 信息安全体系</option>
                    <option value="none">暂无体系认证</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-taxpayer" label="纳税人资质" />
                  <Select
                    id="sup-taxpayer"
                    value={form.taxpayerType}
                    onChange={(e) => updateField('taxpayerType', e.target.value)}
                  >
                    <option value="general">增值税一般纳税人</option>
                    <option value="small">小规模纳税人</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-capital" label="注册资本万元" />
                  <Input
                    id="sup-capital"
                    type="number"
                    value={form.registeredCapital}
                    onChange={(e) =>
                      updateField('registeredCapital', e.target.value)
                    }
                    className="tabular-nums"
                  />
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'settlement' && (
            <Card title="商务与结算">
              <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-currency" label="结算币种" />
                  <Select
                    id="sup-currency"
                    value={form.currency}
                    onChange={(e) => updateField('currency', e.target.value)}
                  >
                    <option value="CNY">人民币 CNY</option>
                    <option value="USD">美元 USD</option>
                    <option value="EUR">欧元 EUR</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-term" label="付款账期" />
                  <Select
                    id="sup-term"
                    value={form.paymentTerm}
                    onChange={(e) => updateField('paymentTerm', e.target.value)}
                  >
                    <option value="net15">票到 15 日</option>
                    <option value="net30">票到 30 日</option>
                    <option value="net60">票到 60 日</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-tax" label="默认税率" />
                  <Select
                    id="sup-tax"
                    value={form.taxRate}
                    onChange={(e) => updateField('taxRate', e.target.value)}
                  >
                    <option value="13">13% 增值税专用发票</option>
                    <option value="9">9% 增值税专用发票</option>
                    <option value="6">6% 增值税专用发票</option>
                    <option value="3">3% 增值税普通发票</option>
                  </Select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-amount" label="预估年采购额元" />
                  <Input
                    id="sup-amount"
                    type="number"
                    value={form.contractAmount}
                    onChange={(e) => updateField('contractAmount', e.target.value)}
                    className="tabular-nums"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-bank" label="开户银行" required />
                  <Input
                    id="sup-bank"
                    value={form.bankName}
                    onChange={(e) => updateField('bankName', e.target.value)}
                    placeholder="请输入开户行全称"
                  />
                  {touchedTabs.settlement && activeErrors.bankName && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.bankName}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-account" label="银行账号" required />
                  <Input
                    id="sup-account"
                    value={form.bankAccount}
                    onChange={(e) => updateField('bankAccount', e.target.value)}
                    placeholder="请输入对公银行账号"
                    className="font-mono"
                  />
                  {touchedTabs.settlement && activeErrors.bankAccount && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.bankAccount}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          )}

          {activeTab === 'approval' && (
            <Card title="附件与审批">
              <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2">
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <FieldLabel htmlFor="sup-files" label="已上传证照附件" />
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-dashed border-[var(--border-color)] bg-[var(--surface-subtle)] px-4 py-3">
                    <span className="text-[13px] text-[var(--text-primary)]">
                      {form.attachmentNames}
                    </span>
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => {
                        updateField(
                          'attachmentNames',
                          `${form.attachmentNames}、资质评审表.pdf`
                        );
                        toast.info('已模拟添加附件 资质评审表.pdf');
                      }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      补充上传
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-reviewer" label="审批负责人" required />
                  <Input
                    id="sup-reviewer"
                    value={form.reviewer}
                    onChange={(e) => updateField('reviewer', e.target.value)}
                    placeholder="请输入审批人姓名"
                  />
                  {touchedTabs.approval && activeErrors.reviewer && (
                    <span className="text-[12px] text-[#ff4d4f]">
                      {activeErrors.reviewer}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="sup-dept" label="归口部门" />
                  <Input
                    id="sup-dept"
                    value={form.department}
                    onChange={(e) => updateField('department', e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <span className="block text-[13px] font-medium text-[var(--text-primary)]">
                    办理优先级
                  </span>
                  <div className="flex h-8 items-center gap-5">
                    {[
                      { value: 'normal', label: '常规' },
                      { value: 'high', label: '优先' },
                      { value: 'urgent', label: '加急' }
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--text-primary)]"
                      >
                        <input
                          type="radio"
                          name="supplier-priority"
                          checked={form.priority === opt.value}
                          onChange={() => updateField('priority', opt.value)}
                          className="accent-[var(--brand-primary)]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <FieldLabel htmlFor="sup-remark" label="审核备注" />
                  <textarea
                    id="sup-remark"
                    rows={3}
                    value={form.remark}
                    onChange={(e) => updateField('remark', e.target.value)}
                    placeholder="请填写准入背景或补充说明"
                    className="w-full rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 py-2 text-[var(--control-font-size)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--brand-primary)] focus:outline-none"
                  />
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3">
        <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
          当前页签 {activeIndex + 1} / {NAV_TABS.length}，已完成{' '}
          {completedTabCount} 组
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="default"
            disabled={activeIndex === 0}
            onClick={handlePrev}
          >
            上一步
          </Button>
          <Button
            variant="default"
            disabled={activeIndex === NAV_TABS.length - 1}
            onClick={handleNext}
          >
            下一步
          </Button>
          <Button variant="default" onClick={handleSaveDraft}>
            保存草稿
          </Button>
          <Button variant="primary" onClick={handleSubmit}>
            提交表单
          </Button>
        </div>
      </div>
    </div>
  );
}
