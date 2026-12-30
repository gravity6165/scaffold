import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Minus, Package, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  MobileEmpty,
  MobileNavBar,
  useMobileToast
} from '../components/mobile/ui';
import { useH5Store } from '../store/h5Store';
import {
  EntityPickerView,
  OUTBOUND_PRODUCT_CATALOG,
  type PickerEntityItem
} from './EntityPickerView';

const WAREHOUSE_OPTIONS: PickerEntityItem[] = [
  {
    id: 'unit-east',
    code: 'NODE-HD-01',
    name: '华东运营节点',
    category: '中心节点',
    spec: '主力协同中心',
    unit: '项',
    stock: 999,
    unitPrice: 0
  },
  {
    id: 'unit-jingan',
    code: 'NODE-JA-02',
    name: '华东一号站点',
    category: '区域站点',
    spec: '市区快速响应',
    unit: '项',
    stock: 420,
    unitPrice: 0
  },
  {
    id: 'unit-xihu',
    code: 'NODE-XH-03',
    name: '华东二号站点',
    category: '区域站点',
    spec: '跨区协同调度',
    unit: '项',
    stock: 610,
    unitPrice: 0
  }
];

interface OutboundLineState {
  item: PickerEntityItem;
  qty: number;
}

const INITIAL_OUTBOUND_LINES: OutboundLineState[] = [
  { item: OUTBOUND_PRODUCT_CATALOG[0], qty: 2 },
  { item: OUTBOUND_PRODUCT_CATALOG[2], qty: 3 }
];

