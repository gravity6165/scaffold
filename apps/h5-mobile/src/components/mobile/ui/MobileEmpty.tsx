import React from 'react';
import { FileSearch, Inbox, ServerCrash, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

export type MobileEmptyStatus = 'default' | 'empty' | 'disconnected' | 'busy';

export interface MobileEmptyProps {
  status?: MobileEmptyStatus;
  fullPage?: boolean;
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

const DEFAULT_META: Record<
  MobileEmptyStatus,
  { icon: React.ReactNode; title: string; description: string }
> = {
  empty: {
    icon: <Inbox className="h-5 w-5" />,
    title: '暂无数据',
    description: '当前没有可展示的记录'
  },
  disconnected: {
    icon: <WifiOff className="h-5 w-5" />,
    title: '网络已断开',
    description: '请检查网络后重试'
  },
  busy: {
    icon: <ServerCrash className="h-5 w-5" />,
    title: '服务繁忙',
    description: '系统正在处理请求 请稍后再试'
  },
  default: {
    icon: <FileSearch className="h-5 w-5" />,
    title: '未找到相关内容',
    description: '请调整筛选条件后重试'
  }
};

export function MobileEmpty({
  status = 'empty',
  fullPage = false,
  icon,
  title,
  description,
  action,
  className = ''
}: MobileEmptyProps) {
  const meta = DEFAULT_META[status] || DEFAULT_META.empty;
  const resolvedTitle = title ?? meta.title;
  const resolvedDescription = description ?? (title ? undefined : meta.description);

  return (
    <div
      data-empty-status={status}
      className={cn(
        'flex flex-col items-center justify-center px-6 py-10 text-center',
        fullPage
          ? 'min-h-[60vh] border-0 bg-transparent'
          : 'rounded-m-card border border-m-border bg-m-surface',
        className
      )}
    >
      <div className={cn(
        'flex items-center justify-center',
        fullPage ? 'mb-4 h-16 w-16 bg-transparent' : 'mb-3 h-10 w-10 rounded-full bg-m-inset text-m-tertiary'
      )}>
        {icon || meta.icon}
      </div>
      <div className="text-md font-semibold text-m-primary">
        {resolvedTitle}
      </div>
      {resolvedDescription ? (
        <div className="mt-1 text-13 leading-relaxed text-m-secondary">
          {resolvedDescription}
        </div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
