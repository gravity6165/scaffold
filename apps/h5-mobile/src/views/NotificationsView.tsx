import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useH5Store } from '../store/h5Store';
import {
  MobileEmpty,
  MobileNavBar,
  MobileTag,
  type MobileTagTone
} from '../components/mobile';

interface NotificationsViewProps {
  onBack: () => void;
  onOpenDetail: (approvalId: string) => void;
  onOpenInbox: () => void;
  onOpenLedger: () => void;
}

type NotifyCategory = 'all' | 'system' | 'approval' | 'security' | 'announcement';
type NotifyActionKind = 'detail' | 'inbox' | 'ledger';

interface NotificationEntry {
  id: string;
  category: Exclude<NotifyCategory, 'all'>;
  categoryLabel: string;
  tone: MobileTagTone;
  title: string;
  body: string;
  time: string;
  read: boolean;
  actionable?: boolean;
  targetKind: NotifyActionKind;
  targetApprovalId?: string;
}

const CATEGORY_OPTIONS: Array<{ value: NotifyCategory; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'system', label: '系统事件' },
  { value: 'approval', label: '审批提醒' },
  { value: 'security', label: '安全预警' },
  { value: 'announcement', label: '公告' }
];

function buildInitialNotifications(): NotificationEntry[] {
  return [
    {
      id: 'ntf-001',
      category: 'approval',
      categoryLabel: '审批提醒',
      tone: 'brand',
      title: '预算调整单待您签批',
      body: '赵敏 提交了 2027 Q1 预算调整单 BD-2026-0421 请及时查看处理',
      time: '10 分钟前',
      read: false,
      actionable: true,
      targetKind: 'detail',
      targetApprovalId: 'apr-001'
    },
    {
      id: 'ntf-002',
      category: 'security',
      categoryLabel: '安全预警',
      tone: 'danger',
      title: '新设备登录提示',
      body: '您的账号于 13时37分 在新终端登录 如非本人操作请及时核查',
      time: '45 分钟前',
      read: false,
      targetKind: 'ledger'
    },
    {
      id: 'ntf-003',
      category: 'system',
      categoryLabel: '系统事件',
      tone: 'neutral',
      title: '季度资料库权限同步完成',
      body: '共更新 24 个协作目录的访问授权 详情可查阅日志',
      time: '今天 09时00分',
      read: true,
      targetKind: 'inbox'
    },
    {
      id: 'ntf-004',
      category: 'announcement',
      categoryLabel: '公告',
      tone: 'success',
      title: '2026 年末系统例行维护通知',
      body: '维护窗口为周五 22时00分至23时30分 届时部分异步导出将短暂排队',
      time: '昨天 18时15分',
      read: true,
      targetKind: 'inbox'
    }
  ];
}

export function NotificationsView({
  onBack,
  onOpenDetail,
  onOpenInbox,
  onOpenLedger
}: NotificationsViewProps) {
  const { state, resetEpoch } = useH5Store();
  const [category, setCategory] = useState<NotifyCategory>('all');
  const [items, setItems] = useState<NotificationEntry[]>(buildInitialNotifications);
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setCategory('all');
      setItems(buildInitialNotifications());
    }
  }, [resetEpoch]);

  const mergedItems = useMemo(() => {
    const storeMapped: NotificationEntry[] = state.notifications.map((ntf) => ({
      id: ntf.id,
      category: ntf.targetApprovalId ? 'approval' : 'system',
      categoryLabel: ntf.targetApprovalId ? '审批提醒' : '系统事件',
      tone:
        ntf.tone === 'danger'
          ? 'danger'
          : ntf.tone === 'warning'
            ? 'warning'
            : ntf.tone === 'success'
              ? 'success'
              : 'brand',
      title: ntf.title,
      body: ntf.summary,
      time: ntf.time,
      read: false,
      actionable: Boolean(ntf.targetApprovalId),
      targetKind: ntf.targetApprovalId ? 'detail' : 'inbox',
      targetApprovalId: ntf.targetApprovalId
    }));
    const existingIds = new Set(items.map((item) => item.id));
    const additions = storeMapped.filter((item) => !existingIds.has(item.id));
    return [...additions, ...items];
  }, [state.notifications, items]);

  const filteredItems = useMemo(() => {
    if (category === 'all') {
      return mergedItems;
    }
    return mergedItems.filter((item) => item.category === category);
  }, [mergedItems, category]);

  const handleMarkAllRead = () => {
    setItems((prev) => prev.map((item) => ({ ...item, read: true })));
  };

  const handleOpenItem = (entry: NotificationEntry) => {
    setItems((prev) =>
      prev.map((item) => (item.id === entry.id ? { ...item, read: true } : item))
    );
    if (entry.targetKind === 'detail' && entry.targetApprovalId) {
      onOpenDetail(entry.targetApprovalId);
      return;
    }
    if (entry.targetKind === 'ledger') {
      onOpenLedger();
      return;
    }
    onOpenInbox();
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
      data-testid="notifications-view"
    >
      <div className="shrink-0 border-b border-[var(--m-border-default)] bg-[var(--m-surface-card)]">
        <MobileNavBar
          title="通知中心"
          onBack={onBack}
          backLabel="返回"
          right={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="notifications-mark-all-read"
              onClick={handleMarkAllRead}
              className="h-8 px-2 text-[13px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
            >
              全部已读
            </Button>
          }
        />

        <div className="scrollbar-none flex h-[42px] items-center gap-2 overflow-x-auto border-t border-[var(--m-divider)] bg-[var(--m-surface-card)] px-3">
          {CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.value;
            return (
              <Button
                key={opt.value}
                type="button"
                variant="ghost"
                onClick={() => setCategory(opt.value)}
                className={cn(
                  'h-7 shrink-0 rounded-full border px-2.5 text-[12px] font-medium',
                  active
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--m-text-primary)] hover:bg-[var(--brand-primary-soft)]'
                    : 'border-[var(--m-border-default)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)] hover:text-[var(--m-text-primary)]'
                )}
              >
                {opt.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {filteredItems.length === 0 ? (
          <MobileEmpty
            icon={<Bell className="h-5 w-5" />}
            title="暂无此类消息"
            description="切换其他分类查看历史通知记录"
          />
        ) : (
          <div className="space-y-2.5">
            {filteredItems.map((entry) => (
              <article
                key={entry.id}
                data-testid={`notification-item-${entry.id}`}
                onClick={() => handleOpenItem(entry)}
                className="cursor-pointer overflow-hidden rounded-lg border border-[var(--m-border-default)] bg-[var(--m-surface-card)] transition-colors active:bg-[var(--m-surface-inset)]"
              >
                <div className="space-y-1.5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {!entry.read ? (
                        <span
                          aria-label="未读"
                          className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--h5-danger)]"
                        />
                      ) : null}
                      <MobileTag tone={entry.tone}>{entry.categoryLabel}</MobileTag>
                    </div>
                    <span className="shrink-0 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                      {entry.time}
                    </span>
                  </div>

                  <h3 className="text-[14px] font-semibold leading-5 text-[var(--m-text-primary)]">
                    {entry.title}
                  </h3>
                  <p className="text-[13px] leading-[18px] tabular-nums text-[var(--m-text-secondary)]">
                    {entry.body}
                  </p>
                </div>

                {entry.actionable ? (
                  <div className="flex h-9 items-center justify-between border-t border-[var(--m-divider)] px-3">
                    <span className="text-[12px] font-medium text-[var(--brand-primary)]">
                      立即处理
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--brand-primary)]" />
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
