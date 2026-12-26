import React from 'react';
import { Check, Clock, RotateCcw, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ApprovalFlowNodeItem {
  id: string;
  role: string;
  person: string;
  status: 'done' | 'current' | 'pending' | 'returned';
  time?: string;
  note?: string;
}

export interface ApprovalFlowCardProps {
  title?: string;
  nodes: ApprovalFlowNodeItem[];
  ccList?: string[];
  testId?: string;
}

export function ApprovalFlowCard({
  title = '审批流程',
  nodes,
  ccList,
  testId
}: ApprovalFlowCardProps) {
  return (
    <section
      data-testid={testId}
      className="rounded-xl border border-m-border bg-m-surface p-3.5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-m-primary">{title}</h3>
        <span className="text-[12px] tabular-nums text-m-tertiary">
          共{nodes.length}节点
        </span>
      </div>

      <div className="space-y-3">
        {nodes.map((node, index) => {
          const isLast = index === nodes.length - 1;
          return (
            <div key={node.id} className="relative flex gap-3">
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className="absolute left-[11px] top-6 h-[calc(100%-8px)] w-px bg-m-divider"
                />
              ) : null}

              <span
                className={cn(
                  'relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-white',
                  node.status === 'done'
                    ? 'border-[var(--h5-success)] bg-[var(--h5-success)]'
                    : node.status === 'current'
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)]'
                      : node.status === 'returned'
                        ? 'border-[var(--h5-danger)] bg-[var(--h5-danger)]'
                        : 'border-m-border-strong bg-m-inset text-m-tertiary'
                )}
              >
                {node.status === 'done' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : node.status === 'returned' ? (
                  <RotateCcw className="h-3.5 w-3.5" />
                ) : (
                  <Clock className="h-3.5 w-3.5" />
                )}
              </span>

              <div className="min-w-0 flex-1 pb-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate text-[13px] font-medium text-m-primary">
                    {node.role} {node.person}
                  </div>
                  {node.time ? (
                    <span className="shrink-0 text-[11px] tabular-nums text-m-tertiary">
                      {node.time}
                    </span>
                  ) : null}
                </div>
                {node.note ? (
                  <div className="mt-0.5 text-[12px] text-m-secondary">
                    {node.note}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {ccList && ccList.length > 0 ? (
        <div className="mt-3 flex items-center gap-2 border-t border-m-divider pt-2.5 text-[12px] text-m-secondary">
          <Users className="h-3.5 w-3.5 shrink-0 text-m-tertiary" />
          <span className="truncate">抄送 {ccList.join(' ')}</span>
        </div>
      ) : null}
    </section>
  );
}
