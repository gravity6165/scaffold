'use client';

import React, { useMemo, useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/ToastProvider';

interface OrderLineItem {
  id: string;
  sku: string;
  productName: string;
  spec: string;
  unit: string;
  qty: number;
  unitPrice: number;
  deliveryDate: string;
}

interface LinkedDoc {
  id: string;
  docNo: string;
  docType: string;
  owner: string;
  amount: number;
  status: string;
  createdAt: string;
}

interface AuditEntry {
  id: string;
  time: string;
  actor: string;
  role: string;
  action: string;
  remark: string;
}

const LINE_ITEMS: OrderLineItem[] = [
  {
    id: 'li-1',
    sku: 'MAT-2026-011',
    productName: '智能手持盘点终端',
    spec: 'V4 标准版',
    unit: '台',
    qty: 24,
    unitPrice: 1850,
    deliveryDate: '2026-12-28'
  },
  {
    id: 'li-2',
    sku: 'MAT-2026-024',
    productName: '蓝牙便携标签打印机',
    spec: '80mm 热敏',
    unit: '台',
    qty: 18,
    unitPrice: 760,
    deliveryDate: '2026-12-28'
  },
  {
    id: 'li-3',
    sku: 'MAT-2026-039',
    productName: '防水不干胶耗材卷',
    spec: '60×40mm/卷',
    unit: '箱',
    qty: 40,
    unitPrice: 320,
    deliveryDate: '2026-12-30'
  },
  {
    id: 'li-4',
    sku: 'MAT-2026-052',
    productName: '货架电子价签套件',
    spec: '2.13寸三色',
    unit: '套',
    qty: 60,
    unitPrice: 410,
    deliveryDate: '2027-01-05'
  }
];

const LINKED_DOCS: LinkedDoc[] = [
  {
    id: 'ld-1',
    docNo: 'PR-2026-120801',
    docType: '采购申请单',
    owner: '陈明远',
    amount: 95480,
    status: '已通过',
    createdAt: '2026-12-08 09:42'
  },
  {
    id: 'ld-2',
    docNo: 'CT-2026-121004',
    docType: '框架采购合同',
    owner: '林静怡',
    amount: 320000,
    status: '已生效',
    createdAt: '2026-12-10 14:15'
  },
  {
    id: 'ld-3',
    docNo: 'IN-2026-121902',
    docType: '分批入库单',
    owner: '周文博',
    amount: 44400,
    status: '已完成',
    createdAt: '2026-12-19 16:08'
  },
  {
    id: 'ld-4',
    docNo: 'AP-2026-122201',
    docType: '应付结算单',
    owner: '赵思琪',
    amount: 51080,
    status: '待审批',
    createdAt: '2026-12-22 11:20'
  }
];

const AUDIT_LOGS: AuditEntry[] = [
  {
    id: 'al-1',
    time: '2026-12-22 15:40',
    actor: '周文博',
    role: '仓储主管',
    action: '登记首批到货验收',
    remark: '终端 24 台外观及通电检测正常'
  },
  {
    id: 'al-2',
    time: '2026-12-19 16:08',
    actor: '陈明远',
    role: '采购经理',
    action: '下推分批入库单',
    remark: '生成单号 IN-2026-121902'
  },
  {
    id: 'al-3',
    time: '2026-12-15 10:25',
    actor: '林静怡',
    role: '供应链总监',
    action: '终审通过采购订单',
    remark: '价格符合年度框架协议条款'
  },
  {
    id: 'al-4',
    time: '2026-12-14 17:12',
    actor: '赵思琪',
    role: '采购专员',
    action: '提交订单审批',
    remark: '补充华东中心仓收货地址与联系人'
  }
];

export default function DetailTabsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('basic');

  const totalAmount = useMemo(() => {
    return LINE_ITEMS.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  }, []);

  const lineColumns: ColumnDef<OrderLineItem>[] = [
    {
      key: 'sku',
      title: '物料编码',
      render: (row) => <span className="font-mono text-[13px] text-[var(--text-secondary)]">{row.sku}</span>
    },
    {
      key: 'productName',
      title: '物料名称',
      render: (row) => <span className="font-medium text-[var(--text-primary)]">{row.productName}</span>
    },
    { key: 'spec', title: '规格型号', render: (row) => row.spec },
    {
      key: 'qty',
      title: '数量',
      render: (row) => <span className="tabular-nums">{row.qty} {row.unit}</span>
    },
    {
      key: 'unitPrice',
      title: '含税单价',
      render: (row) => <span className="tabular-nums">¥{row.unitPrice.toLocaleString('zh-CN')}</span>
    },
    {
      key: 'subtotal',
      title: '小计金额',
      render: (row) => (
        <span className="font-medium tabular-nums text-[var(--text-primary)]">
          ¥{(row.qty * row.unitPrice).toLocaleString('zh-CN')}
        </span>
      )
    },
    {
      key: 'deliveryDate',
      title: '期望交期',
      render: (row) => <span className="tabular-nums text-[var(--text-secondary)]">{row.deliveryDate}</span>
    }
  ];

  const linkedColumns: ColumnDef<LinkedDoc>[] = [
    {
      key: 'docNo',
      title: '单据编号',
      render: (row) => <span className="font-mono text-[13px] text-[var(--brand-primary)]">{row.docNo}</span>
    },
    { key: 'docType', title: '单据类型', render: (row) => row.docType },
    { key: 'owner', title: '经办人', render: (row) => row.owner },
    {
      key: 'amount',
      title: '金额',
      render: (row) => <span className="tabular-nums">¥{row.amount.toLocaleString('zh-CN')}</span>
    },
    { key: 'status', title: '状态', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'createdAt',
      title: '创建日期',
      render: (row) => <span className="tabular-nums text-[var(--text-secondary)]">{row.createdAt}</span>
    }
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
        title="横向页签详情页"
        actions={
          <>
            <Button onClick={() => toast.info('已导出单据 PDF 视图')}>
              <Download className="h-3.5 w-3.5" />
              导出
            </Button>
            <Button onClick={() => toast.info('已准备打印视图')}>
              <Printer className="h-3.5 w-3.5" />
              打印
            </Button>
            <Button variant="primary" onClick={() => toast.success('已发起下推入库申请')}>
              下推入库
            </Button>
          </>
        }
      />

      <Card title="单据概览">
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
          {renderField('单据编号', <span className="font-mono font-medium">PO-2026-121401</span>)}
          {renderField('单据状态', <StatusBadge status="已通过" />)}
          {renderField('负责人', '陈明远')}
          {renderField('所属部门', '供应链采购部')}
          {renderField(
            '订单总额',
            <span className="font-semibold tabular-nums">¥{totalAmount.toLocaleString('zh-CN')}</span>
          )}
          {renderField('创建时间', <span className="tabular-nums">2026-12-14 17:12</span>)}
        </div>
      </Card>

      <Card>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="basic">基本信息</TabsTrigger>
            <TabsTrigger value="items">商品明细</TabsTrigger>
            <TabsTrigger value="linked">关联单据</TabsTrigger>
            <TabsTrigger value="logs">操作记录</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="mt-5">
            <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {renderField('供应商名称', '上海华信智能设备有限公司')}
              {renderField('供应商编码', <span className="font-mono">SUP-00812</span>)}
              {renderField('币种', '人民币')}
              {renderField('付款方式', '月结 30 天')}
              {renderField('收货仓库', '华东中心仓 A 区')}
              {renderField('联系人', '吴志强 138-0013-8820')}
              {renderField('税率类型', '13% 增值税专用发票')}
              {renderField('采购类型', '标准物资采购')}
              {renderField('业务日期', <span className="tabular-nums">2026-12-14</span>)}
            </div>
            <div className="mt-5 border-t border-[var(--border-split)] pt-4">
              <div className="mb-1 text-[12px] text-[var(--text-secondary)]">备注说明</div>
              <p className="text-[14px] leading-relaxed text-[var(--text-primary)]">
                本次采购用于支持华东区域 12 家新开门店收银与仓储标准化上线，第一批手持终端及打印机已发运，剩余价签套件按约定期限分批交付。
              </p>
            </div>
          </TabsContent>

          <TabsContent value="items" className="mt-5">
            <DataTable
              columns={lineColumns}
              data={LINE_ITEMS}
              paginated={false}
              rowActions={(row) => (
                <Button variant="link" onClick={() => toast.info(`已查看 ${row.productName}`)}>
                  详情
                </Button>
              )}
            />
            <div className="mt-4 flex flex-wrap items-center justify-end gap-6 border-t border-[var(--border-split)] pt-4 text-[14px]">
              <div className="text-[var(--text-secondary)]">
                物料行数：<span className="font-medium tabular-nums text-[var(--text-primary)]">{LINE_ITEMS.length}</span>
              </div>
              <div className="text-[var(--text-secondary)]">
                合计金额：
                <span className="text-[16px] font-semibold tabular-nums text-[var(--brand-primary)]">
                  ¥{totalAmount.toLocaleString('zh-CN')}
                </span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="linked" className="mt-5">
            <DataTable
              columns={linkedColumns}
              data={LINKED_DOCS}
              paginated={false}
              rowActions={(row) => (
                <Button variant="link" onClick={() => toast.info(`已打开 ${row.docNo}`)}>
                  <FileText className="h-3.5 w-3.5" />
                  查看
                </Button>
              )}
            />
          </TabsContent>

          <TabsContent value="logs" className="mt-5">
            <div className="divide-y divide-[var(--border-split)]">
              {AUDIT_LOGS.map((entry, idx) => (
                <div key={entry.id} className="flex items-start gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div className="mt-1.5 flex flex-col items-center">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        idx === 0 ? 'bg-[var(--brand-primary)]' : 'bg-slate-300'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[14px] font-medium text-[var(--text-primary)]">
                        {entry.action}
                      </div>
                      <span className="text-[12px] tabular-nums text-[var(--text-secondary)]">
                        {entry.time}
                      </span>
                    </div>
                    <div className="mt-1 text-[13px] text-[var(--text-secondary)]">
                      {entry.actor} {entry.role} / {entry.remark}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
