import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CircleCheckBig,
  ClipboardEdit,
  CreditCard,
  FileText,
  Home,
  LayoutList,
  Layers,
  ListTree,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ScanLine,
  Search,
  ShieldCheck,
  Video
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type CatalogWave = 'ALL' | 'P0' | 'P1' | 'P2';

export type CatalogCategoryId =
  | 'dom-01'
  | 'dom-02'
  | 'dom-03'
  | 'dom-04'
  | 'dom-05'
  | 'dom-06'
  | 'dom-07'
  | 'dom-08'
  | 'dom-09'
  | 'dom-10'
  | 'dom-11'
  | 'dom-12'
  | 'dom-13'
  | 'dom-14'
  | 'dom-15';

export type CatalogPageId =
  | 'login'
  | 'otp-verify'
  | 'workspace-bind'
  | 'workspace'
  | 'ops-portal'
  | 'profile'
  | 'im-list'
  | 'im-chat'
  | 'notifications'
  | 'chat-settings'
  | 'inbox'
  | 'approval-action'
  | 'search-guide'
  | 'search'
  | 'detail'
  | 'entity'
  | 'rich-article'
  | 'workflow-form'
  | 'entity-picker'
  | 'outbound-form'
  | 'photo-picker'
  | 'result-status'
  | 'exception-recovery'
  | 'category-browser'
  | 'az-directory'
  | 'masonry-feed'
  | 'frozen-table'
  | 'org-tree-picker'
  | 'multi-tab-form'
  | 'wizard-form'
  | 'questionnaire-form'
  | 'calendar-shift'
  | 'file-drive'
  | 'file-preview'
  | 'settings-help'
  | 'single-scan'
  | 'batch-scan-split'
  | 'checkin'
  | 'capture'
  | 'insights'
  | 'cashier-checkout'
  | 'plan-entitlements'
  | 'digital-pass'
  | 'av-meeting'
  | 'map-site-finder'
  | 'map-site-list';

export interface CatalogPageItem {
  id: CatalogPageId;
  label: string;
  track: 'internal' | 'external';
  templateId?: string;
  wave?: 'P0' | 'P1' | 'P2';
}

export interface CatalogCategory {
  id: CatalogCategoryId;
  label: string;
  items: CatalogPageItem[];
}

export type CatalogNavigationTarget =
  | { kind: 'tab'; tab: 'workspace' | 'inbox' | 'insights' | 'profile' }
  | {
      kind: 'secondary';
      route: Exclude<
        CatalogPageId,
        'login' | 'workspace' | 'inbox' | 'insights' | 'profile'
      >;
    };

