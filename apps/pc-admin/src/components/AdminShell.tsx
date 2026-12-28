'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  LayoutGrid,
  ShieldCheck,
  Users,
  FileSearch,
  UserCircle,
  Columns3,
  CalendarDays,
  GanttChart,
  History,
  Monitor,
  ClipboardList,
  FileSpreadsheet,
  ListChecks,
  FileText,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  Menu,
  Search,
  X,
  Palette,
  Sun,
  Moon,
  Check,
  Layers,
  Bot,
  ShieldAlert,
  Headphones,
  Contact,
  CreditCard,
  KeyRound,
  Gauge,
  Radar,
  Network,
  PieChart,
  BarChart2,
  BarChart3,
  TrendingUp,
  LayoutDashboard,
  Activity
} from 'lucide-react';
import seedContract from '@contracts/dual-end-contract.json';
import { OVERVIEW_MENU_GROUP, useDemoStore } from '@/store/demoStore';
import { Button, ConfirmDialog, Select } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from '@/components/ui/command';
import { useToast } from '@/components/ui/ToastProvider';
import { QaReviewHud } from '@/qa/QaReviewHud';
import { ACTIVE_BLUEPRINT_BUNDLE } from '@/components/runtime/blueprintBundle';
import { getSharedBlueprintStore } from '@/components/runtime/UniversalSurfaceEngine';

const SIDEBAR_STORAGE_KEY = 'demo_factory_pc_sidebar_collapsed';
const THEME_STORAGE_KEY = 'demo_factory_pc_theme';
const BRAND_STORAGE_KEY = 'demo_factory_pc_brand';
const LAYOUT_DENSITY_STORAGE_KEY = 'demo_factory_layout_density';

type ThemeMode = 'light' | 'dark';
type BrandKey = 'blue' | 'red' | 'volcano' | 'gold' | 'cyan' | 'green' | 'geekblue' | 'purple';
type LayoutDensity = 'compact' | 'standard' | 'relaxed';

const LAYOUT_DENSITY_OPTIONS: { id: LayoutDensity; label: string }[] = [
  { id: 'compact', label: '紧凑' },
  { id: 'standard', label: '标准' },
  { id: 'relaxed', label: '宽松' }
];

interface BrandOption {
  id: BrandKey;
  label: string;
  color: string;
}

const BRAND_OPTIONS: BrandOption[] = [
  { id: 'blue', label: '拂晓蓝', color: '#1677ff' },
  { id: 'red', label: '薄暮红', color: '#f5222d' },
  { id: 'volcano', label: '火山橘', color: '#fa541c' },
  { id: 'gold', label: '日暮黄', color: '#faad14' },
  { id: 'cyan', label: '明青', color: '#13c2c2' },
  { id: 'green', label: '极光绿', color: '#52c41a' },
  { id: 'geekblue', label: '极客蓝', color: '#2f54eb' },
  { id: 'purple', label: '酱紫', color: '#722ed1' }
];

