'use client';

import React from 'react';
import Link from 'next/link';
import { FileQuestion } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/primitives';

export default function Exception404Page() {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="404 页面不存在" />

      <Card>
        <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
            <FileQuestion className="h-8 w-8" />
          </div>
          <div className="mt-6 text-[56px] font-semibold leading-none tracking-tight tabular-nums text-[var(--text-primary)]">
            404
          </div>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[var(--text-secondary)]">
            抱歉，你访问的页面不存在或已迁移
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              返回首页
            </Link>
            <Link
              href="/templates/app-workbench"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-normal text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              前往工作台
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
