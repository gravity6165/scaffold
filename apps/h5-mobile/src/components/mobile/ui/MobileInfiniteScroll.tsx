import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type MobileInfiniteScrollState = 'idle' | 'loading' | 'error' | 'complete';

export interface MobileInfiniteScrollProps {
  hasMore: boolean;
  loading?: boolean;
  error?: boolean;
  onLoadMore: () => Promise<void> | void;
  threshold?: number;
  className?: string;
}

export function MobileInfiniteScroll({
  hasMore,
  loading = false,
  error = false,
  onLoadMore,
  threshold = 250,
  className = ''
}: MobileInfiniteScrollProps) {
  const [internalLoading, setInternalLoading] = useState(false);
  const [internalError, setInternalError] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isError = Boolean(error || internalError);
  const isLoading = Boolean(loading || internalLoading);

  const state: MobileInfiniteScrollState = isError
    ? 'error'
    : !hasMore
      ? 'complete'
      : isLoading
        ? 'loading'
        : 'idle';

  const triggerLoadMore = useCallback(async () => {
    if (busyRef.current || !hasMore) {
      return;
    }
    busyRef.current = true;
    setInternalError(false);
    setInternalLoading(true);
    try {
      await Promise.resolve(onLoadMoreRef.current());
    } catch {
      if (mountedRef.current) {
        setInternalError(true);
      }
    } finally {
      busyRef.current = false;
      if (mountedRef.current) {
        setInternalLoading(false);
      }
    }
  }, [hasMore]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || state !== 'idle' || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void triggerLoadMore();
        }
      },
      {
        rootMargin: `0px 0px ${threshold}px 0px`
      }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [state, threshold, triggerLoadMore]);

  return (
    <div
      ref={sentinelRef}
      data-infinite-state={state}
      className={cn(
        'flex min-h-[44px] items-center justify-center px-4 py-3 text-sm text-m-tertiary',
        className
      )}
    >
      {state === 'loading' ? (
        <span className="inline-flex items-center gap-1.5 text-m-secondary">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>正在加载</span>
        </span>
      ) : state === 'error' ? (
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={() => {
            void triggerLoadMore();
          }}
          className="min-h-[36px] rounded-full px-3 font-medium transition-opacity active:opacity-75"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>加载失败 点击重试</span>
        </Button>
      ) : state === 'complete' ? (
        <span>没有更多内容了</span>
      ) : (
        <span>上拉加载更多</span>
      )}
    </div>
  );
}
