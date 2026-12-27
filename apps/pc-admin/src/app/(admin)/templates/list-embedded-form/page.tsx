'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Save, Search, Trash2 } from 'lucide-react';
import { Button, Card, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

interface EmbeddedLineItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

interface EmbeddedOrder {
  id: string;
  orderNo: string;
  customer: string;
  owner: string;
  status: string;
  bizDate: string;
  remark: string;
  items: EmbeddedLineItem[];
}

const STATUS_OPTIONS = ['草稿', '待审批', '已通过', '已完成'];

const INITIAL_ORDERS: EmbeddedOrder[] = [
  {
    id: 'ord-1',
    orderNo: 'SO-2026-1201',
    customer: '星河商贸集团',
    owner: '陈明远',
    status: '待审批',
    bizDate: '2026-12-20',
    remark: '年度门店耗材补货',
    items: [
      { id: 'i-1', name: '热敏收银纸 80mm', qty: 20, price: 85 },
      { id: 'i-2', name: '便携扫码枪', qty: 4, price: 420 }
    ]
  },
  {
    id: 'ord-2',
    orderNo: 'SO-2026-1202',
    customer: '蓝湾连锁超市',
    owner: '林静怡',
    status: '已通过',
    bizDate: '2026-12-21',
    remark: '新店开业标准包',
    items: [
      { id: 'i-3', name: '电子价签套件', qty: 10, price: 360 }
    ]
  },
  {
    id: 'ord-3',
    orderNo: 'SO-2026-1203',
    customer: '海悦生活馆',
    owner: '周文博',
    status: '草稿',
    bizDate: '2026-12-22',
    remark: '待确认交付仓库',
    items: [
      { id: 'i-4', name: '标签打印机', qty: 3, price: 780 }
    ]
  },
  {
    id: 'ord-4',
    orderNo: 'SO-2026-1204',
    customer: '晨光便利华东区',
    owner: '赵思琪',
    status: '已完成',
    bizDate: '2026-12-18',
    remark: '已完成验收结算',
    items: [
      { id: 'i-5', name: '手持盘点终端', qty: 6, price: 1820 }
    ]
  }
];

function calcTotal(items: EmbeddedLineItem[]): number {
  return items.reduce((sum, item) => sum + item.qty * item.price, 0);
}

export default function ListEmbeddedFormPage() {
  const toast = useToast();
  const [orders, setOrders] = useState<EmbeddedOrder[]>(INITIAL_ORDERS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_ORDERS[0].id);
  const [keyword, setKeyword] = useState('');
  const [draft, setDraft] = useState<EmbeddedOrder>(INITIAL_ORDERS[0]);
  const [seq, setSeq] = useState(1205);

  const filteredOrders = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) {
      return orders;
    }
    return orders.filter(
      (ord) =>
        ord.orderNo.toLowerCase().includes(q) ||
        ord.customer.toLowerCase().includes(q) ||
        ord.owner.toLowerCase().includes(q)
    );
  }, [orders, keyword]);

  const handleSelectOrder = (order: EmbeddedOrder) => {
    setSelectedId(order.id);
    setDraft({
      ...order,
      items: order.items.map((item) => ({ ...item }))
    });
  };

  const handleCreateOrder = () => {
    const nextNo = `SO-2026-${seq}`;
    const newOrder: EmbeddedOrder = {
      id: `ord-${Date.now()}`,
      orderNo: nextNo,
      customer: '新建客户',
      owner: '当前用户',
      status: '草稿',
      bizDate: '2026-12-24',
      remark: '',
      items: [{ id: `i-${Date.now()}`, name: '标准商品项', qty: 1, price: 100 }]
    };
    setSeq((prev) => prev + 1);
    setOrders((prev) => [newOrder, ...prev]);
    handleSelectOrder(newOrder);
    toast.success(`已新建单据 ${nextNo}`);
  };

  const handleAddLineItem = () => {
    setDraft((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        { id: `i-${Date.now()}`, name: '', qty: 1, price: 0 }
      ]
    }));
  };

  const handleRemoveLineItem = (itemId: string) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== itemId)
    }));
  };

  const handleItemChange = (itemId: string, field: keyof EmbeddedLineItem, value: string | number) => {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
    }));
  };

  const handleSave = () => {
    if (!draft.customer.trim()) {
      toast.error('请输入客户名称');
      return;
    }
    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === selectedId
          ? {
              ...draft,
              customer: draft.customer.trim(),
              owner: draft.owner.trim() || ord.owner,
              items: draft.items.map((item) => ({ ...item }))
            }
          : ord
      )
    );
    toast.success(`已保存单据 ${draft.orderNo}`);
  };

  const draftTotal = useMemo(() => calcTotal(draft.items), [draft.items]);

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="内嵌表单列表页"
        actions={
          <Button variant="primary" onClick={handleCreateOrder}>
            <Plus className="h-3.5 w-3.5" />
            新建单据
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Card title="单据列表">
            <div className="mb-3 relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索单号、客户或负责人"
                className="pl-9"
              />
            </div>

            <div className="flex flex-col gap-2">
              {filteredOrders.map((ord) => {
                const isSelected = ord.id === selectedId;
                const amount = calcTotal(ord.items);
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => handleSelectOrder(ord)}
                    className={`flex flex-col gap-1.5 rounded-[6px] border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                        : 'border-[var(--border-split)] bg-[var(--surface-card)] hover:border-[var(--border-color)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-medium text-[var(--text-primary)]">
                        {ord.orderNo}
                      </span>
                      <StatusBadge status={ord.status} />
                    </div>
                    <div className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                      {ord.customer}
                    </div>
                    <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                      <span>{ord.owner} / {ord.bizDate}</span>
                      <span className="font-medium tabular-nums text-[var(--text-primary)]">
                        ¥{amount.toLocaleString('zh-CN')}
                      </span>
                    </div>
                  </button>
                );
              })}
              {filteredOrders.length === 0 && (
                <div className="rounded-[6px] border border-dashed border-[var(--border-color)] py-8 text-center text-[13px] text-[var(--text-secondary)]">
                  未找到匹配单据
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-8">
          <Card
            title={`编辑单据：${draft.orderNo}`}
            extra={
              <Button size="sm" variant="primary" onClick={handleSave}>
                <Save className="h-3.5 w-3.5" />
                保存更改
              </Button>
            }
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  客户名称
                </label>
                <Input
                  value={draft.customer}
                  onChange={(e) => setDraft((prev) => ({ ...prev, customer: e.target.value }))}
                  placeholder="请输入客户名称"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  负责人
                </label>
                <Input
                  value={draft.owner}
                  onChange={(e) => setDraft((prev) => ({ ...prev, owner: e.target.value }))}
                  placeholder="请输入负责人"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  单据状态
                </label>
                <Select
                  value={draft.status}
                  onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  业务日期
                </label>
                <Input
                  type="date"
                  value={draft.bizDate}
                  onChange={(e) => setDraft((prev) => ({ ...prev, bizDate: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-[12px] font-medium text-[var(--text-secondary)]">
                  备注说明
                </label>
                <Input
                  value={draft.remark}
                  onChange={(e) => setDraft((prev) => ({ ...prev, remark: e.target.value }))}
                  placeholder="请输入备注"
                />
              </div>
            </div>

            <div className="mt-6 border-t border-[var(--border-split)] pt-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">订单明细</h3>
                <Button size="sm" onClick={handleAddLineItem}>
                  <Plus className="h-3.5 w-3.5" />
                  新增明细行
                </Button>
              </div>

              <div className="flex flex-col gap-2.5">
                {draft.items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 items-center gap-2 rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-2.5 sm:grid-cols-12"
                  >
                    <div className="sm:col-span-5">
                      <Input
                        value={item.name}
                        onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                        placeholder="商品名称"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Input
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) =>
                          handleItemChange(item.id, 'qty', Math.max(1, Number(e.target.value) || 1))
                        }
                        placeholder="数量"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        type="number"
                        min={0}
                        value={item.price}
                        onChange={(e) =>
                          handleItemChange(item.id, 'price', Math.max(0, Number(e.target.value) || 0))
                        }
                        placeholder="单价"
                      />
                    </div>
                    <div className="flex items-center justify-between sm:col-span-2 sm:justify-end sm:gap-2">
                      <span className="text-[13px] font-medium tabular-nums text-[var(--text-primary)]">
                        ¥{(item.qty * item.price).toLocaleString('zh-CN')}
                      </span>
                      <button
                        type="button"
                        aria-label="删除明细行"
                        onClick={() => handleRemoveLineItem(item.id)}
                        className="rounded-[4px] p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2 text-[14px]">
                <span className="text-[var(--text-secondary)]">单据合计：</span>
                <span className="text-[18px] font-semibold tabular-nums text-[var(--brand-primary)]">
                  ¥{draftTotal.toLocaleString('zh-CN')}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
