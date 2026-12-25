'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  Button,
  Drawer,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';

interface CatalogServiceItem {
  id: string;
  name: string;
  category: string;
  status: '启用' | '待审核' | '停用';
  price: number;
  level: '基础版' | '标准版' | '专业版';
  subscribers: number;
  summary: string;
  accentColor: string;
}

const CATEGORIES = ['门店服务', '数据工具', '会员增长', '设备保障'];
const PRICE_RANGES = [
  { id: 'all', label: '全部价位' },
  { id: 'low', label: '500元以下' },
  { id: 'mid', label: '500至1500元' },
  { id: 'high', label: '1500元以上' }
] as const;

const CATALOG_ITEMS: CatalogServiceItem[] = [
  {
    id: 'fs-01',
    name: '智能排班助手',
    category: '门店服务',
    status: '启用',
    price: 480,
    level: '基础版',
    subscribers: 320,
    summary: '根据客流预测自动推荐班次安排，减少人力冗余',
    accentColor: 'bg-blue-500'
  },
  {
    id: 'fs-02',
    name: '经营看板月报包',
    category: '数据工具',
    status: '启用',
    price: 1280,
    level: '标准版',
    subscribers: 215,
    summary: '按月输出多门店销售对比与客单价趋势摘要',
    accentColor: 'bg-emerald-500'
  },
  {
    id: 'fs-03',
    name: '私域权益包策划',
    category: '会员增长',
    status: '启用',
    price: 1890,
    level: '专业版',
    subscribers: 146,
    summary: '涵盖新客首单礼、沉睡唤醒与积分兑换方案',
    accentColor: 'bg-indigo-500'
  },
  {
    id: 'fs-04',
    name: '冷柜远程温度监测',
    category: '设备保障',
    status: '待审核',
    price: 860,
    level: '标准版',
    subscribers: 98,
    summary: '全天候异常温度预警，降低生鲜损耗风险',
    accentColor: 'bg-amber-500'
  },
  {
    id: 'fs-05',
    name: '商圈客流热力分析',
    category: '数据工具',
    status: '启用',
    price: 2200,
    level: '专业版',
    subscribers: 74,
    summary: '辅助选址评估与周边竞争态势对比分析',
    accentColor: 'bg-cyan-500'
  },
  {
    id: 'fs-06',
    name: '基础巡店拍照存证',
    category: '门店服务',
    status: '停用',
    price: 320,
    level: '基础版',
    subscribers: 61,
    summary: '旧版门店陈列拍照归档工具，计划升级替换',
    accentColor: 'bg-slate-400'
  }
];

