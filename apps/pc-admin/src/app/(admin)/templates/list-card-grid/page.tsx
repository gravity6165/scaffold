'use client';

import { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Compass,
  Package,
  Search,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { DataTable, type ColumnDef } from '@/components/ui/DataTable';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { SegmentedFilter } from '@/components/ui/SegmentedFilter';

interface ProjectCardItem {
  id: string;
  code: string;
  title: string;
  category: string;
  status: '启用' | '待审核' | '停用';
  revenueWan: number;
  completionRate: number;
  members: number;
  owner: string;
  updatedAt: string;
  accentBg: string;
  accentText: string;
  bandBg: string;
  iconKey: 'building' | 'compass' | 'package' | 'briefcase' | 'shield' | 'trending';
}

const INITIAL_ITEMS: ProjectCardItem[] = [
  {
    id: 'cg-01',
    code: 'PRJ-2026-01',
    title: '华东核心商圈巡检计划',
    category: '门店运营',
    status: '启用',
    revenueWan: 486,
    completionRate: 92,
    members: 18,
    owner: '陈思远',
    updatedAt: '2026年12月20日',
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-600',
    bandBg: 'bg-blue-500',
    iconKey: 'building'
  },
  {
    id: 'cg-02',
    code: 'PRJ-2026-02',
    title: '华南渠道合作拓展专项',
    category: '渠道增长',
    status: '启用',
    revenueWan: 612,
    completionRate: 88,
    members: 24,
    owner: '林嘉禾',
    updatedAt: '2026年12月19日',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-600',
    bandBg: 'bg-emerald-500',
    iconKey: 'trending'
  },
  {
    id: 'cg-03',
    code: 'PRJ-2026-03',
    title: '华北冷链仓配升级项目',
    category: '仓配保障',
    status: '待审核',
    revenueWan: 345,
    completionRate: 64,
    members: 14,
    owner: '周明哲',
    updatedAt: '2026年12月18日',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-600',
    bandBg: 'bg-amber-500',
    iconKey: 'package'
  },
  {
    id: 'cg-04',
    code: 'PRJ-2026-04',
    title: '西南会员权益体验优化',
    category: '客户服务',
    status: '启用',
    revenueWan: 298,
    completionRate: 95,
    members: 11,
    owner: '唐予安',
    updatedAt: '2026年12月17日',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-600',
    bandBg: 'bg-indigo-500',
    iconKey: 'compass'
  },
  {
    id: 'cg-05',
    code: 'PRJ-2026-05',
    title: '华中供应商合规复核案',
    category: '采购治理',
    status: '停用',
    revenueWan: 128,
    completionRate: 41,
    members: 7,
    owner: '许知微',
    updatedAt: '2026年12月14日',
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-600',
    bandBg: 'bg-rose-500',
    iconKey: 'shield'
  },
  {
    id: 'cg-06',
    code: 'PRJ-2026-06',
    title: '东北冬季物资储备方案',
    category: '仓配保障',
    status: '待审核',
    revenueWan: 420,
    completionRate: 76,
    members: 16,
    owner: '沈清晏',
    updatedAt: '2026年12月12日',
    accentBg: 'bg-cyan-50',
    accentText: 'text-cyan-600',
    bandBg: 'bg-cyan-500',
    iconKey: 'briefcase'
  }
];

function renderCardIcon(iconKey: ProjectCardItem['iconKey']) {
  if (iconKey === 'building') {
    return <Building2 className="h-5 w-5" />;
  }
  if (iconKey === 'compass') {
    return <Compass className="h-5 w-5" />;
  }
  if (iconKey === 'package') {
    return <Package className="h-5 w-5" />;
  }
  if (iconKey === 'shield') {
    return <ShieldCheck className="h-5 w-5" />;
  }
  if (iconKey === 'trending') {
    return <TrendingUp className="h-5 w-5" />;
  }
  return <Briefcase className="h-5 w-5" />;
}

export default function ListCardGridPage() {
  const [items, setItems] = useState<ProjectCardItem[]>(INITIAL_ITEMS);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('全部');
  const [sortBy, setSortBy] = useState<'revenue' | 'completion' | 'members'>('revenue');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'view' | 'edit'>('view');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftOwner, setDraftOwner] = useState('');
  const [draftStatus, setDraftStatus] = useState<ProjectCardItem['status']>('启用');
  const [draftRevenue, setDraftRevenue] = useState('');
  const [notice, setNotice] = useState('');

  const filteredItems = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    const list = items.filter((item) => {
      const matchStatus = statusFilter === '全部' || item.status === statusFilter;
      const matchKeyword =
        keyword.length === 0 ||
        item.title.toLowerCase().includes(keyword) ||
        item.owner.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword) ||
        item.code.toLowerCase().includes(keyword);
      return matchStatus && matchKeyword;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'completion') {
        return b.completionRate - a.completionRate;
      }
      if (sortBy === 'members') {
        return b.members - a.members;
      }
      return b.revenueWan - a.revenueWan;
    });
  }, [items, searchText, statusFilter, sortBy]);

  const activeItem = useMemo(
    () => items.find((entry) => entry.id === activeId) ?? null,
    [items, activeId]
  );

  const openView = (item: ProjectCardItem) => {
    setActiveId(item.id);
    setDrawerMode('view');
    setDrawerOpen(true);
  };

  const openEdit = (item: ProjectCardItem) => {
    setActiveId(item.id);
    setDraftTitle(item.title);
    setDraftOwner(item.owner);
    setDraftStatus(item.status);
    setDraftRevenue(String(item.revenueWan));
    setDrawerMode('edit');
    setDrawerOpen(true);
  };

  const saveEdit = () => {
    if (!activeItem || !draftTitle.trim()) {
      return;
    }
    const parsedRevenue = Number(draftRevenue);
    const nextRevenue = Number.isFinite(parsedRevenue) && parsedRevenue >= 0 ? Math.round(parsedRevenue) : activeItem.revenueWan;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === activeItem.id
          ? {
              ...entry,
              title: draftTitle.trim(),
              owner: draftOwner.trim() || entry.owner,
              status: draftStatus,
              revenueWan: nextRevenue,
              updatedAt: '2026年12月22日'
            }
          : entry
      )
    );
    setNotice(`已保存 ${draftTitle.trim()}`);
    setDrawerOpen(false);
  };

  const columns: ColumnDef<ProjectCardItem>[] = [
    {
      key: 'title',
      title: '项目名称',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-[var(--control-radius)] ${row.accentBg} ${row.accentText}`}>
            {renderCardIcon(row.iconKey)}
          </span>
          <div>
            <div className="font-medium text-slate-900">{row.title}</div>
            <div className="text-[12px] text-slate-500">{row.code}</div>
          </div>
        </div>
      )
    },
    {
      key: 'category',
      title: '业务类别',
      render: (row) => row.category
    },
    {
      key: 'status',
      title: '当前进度',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'revenueWan',
      title: '年度预算万元',
      render: (row) => <span className="tabular-nums font-medium">{row.revenueWan}</span>
    },
    {
      key: 'completionRate',
      title: '完成率',
      render: (row) => <span className="tabular-nums">{row.completionRate}%</span>
    },
    {
      key: 'members',
      title: '协作人数',
      render: (row) => <span className="tabular-nums">{row.members}人</span>
    },
    {
      key: 'owner',
      title: '负责人',
      render: (row) => row.owner
    }
  ];

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="卡片列表页"
        actions={
          <div className="flex items-center gap-2">
            <span className="hidden text-[12px] text-slate-500 sm:inline">切换视图预览</span>
            <SegmentedFilter<'card' | 'table'>
              ariaLabel="视图切换"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'card', label: '卡片网格' },
                { value: 'table', label: '表格列表' }
              ]}
            />
          </div>
        }
      />

      {notice && (
        <div className="flex items-center justify-between rounded-[var(--control-radius)] border border-emerald-200 bg-emerald-50 px-3 py-2 text-[13px] text-emerald-700">
          <span>{notice}</span>
          <Button variant="link" onClick={() => setNotice('')}>
            知道了
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-[var(--control-radius)] border border-slate-200 bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="搜索项目名称、编号或负责人"
            className="pl-8"
          />
        </div>
        <div className="w-36">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="全部">全部进度</option>
            <option value="启用">启用</option>
            <option value="待审核">待审核</option>
            <option value="停用">停用</option>
          </Select>
        </div>
        <div className="w-40">
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'revenue' | 'completion' | 'members')}
          >
            <option value="revenue">按预算从高到低</option>
            <option value="completion">按完成率从高到低</option>
            <option value="members">按人数从多到少</option>
          </Select>
        </div>
        <div className="text-[12px] text-slate-500 tabular-nums">
          共 {filteredItems.length} 项
        </div>
      </div>

      {viewMode === 'card' ? (
        filteredItems.length === 0 ? (
          <div className="rounded-[var(--control-radius)] border border-slate-200 bg-white py-14 text-center text-[13px] text-slate-400">
            暂无匹配记录
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-[var(--layout-gap)] md:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[var(--control-radius)] border border-slate-200 bg-white transition-colors hover:border-blue-300"
              >
                <div className={`h-1.5 w-full ${item.bandBg}`} />
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--control-radius)] ${item.accentBg} ${item.accentText}`}>
                        {renderCardIcon(item.iconKey)}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-semibold text-slate-900">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[12px] text-slate-500">
                          {item.category}
                        </div>
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 border-y border-slate-100 py-3">
                    <div>
                      <div className="text-[12px] text-slate-500">预算万元</div>
                      <div className="mt-0.5 text-[16px] font-semibold text-slate-900 tabular-nums">
                        {item.revenueWan}
                      </div>
                    </div>
                    <div>
                      <div className="text-[12px] text-slate-500">完成率</div>
                      <div className="mt-0.5 text-[16px] font-semibold text-slate-900 tabular-nums">
                        {item.completionRate}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[12px] text-slate-500">协作人数</div>
                      <div className="mt-0.5 text-[16px] font-semibold text-slate-900 tabular-nums">
                        {item.members}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[12px]">
                    <div className="text-slate-500">
                      负责人 <span className="font-medium text-slate-800">{item.owner}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button variant="link" onClick={() => openView(item)}>
                        查看
                      </Button>
                      <Button variant="link" onClick={() => openEdit(item)}>
                        编辑
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <DataTable
          columns={columns}
          data={filteredItems}
          rowActions={(row) => (
            <>
              <Button variant="link" onClick={() => openView(row)}>
                查看
              </Button>
              <Button variant="link" onClick={() => openEdit(row)}>
                编辑
              </Button>
            </>
          )}
        />
      )}

      <Drawer
        open={drawerOpen}
        title={drawerMode === 'view' ? '项目详情' : '编辑项目'}
        onClose={() => setDrawerOpen(false)}
        footer={
          drawerMode === 'edit' ? (
            <>
              <Button onClick={() => setDrawerOpen(false)}>取消</Button>
              <Button variant="primary" onClick={saveEdit}>
                保存
              </Button>
            </>
          ) : (
            <Button onClick={() => setDrawerOpen(false)}>关闭</Button>
          )
        }
      >
        {activeItem && drawerMode === 'view' && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="text-[16px] font-semibold text-slate-900">{activeItem.title}</div>
                <div className="mt-0.5 text-[12px] text-slate-500">{activeItem.code}</div>
              </div>
              <StatusBadge status={activeItem.status} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[var(--control-radius)] bg-slate-50 p-3">
                <div className="text-[12px] text-slate-500">业务类别</div>
                <div className="mt-1 font-medium text-slate-900">{activeItem.category}</div>
              </div>
              <div className="rounded-[var(--control-radius)] bg-slate-50 p-3">
                <div className="text-[12px] text-slate-500">负责人</div>
                <div className="mt-1 font-medium text-slate-900">{activeItem.owner}</div>
              </div>
              <div className="rounded-[var(--control-radius)] bg-slate-50 p-3">
                <div className="text-[12px] text-slate-500">年度预算</div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">{activeItem.revenueWan}万元</div>
              </div>
              <div className="rounded-[var(--control-radius)] bg-slate-50 p-3">
                <div className="text-[12px] text-slate-500">当前完成率</div>
                <div className="mt-1 font-semibold text-slate-900 tabular-nums">{activeItem.completionRate}%</div>
              </div>
            </div>
            <div className="text-[12px] text-slate-500">最近更新 {activeItem.updatedAt}</div>
          </div>
        )}

        {activeItem && drawerMode === 'edit' && (
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">项目名称</span>
              <Input value={draftTitle} onChange={(e) => setDraftTitle(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">负责人</span>
              <Input value={draftOwner} onChange={(e) => setDraftOwner(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">当前进度</span>
              <Select
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value as ProjectCardItem['status'])}
              >
                <option value="启用">启用</option>
                <option value="待审核">待审核</option>
                <option value="停用">停用</option>
              </Select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">年度预算万元</span>
              <Input
                type="number"
                value={draftRevenue}
                onChange={(e) => setDraftRevenue(e.target.value)}
              />
            </label>
          </div>
        )}
      </Drawer>
    </div>
  );
}
