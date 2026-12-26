import React from 'react';
import { Bell, LogIn, RotateCcw, Sparkles, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DEMO_PERSONAS, useH5Store, type DemoPersonaId } from '../store/h5Store';

export interface DirectorConsoleProps {
  onOpenLogin?: () => void;
  onOpenSettings?: () => void;
}

const PERSONA_SHORT_LABELS: Record<DemoPersonaId, string> = {
  initiator: '苏晴 发起人',
  manager: '陈总监 经理',
  finance: '周明 财务'
};

export function DirectorConsole({ onOpenLogin, onOpenSettings }: DirectorConsoleProps) {
  const {
    activePersona,
    setActivePersona,
    triggerPushBanner,
    resetAllData,
    state
  } = useH5Store();

  const pendingApprovals = state.approvals.filter(
    (item) => item.status === '待审批' || item.status === '审批中'
  );

  const handleTriggerPush = () => {
    const firstPending = pendingApprovals[0] || state.approvals[0];
    if (firstPending) {
      triggerPushBanner({
        title: `新待办 ${firstPending.code}`,
        summary: `${firstPending.title} 等待处理`,
        targetApprovalId: firstPending.id,
        tone: 'info'
      });
      return;
    }
    triggerPushBanner({
      title: '系统提醒',
      summary: '当前演示环境运行正常',
      tone: 'success'
    });
  };

  return (
    <aside
      data-testid="director-console"
      className="w-[248px] shrink-0 rounded-2xl border border-[var(--m-border-default)] bg-[var(--m-surface-card)] p-4 text-[var(--m-text-primary)] shadow-sm"
    >
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[13px] font-semibold leading-tight">导演控制台</div>
            <div className="text-[11px] text-[var(--m-text-tertiary)]">客户演示专用</div>
          </div>
        </div>
        <span className="rounded-md bg-[var(--m-surface-inset)] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--m-text-secondary)]">
          待审{pendingApprovals.length}
        </span>
      </div>

      <div className="space-y-3 border-t border-[var(--m-divider)] pt-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--m-text-secondary)]">
            <UserCheck className="h-3.5 w-3.5" />
            <span>一键切换演示角色</span>
          </div>
          <div className="space-y-1.5">
            {DEMO_PERSONAS.map((persona) => {
              const selected = activePersona.id === persona.id;
              return (
                <Button
                  key={persona.id}
                  type="button"
                  variant={selected ? 'secondary' : 'outline'}
                  size="sm"
                  data-testid={`director-persona-${persona.id}`}
                  onClick={() => setActivePersona(persona.id)}
                  className={`h-auto w-full justify-between rounded-xl px-3 py-2 text-left text-sm ${
                    selected
                      ? 'border-brand bg-brand-soft font-semibold text-brand'
                      : 'border-m-border bg-m-inset font-normal text-m-primary hover:border-brand-border'
                  }`}
                >
                  <span>{PERSONA_SHORT_LABELS[persona.id]}</span>
                  <span className="text-xs font-normal opacity-80">{persona.department}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 border-t border-[var(--m-divider)] pt-3">
          <Button
            type="button"
            variant="default"
            size="sm"
            data-testid="director-trigger-push"
            onClick={handleTriggerPush}
            className="h-auto w-full rounded-xl px-3 py-2 text-sm"
          >
            <Bell className="h-3.5 w-3.5" />
            <span>发送模拟推送</span>
          </Button>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenLogin}
              className="h-auto rounded-xl border-m-border bg-m-inset px-2.5 py-2 text-sm hover:border-brand-border"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>登录门面</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenSettings}
              className="h-auto rounded-xl border-m-border bg-m-inset px-2.5 py-2 text-sm hover:border-brand-border"
            >
              <span>设置指引</span>
            </Button>
          </div>

          <Button
            type="button"
            variant="destructive"
            size="sm"
            data-testid="director-reset-btn"
            onClick={resetAllData}
            className="h-auto w-full rounded-xl px-3 py-2 text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重置演示现场</span>
          </Button>
        </div>

        <div className="rounded-xl bg-[var(--m-surface-inset)] px-3 py-2 text-[11px] leading-relaxed text-[var(--m-text-secondary)]">
          当前台账共{state.auditLogs.length}条 审批单共{state.approvals.length}条
        </div>
      </div>
    </aside>
  );
}
