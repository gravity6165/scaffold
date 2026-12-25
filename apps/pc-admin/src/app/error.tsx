'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

export default function GlobalError({
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--surface-bg)] px-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-rose-200 bg-rose-50 text-rose-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-[18px] font-semibold text-slate-900">页面加载异常</h1>
      <p className="mt-1.5 text-[13px] text-slate-500">请尝试重新加载当前页面</p>
      <div className="mt-5">
        <Button variant="primary" onClick={reset}>
          <RotateCcw className="h-3.5 w-3.5" />
          重新加载
        </Button>
      </div>
    </div>
  );
}