export default function ListFilterSidebarPage() {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<string>('全部');
  const [priceRange, setPriceRange] = useState<(typeof PRICE_RANGES)[number]['id']>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'priceAsc' | 'priceDesc'>('popular');
  const [activeItem, setActiveItem] = useState<CatalogServiceItem | null>(null);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setSelectedStatus('全部');
    setPriceRange('all');
  };

  const filteredItems = useMemo(() => {
    const matched = CATALOG_ITEMS.filter((item) => {
      const matchCat =
        selectedCategories.length === 0 || selectedCategories.includes(item.category);
      const matchStatus = selectedStatus === '全部' || item.status === selectedStatus;
      const matchPrice =
        priceRange === 'all' ||
        (priceRange === 'low' && item.price < 500) ||
        (priceRange === 'mid' && item.price >= 500 && item.price <= 1500) ||
        (priceRange === 'high' && item.price > 1500);
      return matchCat && matchStatus && matchPrice;
    });
    return [...matched].sort((a, b) => {
      if (sortBy === 'priceAsc') {
        return a.price - b.price;
      }
      if (sortBy === 'priceDesc') {
        return b.price - a.price;
      }
      return b.subscribers - a.subscribers;
    });
  }, [selectedCategories, selectedStatus, priceRange, sortBy]);

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
  for (const cat of selectedCategories) {
    activeChips.push({
      key: `cat-${cat}`,
      label: cat,
      onRemove: () => toggleCategory(cat)
    });
  }
  if (selectedStatus !== '全部') {
    activeChips.push({
      key: 'status',
      label: selectedStatus,
      onRemove: () => setSelectedStatus('全部')
    });
  }
  if (priceRange !== 'all') {
    const found = PRICE_RANGES.find((p) => p.id === priceRange);
    if (found) {
      activeChips.push({
        key: 'price',
        label: found.label,
        onRemove: () => setPriceRange('all')
      });
    }
  }

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="左筛右卡" className="mb-0" />

      <div className="flex flex-col gap-[var(--layout-gap)] lg:flex-row lg:items-start">
        <aside className="w-full shrink-0 space-y-5 rounded-[var(--control-radius)] border border-slate-200 bg-white p-4 lg:sticky lg:top-4 lg:w-64">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-[14px] font-semibold text-slate-900">筛选条件</span>
            <Button variant="link" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              重置筛选
            </Button>
          </div>

          <div className="space-y-2.5">
            <div className="text-[13px] font-medium text-slate-700">服务分类</div>
            <div className="space-y-2">
              {CATEGORIES.map((cat) => (
                <label key={cat} className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => toggleCategory(cat)}
                    className="h-3.5 w-3.5 rounded border-slate-300"
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="text-[13px] font-medium text-slate-700">当前进度</div>
            <div className="space-y-2">
              {['全部', '启用', '待审核', '停用'].map((st) => (
                <label key={st} className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
                  <input
                    type="radio"
                    name="status-facet"
                    checked={selectedStatus === st}
                    onChange={() => setSelectedStatus(st)}
                    className="h-3.5 w-3.5"
                  />
                  <span>{st}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-slate-100 pt-4">
            <div className="text-[13px] font-medium text-slate-700">价位区间</div>
            <div className="grid grid-cols-1 gap-1.5">
              {PRICE_RANGES.map((range) => (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setPriceRange(range.id)}
                  className={`rounded-[var(--control-radius)] border px-2.5 py-1.5 text-left text-[12px] font-medium transition-colors ${
                    priceRange === range.id
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-slate-500 tabular-nums">
                匹配 {filteredItems.length} 项服务
              </span>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1 rounded-[var(--control-radius)] border border-blue-200 bg-blue-50 px-2 py-0.5 text-[12px] text-blue-700 hover:bg-blue-100"
                >
                  <span>{chip.label}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
            <div className="w-40">
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'popular' | 'priceAsc' | 'priceDesc')}
              >
                <option value="popular">按使用门店数排序</option>
                <option value="priceAsc">按价格从低到高</option>
                <option value="priceDesc">按价格从高到低</option>
              </Select>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white py-14 text-center text-[13px] text-slate-400">
              暂无符合筛选条件的服务
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-[var(--control-radius)] border border-slate-200 bg-white transition-colors hover:border-blue-300"
                >
                  <div className={`h-1.5 w-full ${item.accentColor}`} />
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[15px] font-semibold text-slate-900">{item.name}</div>
                        <div className="mt-1 flex items-center gap-2 text-[12px] text-slate-500">
                          <span>{item.category}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                            {item.level}
                          </span>
                        </div>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-3 flex-1 text-[13px] leading-relaxed text-slate-600">
                      {item.summary}
                    </p>
                    <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-3">
                      <div>
                        <div className="text-[18px] font-semibold text-slate-900 tabular-nums">
                          ¥{item.price}
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {item.subscribers} 家门店在用
                        </div>
                      </div>
                      <Button variant="link" onClick={() => setActiveItem(item)}>
                        查看详情
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={Boolean(activeItem)}
        title="服务详情"
        onClose={() => setActiveItem(null)}
        footer={<Button onClick={() => setActiveItem(null)}>关闭</Button>}
      >
        {activeItem && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="text-[16px] font-semibold text-slate-900">{activeItem.name}</div>
                <div className="mt-1 text-[12px] text-slate-500">{activeItem.category}</div>
              </div>
              <StatusBadge status={activeItem.status} />
            </div>
            <p className="leading-relaxed text-slate-600">{activeItem.summary}</p>
            <div className="grid grid-cols-2 gap-3 rounded-[var(--control-radius)] bg-slate-50 p-3">
              <div>
                <div className="text-[12px] text-slate-500">服务版本</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeItem.level}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">月度费用</div>
                <div className="mt-0.5 font-semibold text-slate-900 tabular-nums">¥{activeItem.price}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">覆盖门店</div>
                <div className="mt-0.5 font-medium text-slate-900 tabular-nums">{activeItem.subscribers} 家</div>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
