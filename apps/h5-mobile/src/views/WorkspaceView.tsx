import React from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FilePenLine,
  FileText,
  FolderClosed,
  FolderOpen,
  Headset,
  History,
  Kanban,
  LayoutGrid,
  Megaphone,
  MessageSquareText,
  Package,
  ReceiptText,
  Search,
  Users,
  Video
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useH5Store } from '../store/h5Store';
import { useMobileToast } from '../components/mobile';

interface WorkspaceViewProps {
  onNavigateTab: (tab: 'inbox' | 'insights' | 'profile') => void;
  onOpenVerify: () => void;
  onOpenCapture: () => void;
  onOpenEntity: () => void;
  onOpenCheckin: () => void;
  onOpenClient: () => void;
  onOpenWorkflowForm: () => void;
  onOpenBizOrder: () => void;
  onOpenWizardForm: () => void;
  onOpenLedgerList: () => void;
  onOpenSearch?: () => void;
  onOpenNotifications?: () => void;
}

interface LauncherTile {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  featured?: boolean;
  muted?: boolean;
  badge?: number;
  testId?: string;
  onClick: () => void;
}

export function WorkspaceView({
  onNavigateTab,
  onOpenVerify,
  onOpenCapture,
  onOpenEntity,
  onOpenCheckin,
  onOpenClient,
  onOpenWorkflowForm,
  onOpenBizOrder,
  onOpenWizardForm,
  onOpenLedgerList,
  onOpenSearch,
  onOpenNotifications
}: WorkspaceViewProps) {
  const { state, activeUser, recordRecentTile } = useH5Store();
  const { showToast } = useMobileToast();

  const pendingApprovals = state.approvals.filter((a) => a.status === '待审批').length;
  const todoBadgeCount = pendingApprovals > 0 ? pendingApprovals : 5;
  const avatarText = activeUser?.name?.slice(0, 1) || '陈';

  const runTile = (key: string, action: () => void) => {
    recordRecentTile(key);
    action();
  };

  const favoriteTiles: LauncherTile[] = [
    {
      key: 'workflow-form',
      label: '发起审批',
      icon: FilePenLine,
      featured: true,
      testId: 'h5-quick-workflow-form',
      onClick: () => runTile('workflow-form', onOpenWorkflowForm)
    },
    {
      key: 'wizard-form',
      label: '项目立项',
      icon: FolderOpen,
      testId: 'h5-quick-wizard-form',
      onClick: () => runTile('wizard-form', onOpenWizardForm)
    },
    {
      key: 'quarterly-library',
      label: '季度资料库',
      icon: BookOpen,
      onClick: () => runTile('frozen-table', onOpenLedgerList)
    },
    {
      key: 'team-schedule',
      label: '团队日程',
      icon: CalendarDays,
      onClick: () => runTile('checkin', onOpenCheckin)
    }
  ];

  const collabTiles: LauncherTile[] = [
    {
      key: 'inbox',
      label: '待办中心',
      icon: CheckCircle2,
      badge: todoBadgeCount,
      testId: 'h5-quick-inbox',
      onClick: () => runTile('inbox', () => onNavigateTab('inbox'))
    },
    {
      key: 'approval-docs',
      label: '审批单据',
      icon: FileCheck2,
      onClick: () => runTile('workflow-form', onOpenWorkflowForm)
    },
    {
      key: 'ticket-collab',
      label: '工单协作',
      icon: Headset,
      onClick: () => runTile('outbound-form', onOpenBizOrder)
    },
    {
      key: 'meeting-book',
      label: '会议预约',
      icon: Video,
      onClick: () => runTile('checkin', onOpenCheckin)
    },
    {
      key: 'task-board',
      label: '任务看板',
      icon: Kanban,
      onClick: () => runTile('inbox', () => onNavigateTab('inbox'))
    },
    {
      key: 'notices',
      label: '公告通知',
      icon: Megaphone,
      onClick: () => runTile('inbox', () => (onOpenNotifications ? onOpenNotifications() : onNavigateTab('inbox')))
    },
    {
      key: 'feedback',
      label: '意见反馈',
      icon: MessageSquareText,
      testId: 'h5-quick-capture',
      onClick: () => runTile('capture', onOpenCapture)
    },
    {
      key: 'approval-history',
      label: '签批记录',
      icon: History,
      testId: 'h5-quick-frozen-table',
      onClick: () => runTile('frozen-table', onOpenLedgerList)
    }
  ];

  const opsTiles: LauncherTile[] = [
    {
      key: 'budget-adjust',
      label: '预算调整单',
      icon: ReceiptText,
      testId: 'h5-quick-outbound-form',
      onClick: () => runTile('outbound-form', onOpenBizOrder)
    },
    {
      key: 'contract-ledger',
      label: '合同台账',
      icon: FileText,
      onClick: () => runTile('frozen-table', onOpenLedgerList)
    },
    {
      key: 'asset-register',
      label: '资产登记',
      icon: Package,
      testId: 'h5-quick-single-scan',
      onClick: () => runTile('single-scan', onOpenVerify)
    },
    {
      key: 'directory',
      label: '人员目录',
      icon: Users,
      testId: 'h5-quick-entity',
      onClick: () => runTile('entity', onOpenEntity)
    },
    {
      key: 'shift-calendar',
      label: '排班日历',
      icon: CalendarRange,
      testId: 'h5-quick-checkin',
      onClick: () => runTile('checkin', onOpenCheckin)
    },
    {
      key: 'insights',
      label: '数据报表',
      icon: BarChart3,
      testId: 'h5-quick-insights',
      onClick: () => runTile('insights', () => onNavigateTab('insights'))
    },
    {
      key: 'doc-center',
      label: '文档中心',
      icon: FolderClosed,
      testId: 'h5-quick-digital-pass',
      onClick: () => runTile('digital-pass', onOpenClient)
    },
    {
      key: 'all-apps',
      label: '全部应用',
      icon: LayoutGrid,
      muted: true,
      onClick: () => showToast('已显示全部可用应用', 'default')
    }
  ];

  const renderTile = (tile: LauncherTile) => {
    const Icon = tile.icon;
    return (
      <Button
        key={tile.key}
        type="button"
        variant="ghost"
        data-testid={tile.testId}
        data-mobile-interactive="true"
        onClick={tile.onClick}
        className="flex h-auto flex-col items-center justify-start gap-1.5 rounded-lg px-0.5 py-1 hover:bg-[var(--m-inset)] active:opacity-75"
      >
        <div
          className={cn(
            'relative flex h-9 w-9 items-center justify-center rounded-lg border',
            tile.featured
              ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
              : tile.muted
                ? 'border-[var(--m-border)] bg-[var(--m-inset)] text-[var(--m-text-secondary)]'
                : 'border-[var(--m-border)] bg-[var(--m-inset)] text-[var(--m-text-primary)]'
          )}
        >
          <Icon className="h-5 w-5" />
          {tile.badge && tile.badge > 0 ? (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--h5-danger)] px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
              {tile.badge}
            </span>
          ) : null}
        </div>
        <span className="text-center text-xs font-medium leading-[18px] text-[var(--m-text-primary)]">
          {tile.label}
        </span>
      </Button>
    );
  };

  return (
    <div
      data-screen-archetype="launcher"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3">
        <Button
          type="button"
          variant="ghost"
          onClick={() => showToast('当前空间 华东区域服务组', 'default')}
          className="inline-flex h-8 items-center gap-1 px-1 text-base font-semibold text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
        >
          <span>华东区域服务组</span>
          <ChevronDown className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
        </Button>
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            aria-label="全局搜索"
            data-testid="workspace-global-search-trigger"
            onClick={() => onOpenSearch?.()}
            className="flex h-8 w-8 items-center justify-center rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)] hover:text-[var(--m-text-primary)]"
          >
            <Search className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-label="个人中心"
            onClick={() => onNavigateTab('profile')}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--brand-primary-soft)] p-0 text-xs font-semibold text-[var(--brand-primary)] hover:opacity-90"
          >
            {avatarText}
          </Button>
        </div>
      </header>

      <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <section
          data-testid="workbench-tile-group"
          className="flex flex-col gap-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold leading-[22px] text-[var(--m-text-primary)]">
              常用应用
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={() => showToast('已进入常用应用编辑模式', 'default')}
              className="h-auto p-0 text-xs font-medium text-[var(--brand-primary)] hover:bg-transparent hover:opacity-80"
            >
              编辑
            </Button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {favoriteTiles.map(renderTile)}
          </div>
        </section>

        <section
          data-testid="workbench-tile-group"
          className="flex flex-col gap-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
        >
          <h2 className="text-sm font-semibold leading-[22px] text-[var(--m-text-primary)]">
            协同与审批
          </h2>
          <div className="grid grid-cols-4 gap-x-2 gap-y-3">
            {collabTiles.map(renderTile)}
          </div>
        </section>

        <section
          data-testid="workbench-tile-group"
          className="flex flex-col gap-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
        >
          <h2 className="text-sm font-semibold leading-[22px] text-[var(--m-text-primary)]">
            运营与资源
          </h2>
          <div className="grid grid-cols-4 gap-x-2 gap-y-3">
            {opsTiles.map(renderTile)}
          </div>
        </section>

        <div className="py-1 text-center">
          <Button
            type="button"
            variant="ghost"
            onClick={() => showToast('已打开分组排序设置', 'default')}
            className="h-auto p-0 text-xs font-medium text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
          >
            管理分组排序
          </Button>
        </div>
      </main>
    </div>
  );
}
