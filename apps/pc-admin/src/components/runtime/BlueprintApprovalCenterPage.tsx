'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, RefreshCw, X } from 'lucide-react';
import { ResultStatusShell } from '@/components/archetypes';
import { Button, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';
import type { ActiveBlueprintBundle } from './blueprintBundle';
import { useBlueprintStore, type BlueprintRuntimeStore } from './blueprintRuntimeStore';
import { extractApprovalDetailFields, formatAuditTimestamp, localizeAuditAction, resolveRoleLabel } from './surfaceFormatters';
import { formatCellValue, getFieldLabel, inferRecordCode, inferRecordOwner, inferRecordTitle, resolveStatusLabel } from './surfaceHelpers';
import type { PendingApprovalRow } from './universalSurfaceTypes';

export function BlueprintApprovalCenterPage({
  bundle,
  store,
  toast
}: {
  bundle: ActiveBlueprintBundle;
  store: BlueprintRuntimeStore;
  toast: ReturnType<typeof useToast>;
}) {
  const snapshot = useBlueprintStore(store);
  const [activeTab, setActiveTab] = useState<'pending' | 'mine' | 'done' | 'cc'>('pending');
  const [selectedId, setSelectedId] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [autoNext, setAutoNext] = useState<boolean>(true);

  const approvalsRoute = useMemo(() => {
    return bundle.pcRoutes.find((route) => {
      const normalized = route.route.startsWith('/') ? route.route : `/${route.route}`;
      return (
        normalized === '/approvals' ||
        route.templateCapability === 'agent-approvals' ||
        route.archetypeId === 'agent-approvals'
      );
    });
  }, [bundle.pcRoutes]);

  const isRoleUnauthorized = Boolean(
    approvalsRoute &&
      Array.isArray(approvalsRoute.roles) &&
      approvalsRoute.roles.length > 0 &&
      snapshot.activeRole &&
      !approvalsRoute.roles.includes(snapshot.activeRole)
  );

  const pendingItems = useMemo<PendingApprovalRow[]>(() => {
    void snapshot.revision;
    return store.listPendingApprovals().map((item) => ({
      id: `${item.entityKey}:${item.record.id}`,
      entityKey: item.entityKey,
      entityLabel: bundle.entityLabels[item.entityKey] || item.entityLabel || item.entityKey,
      recordId: item.record.id,
      displayCode: inferRecordCode(item.record),
      title: item.title || inferRecordTitle(item.record),
      owner: resolveRoleLabel(item.owner || inferRecordOwner(item.record), bundle.roles),
      status: resolveStatusLabel(item.entityKey, String(item.record.status ?? ''), bundle),
      updatedAt: formatAuditTimestamp(item.updatedAt || item.record.updatedAt)
    }));
  }, [store, snapshot.revision, bundle]);

  const doneItems = useMemo<PendingApprovalRow[]>(() => {
    void snapshot.revision;
    return snapshot.auditLogs
      .filter((log) => /同意|驳回|approve|reject/i.test(String(log.action || '')))
      .slice(0, 20)
      .map((log, idx) => ({
        id: `done:${log.id || idx}`,
        entityKey: String(log.entityKey || ''),
        entityLabel: bundle.entityLabels[String(log.entityKey || '')] || String(log.entityKey || '审批单据'),
        recordId: String(log.recordId || '-'),
        displayCode: String(log.recordId || '-'),
        title: String(log.note || localizeAuditAction(log.action) || '已办理审批'),
        owner: resolveRoleLabel(log.role || snapshot.activeRole || '当前角色', bundle.roles),
        status: localizeAuditAction(log.action || '已办理'),
        updatedAt: formatAuditTimestamp(log.timestamp)
      }));
  }, [snapshot.auditLogs, snapshot.revision, snapshot.activeRole, bundle]);

  const activeList = activeTab === 'pending' ? pendingItems : activeTab === 'done' ? doneItems : [];
  const selectedRow = useMemo(
    () => activeList.find((r) => r.id === selectedId) ?? activeList[0] ?? null,
    [activeList, selectedId]
  );

  const selectedRecord = useMemo(() => {
    if (!selectedRow) return undefined;
    const rows = snapshot.records[selectedRow.entityKey];
    if (!Array.isArray(rows)) return undefined;
    return rows.find((item) => item.id === selectedRow.recordId);
  }, [snapshot.records, selectedRow]);

  const selectedDisplayCode = useMemo(
    () => (selectedRecord ? inferRecordCode(selectedRecord) : selectedRow?.displayCode || selectedRow?.recordId || ''),
    [selectedRecord, selectedRow]
  );

  const detailFields = useMemo(
    () => extractApprovalDetailFields(selectedRecord, selectedRow ? bundle.entityFieldLabels?.[selectedRow.entityKey] : undefined, bundle.roles, getFieldLabel, formatCellValue, selectedDisplayCode || selectedRow?.recordId),
    [selectedRecord, selectedRow, bundle, selectedDisplayCode]
  );

  if (isRoleUnauthorized) {
    return (
      <div className="flex flex-col gap-[var(--layout-gap)]">
        <PageHeader title="审批中心" />
        <ResultStatusShell
          meta={{ id: 'result-403', entity: 'approvals', surface: 'result' }}
          mode="exception"
          tone="403"
          title="无权访问审批中心"
          subtitle="请在右上角切换至具备审批权限的角色后重试"
          actions={
            <Link href="/">
              <Button variant="primary">返回总览</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const badgeCount = pendingItems.length > 99 ? '99+' : String(pendingItems.length);
  const tabDefs: Array<{ id: 'pending' | 'mine' | 'done' | 'cc'; label: string }> = [
    { id: 'pending', label: `待我审批 ${badgeCount}` },
    { id: 'mine', label: '我发起的' },
    { id: 'done', label: '已办理' },
    { id: 'cc', label: '抄送我的' }
  ];

  const handleDecision = (decision: 'approved' | 'rejected') => {
    if (!selectedRow || activeTab !== 'pending') return;
    const currentIdx = pendingItems.findIndex((r) => r.id === selectedRow.id);
    const result = store.decideApproval(selectedRow.entityKey, selectedRow.recordId, decision, comment.trim() || undefined);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setComment('');
    if (autoNext) {
      const remaining = pendingItems.filter((r) => r.id !== selectedRow.id);
      const next = remaining[currentIdx] ?? remaining[0] ?? null;
      setSelectedId(next ? next.id : '');
    }
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]" data-testid="approval-split-workbench">
      <PageHeader
        title="审批中心"
        actions={
          <Button onClick={() => toast.success('审批队列已刷新')}>
            <RefreshCw className="h-3.5 w-3.5" />
            刷新队列
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-split)] pb-2">
        {tabDefs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setSelectedId('');
            }}
            className={`rounded-[6px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[var(--brand-primary)] text-white'
                : 'bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={autoNext}
            onChange={(e) => setAutoNext(e.target.checked)}
            className="h-3.5 w-3.5"
          />
          提交后自动进入下一单
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-2 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-3 lg:col-span-4">
          {activeList.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--text-secondary)]">
              当前页签暂无记录
            </div>
          ) : (
            activeList.map((row) => {
              const isSelected = selectedRow?.id === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  className={`flex flex-col gap-1 rounded-[6px] border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[var(--brand-primary)] bg-[var(--surface-subtle)]'
                      : 'border-[var(--border-split)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                      {row.title}
                    </span>
                    <StatusBadge status={row.status} />
                  </div>
                  <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                    <span className="font-mono text-[12px] tabular-nums text-[var(--brand-primary)]">
                      {row.displayCode || row.recordId}
                    </span>
                    <span>{row.owner}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-col gap-4 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-4 lg:col-span-8">
          {!selectedRow ? (
            <div className="py-16 text-center text-[13px] text-[var(--text-secondary)]">
              请从左侧队列选择一条审批单据查看详情
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-split)] pb-3">
                <div className="space-y-1">
                  <div className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {selectedRow.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-secondary)]">
                    <span className="font-mono text-[12px] tabular-nums text-[var(--brand-primary)]">
                      {selectedDisplayCode || selectedRow.recordId}
                    </span>
                    <span>{selectedRow.entityLabel}</span>
                    <span>申请人 {selectedRow.owner}</span>
                    <span className="tabular-nums">{selectedRow.updatedAt}</span>
                  </div>
                </div>
                <StatusBadge status={selectedRow.status} />
              </div>

              {detailFields.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3" data-testid="approval-detail-fields">
                  {detailFields.map((field) => (
                    <div key={field.key} className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-2">
                      <div className="text-[12px] text-[var(--text-secondary)]">{field.label}</div>
                      <div className="mt-0.5 break-words text-[13px] text-[var(--text-primary)]">{field.value}</div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'pending' && (
                <div className="space-y-3">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="请输入审批意见"
                    rows={3}
                    className="w-full rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-card)] px-3 py-2 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--brand-primary)]"
                  />
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button onClick={() => toast.success('已发起加签协同')}>加签</Button>
                    <Button onClick={() => toast.success('已转发给相关负责人')}>转发</Button>
                    <Button variant="danger" onClick={() => handleDecision('rejected')}>
                      <X className="h-3.5 w-3.5" />
                      驳回
                    </Button>
                    <Button variant="primary" onClick={() => handleDecision('approved')}>
                      <Check className="h-3.5 w-3.5" />
                      同意
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