function formatCurrency(value: number): string {
  return `¥${value.toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

export function OutboundOrderFormView({
  onBack,
  onSubmitted
}: {
  onBack: () => void;
  onSubmitted: (summary: {
    code: string;
    itemCount: number;
    totalQty: number;
    totalAmount: number;
  }) => void;
}) {
  const { addRecord, resetEpoch } = useH5Store();
  const { showToast } = useMobileToast();
  const [pickerMode, setPickerMode] = useState<'none' | 'warehouse' | 'product'>('none');
  const [selectedWarehouse, setSelectedWarehouse] = useState<PickerEntityItem>(WAREHOUSE_OPTIONS[0]);
  const [department, setDepartment] = useState('华东区域服务组');
  const [remark, setRemark] = useState('');
  const [lines, setLines] = useState<OutboundLineState[]>(INITIAL_OUTBOUND_LINES);
  const [submitting, setSubmitting] = useState(false);
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setPickerMode('none');
      setSelectedWarehouse(WAREHOUSE_OPTIONS[0]);
      setDepartment('华东区域服务组');
      setRemark('');
      setLines(INITIAL_OUTBOUND_LINES);
      setSubmitting(false);
    }
  }, [resetEpoch]);

  const summary = useMemo(() => {
    const itemCount = lines.length;
    const totalQty = lines.reduce((sum, line) => sum + line.qty, 0);
    const totalAmount = lines.reduce((sum, line) => sum + line.qty * line.item.unitPrice, 0);
    return { itemCount, totalQty, totalAmount };
  }, [lines]);

  const handleConfirmWarehouse = (selected: PickerEntityItem[]) => {
    if (selected[0]) {
      setSelectedWarehouse(selected[0]);
    }
    setPickerMode('none');
  };

  const handleConfirmProducts = (selected: PickerEntityItem[]) => {
    setLines((prev) => {
      const prevQtyMap = new Map(prev.map((line) => [line.item.id, line.qty]));
      return selected.map((item) => {
        const existing = prevQtyMap.get(item.id) ?? 1;
        const clamped = Math.max(1, Math.min(item.stock, existing));
        return { item, qty: clamped };
      });
    });
    setPickerMode('none');
  };

  const handleAdjustQty = (itemId: string, delta: number) => {
    setLines((prev) =>
      prev.map((line) => {
        if (line.item.id !== itemId) {
          return line;
        }
        const nextQty = Math.max(1, Math.min(line.item.stock, line.qty + delta));
        return { ...line, qty: nextQty };
      })
    );
  };

  const handleRemoveLine = (itemId: string) => {
    setLines((prev) => prev.filter((line) => line.item.id !== itemId));
  };

  const handleSubmit = () => {
    if (submitting) {
      return;
    }
    if (lines.length === 0) {
      showToast('请先添加至少一项出库明细', 'warning');
      return;
    }
    setSubmitting(true);
    const cleanDept = department.trim() || '默认业务部门';
    const created = addRecord({
      title: `${selectedWarehouse.name}出库申请`,
      category: '商品出库',
      subject: `${selectedWarehouse.name} ${cleanDept}`,
      amount: summary.totalAmount,
      status: '审批中'
    });
    showToast('出库单已提交', 'success');
    setSubmitting(false);
    onSubmitted({
      code: created.code,
      itemCount: summary.itemCount,
      totalQty: summary.totalQty,
      totalAmount: summary.totalAmount
    });
  };

  if (pickerMode === 'warehouse') {
    return (
      <EntityPickerView
        mode="single"
        title="选择出库仓库"
        items={WAREHOUSE_OPTIONS}
        initialSelectedIds={[selectedWarehouse.id]}
        onConfirm={handleConfirmWarehouse}
        onBack={() => setPickerMode('none')}
      />
    );
  }

  if (pickerMode === 'product') {
    return (
      <EntityPickerView
        mode="multi"
        title="选择出库商品"
        items={OUTBOUND_PRODUCT_CATALOG}
        initialSelectedIds={lines.map((line) => line.item.id)}
        onConfirm={handleConfirmProducts}
        onBack={() => setPickerMode('none')}
      />
    );
  }

  return (
    <div
      data-testid="outbound-order-form-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title="商品出库单"
        onBack={onBack}
        backLabel="返回"
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => showToast('草稿已保存', 'info')}
            className="h-8 px-2 text-[13px] font-normal text-[var(--m-text-secondary)]"
          >
            存草稿
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <section className="overflow-hidden rounded-lg border border-[var(--m-divider)] bg-[var(--m-surface-card)] px-3">
          <Button
            type="button"
            variant="ghost"
            data-testid="outbound-warehouse-cell"
            onClick={() => setPickerMode('warehouse')}
            className="flex h-11 w-full items-center justify-between rounded-none border-0 px-0 text-left font-normal hover:bg-transparent"
          >
            <span className="shrink-0 text-[13px] text-[var(--m-text-secondary)]">
              出库仓库 <span className="text-[var(--h5-danger)]">*</span>
            </span>
            <span className="flex min-w-0 items-center gap-1 text-[13px] font-medium text-[var(--m-text-primary)]">
              <span className="truncate">{selectedWarehouse.name}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
            </span>
          </Button>

          <div className="flex h-11 items-center justify-between gap-3 border-t border-[var(--m-divider)]">
            <label
              htmlFor="outbound-department-field"
              className="shrink-0 text-[13px] text-[var(--m-text-secondary)]"
            >
              领用部门 <span className="text-[var(--h5-danger)]">*</span>
            </label>
            <Input
              id="outbound-department-field"
              data-testid="outbound-department-input"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              placeholder="输入领用部门名称"
              className="h-8 border-0 bg-transparent px-0 text-right text-[13px] font-medium text-[var(--m-text-primary)] shadow-none focus-visible:ring-0"
            />
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="text-[14px] font-semibold tabular-nums text-[var(--m-text-primary)]">
              明细项 {lines.length}
            </h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid="outbound-add-items-btn"
              onClick={() => setPickerMode('product')}
              className="h-7 gap-1 rounded-md border-[var(--brand-primary)] bg-transparent px-2.5 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
            >
              <Plus className="h-3.5 w-3.5" />
              添加明细
            </Button>
          </div>

          {lines.length === 0 ? (
            <div className="rounded-lg border border-[var(--m-divider)] bg-[var(--m-surface-card)] px-3 py-6">
              <MobileEmpty
                status="empty"
                title="暂未添加明细"
                description="点击右上角添加明细选择商品"
              />
            </div>
          ) : (
            <div className="space-y-3">
              {lines.map((line) => {
                const rowSubtotal = line.qty * line.item.unitPrice;
                return (
                  <div
                    key={line.item.id}
                    data-testid={`outbound-line-${line.item.id}`}
                    className="rounded-lg border border-[var(--m-divider)] bg-[var(--m-surface-card)] p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-[var(--m-divider)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]">
                        <Package className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14px] font-semibold text-[var(--m-text-primary)]">
                          {line.item.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                          <span>{line.item.code}</span>
                          <span>库存 {line.item.stock}</span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`移除 ${line.item.name}`}
                        onClick={() => handleRemoveLine(line.item.id)}
                        className="h-8 w-8 shrink-0 rounded-md text-[var(--m-text-tertiary)] hover:text-[var(--h5-danger)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--m-divider)] pt-2.5">
                      <div className="inline-flex h-7 items-center overflow-hidden rounded-md border border-[var(--m-border-default)] bg-[var(--m-surface-card)]">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`减少 ${line.item.name} 数量`}
                          disabled={line.qty <= 1}
                          onClick={() => handleAdjustQty(line.item.id, -1)}
                          className="h-7 w-7 rounded-none border-r border-[var(--m-divider)] px-0 text-[var(--m-text-primary)]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </Button>
                        <span className="min-w-[32px] px-2 text-center text-[13px] font-medium tabular-nums text-[var(--m-text-primary)]">
                          {line.qty}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`增加 ${line.item.name} 数量`}
                          disabled={line.qty >= line.item.stock}
                          onClick={() => handleAdjustQty(line.item.id, 1)}
                          className="h-7 w-7 rounded-none border-l border-[var(--m-divider)] px-0 text-[var(--m-text-primary)]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <div className="text-[14px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                        {formatCurrency(rowSubtotal)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[var(--m-divider)] bg-[var(--m-surface-card)] p-3">
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="outbound-remark-field"
              className="text-[13px] font-medium text-[var(--m-text-primary)]"
            >
              出库备注
            </label>
            <span className="text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
              {remark.length}/120
            </span>
          </div>
          <Textarea
            id="outbound-remark-field"
            data-testid="outbound-remark-input"
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
            placeholder="填写领用用途或交付要求"
            rows={2}
            maxLength={120}
            className="min-h-[68px] resize-none rounded-md border-[var(--m-border-default)] bg-[var(--m-surface-inset)] text-[13px] text-[var(--m-text-primary)] shadow-none focus-visible:ring-1"
          />
        </section>
      </div>

      <div className="safe-pb shrink-0 border-t border-[var(--m-divider)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
              共 {summary.totalQty} 件明细
            </div>
            <div className="truncate text-[16px] font-semibold tabular-nums text-[var(--m-text-primary)]">
              合计 {formatCurrency(summary.totalAmount)}
            </div>
          </div>
          <Button
            type="button"
            disabled={submitting}
            data-testid="outbound-submit-btn"
            onClick={handleSubmit}
            className="h-10 w-28 shrink-0 rounded-lg bg-[var(--brand-primary)] text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            提交单据
          </Button>
        </div>
      </div>
    </div>
  );
}
