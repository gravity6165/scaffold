import React from 'react';
import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-bg)] px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400">
        <FileQuestion className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-[18px] font-semibold text-slate-900">未找到对应页面</h1>
      <p className="mt-1.5 text-[13px] text-slate-500">当前访问路径不存在或已调整</p>
      <Link
        href="/"
        className="mt-5 inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
      >
        返回总览
      </Link>
    </div>
  );
}
