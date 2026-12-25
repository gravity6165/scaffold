'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, Plus, Search, User } from 'lucide-react';
import {
  Button,
  Drawer,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';

interface MediaListItem {
  id: string;
  badgeText: string;
  badgeClass: string;
  title: string;
  summary: string;
  category: string;
  owner: string;
  updatedAt: string;
  status: '启用' | '待审核' | '停用';
}

const INITIAL_ROWS: MediaListItem[] = [
  {
    id: 'hr-01',
    badgeText: '运',
    badgeClass: 'bg-blue-500 text-white',
    title: '门店早晚交接标准手册',
    summary: '统一全国直营门店开店巡查与闭店核对流程，缩短日常交接耗时',
    category: '运营规范',
    owner: '陈思远',
    updatedAt: '2026年12月21日',
    status: '启用'
  },
  {
    id: 'hr-02',
    badgeText: '客',
    badgeClass: 'bg-emerald-700 text-white',
    title: '会员生日专属礼遇方案',
    summary: '面向活跃会员自动派发生日礼券与到店体验权益，提升复购频次',
    category: '客户运营',
    owner: '林嘉禾',
    updatedAt: '2026年12月20日',
    status: '启用'
  },
  {
    id: 'hr-03',
    badgeText: '仓',
    badgeClass: 'bg-amber-700 text-white',
    title: '冬季冷链温控抽检记录',
    summary: '覆盖华北与东北干线运输节点，重点核查生鲜在途温度波动',
    category: '仓配保障',
    owner: '周明哲',
    updatedAt: '2026年12月18日',
    status: '待审核'
  },
  {
    id: 'hr-04',
    badgeText: '采',
    badgeClass: 'bg-indigo-500 text-white',
    title: '年度耗材框架续签清单',
    summary: '汇总各区域门店年度包装与日用耗材采购单价及交货周期要求',
    category: '采购管理',
    owner: '唐予安',
    updatedAt: '2026年12月15日',
    status: '启用'
  },
  {
    id: 'hr-05',
    badgeText: '备',
    badgeClass: 'bg-slate-500 text-white',
    title: '旧版收银设备维保档案',
    summary: '记录已下线门店设备编号与返厂维修凭证，仅保留历史查询用途',
    category: '设备资产',
    owner: '许知微',
    updatedAt: '2026年12月11日',
    status: '停用'
  }
];

export default function ListHorizontalPage() {
  const [rows, setRows] = useState<MediaListItem[]>(INITIAL_ROWS);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('全部');
  const [statusFilter, setStatusFilter] = useState('全部');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'view' | 'edit'>('create');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSummary, setDraftSummary] = useState('');
  const [draftCategory, setDraftCategory] = useState('运营规范');
  const [draftOwner, setDraftOwner] = useState('');
  const [draftStatus, setDraftStatus] = useState<MediaListItem['status']>('待审核');
  const [notice, setNotice] = useState('');

  const filteredRows = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    return rows.filter((row) => {
      const matchCategory = categoryFilter === '全部' || row.category === categoryFilter;
      const matchStatus = statusFilter === '全部' || row.status === statusFilter;
      const matchKeyword =
        keyword.length === 0 ||
        row.title.toLowerCase().includes(keyword) ||
        row.summary.toLowerCase().includes(keyword) ||
        row.owner.toLowerCase().includes(keyword);
      return matchCategory && matchStatus && matchKeyword;
    });
  }, [rows, searchText, categoryFilter, statusFilter]);

  const activeRow = useMemo(
    () => rows.find((item) => item.id === activeId) ?? null,
    [rows, activeId]
  );

  const openCreate = () => {
    setActiveId(null);
    setDraftTitle('');
    setDraftSummary('');
    setDraftCategory('运营规范');
    setDraftOwner('陈思远');
    setDraftStatus('待审核');
    setDrawerMode('create');
    setDrawerOpen(true);
  };

  const openView = (row: MediaListItem) => {
    setActiveId(row.id);
    setDrawerMode('view');
    setDrawerOpen(true);
  };

  const openEdit = (row: MediaListItem) => {
    setActiveId(row.id);
    setDraftTitle(row.title);
    setDraftSummary(row.summary);
    setDraftCategory(row.category);
    setDraftOwner(row.owner);
    setDraftStatus(row.status);
    setDrawerMode('edit');
    setDrawerOpen(true);
  };

  const handleSave = () => {
    if (!draftTitle.trim()) {
      return;
    }
    if (drawerMode === 'create') {
      const next: MediaListItem = {
        id: `hr-${Date.now()}`,
        badgeText: draftCategory.slice(0, 1),
        badgeClass: 'bg-blue-500 text-white',
        title: draftTitle.trim(),
        summary: draftSummary.trim() || '新建业务条目，待补充详细说明',
        category: draftCategory,
        owner: draftOwner.trim() || '陈思远',
        updatedAt: '2026年12月22日',
        status: draftStatus
      };
      setRows((prev) => [next, ...prev]);
      setNotice(`已创建 ${next.title}`);
    } else if (drawerMode === 'edit' && activeRow) {
      setRows((prev) =>
        prev.map((item) =>
          item.id === activeRow.id
            ? {
                ...item,
                title: draftTitle.trim(),
                summary: draftSummary.trim() || item.summary,
                category: draftCategory,
                owner: draftOwner.trim() || item.owner,
                status: draftStatus,
                updatedAt: '2026年12月22日'
              }
            : item
        )
      );
      setNotice(`已更新 ${draftTitle.trim()}`);
    }
    setDrawerOpen(false);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="通栏卡片列表页"
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            新建条目
          </Button>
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
            placeholder="搜索标题、摘要或负责人"
            className="pl-8"
          />
        </div>
        <div className="w-36">
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="全部">全部分类</option>
            <option value="运营规范">运营规范</option>
            <option value="客户运营">客户运营</option>
            <option value="仓配保障">仓配保障</option>
            <option value="采购管理">采购管理</option>
            <option value="设备资产">设备资产</option>
          </Select>
        </div>
        <div className="w-32">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="全部">全部进度</option>
            <option value="启用">启用</option>
            <option value="待审核">待审核</option>
            <option value="停用">停用</option>
          </Select>
        </div>
      </div>

      <div className="divide-y divide-slate-100 rounded-[var(--control-radius)] border border-slate-200 bg-white">
        {filteredRows.length === 0 ? (
          <div className="py-14 text-center text-[13px] text-slate-400">暂无匹配记录</div>
        ) : (
          filteredRows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col gap-3 p-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--control-radius)] text-[18px] font-semibold ${row.badgeClass}`}
                >
                  {row.badgeText}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold text-slate-900">{row.title}</span>
                    <span className="rounded-[var(--control-radius)] bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {row.category}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[13px] text-slate-600">{row.summary}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[12px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      {row.owner}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {row.updatedAt}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4 self-end sm:self-center">
                <StatusBadge status={row.status} />
                <div className="flex items-center gap-2">
                  <Button variant="link" onClick={() => openView(row)}>
                    查看
                  </Button>
                  <Button variant="link" onClick={() => openEdit(row)}>
                    编辑
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <Drawer
        open={drawerOpen}
        title={drawerMode === 'create' ? '新建条目' : drawerMode === 'edit' ? '编辑条目' : '条目详情'}
        onClose={() => setDrawerOpen(false)}
        footer={
          drawerMode === 'view' ? (
            <Button onClick={() => setDrawerOpen(false)}>关闭</Button>
          ) : (
            <>
              <Button onClick={() => setDrawerOpen(false)}>取消</Button>
              <Button variant="primary" onClick={handleSave}>
                确认保存
              </Button>
            </>
          )
        }
      >
        {drawerMode === 'view' && activeRow ? (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="text-[16px] font-semibold text-slate-900">{activeRow.title}</div>
              <StatusBadge status={activeRow.status} />
            </div>
            <p className="leading-relaxed text-slate-600">{activeRow.summary}</p>
            <div className="grid grid-cols-2 gap-3 rounded-[var(--control-radius)] bg-slate-50 p-3">
              <div>
                <div className="text-[12px] text-slate-500">业务分类</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeRow.category}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">负责人</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeRow.owner}</div>
              </div>
              <div>
                <div className="text-[12px] text-slate-500">更新日期</div>
                <div className="mt-0.5 font-medium text-slate-900">{activeRow.updatedAt}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">条目标题</span>
              <Input
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="输入清晰简短的标题"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">业务分类</span>
              <Select value={draftCategory} onChange={(e) => setDraftCategory(e.target.value)}>
                <option value="运营规范">运营规范</option>
                <option value="客户运营">客户运营</option>
                <option value="仓配保障">仓配保障</option>
                <option value="采购管理">采购管理</option>
                <option value="设备资产">设备资产</option>
              </Select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">负责人</span>
              <Input
                value={draftOwner}
                onChange={(e) => setDraftOwner(e.target.value)}
                placeholder="输入负责人姓名"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">当前进度</span>
              <Select
                value={draftStatus}
                onChange={(e) => setDraftStatus(e.target.value as MediaListItem['status'])}
              >
                <option value="待审核">待审核</option>
                <option value="启用">启用</option>
                <option value="停用">停用</option>
              </Select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-slate-700">摘要说明</span>
              <Input
                value={draftSummary}
                onChange={(e) => setDraftSummary(e.target.value)}
                placeholder="简要概括核心内容"
              />
            </label>
          </div>
        )}
      </Drawer>
    </div>
  );
}
