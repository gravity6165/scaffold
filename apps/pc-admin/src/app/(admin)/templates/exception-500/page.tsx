'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RefreshCw, ServerCrash } from 'lucide-react';
import { Button, Card, PageHeader } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

export default function Exception500Page() {
  const toast = useToast();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = () => {
    setRetrying(true);
    window.setTimeout(() => {
      setRetrying(false);
      toast.info('已重新发起请求，请稍后确认服务状态');
    }, 600);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="500 服务器异常" />

      <Card>
        <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ServerCrash className="h-8 w-8" />
          </div>
          <div className="mt-6 text-[56px] font-semibold leading-none tracking-tight tabular-nums text-[var(--text-primary)]">
            500
          </div>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[var(--text-secondary)]">
            抱歉，服务暂时响应异常，请稍后重试
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button variant="primary" loading={retrying} onClick={handleRetry}>
              {!retrying && <RefreshCw className="h-3.5 w-3.5" />}
              重新加载
            </Button>
            <Link
              href="/"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-normal text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              返回首页
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
