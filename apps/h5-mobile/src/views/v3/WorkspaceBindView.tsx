import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Check, ChevronRight, KeyRound, SquarePlus } from 'lucide-react';
import {
  MobileButton,
  MobileNavBar,
  MobileTag,
  useMobileToast,
  type MobileTagTone
} from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface WorkspaceBindViewProps {
  onBack: () => void;
  onBound?: (tenantId: string) => void;
}

interface WorkspaceOption {
  id: string;
  monogram: string;
  name: string;
  roleLabel: string;
  roleTone: MobileTagTone;
  meta: string;
  detail: string;
}

const WORKSPACE_OPTIONS: WorkspaceOption[] = [
  {
    id: 'org-hz-01',
    monogram: '星',
    name: '星河协同科技',
    roleLabel: '管理员',
    roleTone: 'brand',
    meta: '华东区域服务组',
    detail: '128 名成员'
  },
  {
    id: 'org-sh-02',
    monogram: '远',
    name: '远航项目运营中心',
    roleLabel: '成员',
    roleTone: 'neutral',
    meta: '项目交付一部',
    detail: '46 名成员'
  },
  {
    id: 'org-sz-03',
    monogram: '启',
    name: '启明数据研究院',
    roleLabel: '待接受邀请',
    roleTone: 'warning',
    meta: '外部协作方',
    detail: '邀请有效期至 2026-12-31'
  }
];

export function WorkspaceBindView({ onBack, onBound }: WorkspaceBindViewProps) {
  const { showToast } = useMobileToast();
  const [selectedId, setSelectedId] = useState<string>(WORKSPACE_OPTIONS[0].id);

  const activeWorkspace =
    WORKSPACE_OPTIONS.find((item) => item.id === selectedId) || WORKSPACE_OPTIONS[0];

  const handleConfirm = () => {
    showToast(`已进入 ${activeWorkspace.name}`, 'success');
    onBound?.(activeWorkspace.id);
  };

  return (
    <div
      data-testid="v3-workspace-bind-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar title="选择工作空间" onBack={onBack} />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          <div className="px-0.5 pt-0.5">
            <h2 className="text-base font-semibold text-m-primary">
              选择要进入的企业或团队空间
            </h2>
            <p className="mt-1 text-sm tabular-nums text-m-secondary">
              当前账号已关联 3 个工作空间 可随时在个人中心切换
            </p>
          </div>

          <div className="space-y-3">
            {WORKSPACE_OPTIONS.map((workspace) => {
              const selected = workspace.id === selectedId;
              return (
                <Button
                  key={workspace.id}
                  type="button"
                  variant="ghost"
                  data-mobile-interactive="true"
                  data-testid={`workspace-card-${workspace.id}`}
                  onClick={() => setSelectedId(workspace.id)}
                  className={cn(
                    'flex h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-m-card p-3 text-left transition-colors hover:bg-m-surface',
                    selected
                      ? 'border-[1.5px] border-brand bg-m-surface'
                      : 'border border-m-border bg-m-surface'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-m-card text-md font-semibold',
                      selected
                        ? 'bg-brand-soft text-brand'
                        : 'bg-m-inset text-m-secondary'
                    )}
                  >
                    {workspace.monogram}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="truncate text-base font-semibold text-m-primary">
                          {workspace.name}
                        </span>
                        <MobileTag tone={workspace.roleTone}>
                          {workspace.roleLabel}
                        </MobileTag>
                      </div>
                      {selected ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-sm tabular-nums text-m-secondary">
                      <span>{workspace.meta}</span>
                      <span className="text-m-tertiary">{workspace.detail}</span>
                    </div>
                  </div>
                </Button>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-m-card border border-m-border bg-m-surface divide-y divide-m-divider">
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('已打开邀请码加入入口', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left text-base font-normal text-m-primary hover:bg-m-inset"
            >
              <span className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-brand" />
                <span>通过邀请码加入空间</span>
              </span>
              <ChevronRight className="h-4 w-4 text-m-tertiary" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              onClick={() => showToast('已打开创建工作空间入口', 'info')}
              className="flex h-12 w-full items-center justify-between rounded-none px-3 text-left text-base font-normal text-m-primary hover:bg-m-inset"
            >
              <span className="flex items-center gap-2.5">
                <SquarePlus className="h-4 w-4 text-brand" />
                <span>创建新的工作空间</span>
              </span>
              <ChevronRight className="h-4 w-4 text-m-tertiary" />
            </Button>
          </div>
        </div>
      </div>

      <footer className="safe-pb shrink-0 border-t border-m-divider bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <MobileButton
          tone="primary"
          size="large"
          block
          data-testid="workspace-confirm-btn"
          onClick={handleConfirm}
          className="h-11 rounded-m-card text-base font-semibold"
        >
          进入所选空间
        </MobileButton>
      </footer>
    </div>
  );
}