interface TabItem {
  path: string;
  label: string;
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Building2,
  LayoutGrid,
  ShieldCheck,
  Users,
  FileSearch,
  UserCircle,
  Columns3,
  CalendarDays,
  GanttChart,
  History,
  Monitor,
  ClipboardList,
  FileSpreadsheet,
  ListChecks,
  FileText,
  PanelLeft,
  CheckCircle2,
  Bot,
  ShieldAlert,
  Headphones,
  Contact,
  CreditCard,
  KeyRound,
  Gauge,
  Radar,
  Network,
  PieChart,
  BarChart2,
  BarChart3,
  TrendingUp,
  LayoutDashboard,
  Activity
};

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { state, activeUser, activeRole, setActiveUserId, resetData } = useDemoStore();
  const blueprintBundle = ACTIVE_BLUEPRINT_BUNDLE;
  const blueprintStore = useMemo(
    () => getSharedBlueprintStore(blueprintBundle),
    [blueprintBundle]
  );
  const [blueprintActiveRole, setBlueprintActiveRole] = useState<string>(
    () => blueprintBundle?.roles[0]?.id || ''
  );
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [brand, setBrand] = useState<BrandKey>('blue');
  const [layoutDensity, setLayoutDensity] = useState<LayoutDensity>('standard');
  const [themePanelOpen, setThemePanelOpen] = useState(false);
  const themePanelRef = useRef<HTMLDivElement | null>(null);
  const [tabs, setTabs] = useState<TabItem[]>([{ path: '/', label: '首页' }]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const normalizedPath = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const brandTitle = blueprintBundle
    ? (blueprintBundle.manifest as { shortName?: string }).shortName ||
      blueprintBundle.manifest.name ||
      blueprintBundle.manifest.title ||
      blueprintBundle.blueprintId
    : seedContract.project.brandName;

  useEffect(() => {
    if (!blueprintStore) {
      return;
    }
    const timer = window.setTimeout(() => {
      blueprintStore.hydrateFromStorage();
      setBlueprintActiveRole(blueprintStore.activeRole);
    }, 0);
    const unsubscribe = blueprintStore.subscribe(() => {
      setBlueprintActiveRole(blueprintStore.activeRole);
    });
    return () => {
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [blueprintStore]);

  useEffect(() => {
    try {
      const savedCollapsed = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (savedCollapsed === '1') {
        setSidebarCollapsed(true);
      }
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setThemeMode(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      } else {
        document.documentElement.dataset.theme = 'light';
      }
      const savedBrand = window.localStorage.getItem(BRAND_STORAGE_KEY);
      if (BRAND_OPTIONS.some((item) => item.id === savedBrand)) {
        const nextBrand = savedBrand as BrandKey;
        setBrand(nextBrand);
        document.documentElement.dataset.brand = nextBrand;
      } else {
        document.documentElement.dataset.brand = 'blue';
      }
      const savedDensity = window.localStorage.getItem(LAYOUT_DENSITY_STORAGE_KEY);
      if (savedDensity === 'compact' || savedDensity === 'standard' || savedDensity === 'relaxed') {
        setLayoutDensity(savedDensity);
        document.documentElement.dataset.layoutDensity = savedDensity;
      } else {
        document.documentElement.dataset.layoutDensity = 'standard';
      }
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const handleGlobalKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (event.key === 'Escape') {
        setPaletteOpen(false);
        setMobileMenuOpen(false);
        setThemePanelOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  useEffect(() => {
    if (!themePanelOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (themePanelRef.current && !themePanelRef.current.contains(event.target as Node)) {
        setThemePanelOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [themePanelOpen]);

  const applyThemeMode = (next: ThemeMode) => {
    setThemeMode(next);
    document.documentElement.dataset.theme = next;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      return;
    }
  };

  const applyBrand = (next: BrandKey) => {
    setBrand(next);
    document.documentElement.dataset.brand = next;
    try {
      window.localStorage.setItem(BRAND_STORAGE_KEY, next);
    } catch {
      return;
    }
  };

  const applyLayoutDensity = (next: LayoutDensity) => {
    setLayoutDensity(next);
    document.documentElement.dataset.layoutDensity = next;
    try {
      window.localStorage.setItem(LAYOUT_DENSITY_STORAGE_KEY, next);
    } catch {
      return;
    }
  };

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
      } catch {
        return next;
      }
      return next;
    });
  };

  const allAllowedMenus = useMemo(() => {
    if (blueprintBundle) {
      const isOverviewPath = (rawPath: string, title = '', cap = '') => {
        const normalized = (rawPath.startsWith('/') ? rawPath : `/${rawPath}`).replace(/\/+$/, '') || '/';
        if (normalized === '/' || normalized === '/dashboard' || normalized === '/overview' || normalized === '/workbench') {
          return true;
        }
        const hay = `${title} ${cap}`.toLowerCase();
        return hay.includes('经营总览') || hay.includes('工作台总览');
      };
      const filteredRoutes = blueprintBundle.pcRoutes.filter((route) => {
        if (!Array.isArray(route.roles) || route.roles.length === 0) {
          return true;
        }
        if (!blueprintActiveRole) {
          return true;
        }
        return route.roles.includes(blueprintActiveRole);
      });
      const hasDashboardRoute = filteredRoutes.some((route) =>
        isOverviewPath(route.route || '', route.title || '', route.templateCapability || route.archetypeId || '')
      );
      const overviewItem = {
        id: '__bp_overview',
        name: '总览',
        group: OVERVIEW_MENU_GROUP,
        path: '/',
        icon: 'LayoutDashboard',
        sort: 0,
        visible: true,
        status: '启用'
      };
      const routeItems = filteredRoutes.map((route, idx) => ({
        id: route.id || `bp-route-${idx + 1}`,
        name: route.title || route.route,
        group: route.group || route.module || '业务模块',
        path: route.route.startsWith('/') ? route.route : `/${route.route}`,
        icon: route.icon || 'FileText',
        sort: idx + 1,
        visible: true,
        status: '启用'
      }));
      const hasApprovalsRoute = routeItems.some(
        (item) => item.path.replace(/\/+$/, '') === '/approvals'
      );
      const hasWorkflows =
        Boolean((blueprintBundle as unknown as { workflows?: unknown[] }).workflows?.length) ||
        Object.keys(blueprintBundle.stateMachines || {}).length > 0;
      const approvalEntry =
        !hasApprovalsRoute && hasWorkflows
          ? [
              {
                id: '__bp_approvals',
                name: '审批中心',
                group: OVERVIEW_MENU_GROUP,
                path: '/approvals',
                icon: 'CheckSquare',
                sort: 1,
                visible: true,
                status: '启用'
              }
            ]
          : [];
      return hasDashboardRoute
        ? [...routeItems, ...approvalEntry]
        : [overviewItem, ...approvalEntry, ...routeItems];
    }
    return state.menus
      .filter((m) => m.path !== '/requisitions' && m.path !== '/wallboard')
      .filter((m) => m.visible && m.status === '启用' && activeRole.menuIds.includes(m.id))
      .sort((a, b) => a.sort - b.sort);
  }, [blueprintBundle, blueprintActiveRole, state.menus, activeRole.menuIds]);

  const allowedMenus = allAllowedMenus;

  const activeMenu = useMemo(() => {
    if (normalizedPath === '/') {
      return null;
    }
    const exact = allAllowedMenus.find((m) => m.path === normalizedPath);
    if (exact) {
      return exact;
    }
    return (
      allAllowedMenus
        .filter((m) => m.path !== '/' && normalizedPath.startsWith(`${m.path}/`))
        .sort((a, b) => b.path.length - a.path.length)[0] || null
    );
  }, [allAllowedMenus, normalizedPath]);

  useEffect(() => {
    if (!activeMenu) {
      return;
    }
    setCollapsedGroups((prev) => {
      if (!prev[activeMenu.group]) {
        return prev;
      }
      return { ...prev, [activeMenu.group]: false };
    });
  }, [activeMenu]);

  useEffect(() => {
    setMobileMenuOpen(false);
    const currentLabel =
      normalizedPath === '/' ? '首页' : activeMenu?.name || '当前页面';
    setTabs((prev) => {
      const existing = prev.find((tab) => tab.path === normalizedPath);
      if (existing) {
        if (existing.label !== currentLabel) {
          return prev.map((tab) =>
            tab.path === normalizedPath ? { ...tab, label: currentLabel } : tab
          );
        }
        return prev;
      }
      return [...prev, { path: normalizedPath, label: currentLabel }];
    });
  }, [normalizedPath, activeMenu]);

  const groups = useMemo(() => {
    const list: string[] = [];
    for (const menu of allowedMenus) {
      if (!list.includes(menu.group)) {
        list.push(menu.group);
      }
    }
    return list;
  }, [allowedMenus]);

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  const closeTab = (targetPath: string) => {
    setTabs((prev) => {
      if (prev.length <= 1) {
        return prev;
      }
      const idx = prev.findIndex((t) => t.path === targetPath);
      const next = prev.filter((t) => t.path !== targetPath);
      if (targetPath === normalizedPath) {
        const fallback = next[Math.max(0, idx - 1)] || next[0];
        if (fallback) {
          router.push(fallback.path);
        }
      }
      return next;
    });
  };

  const closeOtherTabs = () => {
    setTabs((prev) => prev.filter((t) => t.path === normalizedPath));
  };

  const closeAllTabs = () => {
    setTabs([{ path: '/', label: '首页' }]);
    if (normalizedPath !== '/') {
      router.push('/');
    }
  };

  const paletteMenus = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const homeEntry = { id: '__home', name: '首页', group: OVERVIEW_MENU_GROUP, path: '/' };
    const seenPaths = new Set<string>();
    const seenNames = new Set<string>();
    const source: Array<{ id: string; name: string; group: string; path: string }> = [];
    for (const item of [homeEntry, ...allAllowedMenus]) {
      if (seenPaths.has(item.path) || seenNames.has(item.name)) {
        continue;
      }
      seenPaths.add(item.path);
      seenNames.add(item.name);
      source.push(item);
    }
    if (!q) {
      return source;
    }
    return source.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q)
    );
  }, [allAllowedMenus, paletteQuery]);

  const paletteActions = useMemo(() => {
    const all = [
      {
        id: 'toggle-sidebar',
        label: sidebarCollapsed ? '展开侧栏导航' : '收起侧栏导航',
        run: () => toggleSidebarCollapse()
      },
      {
        id: 'toggle-theme',
        label: themeMode === 'dark' ? '切换为浅色模式' : '切换为深色模式',
        run: () => applyThemeMode(themeMode === 'dark' ? 'light' : 'dark')
      },
      {
        id: 'reset-data',
        label: '重置业务数据',
        run: () => setResetConfirmOpen(true)
      }
    ];
    const q = paletteQuery.trim().toLowerCase();
    if (!q) {
      return all;
    }
    return all.filter((action) => action.label.toLowerCase().includes(q));
  }, [paletteQuery, sidebarCollapsed, themeMode]);

  const handleConfirmReset = () => {
    if (blueprintStore) {
      blueprintStore.resetAll();
    } else {
      resetData();
    }
    applyLayoutDensity('standard');
    setResetConfirmOpen(false);
    toast.success('数据已重置');
  };

  const renderSidebarBody = (isCollapsedRail: boolean) => (
    <>
      <div className={`flex h-14 shrink-0 items-center border-b border-[var(--border-split)] ${isCollapsedRail ? 'justify-center px-2' : 'gap-2 px-4'}`}>
        <div
          data-brand-logo="icon"
          title={brandTitle}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--control-radius)] bg-[var(--brand-primary)] text-white"
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
        </div>
        {!isCollapsedRail && (
          <span className="truncate text-[14px] leading-[22px] font-semibold text-[var(--text-primary)]">
            {brandTitle}
          </span>
        )}
      </div>

      <nav data-sidebar-nav="true" className="scrollbar-none flex-1 overflow-y-auto px-2 py-3 space-y-2">
        {groups.length === 0 ? (
          !isCollapsedRail && (
            <div className="px-2.5 py-6 text-center text-[14px] leading-[22px] text-[var(--text-secondary)]">
              未匹配到菜单
            </div>
          )
        ) : (
          groups.map((groupName) => {
            const items = allowedMenus.filter((m) => m.group === groupName);
            if (items.length === 0) {
              return null;
            }
            const isGroupCollapsed =
              !isCollapsedRail && Boolean(collapsedGroups[groupName]);
            return (
              <div key={groupName} className="space-y-0.5">
                {!isCollapsedRail && (
                  <button
                    type="button"
                    data-sidebar-group={groupName}
                    data-expanded={!isGroupCollapsed ? 'true' : 'false'}
                    aria-expanded={!isGroupCollapsed}
                    onClick={() => toggleGroup(groupName)}
                    className="flex w-full items-center justify-between rounded-[var(--control-radius)] px-2.5 py-1.5 text-[12px] leading-[20px] font-normal text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)]"
                  >
                    <span className="truncate">{groupName}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                        isGroupCollapsed ? '-rotate-90' : ''
                      }`}
                    />
                  </button>
                )}
                {!isGroupCollapsed && (
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = ICON_MAP[item.icon] || LayoutGrid;
                      const isActive =
                        normalizedPath === item.path ||
                        (item.path !== '/' && normalizedPath.startsWith(`${item.path}/`)) ||
                        (normalizedPath === '/' && (item.id === 'menu-dash-workbench' || item.path === '/templates/dashboard-workbench'));
                      return (
                        <Link
                          key={item.id}
                          href={item.path}
                          title={isCollapsedRail ? item.name : undefined}
                          className={`flex h-10 items-center rounded-[8px] text-[14px] leading-[22px] font-normal transition-colors ${
                            isCollapsedRail ? 'justify-center px-0' : 'gap-2.5 px-2.5'
                          } ${
                            isActive
                              ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                              : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {!isCollapsedRail && <span className="truncate">{item.name}</span>}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>
    </>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--surface-canvas)]">
      <aside
        className={`hidden h-full shrink-0 flex-col border-r border-[var(--border-split)] bg-[var(--surface-sidebar)] transition-[width] duration-200 lg:flex ${
          sidebarCollapsed ? 'w-[64px]' : 'w-[224px]'
        }`}
      >
        {renderSidebarBody(sidebarCollapsed)}
      </aside>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[240px] flex-col border-r border-[var(--border-split)] bg-[var(--surface-sidebar)]">
            {renderSidebarBody(false)}
          </aside>
        </div>
      )}

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-split)] bg-[var(--surface-header)] px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="打开菜单"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              data-slot="sidebar-collapse-toggle"
              title={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
              aria-label={sidebarCollapsed ? '展开侧栏' : '收起侧栏'}
              onClick={toggleSidebarCollapse}
              className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
            <nav
              data-slot="header-breadcrumbs"
              aria-label="当前位置"
              className="flex min-w-0 items-center gap-1.5 text-[14px] leading-[22px] text-[var(--text-secondary)]"
            >
              {normalizedPath === '/' || !activeMenu ? (
                <>
                  <span className="hidden truncate sm:inline">{OVERVIEW_MENU_GROUP}</span>
                  <span className="hidden text-[var(--border-color)] sm:inline">/</span>
                  <span className="truncate font-normal text-[var(--text-primary)]">首页</span>
                </>
              ) : (
                <>
                  <span className="hidden truncate sm:inline">{activeMenu.group}</span>
                  <span className="hidden text-[var(--border-color)] sm:inline">/</span>
                  <span className="truncate font-normal text-[var(--text-primary)]">{activeMenu.name}</span>
                </>
              )}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              data-testid="density-switcher"
              role="group"
              aria-label="布局间距"
              className="inline-flex h-8 shrink-0 items-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-subtle)] p-0.5"
            >
              {LAYOUT_DENSITY_OPTIONS.map((opt) => {
                const isActive = layoutDensity === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-density-option={opt.id}
                    aria-pressed={isActive}
                    onClick={() => applyLayoutDensity(opt.id)}
                    className={`inline-flex h-7 items-center rounded-[4px] px-2 text-[12px] leading-[20px] transition-colors ${
                      isActive
                        ? 'bg-[var(--surface-card)] font-medium text-[var(--brand-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-slot="command-palette-trigger"
              onClick={() => {
                setPaletteQuery('');
                setPaletteOpen(true);
              }}
              className="inline-flex h-[var(--control-height)] items-center gap-1.5 rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-subtle)] px-2.5 text-[12px] leading-[20px] text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
            >
              <Search className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
              <span className="hidden md:inline">快捷检索</span>
              <span className="hidden rounded-[4px] border border-[var(--border-split)] bg-[var(--surface-card)] px-1 py-0.5 text-[12px] leading-none text-[var(--text-secondary)] sm:inline">
                Ctrl K
              </span>
            </button>

            <div ref={themePanelRef} className="relative">
              <button
                type="button"
                data-slot="theme-switcher-trigger"
                aria-expanded={themePanelOpen}
                onClick={() => setThemePanelOpen((prev) => !prev)}
                className="inline-flex h-[var(--control-height)] items-center gap-1.5 rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-subtle)] px-2.5 text-[12px] leading-[20px] text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]"
              >
                <Palette className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
                <span className="hidden md:inline">主题配色</span>
              </button>

              {themePanelOpen && (
                <div
                  data-slot="theme-switcher-panel"
                  className="absolute right-0 top-[calc(100%+8px)] z-50 w-[264px] rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-3 shadow-antd-popup"
                >
                  <div className="space-y-2">
                    <div className="text-[12px] leading-[20px] font-normal text-[var(--text-secondary)]">外观模式</div>
                    <div
                      data-slot="theme-mode-toggle"
                      className="grid grid-cols-2 gap-1 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-1"
                    >
                      <button
                        type="button"
                        onClick={() => applyThemeMode('light')}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-[4px] px-2 py-1.5 text-[12px] leading-[20px] font-normal transition-colors ${
                          themeMode === 'light'
                            ? 'bg-[var(--surface-card)] text-[var(--brand-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Sun className="h-3.5 w-3.5" />
                        <span>浅色模式</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => applyThemeMode('dark')}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-[4px] px-2 py-1.5 text-[12px] leading-[20px] font-normal transition-colors ${
                          themeMode === 'dark'
                            ? 'bg-[var(--surface-card)] text-[var(--brand-primary)] shadow-sm'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Moon className="h-3.5 w-3.5" />
                        <span>深色模式</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <div className="text-[12px] leading-[20px] font-normal text-[var(--text-secondary)]">主题色板</div>
                    <div className="grid grid-cols-4 gap-2">
                      {BRAND_OPTIONS.map((item) => {
                        const isSelected = brand === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-brand-option={item.id}
                            aria-label={item.label}
                            title={item.label}
                            onClick={() => applyBrand(item.id)}
                            className="flex flex-col items-center gap-1 rounded-[var(--control-radius)] p-1 transition-colors hover:bg-[var(--surface-subtle)]"
                          >
                            <span
                              style={{ backgroundColor: item.color }}
                              className={`flex h-7 w-7 items-center justify-center rounded-full text-white transition-transform ${
                                isSelected ? 'ring-2 ring-[var(--brand-primary)] ring-offset-2' : ''
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" />}
                            </span>
                            <span className="text-[12px] leading-[20px] text-[var(--text-secondary)]">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {blueprintBundle && blueprintStore && blueprintBundle.roles.length > 0 ? (
              <Select
                aria-label="切换角色"
                value={blueprintActiveRole}
                onChange={(e) => blueprintStore.setActiveRole(e.target.value)}
                className="w-28 sm:w-36"
              >
                {blueprintBundle.roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name || role.label || role.id}
                  </option>
                ))}
              </Select>
            ) : (
              <Select
                aria-label="切换账号"
                value={activeUser.id}
                onChange={(e) => setActiveUserId(e.target.value)}
                className="w-28 sm:w-36"
              >
                {state.users
                  .filter((u) => u.status === '启用')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
              </Select>
            )}
            <Button onClick={() => setResetConfirmOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">重置数据</span>
            </Button>
          </div>
        </header>

        <div
          data-slot="multi-tab-bar"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-split)] bg-[var(--surface-header)] px-4 py-1.5"
        >
          <div className="scrollbar-thin flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = tab.path === normalizedPath;
              return (
                <div
                  key={tab.path}
                  className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-[var(--control-radius)] border px-2.5 text-[12px] leading-[20px] font-normal transition-colors ${
                    isActive
                      ? 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                      : 'border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-card)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Link href={tab.path} className="whitespace-nowrap">
                    {tab.label}
                  </Link>
                  {tabs.length > 1 && (
                    <button
                      type="button"
                      aria-label={`关闭 ${tab.label}`}
                      onClick={() => closeTab(tab.path)}
                      className="inline-flex h-4 w-4 items-center justify-center rounded-[4px] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {tabs.length > 1 && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={closeOtherTabs}
                className="rounded-[4px] px-2 py-1 text-[12px] leading-[20px] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] whitespace-nowrap"
              >
                关闭其他
              </button>
              <button
                type="button"
                onClick={closeAllTabs}
                className="rounded-[4px] px-2 py-1 text-[12px] leading-[20px] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] whitespace-nowrap"
              >
                关闭全部
              </button>
            </div>
          )}
        </div>

        <main className="scrollbar-thin min-w-0 flex-1 overflow-y-auto p-[var(--layout-gap)]">{children}</main>
      </div>

      <Dialog open={paletteOpen} onOpenChange={setPaletteOpen}>
        <DialogContent data-slot="command-palette" className="max-w-[520px] overflow-hidden p-0 [&>button]:top-2.5 [&>button]:right-3">
          <DialogTitle className="sr-only">快捷检索</DialogTitle>
          <Command shouldFilter={false}>
            <CommandInput
              value={paletteQuery}
              onValueChange={setPaletteQuery}
              placeholder="输入菜单名称或操作"
            />
            <CommandList className="scrollbar-thin max-h-[340px] p-2">
              {paletteMenus.length === 0 && paletteActions.length === 0 && (
                <CommandEmpty>未匹配到菜单</CommandEmpty>
              )}
              <CommandGroup heading="页面导航">
                {paletteMenus.length === 0 ? (
                  <div className="px-2 py-3 text-[14px] leading-[22px] text-[var(--text-secondary)]">未匹配到菜单</div>
                ) : (
                  paletteMenus.map((item) => (
                    <CommandItem
                      key={item.id}
                      value={`${item.name} ${item.group} ${item.path}`}
                      onSelect={() => {
                        setPaletteOpen(false);
                        router.push(item.path);
                      }}
                      className="flex w-full items-center justify-between"
                    >
                      <span className="font-normal">{item.name}</span>
                      <span className="text-[12px] leading-[20px] text-[var(--text-secondary)]">{item.group}</span>
                    </CommandItem>
                  ))
                )}
              </CommandGroup>
              {paletteActions.length > 0 && (
                <>
                  <CommandSeparator className="my-1" />
                  <CommandGroup heading="快捷操作">
                    {paletteActions.map((action) => (
                      <CommandItem
                        key={action.id}
                        value={action.label}
                        onSelect={() => {
                          setPaletteOpen(false);
                          action.run();
                        }}
                      >
                        <span>{action.label}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="确认重置数据"
        message="重置后将恢复为初始数据，当前新增与修改内容不会保留"
        confirmText="确认重置"
        cancelText="取消"
        danger
        onConfirm={handleConfirmReset}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <QaReviewHud />
    </div>
  );
}
