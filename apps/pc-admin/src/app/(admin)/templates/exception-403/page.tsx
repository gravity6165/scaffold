'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Button, Card, PageHeader } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';

export default function Exception403Page() {
  const toast = useToast();

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title="403 无权限" />

      <Card>
        <div className="flex min-h-[420px] flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <div className="mt-6 text-[56px] font-semibold leading-none tracking-tight tabular-nums text-[var(--text-primary)]">
            403
          </div>
          <p className="mt-3 max-w-md text-[14px] leading-relaxed text-[var(--text-secondary)]">
            抱歉，你当前角色暂无权限访问该页面
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex h-[var(--control-height)] items-center justify-center rounded-[var(--control-radius)] bg-[var(--brand-primary)] px-[var(--control-padding-x-button)] text-[var(--control-font-size)] font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              返回首页
            </Link>
            <Button onClick={() => toast.success('已向系统管理员发送访问权限申请')}>
              申请访问权限
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
