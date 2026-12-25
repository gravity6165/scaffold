import React from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CloudUpload,
  PlusCircle,
  Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useH5Store } from '../../store/h5Store';
import { useMobileToast } from '../../components/mobile/ui';

export interface OpsPortalViewProps {
  onBack?: () => void;
  onQuickAction?: (actionId: string) => void;
}

interface QuickActionItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  featured?: boolean;
}

interface ActivityFeedItem {
  id: string;
  status: string;
  statusTone: 'warning' | 'success' | 'brand';
  title: string;
  author: string;
  time: string;
}

const QUICK_ACTIONS: QuickActionItem[] = [
  { id: 'new-req', label: '新建申请', icon: PlusCircle, featured: true },
  { id: 'new-ticket', label: '发起工单', icon: ClipboardList },
  { id: 'upload', label: '上传资料', icon: CloudUpload },
  { id: 'report', label: '查看报表', icon: BarChart3 }
];

const ACTIVITY_FEED: ActivityFeedItem[] = [
  {
    id: 'feed-1',
    status: '待处理',
    statusTone: 'warning',
    title: '项目立项申请 华东协作平台二期',
    author: '林嘉禾 提交',
    time: '10 分钟前'
  },
  {
    id: 'feed-2',
    status: '已完成',
    statusTone: 'success',
    title: '预算调整单 BD-2026-0418 已签批通过',
    author: '周宇航',
    time: '32 分钟前'
  },
  {
    id: 'feed-3',
    status: '进行中',
    statusTone: 'brand',
    title: '季度资料库权限例行核查已启动',
    author: '综合行政组',
    time: '1 小时前'
  },
  {
    id: 'feed-4',
    status: '已完成',
    statusTone: 'success',
    title: '新增 3 份标准操作规范文档已归档',
    author: '运营协同中心',
    time: '2 小时前'
  }
];

export function OpsPortalView({ onQuickAction }: OpsPortalViewProps) {
  const { activeUser } = useH5Store();
  const { showToast } = useMobileToast();
  const avatarText = activeUser?.name?.slice(0, 1) || '陈';

  const handleAction = (id: string, label: string) => {
    showToast(`已打开 ${label}`, 'info');
    onQuickAction?.(id);
  };

  return (
    <div
      data-testid="v3-ops-portal-view"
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
            onClick={() => onQuickAction?.('search')}
            className="flex h-8 w-8 items-center justify-center rounded-lg p-0 text-[var(--m-text-secondary)] hover:bg-[var(--m-inset)] hover:text-[var(--m-text-primary)]"
          >
            <Search className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-label="个人中心"
            onClick={() => onQuickAction?.('profile')}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--m-border)] bg-[var(--brand-primary-soft)] p-0 text-xs font-semibold text-[var(--brand-primary)] hover:opacity-90"
          >
            {avatarText}
          </Button>
        </div>
      </header>

      <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <section className="flex flex-col gap-3.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <h1 className="text-base font-semibold leading-6 text-[var(--m-text-primary)]">
                早上好 陈明
              </h1>
              <p className="text-xs font-medium leading-[18px] tabular-nums text-[var(--m-text-secondary)]">
                2026-12-24 星期四
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[var(--m-border)] bg-[var(--m-surface)] px-2 py-0.5">
              <span className="h-2 w-2 rounded-full bg-[var(--h5-success)]" />
              <span className="text-xs leading-4 text-[var(--h5-success)]">运行正常</span>
            </span>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[var(--m-divider)] border-t border-[var(--m-divider)] pt-1">
            <div className="flex flex-col items-center gap-0.5 pt-2">
              <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
                12
              </span>
              <span className="text-xs leading-4 text-[var(--m-text-secondary)]">
                待处理任务
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5 pt-2">
              <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
                4
              </span>
              <span className="text-xs leading-4 text-[var(--m-text-secondary)]">
                今日日程
              </span>
            </div>
            <div className="flex flex-col items-center gap-0.5 pt-2">
              <span className="text-[20px] font-semibold leading-7 tabular-nums text-[var(--m-text-primary)]">
                98.4%
              </span>
              <span className="text-xs leading-4 text-[var(--m-text-secondary)]">
                本周达成率
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
          <div className="grid grid-cols-4 gap-2">
            {QUICK_ACTIONS.map((action) => {
              const Icon = action.icon;
              return (
                <Button
                  key={action.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  data-testid={`ops-quick-${action.id}`}
                  onClick={() => handleAction(action.id, action.label)}
                  className="flex h-auto flex-col items-center justify-center gap-1.5 rounded-lg px-0.5 py-1 hover:bg-[var(--m-inset)] active:opacity-75"
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-lg border',
                      action.featured
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'border-[var(--m-border)] bg-[var(--m-inset)] text-[var(--m-text-primary)]'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium leading-[18px] text-[var(--m-text-primary)]">
                    {action.label}
                  </span>
                </Button>
              );
            })}
          </div>
        </section>

        <section className="overflow-hidden rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--m-border)] px-3 py-2.5">
            <h2 className="text-sm font-semibold leading-[22px] text-[var(--m-text-primary)]">
              实时动态
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={() => handleAction('all-feed', '全部动态')}
              className="inline-flex h-auto items-center gap-0.5 p-0 text-xs font-medium text-[var(--m-text-secondary)] hover:bg-transparent hover:text-[var(--m-text-primary)]"
            >
              <span>查看全部</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="divide-y divide-[var(--m-divider)]">
            {ACTIVITY_FEED.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                onClick={() => handleAction(item.id, item.title)}
                className="flex h-auto w-full flex-col items-start gap-1.5 rounded-none p-3 text-left hover:bg-[var(--m-inset)]"
              >
                <div className="flex w-full items-center gap-2">
                  <span
                    className={cn(
                      'shrink-0 rounded border px-1.5 py-0.5 text-xs leading-4',
                      item.statusTone === 'warning' &&
                        'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
                      item.statusTone === 'success' &&
                        'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
                      item.statusTone === 'brand' &&
                        'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--m-text-primary)]'
                    )}
                  >
                    {item.status}
                  </span>
                  <h3 className="min-w-0 flex-1 truncate text-sm font-medium leading-[22px] tabular-nums text-[var(--m-text-primary)]">
                    {item.title}
                  </h3>
                </div>
                <p className="flex items-center gap-2 text-xs leading-[18px] tabular-nums text-[var(--m-text-secondary)]">
                  <span>{item.author}</span>
                  <span>{item.time}</span>
                </p>
              </Button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
