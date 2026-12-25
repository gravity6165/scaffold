import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  MobileButton,
  MobileEmpty,
  MobileNavBar,
  MobileSearchBar,
  useMobileToast
} from '../components/mobile/ui';

export interface PickerEntityItem {
  id: string;
  code: string;
  name: string;
  category: string;
  spec: string;
  unit: string;
  stock: number;
  unitPrice: number;
}

export const OUTBOUND_PRODUCT_CATALOG: PickerEntityItem[] = [
  {
    id: 'sku-001',
    code: 'PRJ-2026-014',
    name: '华东协作平台二期',
    category: '项目',
    spec: '华东区域服务组',
    unit: '项',
    stock: 48,
    unitPrice: 185
  },
  {
    id: 'sku-002',
    code: 'LIB-2026-Q4',
    name: '季度资料库',
    category: '资料库',
    spec: '48 份文档',
    unit: '库',
    stock: 48,
    unitPrice: 36
  },
  {
    id: 'sku-003',
    code: 'TPL-FIN-02',
    name: '预算调整标准模板',
    category: '标准模板',
    spec: '综合行政组',
    unit: '套',
    stock: 32,
    unitPrice: 160
  },
  {
    id: 'sku-004',
    code: 'PRJ-2027-001',
    name: '运营协同中心年度计划',
    category: '项目',
    spec: '运营协同中心',
    unit: '项',
    stock: 18,
    unitPrice: 240
  },
  {
    id: 'sku-005',
    code: 'EMP-10482',
    name: '陈明 项目负责人',
    category: '协作组',
    spec: '高级运营经理',
    unit: '人',
    stock: 15,
    unitPrice: 320
  },
  {
    id: 'sku-006',
    code: 'DOC-2026-092',
    name: '年度资源配置清单',
    category: '资料库',
    spec: '公共资源组',
    unit: '份',
    stock: 26,
    unitPrice: 145
  }
];

interface EntityPickerViewProps {
  mode?: 'single' | 'multi';
  title?: string;
  items?: PickerEntityItem[];
  initialSelectedIds?: string[];
  onConfirm?: (selected: PickerEntityItem[]) => void;
  onBack: () => void;
}

export function EntityPickerView({
  mode = 'multi',
  title = '选择关联对象',
  items = OUTBOUND_PRODUCT_CATALOG,
  initialSelectedIds = [],
  onConfirm,
  onBack
}: EntityPickerViewProps) {
  const { showToast } = useMobileToast();
  const [keyword, setKeyword] = useState('');
  const [activeCategory, setActiveCategory] = useState('全部');
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    mode === 'single' ? initialSelectedIds.slice(0, 1) : initialSelectedIds
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    return ['全部', ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = activeCategory === '全部' || item.category === activeCategory;
      if (!matchCat) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.spec.toLowerCase().includes(q)
      );
    });
  }, [items, keyword, activeCategory]);

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return items.filter((item) => idSet.has(item.id));
  }, [items, selectedIds]);

  const handleToggleItem = (itemId: string) => {
    if (mode === 'single') {
      setSelectedIds([itemId]);
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm(selectedItems);
      return;
    }
    if (selectedItems.length === 0) {
      showToast('请先选择至少一项对象', 'warning');
      return;
    }
    showToast(`已确认选择 ${selectedItems.length} 项对象`, 'success');
  };

  return (
    <div
      data-testid="entity-picker-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar title={title} onBack={onBack} className="shrink-0" />

      <div className="shrink-0 space-y-2.5 border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2.5">
        <MobileSearchBar
          value={keyword}
          onChange={setKeyword}
          placeholder="搜索名称或编号"
          testId="entity-picker-search"
        />

        {categories.length > 2 ? (
          <div className="scrollbar-none flex gap-2 overflow-x-auto">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <Button
                  key={cat}
                  type="button"
                  variant="ghost"
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    'h-7 shrink-0 rounded-full px-3 text-[12px] transition-colors',
                    active
                      ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                      : 'bg-[var(--m-surface-inset)] font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]'
                  )}
                >
                  {cat}
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {filteredItems.length === 0 ? (
          <MobileEmpty
            status="default"
            title="未找到匹配对象"
            description="请调整搜索关键词或分类筛选"
          />
        ) : (
          <div className="divide-y divide-[var(--m-border-subtle)] overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
            {filteredItems.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <Button
                  key={item.id}
                  type="button"
                  variant="ghost"
                  data-testid={`picker-item-${item.id}`}
                  onClick={() => handleToggleItem(item.id)}
                  className="flex h-auto min-h-[60px] w-full items-center justify-start gap-3 rounded-none px-3 py-2.5 text-left font-normal hover:bg-[var(--m-surface-inset)]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                      isSelected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                        : 'border-[var(--m-border-strong)] bg-[var(--m-surface)]'
                    )}
                  >
                    {isSelected ? <Check className="h-3 w-3" strokeWidth={2.5} /> : null}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-[var(--m-text-primary)]">
                      {item.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                      {item.code} {item.spec}
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
        )}
      </div>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-[14px] tabular-nums text-[var(--m-text-primary)]">
              已选 <strong className="font-semibold">{selectedItems.length}</strong> 项
            </span>
            {selectedItems.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setSelectedIds([])}
                className="h-auto px-1.5 py-0.5 text-[12px] font-normal text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
              >
                清空
              </Button>
            ) : null}
          </div>

          <MobileButton
            tone="primary"
            data-testid="entity-picker-confirm"
            onClick={handleConfirm}
            className="h-10 w-[112px] shrink-0 rounded-lg text-[14px] font-semibold"
          >
            确认选择
          </MobileButton>
        </div>
      </footer>
    </div>
  );
}
