'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import type { FormPageShellProps } from './types';

export function FormPageShell({
  meta,
  title,
  backHref,
  backLabel = '返回',
  statusBadge,
  headerActions,
  errorBanner,
  sections,
  footerLeft,
  footerActions,
  className = ''
}: FormPageShellProps) {
  return (
    <div
      data-archetype={meta.id}
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`flex min-h-[calc(100vh-112px)] flex-col gap-[var(--layout-gap)] ${className}`}
    >
      <div
        data-slot="archetype-header"
        className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-[var(--antd-card-padding)] py-3.5"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {backHref && (
              <Link
                href={backHref}
                aria-label={backLabel || '返回'}
                title={backLabel || '返回'}
                data-slot="back-arrow"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            )}
            <h1 className="truncate text-[18px] leading-[26px] font-semibold text-[var(--text-primary)]">{title}</h1>
            {statusBadge}
          </div>
        </div>
        {headerActions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">{headerActions}</div>
        )}
      </div>

      {errorBanner && <div>{errorBanner}</div>}

      <div className="flex flex-1 flex-col gap-[var(--layout-gap)]">
        {sections.map((section) => (
          <Card
            key={section.id}
            title={section.title}
            extra={section.extra}
            className="border-[var(--border-split)] bg-[var(--surface-card)]"
          >
            {section.description && (
              <p className="mb-4 text-[14px] leading-[22px] text-[var(--text-secondary)]">{section.description}</p>
            )}
            {section.content}
          </Card>
        ))}
      </div>

      <div
        data-slot="archetype-footer"
        className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-[var(--antd-card-padding)] py-3"
      >
        <div className="flex flex-wrap items-center gap-2">{footerLeft}</div>
        <div className="flex flex-wrap items-center gap-2">{footerActions}</div>
      </div>
    </div>
  );
}