export const MOBILE_CATALOG_CATEGORIES: CatalogCategory[] = [
  {
    id: 'dom-01',
    label: '认证与租户',
    items: [
      { id: 'login', label: '账号登录认证', track: 'internal', templateId: 'TPL-01', wave: 'P0' },
      { id: 'otp-verify', label: '多因素验证码', track: 'internal', templateId: 'TPL-02', wave: 'P0' },
      { id: 'workspace-bind', label: '组织空间绑定', track: 'internal', templateId: 'TPL-03', wave: 'P0' }
    ]
  },
  {
    id: 'dom-02',
    label: '工作台与门户',
    items: [
      { id: 'workspace', label: '员工工作台', track: 'internal', templateId: 'TPL-04', wave: 'P0' },
      { id: 'ops-portal', label: '运营服务门户', track: 'internal', templateId: 'TPL-05', wave: 'P0' },
      { id: 'profile', label: '员工个人中心', track: 'internal', templateId: 'TPL-06', wave: 'P0' }
    ]
  },
  {
    id: 'dom-03',
    label: '消息与协同',
    items: [
      { id: 'im-list', label: '会话消息列表', track: 'internal', templateId: 'TPL-07', wave: 'P0' },
      { id: 'im-chat', label: '即时通讯会话', track: 'internal', templateId: 'TPL-08', wave: 'P0' },
      { id: 'notifications', label: '消息通知中心', track: 'internal', templateId: 'TPL-09', wave: 'P0' },
      { id: 'chat-settings', label: '群治理与设置', track: 'internal', templateId: 'TPL-23', wave: 'P1' }
    ]
  },
  {
    id: 'dom-04',
    label: '任务与审批',
    items: [
      { id: 'inbox', label: '待办审批列表', track: 'internal', templateId: 'TPL-10', wave: 'P0' },
      { id: 'approval-action', label: '审批意见签批', track: 'internal', templateId: 'TPL-14', wave: 'P0' }
    ]
  },
  {
    id: 'dom-05',
    label: '搜索与发现',
    items: [
      { id: 'search-guide', label: '搜索引导历史', track: 'internal', templateId: 'TPL-11', wave: 'P0' },
      { id: 'search', label: '全局搜索结果', track: 'internal', templateId: 'TPL-12', wave: 'P0' },
      { id: 'map-site-finder', label: '地图找点', track: 'internal', templateId: 'TPL-48', wave: 'P1' },
      { id: 'map-site-list', label: '点位列表', track: 'internal', templateId: 'TPL-49', wave: 'P1' }
    ]
  },
  {
    id: 'dom-06',
    label: '详情与阅读',
    items: [
      { id: 'detail', label: '单据审批详情', track: 'internal', templateId: 'TPL-13', wave: 'P0' },
      { id: 'entity', label: '客户档案详情', track: 'internal', templateId: 'TPL-15', wave: 'P0' },
      { id: 'rich-article', label: '图文公告阅读', track: 'internal', templateId: 'TPL-16', wave: 'P0' }
    ]
  },
  {
    id: 'dom-07',
    label: '基础表单与选择',
    items: [
      { id: 'workflow-form', label: '基础业务表单', track: 'internal', templateId: 'TPL-17', wave: 'P0' },
      { id: 'entity-picker', label: '选择实体数据', track: 'internal', templateId: 'TPL-18', wave: 'P0' },
      { id: 'outbound-form', label: '商品出库明细', track: 'internal', templateId: 'TPL-19', wave: 'P0' },
      { id: 'photo-picker', label: '选择照片相册', track: 'internal', templateId: 'TPL-20', wave: 'P0' }
    ]
  },
  {
    id: 'dom-08',
    label: '反馈与异常',
    items: [
      { id: 'result-status', label: '结果与异常页', track: 'internal', templateId: 'TPL-21', wave: 'P0' },
      { id: 'exception-recovery', label: '权限异常恢复', track: 'internal', templateId: 'TPL-22', wave: 'P0' }
    ]
  },
  {
    id: 'dom-09',
    label: '复杂列表与视图',
    items: [
      { id: 'category-browser', label: '双栏分类浏览', track: 'internal', templateId: 'TPL-24', wave: 'P1' },
      { id: 'az-directory', label: '字母索引目录', track: 'internal', templateId: 'TPL-25', wave: 'P1' },
      { id: 'masonry-feed', label: '双列图文瀑布', track: 'internal', templateId: 'TPL-26', wave: 'P1' },
      { id: 'frozen-table', label: '冻结列数据表', track: 'internal', templateId: 'TPL-27', wave: 'P1' }
    ]
  },
  {
    id: 'dom-10',
    label: '复杂表单与树选',
    items: [
      { id: 'org-tree-picker', label: '组织架构树选', track: 'internal', templateId: 'TPL-28', wave: 'P1' },
      { id: 'multi-tab-form', label: '多分录钻取单', track: 'internal', templateId: 'TPL-29', wave: 'P1' },
      { id: 'wizard-form', label: '分步向导表单', track: 'internal', templateId: 'TPL-30', wave: 'P1' },
      { id: 'questionnaire-form', label: '问卷量表评估', track: 'internal', templateId: 'TPL-31', wave: 'P1' }
    ]
  },
  {
    id: 'dom-11',
    label: '日程文件与设置',
    items: [
      { id: 'calendar-shift', label: '日历日程排班', track: 'internal', templateId: 'TPL-32', wave: 'P1' },
      { id: 'file-drive', label: '文件空间网盘', track: 'internal', templateId: 'TPL-33', wave: 'P1' },
      { id: 'file-preview', label: '文件在线预览', track: 'internal', templateId: 'TPL-34', wave: 'P1' },
      { id: 'settings-help', label: '设置与帮助', track: 'internal', templateId: 'TPL-35', wave: 'P1' }
    ]
  },
  {
    id: 'dom-12',
    label: '扫码与现场采集',
    items: [
      { id: 'single-scan', label: '全屏单次扫码', track: 'internal', templateId: 'TPL-36', wave: 'P2' },
      { id: 'batch-scan-split', label: '连续批量扫码', track: 'internal', templateId: 'TPL-37', wave: 'P2' },
      { id: 'checkin', label: '到店签到表单', track: 'internal', templateId: 'TPL-38', wave: 'P2' },
      { id: 'capture', label: '现场采集记录', track: 'internal', templateId: 'TPL-39', wave: 'P2' }
    ]
  },
  {
    id: 'dom-13',
    label: '经营分析',
    items: [
      { id: 'insights', label: '经营看板首页', track: 'internal', templateId: 'TPL-40', wave: 'P2' }
    ]
  },
  {
    id: 'dom-14',
    label: '商业支付与凭证',
    items: [
      { id: 'cashier-checkout', label: '通用收银支付', track: 'internal', templateId: 'TPL-41', wave: 'P2' },
      { id: 'plan-entitlements', label: '套餐余额权益', track: 'internal', templateId: 'TPL-42', wave: 'P2' },
      { id: 'digital-pass', label: '数字二码凭证', track: 'internal', templateId: 'TPL-43', wave: 'P2' }
    ]
  },
  {
    id: 'dom-15',
    label: '实时音视频',
    items: [
      { id: 'av-meeting', label: '音视频会议页', track: 'internal', templateId: 'TPL-44', wave: 'P2' }
    ]
  }
];

