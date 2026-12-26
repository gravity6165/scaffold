import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, Check, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type MobilePullToRefreshState =
  | 'idle'
  | 'pulling'
  | 'canRelease'
  | 'refreshing'
  | 'complete';

export interface MobilePullToRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
  disabled?: boolean;
  showTriggerButton?: boolean;
  className?: string;
}

export const PTR_HEAD_HEIGHT = 44;
export const PTR_THRESHOLD = 56;
export const PTR_COMPLETE_DELAY = 500;
export const PTR_REFRESH_TIMEOUT = 3000;

const STATE_LABEL: Record<MobilePullToRefreshState, string> = {
  idle: '下拉刷新',
  pulling: '下拉即可刷新',
  canRelease: '释放立即刷新',
  refreshing: '正在刷新',
  complete: '刷新完成'
};

export function MobilePullToRefresh({
  onRefresh,
  children,
  disabled = false,
  showTriggerButton = true,
  className = ''
}: MobilePullToRefreshProps) {
  const [state, setState] = useState<MobilePullToRefreshState>('idle');
  const [distance, setDistance] = useState(0);
  const startYRef = useRef<number | null>(null);
  const stateRef = useRef<MobilePullToRefreshState>('idle');
  const mountedRef = useRef(true);
  const completeTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
      }
    };
  }, []);

  const resetToIdle = useCallback(() => {
    if (!mountedRef.current) {
      return;
    }
    setState('idle');
    setDistance(0);
  }, []);

  const runRefresh = useCallback(async () => {
    if (disabled || stateRef.current === 'refreshing') {
      return;
    }
    if (completeTimerRef.current !== null) {
      window.clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
    setState('refreshing');
    setDistance(PTR_HEAD_HEIGHT);

    let timeoutId: number | null = null;
    const timeoutPromise = new Promise<void>((resolve) => {
      timeoutId = window.setTimeout(() => resolve(), PTR_REFRESH_TIMEOUT);
    });

    try {
      await Promise.race([Promise.resolve(onRefresh()), timeoutPromise]);
    } catch {
      void 0;
    } finally {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
    }

    if (!mountedRef.current) {
      return;
    }
    setState('complete');
    setDistance(PTR_HEAD_HEIGHT);
    completeTimerRef.current = window.setTimeout(() => {
      completeTimerRef.current = null;
      resetToIdle();
    }, PTR_COMPLETE_DELAY);
  }, [disabled, onRefresh, resetToIdle]);

  const isAtTop = () => {
    const el = containerRef.current;
    if (!el) {
      return true;
    }
    const scrollParent = el.parentElement;
    if (scrollParent && scrollParent.scrollTop > 0) {
      return false;
    }
    return el.scrollTop <= 0;
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (disabled || stateRef.current === 'refreshing' || stateRef.current === 'complete') {
      return;
    }
    if (!isAtTop()) {
      startYRef.current = null;
      return;
    }
    startYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (disabled || startYRef.current === null) {
      return;
    }
    const currentY = event.touches[0]?.clientY ?? startYRef.current;
    const rawDelta = currentY - startYRef.current;
    if (rawDelta <= 0) {
      setDistance(0);
      setState('idle');
      return;
    }
    const damped = Math.min(rawDelta * 0.55, 96);
    setDistance(damped);
    setState(damped >= PTR_THRESHOLD ? 'canRelease' : 'pulling');
  };

  const handleTouchEnd = () => {
    if (disabled || startYRef.current === null) {
      return;
    }
    startYRef.current = null;
    if (stateRef.current === 'canRelease') {
      void runRefresh();
    } else if (stateRef.current === 'pulling') {
      resetToIdle();
    }
  };

  const handleTriggerClick = () => {
    void runRefresh();
  };

  const showHeader = state !== 'idle' || distance > 0;

  return (
    <div
      ref={containerRef}
      data-ptr-state={state}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={cn('relative', className)}
    >
      <div
        className="flex items-center justify-center overflow-hidden text-m-secondary transition-[height] duration-200 ease-out"
        style={{
          height: showHeader ? Math.max(distance, PTR_HEAD_HEIGHT) : 0
        }}
        aria-live="polite"
      >
        <div className="flex items-center gap-1.5 text-sm font-medium">
          {state === 'refreshing' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : state === 'complete' ? (
            <Check className="h-3.5 w-3.5 text-h5-success" />
          ) : (
            <ArrowDown
              className="h-3.5 w-3.5 transition-transform duration-150"
              style={{
                transform: state === 'canRelease' ? 'rotate(180deg)' : 'rotate(0deg)'
              }}
            />
          )}
          <span>{STATE_LABEL[state]}</span>
        </div>
      </div>

      {showTriggerButton && !disabled && state === 'idle' ? (
        <div className="flex justify-center pb-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            data-ptr-trigger="true"
            onClick={handleTriggerClick}
            className="h-7 min-h-[28px] gap-1 rounded-full border-m-border bg-m-surface px-3 text-sm font-medium text-m-secondary transition-opacity active:opacity-75"
          >
            <RefreshCw className="h-3 w-3" />
            <span>{STATE_LABEL.idle}</span>
          </Button>
        </div>
      ) : null}

      <div>{children}</div>
    </div>
  );
}
