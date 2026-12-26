import React from 'react';
import { Sparkles } from 'lucide-react';
import type { AgentTier } from '../../store/h5Store';
import { MobileButton, MobileTag, type MobileTagTone } from './ui';

interface AgentActionCardProps {
  tier: AgentTier;
  summary: string;
  confirmLabel?: string;
  dismissLabel?: string;
  onConfirm?: () => void;
  onDismiss?: () => void;
  disabled?: boolean;
}

const TIER_LABEL: Record<AgentTier, string> = {
  L1: '只读解读 L1',
  L2: '草稿确认 L2',
  L3: '授权执行 L3'
};

const TIER_TONE: Record<AgentTier, MobileTagTone> = {
  L1: 'brand',
  L2: 'warning',
  L3: 'danger'
};

export function AgentActionCard({
  tier,
  summary,
  confirmLabel,
  dismissLabel,
  onConfirm,
  onDismiss,
  disabled = false
}: AgentActionCardProps) {
  return (
    <div
      data-testid={`agent-action-card-${tier}`}
      className="rounded-m-control border border-[var(--m-border-default)] bg-[var(--m-surface-inset)] p-2.5"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--brand-primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          智能建议
        </span>
        <MobileTag tone={TIER_TONE[tier]}>{TIER_LABEL[tier]}</MobileTag>
      </div>
      <p className="text-[12px] leading-relaxed text-[var(--m-text-primary)]">
        {summary}
      </p>
      {onConfirm || onDismiss ? (
        <div className="mt-2 flex items-center gap-2">
          {onDismiss && dismissLabel ? (
            <MobileButton
              tone="default"
              size="small"
              disabled={disabled}
              onClick={onDismiss}
              className="flex-1"
            >
              {dismissLabel}
            </MobileButton>
          ) : null}
          {onConfirm && confirmLabel ? (
            <MobileButton
              tone="primary"
              size="small"
              disabled={disabled}
              onClick={onConfirm}
              className="flex-1"
            >
              {confirmLabel}
            </MobileButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
