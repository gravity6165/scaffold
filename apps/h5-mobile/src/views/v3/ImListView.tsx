import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BellOff, Pin, Plus, Search, ShieldCheck, Users, X } from 'lucide-react';
import { useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface ImListViewProps {
  onBack: () => void;
  onOpenChat?: () => void;
}

type FilterKey = 'all' | 'unread' | 'group' | 'starred' | 'muted';

interface ConversationItem {
  id: string;
  title: string;
  avatarText: string;
  avatarKind: 'group' | 'person' | 'system' | 'support';
  preview: string;
  draftPrefix?: boolean;
  timeText: string;
  unread: number;
  pinned?: boolean;
  starred?: boolean;
  muted?: boolean;
}

const INITIAL_CONVERSATIONS: ConversationItem[] = [
  {
    id: 'c1',
    title: '华东区域服务组',
    avatarText: '华',
    avatarKind: 'group',
    preview: '周宇航 文件 季度资料库更新清单.pdf',
    timeText: '14时22分',
    unread: 3,
    pinned: true,
    starred: true
  },
  {
    id: 'c2',
    title: '林嘉禾',
    avatarText: '林',
    avatarKind: 'person',
    preview: '关于项目立项申请的预算说明我整理好了',
    draftPrefix: true,
    timeText: '13时05分',
    unread: 0,
    starred: true
  },
  {
    id: 'c3',
    title: '项目立项评审群',
    avatarText: '评',
    avatarKind: 'group',
    preview: '陈明 提醒你确认第二阶段里程碑时间',
    timeText: '11时48分',
    unread: 2
  },
  {
    id: 'c4',
    title: '综合行政通知群',
    avatarText: '行',
    avatarKind: 'system',
    preview: '本周五 17时进行例行网络维护',
    timeText: '昨天',
    unread: 0,
    muted: true
  },
  {
    id: 'c5',
    title: '赵敏',
    avatarText: '赵',
    avatarKind: 'person',
    preview: '好的 预算调整单我下午复核',
    timeText: '昨天',
    unread: 0
  },
  {
    id: 'c6',
    title: 'IT 协同支持',
    avatarText: 'IT',
    avatarKind: 'support',
    preview: '您的权限变更申请已处理完成',
    timeText: '12-22',
    unread: 1
  }
];

export function ImListView({ onOpenChat }: ImListViewProps) {
  const { showToast } = useMobileToast();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<ConversationItem[]>(INITIAL_CONVERSATIONS);

  const unreadTotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unread, 0),
    [items]
  );

  const filterChips: Array<{ value: FilterKey; label: string }> = [
    { value: 'all', label: '全部' },
    { value: 'unread', label: unreadTotal > 0 ? `未读 ${unreadTotal}` : '未读' },
    { value: 'group', label: '群聊' },
    { value: 'starred', label: '星标' },
    { value: 'muted', label: '免打扰' }
  ];

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'unread' && item.unread <= 0) {
        return false;
      }
      if (filter === 'group' && item.avatarKind !== 'group') {
        return false;
      }
      if (filter === 'starred' && !item.starred) {
        return false;
      }
      if (filter === 'muted' && !item.muted) {
        return false;
      }
      if (!keyword) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(keyword) ||
        item.preview.toLowerCase().includes(keyword)
      );
    });
  }, [items, filter, query]);

  const handleOpen = (item: ConversationItem) => {
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, unread: 0 } : row))
    );
    showToast(`打开会话 ${item.title}`, 'info');
    onOpenChat?.();
  };

  const renderAvatar = (item: ConversationItem) => {
    if (item.avatarKind === 'group') {
      return (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
          <Users className="h-5 w-5" />
        </span>
      );
    }
    if (item.avatarKind === 'support') {
      return (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--h5-success-soft)] text-[var(--h5-success)]">
          <ShieldCheck className="h-5 w-5" />
        </span>
      );
    }
    if (item.avatarKind === 'system') {
      return (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--m-surface-inset)] text-sm font-semibold text-[var(--m-text-secondary)]">
          {item.avatarText}
        </span>
      );
    }
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--m-surface-inset)] text-base font-semibold text-[var(--m-text-primary)]">
        {item.avatarText}
      </span>
    );
  };

  return (
    <div
      data-testid="v3-im-list-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <header className="shrink-0 border-b border-[var(--m-border-default)] bg-[var(--m-chrome-bg)] px-3">
        <div className="flex h-[44px] items-center justify-between">
          <h1 className="text-[16px] font-semibold text-[var(--m-text-primary)]">消息</h1>
          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="搜索会话"
              data-mobile-interactive="true"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                if (searchOpen) {
                  setQuery('');
                }
              }}
              className="h-9 w-9 rounded-full text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
            >
              <Search className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="发起新会话"
              data-mobile-interactive="true"
              onClick={() => showToast('已打开新建会话入口', 'info')}
              className="h-9 w-9 rounded-full text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {searchOpen ? (
        <div className="shrink-0 border-b border-[var(--m-divider)] bg-[var(--m-surface-card)] px-3 py-2">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--m-text-tertiary)]" />
            <Input
              type="text"
              value={query}
              data-testid="im-search-input"
              data-mobile-interactive="true"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索联系人 群聊或消息"
              className="h-9 w-full rounded-full border border-[var(--m-border-default)] bg-[var(--m-surface-inset)] pl-9 pr-9 text-sm text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)] focus-visible:ring-0 focus:border-[var(--brand-primary)]"
            />
            {query ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="清空搜索"
                data-mobile-interactive="true"
                onClick={() => setQuery('')}
                className="absolute right-1 h-7 w-7 rounded-full p-0 text-[var(--m-text-tertiary)] hover:bg-[var(--m-border-default)]"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="scrollbar-none flex h-10 shrink-0 items-center gap-2 overflow-x-auto border-b border-[var(--m-divider)] bg-[var(--m-surface-card)] px-3">
        {filterChips.map((chip) => {
          const active = filter === chip.value;
          return (
            <Button
              key={chip.value}
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => setFilter(chip.value)}
              className={cn(
                'h-7 shrink-0 rounded-full border px-3 text-[12px] tabular-nums',
                active
                  ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                  : 'border-[var(--m-border-default)] bg-[var(--m-surface-inset)] font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]'
              )}
            >
              {chip.label}
            </Button>
          );
        })}
      </div>

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <div className="text-base font-medium text-[var(--m-text-primary)]">暂无匹配会话</div>
            <div className="mt-1 text-sm text-[var(--m-text-secondary)]">可切换筛选标签或修改搜索词</div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--m-divider)] border-b border-[var(--m-border-default)] bg-[var(--m-surface-card)]">
            {filtered.map((item) => (
              <Button
                key={item.id}
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                data-testid={`im-row-${item.id}`}
                onClick={() => handleOpen(item)}
                className={cn(
                  'flex h-auto min-h-[68px] w-full items-center gap-3 whitespace-normal rounded-none px-3 py-3 text-left transition-colors',
                  item.pinned
                    ? 'bg-[var(--m-surface-inset)]/70 hover:bg-[var(--m-surface-inset)]'
                    : 'bg-[var(--m-surface-card)] hover:bg-[var(--m-surface-inset)]/50'
                )}
              >
                {renderAvatar(item)}

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[15px] font-semibold text-[var(--m-text-primary)]">
                        {item.title}
                      </span>
                      {item.pinned ? (
                        <Pin className="h-3.5 w-3.5 shrink-0 text-[var(--m-text-tertiary)]" />
                      ) : null}
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
                      {item.timeText}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 truncate text-[13px] text-[var(--m-text-secondary)]">
                      {item.draftPrefix ? (
                        <span className="mr-1.5 font-medium text-[var(--h5-danger)]">草稿</span>
                      ) : null}
                      <span>{item.preview}</span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.muted ? (
                        <>
                          <BellOff className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                          <span className="h-2 w-2 rounded-full bg-[var(--m-text-disabled)]" />
                        </>
                      ) : item.unread > 0 ? (
                        <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--h5-danger)] px-1 text-[11px] font-semibold tabular-nums text-white">
                          {item.unread}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
