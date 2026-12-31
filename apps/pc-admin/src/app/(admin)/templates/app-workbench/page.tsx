'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Bot,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Database,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GanttChart,
  Headphones,
  Inbox,
  KeyRound,
  Layers,
  LayoutGrid,
  MapPin,
  Package,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Upload,
  UserPlus,
  Users,
  Wallet,
  X
} from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

type AppCategory =
  | '最近使用'
  | '销售与订单'
  | '采购与库存'
  | '财务与费用'
  | '人事与行政'
  | '审批与协作'
  | '系统与工具';

interface AppItem {
  id: string;
  name: string;
  category: Exclude<AppCategory, '最近使用'>;
  href: string;
  tag?: '表单' | '列表' | '详情' | '报表' | '智能体';
  icon: typeof FileText;
  iconBg: string;
  iconColor: string;
}

const PINNED_STORAGE_KEY = 'demo_factory_workbench_pinned_v1';
const RECENT_STORAGE_KEY = 'demo_factory_workbench_recent_v1';

const CATEGORIES: AppCategory[] = [
  '最近使用',
  '销售与订单',
  '采购与库存',
  '财务与费用',
  '人事与行政',
  '审批与协作',
  '系统与工具'
];

const APP_CATALOG: AppItem[] = [
  {
    id: 'customer-report',
    name: '客户报备单',
    category: '销售与订单',
    href: '/templates/form-basic',
    tag: '表单',
    icon: FileText,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600'
  },
  {
    id: 'order-embedded',
    name: '订单录入台',
    category: '销售与订单',
    href: '/templates/list-embedded-form',
    tag: '列表',
    icon: ShoppingCart,
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-600'
  },
  {
    id: 'customer-archive',
    name: '客户档案',
    category: '销售与订单',
    href: '/templates/entity-profile',
    tag: '详情',
    icon: Users,
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600'
  },
  {
    id: 'contract-detail',
    name: '合同详情',
    category: '销售与订单',
    href: '/templates/detail-vertical-nav',
    tag: '详情',
    icon: FileCheck2,
    iconBg: 'bg-violet-50',
    iconColor: 'text-violet-600'
  },
  {
    id: 'sales-board',
    name: '销售看板',
    category: '销售与订单',
    href: '/templates/dashboard-analytics',
    tag: '报表',
    icon: TrendingUp,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600'
  },
  {
    id: 'order-cards',
    name: '商机卡片视图',
    category: '销售与订单',
    href: '/templates/list-card-grid',
    tag: '列表',
    icon: LayoutGrid,
    iconBg: 'bg-cyan-50',
    iconColor: 'text-cyan-600'
  },
  {
    id: 'purchase-apply',
    name: '采购申请单',
    category: '采购与库存',
    href: '/templates/form-master-detail',
    tag: '表单',
    icon: ClipboardList,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600'
  },
  {
    id: 'inventory-ledger',
    name: '库存台账',
    category: '采购与库存',
    href: '/templates/list-table',
    tag: '列表',
    icon: Package,
    iconBg: 'bg-teal-50',
    iconColor: 'text-teal-600'
  },
  {
    id: 'purchase-detail',
    name: '采购单详情',
    category: '采购与库存',
    href: '/templates/detail-tabs',
    tag: '详情',
    icon: Layers,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600'
  },
  {
    id: 'warehouse-tree',
    name: '物料分类账',
    category: '采购与库存',
    href: '/templates/tree-ledger',
    tag: '列表',
    icon: Database,
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-600'
  },
  {
    id: 'batch-import',
    name: '库存批量导入',
    category: '采购与库存',
    href: '/templates/import-wizard',
    tag: '表单',
    icon: Upload,
    iconBg: 'bg-orange-50',
    iconColor: 'text-orange-600'
  },
  {
    id: 'inline-stock',
    name: '盘点快录表',
    category: '采购与库存',
    href: '/templates/list-inline-edit',
    tag: '列表',
    icon: FileSpreadsheet,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600'
  },
  {
    id: 'expense-claim',
    name: '费用报销单',
    category: '财务与费用',
    href: '/templates/form-grouped-anchor',
    tag: '表单',
    icon: Receipt,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-600'
  },
  {
    id: 'billing-center',
    name: '账单与结算',
    category: '财务与费用',
    href: '/templates/billing-center',
    tag: '列表',
    icon: Wallet,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600'
  },
  {
    id: 'finance-report',
    name: '经营报表',
    category: '财务与费用',
    href: '/templates/report-basic',
    tag: '报表',
    icon: BarChart3,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600'
  },
  {
    id: 'finance-analysis',
    name: '多维财务分析',
    category: '财务与费用',
    href: '/templates/report-analytics',
    tag: '报表',
    icon: TrendingUp,
    iconBg: 'bg-purple-50',
    iconColor: 'text-purple-600'
  },
  {
    id: 'voucher-print',
    name: '凭证模板预览',
    category: '财务与费用',
    href: '/templates/form-template-preview',
    tag: '表单',
    icon: FileText,
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-600'
  },
  {
    id: 'employee-onboard',
    name: '员工入职表',
    category: '人事与行政',
    href: '/templates/wizard',
    tag: '表单',
    icon: UserPlus,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600'
  },
  {
    id: 'project-init',
    name: '项目立项表',
    category: '人事与行政',
    href: '/templates/form-settings-tabs',
    tag: '表单',
    icon: Briefcase,
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600'
  },
  {
    id: 'org-directory',
    name: '部门通讯录',
    category: '人事与行政',
    href: '/templates/list-filter-sidebar',
    tag: '列表',
    icon: Building2,
    iconBg: 'bg-violet-50',
    iconColor: 'text-violet-600'
  },
  {
    id: 'meeting-calendar',
    name: '会议日程',
    category: '人事与行政',
    href: '/templates/calendar',
    icon: CalendarDays,
    iconBg: 'bg-cyan-50',
    iconColor: 'text-cyan-600'
  },
  {
    id: 'project-gantt',
    name: '排期甘特图',
    category: '人事与行政',
    href: '/templates/gantt',
    icon: GanttChart,
    iconBg: 'bg-orange-50',
    iconColor: 'text-orange-600'
  },
  {
    id: 'agent-chat',
    name: '智能对话台',
    category: '审批与协作',
    href: '/templates/agent-chat',
    tag: '智能体',
    icon: Bot,
    iconBg: 'bg-violet-50',
    iconColor: 'text-violet-600'
  },
  {
    id: 'contract-approval',
    name: '合同审批',
    category: '审批与协作',
    href: '/templates/agent-approvals',
    tag: '智能体',
    icon: CheckCircle2,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600'
  },
  {
    id: 'helpdesk-inbox',
    name: '客服工单台',
    category: '审批与协作',
    href: '/templates/helpdesk-inbox',
    tag: '列表',
    icon: Headphones,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600'
  },
  {
    id: 'message-inbox',
    name: '消息中心',
    category: '审批与协作',
    href: '/templates/helpdesk-inbox',
    icon: Inbox,
    iconBg: 'bg-sky-50',
    iconColor: 'text-sky-600'
  },
  {
    id: 'task-kanban',
    name: '协同看板',
    category: '审批与协作',
    href: '/templates/kanban',
    icon: LayoutGrid,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600'
  },
  {
    id: 'workflow-detail',
    name: '流程审批单',
    category: '审批与协作',
    href: '/templates/detail-workflow',
    tag: '详情',
    icon: FileCheck2,
    iconBg: 'bg-teal-50',
    iconColor: 'text-teal-600'
  },
  {
    id: 'permission-config',
    name: '权限配置',
    category: '系统与工具',
    href: '/templates/permission-matrix',
    tag: '列表',
    icon: ShieldCheck,
    iconBg: 'bg-rose-50',
    iconColor: 'text-rose-600'
  },
  {
    id: 'config-tree',
    name: '参数配置树',
    category: '系统与工具',
    href: '/templates/config-tree',
    icon: Settings,
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-600'
  },
  {
    id: 'file-manager',
    name: '文档资料库',
    category: '系统与工具',
    href: '/templates/file-manager',
    icon: FolderOpen,
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600'
  },
  {
    id: 'dev-keys',
    name: '开发者密钥',
    category: '系统与工具',
    href: '/templates/developer-keys',
    icon: KeyRound,
    iconBg: 'bg-indigo-50',
    iconColor: 'text-indigo-600'
  },
  {
    id: 'map-site-finder',
    name: '地图找点',
    category: '系统与工具',
    href: '/templates/map-site-finder',
    tag: '列表',
    icon: MapPin,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600'
  }
];