export function resolveCatalogNavigation(pageId: CatalogPageId): CatalogNavigationTarget {
  if (pageId === 'workspace' || pageId === 'inbox' || pageId === 'insights' || pageId === 'profile') {
    return { kind: 'tab', tab: pageId };
  }
  return { kind: 'secondary', route: pageId as Exclude<CatalogPageId, 'login' | 'workspace' | 'inbox' | 'insights' | 'profile'> };
}

export function findCategoryByPageId(pageId: CatalogPageId): CatalogCategory {
  return (
    MOBILE_CATALOG_CATEGORIES.find((cat) => cat.items.some((item) => item.id === pageId)) ||
    MOBILE_CATALOG_CATEGORIES[0]
  );
}

const CATEGORY_ICONS: Record<CatalogCategoryId, React.ReactNode> = {
  'dom-01': <ShieldCheck className="h-3.5 w-3.5" />,
  'dom-02': <Home className="h-3.5 w-3.5" />,
  'dom-03': <MessageSquare className="h-3.5 w-3.5" />,
  'dom-04': <CheckSquare className="h-3.5 w-3.5" />,
  'dom-05': <Search className="h-3.5 w-3.5" />,
  'dom-06': <FileText className="h-3.5 w-3.5" />,
  'dom-07': <ClipboardEdit className="h-3.5 w-3.5" />,
  'dom-08': <CircleCheckBig className="h-3.5 w-3.5" />,
  'dom-09': <LayoutList className="h-3.5 w-3.5" />,
  'dom-10': <ListTree className="h-3.5 w-3.5" />,
  'dom-11': <CalendarDays className="h-3.5 w-3.5" />,
  'dom-12': <ScanLine className="h-3.5 w-3.5" />,
  'dom-13': <BarChart3 className="h-3.5 w-3.5" />,
  'dom-14': <CreditCard className="h-3.5 w-3.5" />,
  'dom-15': <Video className="h-3.5 w-3.5" />
};

const INITIAL_EXPANDED: Record<CatalogCategoryId, boolean> = {
  'dom-01': true,
  'dom-02': true,
  'dom-03': true,
  'dom-04': true,
  'dom-05': true,
  'dom-06': true,
  'dom-07': true,
  'dom-08': true,
  'dom-09': true,
  'dom-10': true,
  'dom-11': true,
  'dom-12': true,
  'dom-13': true,
  'dom-14': true,
  'dom-15': true
};

const WAVES: Array<{ id: CatalogWave; label: string }> = [
  { id: 'ALL', label: '全部' },
  { id: 'P0', label: 'P0' },
  { id: 'P1', label: 'P1' },
  { id: 'P2', label: 'P2' }
];

interface MobileCatalogRailProps {
  activePageId: CatalogPageId;
  onSelectPage: (pageId: CatalogPageId) => void;
}

