'use client';

import React from 'react';
import Link from 'next/link';
import { XCircle } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui/primitives';

const failureIssues = [
  '明细行单价超出年度框架协议上限',
  '尚未上传供应商资质扫描件'
];

export default function ResultFailPage() {
  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="失败结果" />

      <Card>
        <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <XCircle className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-[22px] font-semibold leading-snug text-[var(--text-primary)]">
            单据提交失败
          </h2>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[var(--text-secondary)]">
            提交前校验未通过，请按以下提示核对并修正后重新提交
          </p>
          <div className="mt-6 w-full max-w-xl rounded-[var(--control-radius)] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4 text-left">
            <div className="text-[12px] font-medium text-[var(--text-secondary)]">待处理问题</div>
            <ul className="mt-2.5 flex flex-col gap-2">
              {failureIssues.map((issue) => (
                <li
                  key={issue}
                  className="flex items-center gap-2 text-[14px] text-[var(--text-primary)]"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                  <span>{issue}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/templates/form-basic"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              返回修改
            </Link>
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
