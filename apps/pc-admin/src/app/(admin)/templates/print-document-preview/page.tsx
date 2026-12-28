'use client';

import { useState } from 'react';
import { Printer } from 'lucide-react';
import {
  Button,
  PageHeader,
  Select
} from '@/components/ui/primitives';

type DocKind = 'invoice' | 'delivery' | 'receipt';

interface PrintLineItem {
  code: string;
  name: string;
  spec: string;
  unit: string;
  qty: number;
  unitPrice: number;
  taxRate: number;
}

interface PrintDocSpec {
  title: string;
  subtitle: string;
  docNo: string;
  issueDate: string;
  sellerName: string;
  sellerTaxId: string;
  buyerName: string;
  buyerTaxId: string;
  sealText: string;
  items: PrintLineItem[];
}

const DOC_PRESETS: Record<DocKind, PrintDocSpec> = {
  invoice: {
    title: '增值税结算对账发票（预览联）',
    subtitle: '智链运营中心 · 财务结算部',
    docNo: 'INV-20261227-0881',
    issueDate: '2026-12-27',
    sellerName: '智链精密制造科技有限公司',
    sellerTaxId: '91310115MA1K48920X',
    buyerName: '华东新能源整车制造有限公司',
    buyerTaxId: '91320594MA2091173Q',
    sealText: '财务结算专用章',
    items: [
      { code: 'WH-800V-01', name: '高压主线束总成', spec: '800V / 屏蔽铜芯', unit: '套', qty: 120, unitPrice: 680, taxRate: 0.13 },
      { code: 'WH-COCK-02', name: '座舱仪表线束', spec: 'CAN-FD / 阻燃波纹管', unit: '套', qty: 100, unitPrice: 320, taxRate: 0.13 },
      { code: 'WH-SENS-05', name: '底盘轮速传感器线束', spec: 'IP67 防水接插件', unit: '根', qty: 200, unitPrice: 75, taxRate: 0.13 }
    ]
  },
  delivery: {
    title: '标准送货单（客户签收联）',
    subtitle: '智链运营中心 · 仓储发运部',
    docNo: 'DN-20261227-0412',
    issueDate: '2026-12-27',
    sellerName: '智链精密制造科技有限公司（苏州仓）',
    sellerTaxId: '承运车牌：苏E·88291挂',
    buyerName: '华东新能源整车制造有限公司（总装二厂）',
    buyerTaxId: '收货月台：B区 3 号口',
    sealText: '仓储发运专用章',
    items: [
      { code: 'CELL-LFP-280', name: '磷酸铁锂电芯（A品）', spec: '280Ah / 3.2V', unit: '支', qty: 480, unitPrice: 185, taxRate: 0.13 },
      { code: 'BUS-AL-04', name: '模组铝巴连接片', spec: 'T2.0 激光焊规格', unit: '盒', qty: 60, unitPrice: 240, taxRate: 0.13 }
    ]
  },
  receipt: {
    title: '采购入库验收单',
    subtitle: '智链运营中心 · 品质与仓储中心',
    docNo: 'GR-20261227-0195',
    issueDate: '2026-12-27',
    sellerName: '恒泰电子连接器股份有限公司',
    sellerTaxId: '采购单号：PO-20261215-032',
    buyerName: '智链精密制造科技有限公司（中心原料仓）',
    buyerTaxId: '质检结论：全检合格放行',
    sealText: '入库验收专用章',
    items: [
      { code: 'CON-HV-12P', name: '高压互锁连接器', spec: '12Pin / IP68', unit: '个', qty: 1000, unitPrice: 42, taxRate: 0.13 },
      { code: 'TUBE-FR-16', name: '阻燃波纹套管', spec: 'Φ16mm / 100米卷', unit: '卷', qty: 45, unitPrice: 310, taxRate: 0.13 }
    ]
  }
};