export function MobileCatalogRail({ activePageId, onSelectPage }: MobileCatalogRailProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [waveFilter, setWaveFilter] = useState<CatalogWave>('ALL');
  const [keyword, setKeyword] = useState('');
  const [expanded, setExpanded] = useState<Record<CatalogCategoryId, boolean>>(INITIAL_EXPANDED);

  const toggleCategory = (id: CatalogCategoryId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const visibleCategories = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return MOBILE_CATALOG_CATEGORIES.map((cat) => ({
      ...cat,
      items: cat.items.filter((item) => {
        if (waveFilter !== 'ALL' && item.wave !== waveFilter) {
          return false;
        }
        if (!q) {
          return true;
        }
        return (
          item.label.toLowerCase().includes(q) ||
          (item.templateId || '').toLowerCase().includes(q) ||
          cat.label.toLowerCase().includes(q)
        );
      })
    })).filter((cat) => cat.items.length > 0);
  }, [waveFilter, keyword]);

  if (collapsed) {
    return (
      <aside
        data-testid="mobile-catalog-rail"
        className="flex h-full w-12 shrink-0 flex-col items-center border-r border-[var(--m-border-default)] bg-[var(--m-surface-card)] py-3"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="mobile-catalog-expand"
          aria-label="展开母版目录"
          onClick={() => setCollapsed(false)}
          className="h-9 w-9 p-0 text-[var(--m-text-secondary)]"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </Button>
        <div className="scrollbar-none mt-3 flex flex-col gap-1 overflow-y-auto">
          {MOBILE_CATALOG_CATEGORIES.map((cat) => {
            const catActive = cat.items.some((i) => i.id === activePageId);
            return (
              <Button
                key={cat.id}
                type="button"
                variant={catActive ? 'secondary' : 'ghost'}
                size="sm"
                title={cat.label}
                aria-label={cat.label}
                onClick={() => {
                  setCollapsed(false);
                  setExpanded((prev) => ({ ...prev, [cat.id]: true }));
                }}
                className={cn(
                  'h-8 w-8 p-0',
                  catActive ? 'border-transparent text-[var(--brand-primary)]' : 'text-[var(--m-text-secondary)]'
                )}
              >
                {CATEGORY_ICONS[cat.id]}
              </Button>
            );
          })}
        </div>
      </aside>
    );
  }

  return (
    <aside
      data-testid="mobile-catalog-rail"
      className="flex h-full w-60 shrink-0 flex-col border-r border-[var(--m-border-default)] bg-[var(--m-surface-card)]"
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--m-divider)] px-3">
        <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--m-text-primary)]">
          <Layers className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          <span>母版目录 46</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="mobile-catalog-collapse"
          aria-label="收起母版目录"
          onClick={() => setCollapsed(true)}
          className="h-7 w-7 p-0 text-[var(--m-text-secondary)]"
        >
          <PanelLeftClose className="h-4 w-4" />
        </Button>
      </div>

      <div className="shrink-0 space-y-2 border-b border-[var(--m-divider)] px-2.5 py-2">
        <Input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="筛选母版编号或名称"
          data-testid="catalog-filter-input"
          className="h-8 bg-[var(--m-surface-inset)] px-2.5 text-[12px]"
        />
        <div className="grid grid-cols-4 gap-1">
          {WAVES.map((w) => {
            const selected = waveFilter === w.id;
            return (
              <Button
                key={w.id}
                type="button"
                variant={selected ? 'secondary' : 'ghost'}
                size="sm"
                data-testid={`catalog-wave-${w.id.toLowerCase()}`}
                onClick={() => setWaveFilter(w.id)}
                className={cn(
                  'h-6 px-1 text-[11px]',
                  selected
                    ? 'font-semibold text-[var(--brand-primary)]'
                    : 'font-normal text-[var(--m-text-secondary)]'
                )}
              >
                {w.label}
              </Button>
            );
          })}
        </div>
      </div>

      <nav className="scrollbar-none flex-1 overflow-y-auto px-2 py-2" aria-label="母版目录">
        <div className="space-y-1">
          {visibleCategories.map((cat) => {
            const isOpen = expanded[cat.id];
            const catHasActive = cat.items.some((item) => item.id === activePageId);
            return (
              <div key={cat.id} className="space-y-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  data-testid={`catalog-cat-${cat.id}`}
                  aria-expanded={isOpen}
                  onClick={() => toggleCategory(cat.id)}
                  className={cn(
                    'h-8 w-full justify-between px-2 text-[12px] font-semibold',
                    catHasActive ? 'text-[var(--brand-primary)]' : 'text-[var(--m-text-primary)]'
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    {CATEGORY_ICONS[cat.id]}
                    <span>{cat.label}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                  )}
                </Button>

                {isOpen ? (
                  <div className="ml-3 space-y-0.5 border-l border-[var(--m-divider)] pl-2">
                    {cat.items.map((item) => {
                      const active = item.id === activePageId;
                      return (
                        <Button
                          key={item.id}
                          type="button"
                          variant={active ? 'secondary' : 'ghost'}
                          size="sm"
                          data-testid={`catalog-page-${item.id}`}
                          aria-current={active ? 'page' : undefined}
                          onClick={() => onSelectPage(item.id)}
                          className={cn(
                            'h-8 w-full justify-between px-2 text-left text-[12px]',
                            active
                              ? 'border-transparent font-semibold text-[var(--brand-primary)]'
                              : 'font-normal text-[var(--m-text-secondary)]'
                          )}
                        >
                          <span className="truncate">{item.label}</span>
                          {item.templateId ? (
                            <span className="shrink-0 font-mono text-[10px] text-[var(--m-text-tertiary)] tabular-nums">
                              {item.templateId}
                            </span>
                          ) : item.track === 'external' ? (
                            <span className="shrink-0 rounded bg-[var(--m-surface-inset)] px-1 py-0.5 text-[10px] text-[var(--m-text-tertiary)]">
                              客户
                            </span>
                          ) : null}
                        </Button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </nav>
    </aside>
  );
}
