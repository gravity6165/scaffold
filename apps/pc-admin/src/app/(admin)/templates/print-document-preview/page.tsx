'use client';

import { useState } from 'react';
import { Printer } from 'lucide-react';
import {
  Button,
  PageHeader,
  Select
} from '@/components/ui/primitives';

type DocKind = 'invoice' | 'delivery' | 'receipt' | 'ticket';
type PaperSpecId = 'invoice-half' | 'a4-portrait' | 'a4-landscape' | 'thermal-80';

interface PaperMediaSpec {
  id: PaperSpecId;
  label: string;
  shortLabel: string;
  widthMm: number;
  heightMm: number | null;
  marginMm: number;
  orientation: 'portrait' | 'landscape' | 'thermal';
}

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
  defaultPaper: PaperSpecId;
  sellerName: string;
  sellerTaxId: string;
  buyerName: string;
  buyerTaxId: string;
  sealText: string;
  items: PrintLineItem[];
}

const PAPER_SPECS: Record<PaperSpecId, PaperMediaSpec> = {
  'invoice-half': {
    id: 'invoice-half',
    label: '发票半页宽幅 (240×140mm)',
    shortLabel: '240×140mm',
    widthMm: 240,
    heightMm: 140,
    marginMm: 8,
    orientation: 'landscape'
  },
  'a4-portrait': {
    id: 'a4-portrait',
    label: 'A4 纵向 (210×297mm)',
    shortLabel: 'A4 210×297mm',
    widthMm: 210,
    heightMm: 297,
    marginMm: 12,
    orientation: 'portrait'
  },
  'a4-landscape': {
    id: 'a4-landscape',
    label: 'A4 横向 (297×210mm)',
    shortLabel: 'A4 297×210mm',
    widthMm: 297,
    heightMm: 210,
    marginMm: 10,
    orientation: 'landscape'
  },
  'thermal-80': {
    id: 'thermal-80',
    label: '80mm 热敏小票 (80mm 连续纸)',
    shortLabel: '80mm 热敏',
    widthMm: 80,
    heightMm: null,
    marginMm: 3,
    orientation: 'thermal'
  }
};

const DOC_PRESETS: Record<DocKind, PrintDocSpec> = {
  invoice: {
    title: '增值税结算对账发票 (预览联)',
    subtitle: '智链运营中心 / 财务结算部',
    docNo: 'INV-20261227-0881',
    issueDate: '2026-12-27',
    defaultPaper: 'invoice-half',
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
    title: '标准送货单 (客户签收联)',
    subtitle: '智链运营中心 / 仓储发运部',
    docNo: 'DN-20261227-0412',
    issueDate: '2026-12-27',
    defaultPaper: 'a4-landscape',
    sellerName: '智链精密制造科技有限公司 (苏州仓)',
    sellerTaxId: '承运车牌：苏E / 88291挂',
    buyerName: '华东新能源整车制造有限公司 (总装二厂)',
    buyerTaxId: '收货月台：B区 3 号口',
    sealText: '仓储发运专用章',
    items: [
      { code: 'CELL-LFP-280', name: '磷酸铁锂电芯 (A品)', spec: '280Ah / 3.2V', unit: '支', qty: 480, unitPrice: 185, taxRate: 0.13 },
      { code: 'BUS-AL-04', name: '模组铝巴连接片', spec: 'T2.0 激光焊规格', unit: '盒', qty: 60, unitPrice: 240, taxRate: 0.13 }
    ]
  },
  receipt: {
    title: '采购入库验收单',
    subtitle: '智链运营中心 / 品质与仓储中心',
    docNo: 'GR-20261227-0195',
    issueDate: '2026-12-27',
    defaultPaper: 'a4-portrait',
    sellerName: '恒泰电子连接器股份有限公司',
    sellerTaxId: '采购单号：PO-20261215-032',
    buyerName: '智链精密制造科技有限公司 (中心原料仓)',
    buyerTaxId: '质检结论：全检合格放行',
    sealText: '入库验收专用章',
    items: [
      { code: 'CON-HV-12P', name: '高压互锁连接器', spec: '12Pin / IP68', unit: '个', qty: 1000, unitPrice: 42, taxRate: 0.13 },
      { code: 'TUBE-FR-16', name: '阻燃波纹套管', spec: 'Φ16mm / 100米卷', unit: '卷', qty: 45, unitPrice: 310, taxRate: 0.13 }
    ]
  },
  ticket: {
    title: '领料出库凭条',
    subtitle: '智链运营中心 / 线边发料台',
    docNo: 'TK-20261227-0068',
    issueDate: '2026-12-27',
    defaultPaper: 'thermal-80',
    sellerName: '中心原料仓 / 3号发料口',
    sellerTaxId: '班次：白班 B 组',
    buyerName: '总装线束 2 号产线',
    buyerTaxId: '领料人：周工',
    sealText: '仓管核发章',
    items: [
      { code: 'CON-HV-12P', name: '高压互锁连接器', spec: '12Pin', unit: '个', qty: 40, unitPrice: 42, taxRate: 0.13 },
      { code: 'WH-SENS-05', name: '轮速传感器线束', spec: 'IP67', unit: '根', qty: 20, unitPrice: 75, taxRate: 0.13 }
    ]
  }
};