function formatMoney(v: number) {
  return `¥${v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function PrintDocumentPreviewTemplatePage() {
  const [docKind, setDocKind] = useState<DocKind>('invoice');
  const [showSeal, setShowSeal] = useState(true);
  const [showSignFooter, setShowSignFooter] = useState(true);
  const [zoom, setZoom] = useState<'100' | '85'>('100');

  const doc = DOC_PRESETS[docKind];
  const subTotal = doc.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const taxTotal = doc.items.reduce((sum, item) => sum + item.qty * item.unitPrice * item.taxRate, 0);
  const grandTotal = subTotal + taxTotal;

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <div className="print:hidden">
        <PageHeader
          title="A4 打印单据预览页"
          actions={
            <Button variant="primary" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              打印 / 导出 PDF
            </Button>
          }
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white px-4 py-2.5 text-[13px] print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">单据类型</span>
            <Select value={docKind} onChange={(e) => setDocKind(e.target.value as DocKind)} className="w-44">
              <option value="invoice">增值税结算发票</option>
              <option value="delivery">标准送货单</option>
              <option value="receipt">采购入库验收单</option>
            </Select>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-slate-700">
            <input
              type="checkbox"
              checked={showSeal}
              onChange={(e) => setShowSeal(e.target.checked)}
              className="rounded border-slate-300"
            />
            显示电子印章
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] text-slate-700">
            <input
              type="checkbox"
              checked={showSignFooter}
              onChange={(e) => setShowSignFooter(e.target.checked)}
              className="rounded border-slate-300"
            />
            显示签字验收栏
          </label>
        </div>

        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[12px]">
          {(['100', '85'] as const).map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZoom(z)}
              className={`rounded px-2.5 py-1 font-medium ${
                zoom === z ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {z}% 视图
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-center rounded-[var(--control-radius)] border border-slate-200 bg-slate-100/80 p-6 print:border-0 print:bg-white print:p-0">
        <article
          className={`relative w-full max-w-[794px] bg-white px-10 py-10 text-slate-900 shadow-sm ring-1 ring-slate-200 print:max-w-none print:px-6 print:py-4 print:shadow-none print:ring-0 ${
            zoom === '85' ? 'origin-top scale-[0.88]' : ''
          }`}
        >
          <header className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
            <div>
              <div className="text-[12px] font-medium tracking-wide text-slate-500">{doc.subtitle}</div>
              <h1 className="mt-1 text-[22px] font-bold tracking-tight text-slate-900">{doc.title}</h1>
            </div>
            <div className="text-right text-[12px] leading-6 text-slate-600">
              <div>
                单据编号：<span className="font-mono font-semibold text-slate-900">{doc.docNo}</span>
              </div>
              <div>
                开具日期：<span className="font-mono text-slate-900">{doc.issueDate}</span>
              </div>
              <div>页码：第 1 页 / 共 1 页</div>
            </div>
          </header>

          <div className="mt-5 grid grid-cols-1 gap-4 rounded border border-slate-200 bg-slate-50/50 p-4 text-[12px] sm:grid-cols-2">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">销售方 / 发货方</div>
              <div className="text-[13px] font-semibold text-slate-900">{doc.sellerName}</div>
              <div className="font-mono text-slate-600">{doc.sellerTaxId}</div>
            </div>
            <div className="space-y-1">
              <div className="text-[11px] font-semibold text-slate-500">购买方 / 收货方</div>
              <div className="text-[13px] font-semibold text-slate-900">{doc.buyerName}</div>
              <div className="font-mono text-slate-600">{doc.buyerTaxId}</div>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full border-collapse border border-slate-300 text-[12px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 px-3 py-2 text-left font-semibold">物料编码</th>
                  <th className="border border-slate-300 px-3 py-2 text-left font-semibold">名称与规格</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">单位</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right font-semibold">数量</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right font-semibold">未税单价</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right font-semibold">税额(13%)</th>
                  <th className="border border-slate-300 px-3 py-2 text-right font-semibold">价税合计</th>
                </tr>
              </thead>
              <tbody>
                {doc.items.map((item) => {
                  const net = item.qty * item.unitPrice;
                  const tax = net * item.taxRate;
                  return (
                    <tr key={item.code}>
                      <td className="border border-slate-300 px-3 py-2 font-mono text-slate-700">{item.code}</td>
                      <td className="border border-slate-300 px-3 py-2">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        <div className="text-[11px] text-slate-500">{item.spec}</div>
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 text-center text-slate-700">{item.unit}</td>
                      <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums text-slate-900">{item.qty}</td>
                      <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums text-slate-900">{formatMoney(item.unitPrice)}</td>
                      <td className="border border-slate-300 px-2.5 py-2 text-right tabular-nums text-slate-700">{formatMoney(tax)}</td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-semibold tabular-nums text-slate-900">{formatMoney(net + tax)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="text-[12px] text-slate-600">
              <div>币种：人民币（CNY）</div>
              <div className="mt-1">结算说明：本单据经双方盖章或电子签收后生效，作为对账与开票依据。</div>
            </div>
            <div className="min-w-[240px] space-y-1 text-right text-[13px]">
              <div className="flex justify-between gap-6 text-slate-600">
                <span>未税金额合计</span>
                <span className="tabular-nums">{formatMoney(subTotal)}</span>
              </div>
              <div className="flex justify-between gap-6 text-slate-600">
                <span>增值税额合计</span>
                <span className="tabular-nums">{formatMoney(taxTotal)}</span>
              </div>
              <div className="flex justify-between gap-6 border-t border-slate-300 pt-1.5 text-[15px] font-bold text-slate-900">
                <span>价税合计</span>
                <span className="tabular-nums">{formatMoney(grandTotal)}</span>
              </div>
            </div>
          </div>

          {showSignFooter && (
            <footer className="mt-6 grid grid-cols-2 gap-4 text-[12px] text-slate-600 sm:grid-cols-4">
              <div>制单人：陈明远</div>
              <div>复核人：林知远</div>
              <div>财务审批：周明辉</div>
              <div>客户签收：___________</div>
            </footer>
          )}

          {showSeal && (
            <div
              aria-label={doc.sealText}
              className="pointer-events-none absolute bottom-2 right-10 flex h-24 w-24 -rotate-12 flex-col items-center justify-center rounded-full border-2 border-rose-600/80 text-center text-rose-600/80"
            >
              <span className="text-[10px] font-bold tracking-widest">智链运营中心</span>
              <span className="my-0.5 text-[14px] leading-none">★</span>
              <span className="px-2 text-[10px] font-semibold leading-tight">{doc.sealText}</span>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