const DEFAULT_PINNED_IDS = [
  'customer-report',
  'purchase-apply',
  'expense-claim',
  'contract-approval',
  'finance-report',
  'agent-chat'
];

const DEFAULT_RECENT_IDS = [
  'order-embedded',
  'purchase-detail',
  'contract-detail',
  'expense-claim',
  'agent-chat',
  'finance-report',
  'inventory-ledger',
  'helpdesk-inbox'
];

const TAG_STYLE_MAP: Record<NonNullable<AppItem['tag']>, string> = {
  表单: 'bg-blue-50 text-blue-600',
  列表: 'bg-emerald-50 text-emerald-600',
  详情: 'bg-amber-50 text-amber-600',
  报表: 'bg-indigo-50 text-indigo-600',
  智能体: 'bg-purple-50 text-purple-600'
};

export default function AppWorkbenchPage() {
  const [pinnedIds, setPinnedIds] = useState<string[]>(DEFAULT_PINNED_IDS);
  const [recentIds, setRecentIds] = useState<string[]>(DEFAULT_RECENT_IDS);
  const [activeCategory, setActiveCategory] = useState<AppCategory>('最近使用');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogKeyword, setDialogKeyword] = useState('');

  useEffect(() => {
    try {
      const savedPinned = window.localStorage.getItem(PINNED_STORAGE_KEY);
      if (savedPinned) {
        const parsed = JSON.parse(savedPinned);
        if (Array.isArray(parsed)) {
          setPinnedIds(parsed.filter((id): id is string => typeof id === 'string'));
        }
      }
      const savedRecent = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) {
          setRecentIds(parsed.filter((id): id is string => typeof id === 'string'));
        }
      }
    } catch {
      setPinnedIds(DEFAULT_PINNED_IDS);
    }
  }, []);

  const persistPinned = (nextIds: string[]) => {
    setPinnedIds(nextIds);
    try {
      window.localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(nextIds));
    } catch {
      return;
    }
  };

  const recordRecent = (id: string) => {
    const next = [id, ...recentIds.filter((item) => item !== id)].slice(0, 12);
    setRecentIds(next);
    try {
      window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      return;
    }
  };

  const togglePin = (id: string) => {
    if (pinnedIds.includes(id)) {
      persistPinned(pinnedIds.filter((item) => item !== id));
    } else {
      persistPinned([...pinnedIds, id]);
    }
  };

  const appMap = useMemo(() => {
    return new Map(APP_CATALOG.map((item) => [item.id, item]));
  }, []);

  const pinnedApps = useMemo(() => {
    return pinnedIds
      .map((id) => appMap.get(id))
      .filter((item): item is AppItem => Boolean(item));
  }, [pinnedIds, appMap]);

  const visibleApps = useMemo(() => {
    if (activeCategory === '最近使用') {
      const fromRecent = recentIds
        .map((id) => appMap.get(id))
        .filter((item): item is AppItem => Boolean(item));
      return fromRecent.length > 0 ? fromRecent : APP_CATALOG.slice(0, 12);
    }
    return APP_CATALOG.filter((item) => item.category === activeCategory);
  }, [activeCategory, recentIds, appMap]);

  const dialogApps = useMemo(() => {
    const q = dialogKeyword.trim().toLowerCase();
    if (!q) {
      return APP_CATALOG;
    }
    return APP_CATALOG.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.tag && item.tag.toLowerCase().includes(q))
    );
  }, [dialogKeyword]);

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <section className="rounded-xl border border-[var(--border-split)] bg-[var(--surface-card)] p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">常用入口</h2>
          <Button size="sm" variant="ghost" onClick={() => setDialogOpen(true)}>
            管理常用
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {pinnedApps.map((app) => {
            const IconComp = app.icon;
            return (
              <div
                key={app.id}
                className="group relative flex items-center gap-3 rounded-xl border border-[var(--border-split)] bg-[var(--surface-card)] p-3.5 transition-all hover:border-[var(--brand-primary)] hover:shadow-sm"
              >
                <Link
                  href={app.href}
                  onClick={() => recordRecent(app.id)}
                  className="flex min-w-0 flex-1 items-center gap-3"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${app.iconBg} ${app.iconColor}`}
                  >
                    <IconComp className="h-[18px] w-[18px]" />
                  </span>
                  <span className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                    {app.name}
                  </span>
                </Link>
                <button
                  type="button"
                  aria-label={`取消固定${app.name}`}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    togglePin(app.id);
                  }}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] opacity-0 transition-opacity hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] group-hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setDialogOpen(true)}
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-color)] bg-[var(--surface-subtle)] p-3.5 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
          >
            <Plus className="h-4 w-4" />
            <span>添加常用</span>
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--border-split)] bg-[var(--surface-card)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">全部应用</h2>
          <span className="text-[12px] text-[var(--text-secondary)] tabular-nums">
            共 {visibleApps.length} 项
          </span>
        </div>

        <Tabs
          value={activeCategory}
          onValueChange={(value) => setActiveCategory(value as AppCategory)}
          className="w-full"
        >
          <div className="overflow-x-auto">
            <TabsList className="w-full justify-start">
              {CATEGORIES.map((category) => (
                <TabsTrigger key={category} value={category}>
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {visibleApps.map((app) => {
            const IconComp = app.icon;
            return (
              <Link
                key={app.id}
                href={app.href}
                onClick={() => recordRecent(app.id)}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--border-split)] bg-[var(--surface-card)] p-3.5 transition-all hover:border-[var(--brand-primary)] hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${app.iconBg} ${app.iconColor}`}
                  >
                    <IconComp className="h-[18px] w-[18px]" />
                  </span>
                  {app.tag && (
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${TAG_STYLE_MAP[app.tag]}`}
                    >
                      {app.tag}
                    </span>
                  )}
                </div>
                <div className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                  {app.name}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>管理常用入口</DialogTitle>
          </DialogHeader>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <Input
              value={dialogKeyword}
              onChange={(e) => setDialogKeyword(e.target.value)}
              placeholder="搜索应用名称或分类"
              className="pl-9"
            />
          </div>
          <div className="grid max-h-[380px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {dialogApps.map((app) => {
              const IconComp = app.icon;
              const isPinned = pinnedIds.includes(app.id);
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => togglePin(app.id)}
                  className={`flex items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                    isPinned
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                      : 'border-[var(--border-split)] bg-[var(--surface-card)] hover:border-[var(--border-color)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${app.iconBg} ${app.iconColor}`}
                    >
                      <IconComp className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-medium text-[var(--text-primary)]">
                        {app.name}
                      </div>
                      <div className="text-[12px] text-[var(--text-secondary)]">
                        {app.category}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                      isPinned
                        ? 'bg-[var(--brand-primary)] text-white'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {isPinned ? '已添加' : '添加'}
                  </span>
                </button>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              完成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
