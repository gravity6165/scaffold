'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/primitives';

const summaryItems = [
  { label: '单据编号', value: 'PO-2026-122401', numeric: true },
  { label: '提交人', value: '陈明远', numeric: false },
  { label: '当前节点', value: '部门负责人审批', numeric: false }
];

export default function ResultSuccessPage() {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="成功结果" />

      <Card>
        <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-[22px] font-semibold leading-snug text-[var(--text-primary)]">
            单据提交成功
          </h2>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[var(--text-secondary)]">
            采购申请单已进入审批队列，后续节点进度可在详情页查看
          </p>
          <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-4 rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4 text-left sm:grid-cols-3">
            {summaryItems.map((item) => (
              <div key={item.label}>
                <div className="text-[12px] text-[var(--text-secondary)]">{item.label}</div>
                <div
                  className={
                    item.numeric
                      ? 'mt-1 text-[14px] font-medium tabular-nums text-[var(--text-primary)]'
                      : 'mt-1 text-[14px] font-medium text-[var(--text-primary)]'
                  }
                >
                  {item.value}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              返回首页
            </Link>
            <Link
              href="/templates/detail-tabs"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-normal text-[var(--text-primary)] transition-colors hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
            >
              查看单据详情
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}