const MM_TO_PX = 3.4;

function formatMoney(v: number) {
  return `¥${v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function PrintDocumentPreviewTemplatePage() {
  const [docKind, setDocKind] = useState<DocKind>('invoice');
  const [paperSpec, setPaperSpec] = useState<PaperSpecId>(DOC_PRESETS.invoice.defaultPaper);
  const [showSeal, setShowSeal] = useState(true);
  const [showSignFooter, setShowSignFooter] = useState(true);
  const [zoom, setZoom] = useState<'100' | '85'>('100');

  const doc = DOC_PRESETS[docKind];
  const media = PAPER_SPECS[paperSpec];
  const isThermal = media.orientation === 'thermal';
  const isHalfWide = media.id === 'invoice-half';

  const subTotal = doc.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const taxTotal = doc.items.reduce((sum, item) => sum + item.qty * item.unitPrice * item.taxRate, 0);
  const grandTotal = subTotal + taxTotal;

  const scaleFactor = zoom === '85' ? 0.85 : 1;
  const sheetWidthPx = Math.round(media.widthMm * MM_TO_PX * scaleFactor);
  const sheetMinHeightPx = media.heightMm ? Math.round(media.heightMm * MM_TO_PX * scaleFactor) : undefined;

  const handleDocKindChange = (nextKind: DocKind) => {
    setDocKind(nextKind);
    setPaperSpec(DOC_PRESETS[nextKind].defaultPaper);
  };

  const pageSizeRule = media.heightMm
    ? `${media.widthMm}mm ${media.heightMm}mm`
    : `${media.widthMm}mm auto`;

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <style>{`
        @media print {
          @page {
            size: ${pageSizeRule};
            margin: ${media.marginMm}mm;
          }
          body {
            background: #ffffff !important;
          }
          [data-testid="print-document-sheet"] {
            width: 100% !important;
            min-height: auto !important;
            box-shadow: none !important;
            border: 0 !important;
          }
        }
      `}</style>

      <div className="print:hidden">
        <PageHeader
          title="多纸型单据打印预览"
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
            <Select
              data-testid="print-doc-kind-select"
              value={docKind}
              onChange={(e) => handleDocKindChange(e.target.value as DocKind)}
              className="w-44"
            >
              <option value="invoice">增值税结算发票</option>
              <option value="delivery">标准送货单</option>
              <option value="receipt">采购入库验收单</option>
              <option value="ticket">领料出库凭条</option>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">纸张规格</span>
            <Select
              data-testid="print-paper-spec-select"
              value={paperSpec}
              onChange={(e) => setPaperSpec(e.target.value as PaperSpecId)}
              className="w-56"
            >
              {Object.values(PAPER_SPECS).map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">缩放</span>
            <Select
              data-testid="print-zoom-select"
              value={zoom}
              onChange={(e) => setZoom(e.target.value as '100' | '85')}
              className="w-24"
            >
              <option value="100">100%</option>
              <option value="85">85%</option>
            </Select>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
            <input
              type="checkbox"
              checked={showSeal}
              onChange={(e) => setShowSeal(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300"
            />
            <span>电子印章</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
            <input
              type="checkbox"
              checked={showSignFooter}
              onChange={(e) => setShowSignFooter(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300"
            />
            <span>签收栏</span>
          </label>
        </div>
        <span
          data-testid="print-paper-spec-badge"
          className="font-mono text-[12px] text-slate-500"
        >
          {media.shortLabel} / {doc.docNo}
        </span>
      </div>

      <div className="flex justify-center overflow-x-auto rounded-[var(--control-radius)] border border-slate-200 bg-slate-100/80 p-6 print:border-0 print:bg-white print:p-0">
        {isThermal ? (
          <article
            data-testid="print-document-sheet"
            data-paper-spec={media.id}
            style={{ width: `${sheetWidthPx}px` }}
            className="relative rounded-sm border border-slate-300 bg-white px-4 py-5 font-mono text-[11px] text-slate-900 shadow-sm print:border-0 print:shadow-none"
          >
            <header className="border-b border-dashed border-slate-400 pb-2.5 text-center">
              <div className="text-[10px] text-slate-500">{doc.subtitle}</div>
              <h1 className="mt-0.5 text-[14px] font-bold text-slate-900">{doc.title}</h1>
              <div className="mt-1 text-[10px] text-slate-600">单号：{doc.docNo}</div>
              <div className="text-[10px] text-slate-600">日期：{doc.issueDate}</div>
            </header>

            <section className="space-y-1 border-b border-dashed border-slate-400 py-2 text-[10px]">
              <div>发出：{doc.sellerName}</div>
              <div>接收：{doc.buyerName}</div>
              <div className="text-slate-500">{doc.buyerTaxId}</div>
            </section>

            <section className="space-y-2 border-b border-dashed border-slate-400 py-2.5">
              {doc.items.map((item) => {
                const amount = item.qty * item.unitPrice;
                return (
                  <div key={item.code} className="space-y-0.5">
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="flex items-center justify-between text-[10px] text-slate-600">
                      <span>{item.qty}{item.unit} × {formatMoney(item.unitPrice)}</span>
                      <span className="font-semibold tabular-nums text-slate-900">{formatMoney(amount)}</span>
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="space-y-1 py-2.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-600">不含税</span>
                <span className="tabular-nums">{formatMoney(subTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">税额(13%)</span>
                <span className="tabular-nums">{formatMoney(taxTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-300 pt-1 text-[12px] font-bold">
                <span>合计</span>
                <span className="tabular-nums">{formatMoney(grandTotal)}</span>
              </div>
            </section>

            {showSeal ? (
              <div className="mt-2 flex justify-center">
                <div
                  data-testid="print-electronic-seal"
                  className="inline-flex items-center justify-center rounded-full border-2 border-rose-600/80 px-3 py-1 text-[10px] font-bold tracking-wider text-rose-600/85"
                >
                  {doc.sealText}
                </div>
              </div>
            ) : null}

            {showSignFooter ? (
              <footer className="mt-3 border-t border-dashed border-slate-400 pt-2 text-center text-[10px] text-slate-500">
                签收人：____________  时间：{doc.issueDate}
              </footer>
            ) : null}
          </article>
        ) : (
          <article
            data-testid="print-document-sheet"
            data-paper-spec={media.id}
            style={{
              width: `${sheetWidthPx}px`,
              minHeight: sheetMinHeightPx ? `${sheetMinHeightPx}px` : undefined
            }}
            className={`relative flex flex-col justify-between rounded-sm border border-slate-300 bg-white text-slate-900 shadow-sm print:border-0 print:shadow-none ${
              isHalfWide ? 'p-6' : 'p-9'
            }`}
          >
            <div>
              <header className={`flex items-start justify-between border-b-2 border-slate-900 ${isHalfWide ? 'pb-3' : 'pb-4'}`}>
                <div>
                  <div className="text-[11px] font-medium text-slate-500">{doc.subtitle}</div>
                  <h1 className={`mt-1 font-bold tracking-wide text-slate-900 ${isHalfWide ? 'text-[18px]' : 'text-[22px]'}`}>
                    {doc.title}
                  </h1>
                </div>
                <div className="space-y-0.5 text-right font-mono text-[12px] text-slate-600">
                  <div>单据编号：{doc.docNo}</div>
                  <div>开具日期：{doc.issueDate}</div>
                  <div>纸型规格：{media.shortLabel}</div>
                </div>
              </header>

              <section className={`grid grid-cols-2 gap-4 rounded-sm border border-slate-200 bg-slate-50/70 text-[12px] ${isHalfWide ? 'mt-3 p-2.5' : 'mt-4 p-3.5'}`}>
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-slate-500">开具方 / 供货方</div>
                  <div className="font-semibold text-slate-900">{doc.sellerName}</div>
                  <div className="font-mono text-[11px] text-slate-600">{doc.sellerTaxId}</div>
                </div>
                <div className="space-y-0.5">
                  <div className="text-[11px] font-semibold text-slate-500">接收方 / 购货方</div>
                  <div className="font-semibold text-slate-900">{doc.buyerName}</div>
                  <div className="font-mono text-[11px] text-slate-600">{doc.buyerTaxId}</div>
                </div>
              </section>

              <section className={isHalfWide ? 'mt-3' : 'mt-5'}>
                <table className="w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="border-y border-slate-400 bg-slate-100/80 text-left text-[11px] font-semibold text-slate-700">
                      <th className="px-2.5 py-2">物料编码</th>
                      <th className="px-2.5 py-2">货品名称</th>
                      <th className="px-2.5 py-2">规格型号</th>
                      <th className="px-2.5 py-2 text-right">数量</th>
                      <th className="px-2.5 py-2 text-right">不含税单价</th>
                      <th className="px-2.5 py-2 text-right">金额</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.items.map((item) => {
                      const amount = item.qty * item.unitPrice;
                      return (
                        <tr key={item.code} className="border-b border-slate-200">
                          <td className="px-2.5 py-2 font-mono text-[11px] text-slate-600">{item.code}</td>
                          <td className="px-2.5 py-2 font-medium text-slate-900">{item.name}</td>
                          <td className="px-2.5 py-2 text-slate-600">{item.spec}</td>
                          <td className="px-2.5 py-2 text-right tabular-nums">{item.qty} {item.unit}</td>
                          <td className="px-2.5 py-2 text-right tabular-nums">{formatMoney(item.unitPrice)}</td>
                          <td className="px-2.5 py-2 text-right font-medium tabular-nums">{formatMoney(amount)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>

              <section className={`flex items-end justify-between gap-6 ${isHalfWide ? 'mt-4' : 'mt-6'}`}>
                <div className="flex min-h-[84px] items-center">
                  {showSeal ? (
                    <div
                      data-testid="print-electronic-seal"
                      className="flex h-20 w-20 -rotate-12 items-center justify-center rounded-full border-[2.5px] border-rose-600/80 bg-rose-50/20 text-center text-[10px] font-bold leading-tight text-rose-600/85"
                    >
                      <span className="px-1.5">{doc.sealText}</span>
                    </div>
                  ) : null}
                </div>
                <div
                  data-testid="print-totals-box"
                  className="w-72 shrink-0 space-y-1.5 rounded-sm border border-slate-200 bg-slate-50/60 p-3 text-[12px]"
                >
                  <div className="flex items-center justify-between text-slate-600">
                    <span>不含税合计</span>
                    <span className="font-mono tabular-nums">{formatMoney(subTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>增值税额 (13%)</span>
                    <span className="font-mono tabular-nums">{formatMoney(taxTotal)}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-300 pt-1.5 text-[14px] font-bold text-slate-900">
                    <span>价税合计</span>
                    <span className="font-mono tabular-nums">{formatMoney(grandTotal)}</span>
                  </div>
                </div>
              </section>
            </div>

            {showSignFooter ? (
              <footer className={`grid grid-cols-3 gap-6 border-t border-slate-200 pt-3 text-[12px] text-slate-600 ${isHalfWide ? 'mt-4' : 'mt-8'}`}>
                <div>制单人：系统演示账号</div>
                <div>复核人：____________</div>
                <div>客户签收：____________</div>
              </footer>
            ) : null}
          </article>
        )}
      </div>
    </div>
  );
}
