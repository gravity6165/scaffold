'use client';

import { useState } from 'react';
import {
  Button,
  Card,
  LoadingSpinner,
  PageHeader,
  SkeletonBlock,
  SkeletonCardGrid,
  SkeletonTable
} from '@/components/ui/primitives';

export default function ComponentsLoadingPage() {
  const [showKpiSkeleton, setShowKpiSkeleton] = useState(true);
  const [showTableSkeleton, setShowTableSkeleton] = useState(true);
  const [showOverlay, setShowOverlay] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSimulateSubmit = () => {
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
    }, 900);
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader
        title="加载骨架屏"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => setShowKpiSkeleton((v) => !v)}>
              {showKpiSkeleton ? '展示指标数据' : 'KPI 骨架屏'}
            </Button>
            <Button onClick={() => setShowTableSkeleton((v) => !v)}>
              {showTableSkeleton ? '展示表格内容' : '表格骨架屏'}
            </Button>
            <Button onClick={() => setShowOverlay((v) => !v)}>
              {showOverlay ? '关闭局部遮罩' : '局部容器加载遮罩'}
            </Button>
            <Button variant="primary" loading={submitting} onClick={handleSimulateSubmit}>
              {submitting ? '提交中' : '按钮提交加载态'}
            </Button>
          </div>
        }
      />

      <Card title="KPI 骨架屏">
        {showKpiSkeleton ? (
          <SkeletonCardGrid count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: '营业收入万元', value: '128.4' },
              { label: '新增订单数', value: '1,842' },
              { label: '活跃门店数', value: '146' },
              { label: '履约达成率', value: '96.8%' }
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[var(--control-radius)] border border-slate-200 bg-slate-50/40 p-[var(--antd-card-padding)]"
              >
                <div className="text-[13px] text-slate-500">{item.label}</div>
                <div className="mt-1.5 text-[24px] font-semibold text-slate-900 tabular-nums">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="表格骨架屏">
        {showTableSkeleton ? (
          <SkeletonTable rows={4} cols={5} />
        ) : (
          <div className="space-y-2 text-[13px] text-slate-700">
            <div className="flex items-center justify-between border-b border-slate-100 py-2">
              <span className="font-mono text-[var(--brand-primary)]">ORD-2026-001</span>
              <span>华东大区采购单</span>
              <span className="tabular-nums">2026-06-20</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 py-2">
              <span className="font-mono text-[var(--brand-primary)]">ORD-2026-002</span>
              <span>华南大区调拨单</span>
              <span className="tabular-nums">2026-06-19</span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="font-mono text-[var(--brand-primary)]">ORD-2026-003</span>
              <span>华北大区核验单</span>
              <span className="tabular-nums">2026-06-18</span>
            </div>
          </div>
        )}
      </Card>

      <Card title="局部容器加载遮罩">
        <div className="relative min-h-[140px] rounded-[var(--control-radius)] border border-slate-200 bg-slate-50/50 p-4">
          <div className="space-y-2.5">
            <SkeletonBlock className="h-4 w-48" />
            <div className="text-[13px] text-slate-600">
              此区域用于演示局部请求执行期间的半透明加载遮罩效果。
            </div>
            <div className="flex items-center gap-4 pt-2">
              <LoadingSpinner size="sm" label="小号加载" />
              <LoadingSpinner size="md" label="默认加载" />
              <LoadingSpinner size="lg" label="大号加载" />
            </div>
          </div>
          {showOverlay && (
            <div className="absolute inset-0 flex items-center justify-center rounded-[var(--control-radius)] bg-white/80 backdrop-blur-[1px]">
              <LoadingSpinner size="md" label="正在同步数据" />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
