import React from 'react';
import { UserCheck } from 'lucide-react';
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

export function DirectorConsole(_props: DirectorConsoleProps) {
  const { activePersona, setActivePersona } = useH5Store();

  return (
    <aside
      data-testid="director-console"
      className="w-[228px] shrink-0 rounded-2xl border border-[var(--m-border-default)] bg-[var(--m-surface-card)] p-3.5 text-[var(--m-text-primary)] shadow-sm"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--m-text-secondary)]">
          <UserCheck className="h-3.5 w-3.5" />
          <span>角色切换</span>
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
    </aside>
  );
}
