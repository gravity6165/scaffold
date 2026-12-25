import React, { useEffect } from 'react';
import { Bell, CheckCircle2, AlertTriangle, X, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useH5Store, type PushNotificationItem } from '../../../store/h5Store';

export interface MobilePushBannerProps {
  onOpenApproval?: (id: string) => void;
}

function toneClasses(tone: PushNotificationItem['tone']): string {
  if (tone === 'success') {
    return 'bg-h5-success-soft text-h5-success border-h5-success';
  }
  if (tone === 'warning') {
    return 'bg-h5-warning-soft text-h5-warning border-h5-warning';
  }
  if (tone === 'danger') {
    return 'bg-h5-danger-soft text-h5-danger border-h5-danger';
  }
  return 'bg-brand-soft text-brand border-brand-border';
}

function renderToneIcon(tone: PushNotificationItem['tone']) {
  if (tone === 'success') {
    return <CheckCircle2 className="h-4 w-4 shrink-0" />;
  }
  if (tone === 'warning') {
    return <AlertTriangle className="h-4 w-4 shrink-0" />;
  }
  if (tone === 'danger') {
    return <XCircle className="h-4 w-4 shrink-0" />;
  }
  return <Bell className="h-4 w-4 shrink-0" />;
}

export function MobilePushBanner({ onOpenApproval }: MobilePushBannerProps) {
  const { activePushBanner, dismissPushBanner, reducedMotion } = useH5Store();

  useEffect(() => {
    if (!activePushBanner) {
      return;
    }
    const timer = window.setTimeout(() => {
      dismissPushBanner();
    }, 3500);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activePushBanner, dismissPushBanner]);

  if (!activePushBanner) {
    return null;
  }

  const handleBannerClick = () => {
    const targetId = activePushBanner.targetApprovalId;
    dismissPushBanner();
    if (targetId && onOpenApproval) {
      onOpenApproval(targetId);
    }
  };

  return (
    <div
      data-testid="h5-push-banner"
      className={cn(
        'safe-pt pointer-events-none absolute inset-x-3 top-2 z-40',
        reducedMotion ? '' : 'transition-all duration-200 ease-out'
      )}
    >
      <div
        role="alert"
        className="pointer-events-auto flex items-start gap-2.5 rounded-2xl border border-m-border-strong bg-m-elevated p-3 shadow-lg backdrop-blur-md"
      >
        <Button
          type="button"
          variant="ghost"
          onClick={handleBannerClick}
          className="flex h-auto min-w-0 flex-1 items-start justify-start gap-2.5 whitespace-normal border-0 bg-transparent p-0 text-left font-normal hover:bg-transparent active:scale-[0.99]"
        >
          <div
            className={cn(
              'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border',
              toneClasses(activePushBanner.tone)
            )}
          >
            {renderToneIcon(activePushBanner.tone)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-13 font-semibold text-m-primary">
                {activePushBanner.title}
              </span>
              <span className="shrink-0 text-11 tabular-nums text-m-tertiary">
                刚刚
              </span>
            </div>
            <div className="mt-0.5 line-clamp-2 text-sm leading-snug text-m-secondary">
              {activePushBanner.summary}
            </div>
            {activePushBanner.targetApprovalId ? (
              <div className="mt-1 text-11 font-medium text-brand">
                点击查看审批详情
              </div>
            ) : null}
          </div>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="关闭通知"
          onClick={() => dismissPushBanner()}
          className="h-7 w-7 shrink-0 rounded-full p-0 text-m-tertiary hover:bg-m-inset hover:text-m-primary"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
