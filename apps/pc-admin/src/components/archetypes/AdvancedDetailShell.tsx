'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, Check } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/primitives';
import type { AdvancedDetailShellProps } from './types';

export function AdvancedDetailShell({
  meta,
  title,
  code,
  backHref,
  backLabel = '返回',
  statusBadge,
  headerActions,
  headerMeta,
  statusSteps,
  tabs,
  activeTabKey,
  defaultTabKey,
  onTabChange,
  className = ''
}: AdvancedDetailShellProps) {
  const initialKey = defaultTabKey ?? tabs[0]?.key ?? '';
  const [internalKey, setInternalKey] = useState(initialKey);
  const currentKey = activeTabKey ?? internalKey;
  const activeTab = tabs.find((t) => t.key === currentKey) ?? tabs[0];

  const handleSelectTab = (key: string) => {
    if (activeTabKey === undefined) {
      setInternalKey(key);
    }
    onTabChange?.(key);
  };

  return (
    <div
      data-archetype={meta.id}
      data-archetype-entity={meta.entity}
      data-archetype-surface={meta.surface}
      className={`flex flex-col gap-[var(--layout-gap)] ${className}`}
    >
      <Card className="border-[var(--border-split)] bg-[var(--surface-card)]">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
          <div className="min-w-0 flex-1 space-y-1">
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
              <h1 className="truncate text-[20px] leading-[28px] font-semibold text-[var(--text-primary)]">{title}</h1>
              {code && code.trim() !== title.trim() && !title.includes(code.trim()) && (
                <span className="rounded-[6px] bg-[var(--surface-subtle)] px-2 py-0.5 text-[12px] leading-[20px] font-normal text-[var(--text-secondary)] tabular-nums">
                  {code}
                </span>
              )}
              {statusBadge}
            </div>
          </div>
          {headerActions && (
            <div className="flex max-w-full min-w-0 shrink-0 flex-wrap items-center justify-end gap-2">{headerActions}</div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-[var(--border-split)] pt-4 sm:grid-cols-2 lg:grid-cols-3">
          {headerMeta.map((item) => (
            <div key={item.label} className="min-w-0 space-y-1">
              <div className="break-words whitespace-normal text-[12px] leading-[20px] text-[var(--text-secondary)]">
                {item.label}
              </div>
              <div className="break-words whitespace-normal text-[14px] font-normal leading-[22px] text-[var(--text-primary)]">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {statusSteps && statusSteps.length > 0 && (
        <Card title="流转进度" className="border-[var(--border-split)] bg-[var(--surface-card)]">
          <div className="overflow-x-auto">
            <div className="flex min-w-[640px] items-start justify-between gap-2">
              {statusSteps.map((step, idx) => {
                const circleClass =
                  step.status === 'finish'
                    ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] border-[var(--brand-primary)]'
                    : step.status === 'process'
                      ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                      : step.status === 'error'
                        ? 'bg-[#ff4d4f] text-white border-[#ff4d4f]'
                        : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-color)]';

                const lineClass =
                  step.status === 'finish' ? 'bg-[var(--brand-primary)]' : 'bg-[var(--border-split)]';

                return (
                  <div key={step.key} className="flex flex-1 items-start">
                    <div className="flex flex-col items-center gap-1.5 text-center">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border text-[12px] font-semibold tabular-nums ${circleClass}`}
                      >
                        {step.status === 'finish' ? (
                          <Check className="h-4 w-4" />
                        ) : step.status === 'error' ? (
                          <AlertCircle className="h-4 w-4" />
                        ) : (
                          idx + 1
                        )}
                      </span>
                      <div className="whitespace-nowrap text-[14px] leading-[22px] font-normal text-[var(--text-primary)]">
                        {step.title}
                      </div>
                      {step.subtitle && (
                        <div className="whitespace-nowrap text-[12px] leading-[20px] text-[var(--text-secondary)]">
                          {step.subtitle}
                        </div>
                      )}
                    </div>
                    {idx < statusSteps.length - 1 && (
                      <div className={`mx-2 mt-3.5 h-px flex-1 ${lineClass}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      {tabs.length > 1 ? (
        <Tabs
          value={currentKey}
          onValueChange={(next) => {
            if (next) {
              handleSelectTab(next);
            }
          }}
          className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] shadow-antd-card"
        >
          <TabsList className="flex h-auto w-full flex-wrap items-center justify-start gap-6 overflow-x-auto border-b border-[var(--border-split)] px-6 pt-2">
            {tabs.map((tab) => {
              const isActive = activeTab?.key === tab.key;
              return (
                <TabsTrigger
                  key={tab.key}
                  value={tab.key}
                  data-slot="detail-tab"
                  data-active={isActive ? 'true' : 'false'}
                  className="gap-1.5 px-1 pb-2.5 pt-1.5"
                >
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[12px] leading-[20px] tabular-nums ${
                        isActive ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]' : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab.key} value={tab.key} className="mt-0 p-6">
              {tab.content}
            </TabsContent>
          ))}
        </Tabs>
      ) : tabs.length === 1 ? (
        <Card title={tabs[0].label} className="border-[var(--border-split)] bg-[var(--surface-card)]">
          {tabs[0].content}
        </Card>
      ) : null}
    </div>
  );
}
