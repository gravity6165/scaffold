'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileQuestion,
  ServerCrash,
  ShieldAlert,
  XCircle
} from 'lucide-react';
import type { ResultStatusShellProps, ResultStatusTone } from './types';

function ToneVisual({ tone }: { tone: ResultStatusTone }) {
  switch (tone) {
    case 'success':
      return (
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
      );
    case 'waiting':
      return (
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-[var(--brand-primary)]">
          <Clock className="h-9 w-9" />
        </div>
      );
    case 'warning':
      return (
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-500">
          <AlertTriangle className="h-9 w-9" />
        </div>
      );
    case 'error':
      return (
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
          <XCircle className="h-9 w-9" />
        </div>
      );
    case '403':
      return (
        <div className="inline-flex flex-col items-center gap-2">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <ShieldAlert className="h-9 w-9" />
          </div>
          <span className="text-[36px] font-semibold leading-none text-slate-900 tabular-nums">
            403
          </span>
        </div>
      );
    case '404':
      return (
        <div className="inline-flex flex-col items-center gap-2">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-[var(--brand-primary)]">
            <FileQuestion className="h-9 w-9" />
          </div>
          <span className="text-[36px] font-semibold leading-none text-slate-900 tabular-nums">
            404
          </span>
        </div>
      );
    case '500':
      return (
        <div className="inline-flex flex-col items-center gap-2">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
            <ServerCrash className="h-9 w-9" />
          </div>
          <span className="text-[36px] font-semibold leading-none text-slate-900 tabular-nums">
            500
          </span>
        </div>
      );
  }
}

export function ResultStatusShell({
  meta,
  mode,
  tone,
  title,
  subtitle,
  extraContent,
  actions,
  className = ''
}: ResultStatusShellProps) {
  const isResultCard = mode === 'result';

  const body = (
    <div className="mx-auto flex max-w-[560px] flex-col items-center gap-4 text-center">
      <ToneVisual tone={tone} />
      <div className="space-y-2">
        <h1 className="text-[22px] font-semibold text-slate-900">{title}</h1>
        {subtitle && (
          <p className="text-[var(--control-font-size)] leading-relaxed text-slate-500">
            {subtitle}
          </p>
        )}
      </div>
      {extraContent && <div className="w-full text-left">{extraContent}</div>}
      <div
        data-slot="result-actions"
        className="flex flex-wrap items-center justify-center gap-2 pt-2"
      >
        {actions}
      </div>
    </div>
  );

  return (
    <div
      data-archetype={meta.id}
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`flex min-h-[420px] items-center justify-center px-4 py-12 ${className}`}
    >
      {isResultCard ? (
        <div className="w-full max-w-[720px] rounded-[var(--control-radius)] border border-[var(--surface-border)] bg-[var(--surface-card)] px-8 py-12">
          {body}
        </div>
      ) : (
        <div className="w-full max-w-[720px] py-8">{body}</div>
      )}
    </div>
  );
}
