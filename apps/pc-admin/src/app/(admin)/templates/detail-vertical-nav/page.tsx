'use client';

import React, { useState } from 'react';
import { Download, FileCheck2, Paperclip, Printer } from 'lucide-react';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { useToast } from '@/components/ui/ToastProvider';

interface PaymentNode {
  id: string;
  phase: string;
  ratio: string;
  amount: number;
  planDate: string;
  status: string;
}

interface AttachmentItem {
  id: string;
  name: string;
  size: string;
  uploader: string;
  date: string;
}

const NAV_SECTIONS = [
  { id: 'sec-summary', label: '合同概要' },
  { id: 'sec-parties', label: '甲乙双方信息' },
  { id: 'sec-pricing', label: '标的与价款' },
  { id: 'sec-payment', label: '履约与付款节点' },
  { id: 'sec-risk', label: '风控与附件' }
] as const;

const PAYMENT_NODES: PaymentNode[] = [
  {
    id: 'pn-1',
    phase: '首期预付款',
    ratio: '30%',
    amount: 144000,
    planDate: '2026-12-26',
    status: '已完成'
  },
  {
    id: 'pn-2',
    phase: '中期交付款',
    ratio: '40%',
    amount: 192000,
    planDate: '2027-02-20',
    status: '待处理'
  },
  {
    id: 'pn-3',
    phase: '验收尾款',
    ratio: '25%',
    amount: 120000,
    planDate: '2027-04-15',
    status: '未开始'
  },
  {
    id: 'pn-4',
    phase: '质保金',
    ratio: '5%',
    amount: 24000,
    planDate: '2027-10-15',
    status: '未开始'
  }
];

const ATTACHMENTS: AttachmentItem[] = [
  {
    id: 'att-1',
    name: '年度数字化设备采购主合同_盖章版.pdf',
    size: '4.2 MB',
    uploader: '林静怡',
    date: '2026-12-18'
  },
  {
    id: 'att-2',
    name: '技术规格书与验收标准附件.docx',
    size: '1.8 MB',
    uploader: '陈明远',
    date: '2026-12-16'
  },
  {
    id: 'att-3',
    name: '供应商营业执照及开户许可证.pdf',
    size: '2.1 MB',
    uploader: '吴志强',
    date: '2026-12-14'
  }
];

export default function DetailVerticalNavPage() {
  const toast = useToast();
  const [activeSection, setActiveSection] = useState<string>('sec-summary');

  const handleJump = (sectionId: string) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const paymentColumns: ColumnDef<PaymentNode>[] = [
    {
      key: 'phase',
      title: '付款阶段',
      render: (row) => <span className="font-medium text-[var(--text-primary)]">{row.phase}</span>
    },
    { key: 'ratio', title: '比例', render: (row) => <span className="tabular-nums">{row.ratio}</span> },
    {
      key: 'amount',
      title: '应付金额',
      render: (row) => <span className="tabular-nums">¥{row.amount.toLocaleString('zh-CN')}</span>
    },
    {
      key: 'planDate',
      title: '计划日期',
      render: (row) => <span className="tabular-nums text-[var(--text-secondary)]">{row.planDate}</span>
    },
    { key: 'status', title: '状态', render: (row) => <StatusBadge status={row.status} /> }
  ];

  const renderField = (label: string, value: React.ReactNode) => (
    <div className="space-y-1">
      <div className="text-[12px] text-[var(--text-secondary)]">{label}</div>
      <div className="text-[14px] text-[var(--text-primary)]">{value}</div>
    </div>
  );

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="纵向导航详情页"
        actions={
          <>
            <Button onClick={() => toast.info('已准备合同打印视图')}>
              <Printer className="h-3.5 w-3.5" />
              打印
            </Button>
            <Button variant="primary" onClick={() => toast.success('已发起合同归档提醒')}>
              <FileCheck2 className="h-3.5 w-3.5" />
              确认归档
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-[var(--layout-gap)] lg:flex-row lg:items-start">
        <aside className="w-full shrink-0 lg:sticky lg:top-4 lg:w-48">
          <nav className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-2">
            {NAV_SECTIONS.map((sec) => {
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleJump(sec.id)}
                  className={`flex w-full items-center rounded-[6px] px-3 py-2 text-left text-[13px] transition-colors ${
                    isActive
                      ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-[var(--layout-gap)]">
          <div id="sec-summary" className="scroll-mt-4">
            <Card title="合同概要">
              <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {renderField('合同编号', <span className="font-mono font-medium">CT-2026-121803</span>)}
                {renderField('合同名称', '门店数字化设备年度采购框架合同')}
                {renderField('合同状态', <StatusBadge status="已生效" />)}
                {renderField('合同类型', '设备采购合同')}
                {renderField('签订日期', <span className="tabular-nums">2026-12-18</span>)}
                {renderField('到期日期', <span className="tabular-nums">2027-12-17</span>)}
                {renderField('经办人', '林静怡')}
                {renderField('归属部门', '法务与采购中心')}
                {renderField('合同总额', <span className="font-semibold tabular-nums">¥480,000</span>)}
              </div>
            </Card>
          </div>

          <div id="sec-parties" className="scroll-mt-4">
            <Card title="甲乙双方信息">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4">
                  <div className="mb-3 text-[13px] font-semibold text-[var(--text-primary)]">
                    甲方 采购方
                  </div>
                  <div className="space-y-2.5">
                    {renderField('单位名称', '云端智联商业运营有限公司')}
                    {renderField('统一信用代码', <span className="font-mono text-[12px]">91310115MA1K40881X</span>)}
                    {renderField('签约代表', '陈明远')}
                    {renderField('联系地址', '上海市浦东新区张江高科园区 88 号')}
                  </div>
                </div>
                <div className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4">
                  <div className="mb-3 text-[13px] font-semibold text-[var(--text-primary)]">
                    乙方 供应方
                  </div>
                  <div className="space-y-2.5">
                    {renderField('单位名称', '上海华信智能设备有限公司')}
                    {renderField('统一信用代码', <span className="font-mono text-[12px]">91310104MA1FR9026P</span>)}
                    {renderField('签约代表', '吴志强')}
                    {renderField('联系地址', '上海市徐汇区漕河泾开发区 12 栋')}
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div id="sec-pricing" className="scroll-mt-4">
            <Card title="标的与价款">
              <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                {renderField('含税总额', <span className="font-semibold tabular-nums">¥480,000.00</span>)}
                {renderField('不含税金额', <span className="tabular-nums">¥424,778.76</span>)}
                {renderField('增值税额 13%', <span className="tabular-nums">¥55,221.24</span>)}
                {renderField('结算币种', '人民币')}
                {renderField('发票类型', '增值税专用发票')}
                {renderField('质保期限', '设备签收起 24 个月')}
              </div>
              <div className="mt-4 border-t border-[var(--border-split)] pt-4">
                <div className="mb-1 text-[12px] text-[var(--text-secondary)]">标的说明</div>
                <p className="text-[14px] leading-relaxed text-[var(--text-primary)]">
                  合同标的范围涵盖手持盘点终端、蓝牙热敏打印机、电子价签套件及相关配套电源底座，含首次现场部署指导与 24 个月硬件质保服务。
                </p>
              </div>
            </Card>
          </div>

          <div id="sec-payment" className="scroll-mt-4">
            <Card title="履约与付款节点">
              <DataTable columns={paymentColumns} data={PAYMENT_NODES} paginated={false} />
            </Card>
          </div>

          <div id="sec-risk" className="scroll-mt-4">
            <Card title="风控与附件">
              <div className="mb-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
                {renderField('风险等级', <StatusBadge status="低" />)}
                {renderField('违约金上限', '合同总额的 10%')}
                {renderField('争议解决方式', '甲方所在地仲裁委员会')}
              </div>
              <div className="divide-y divide-[var(--border-split)] border-t border-[var(--border-split)]">
                {ATTACHMENTS.map((att) => (
                  <div key={att.id} className="flex items-center justify-between gap-3 py-3 last:pb-0">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Paperclip className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                      <div className="min-w-0">
                        <div className="truncate text-[14px] text-[var(--text-primary)]">
                          {att.name}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)]">
                          {att.uploader} / {att.date} / {att.size}
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => toast.info(`正在下载 ${att.name}`)}>
                      <Download className="h-3.5 w-3.5" />
                      下载
                    </Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
