'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface PromptInputProps {
  value?: string;
  onChange?: (value: string) => void;
  onSubmit: (value: string) => void;
  onStop?: () => void;
  isGenerating?: boolean;
  placeholder?: string;
  quickPrompts?: string[];
  modes?: string[];
  selectedMode?: string;
  onModeChange?: (mode: string) => void;
  submitLabel?: string;
  stopLabel?: string;
  disabled?: boolean;
  minRows?: number;
  className?: string;
}

export function PromptInput({
  value,
  onChange,
  onSubmit,
  onStop,
  isGenerating = false,
  placeholder = '输入问题或指令 按回车发送 换行请用 Shift 加回车',
  quickPrompts,
  modes,
  selectedMode,
  onModeChange,
  submitLabel = '发送',
  stopLabel = '停止生成',
  disabled = false,
  minRows = 2,
  className
}: PromptInputProps) {
  const [innerValue, setInnerValue] = useState('');
  const composingRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const currentValue = value !== undefined ? value : innerValue;

  const updateValue = (next: string) => {
    if (value === undefined) {
      setInnerValue(next);
    }
    onChange?.(next);
  };

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, minRows * 22 + 12), 160);
    el.style.height = `${nextHeight}px`;
  }, [currentValue, minRows]);

  const handleTriggerSubmit = () => {
    if (disabled || isGenerating) {
      return;
    }
    const trimmed = currentValue.trim();
    if (!trimmed) {
      return;
    }
    onSubmit(trimmed);
    updateValue('');
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) {
      return;
    }
    if (event.nativeEvent.isComposing || composingRef.current) {
      return;
    }
    event.preventDefault();
    handleTriggerSubmit();
  };

  return (
    <div
      data-agent-prompt-input="true"
      className={cn(
        'rounded-[8px] border border-[var(--border-color)] bg-[var(--surface-card)] p-3 transition-colors focus-within:border-[var(--brand-primary)]',
        className
      )}
    >
      {quickPrompts && quickPrompts.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {quickPrompts.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={disabled || isGenerating}
              onClick={() => {
                updateValue(chip);
                textareaRef.current?.focus();
              }}
              className="rounded-full border border-[var(--border-split)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[12px] leading-[16px] text-[var(--text-secondary)] transition-colors hover:border-[var(--brand-primary-border)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)] disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={textareaRef}
        rows={minRows}
        value={currentValue}
        disabled={disabled}
        placeholder={placeholder}
        onCompositionStart={() => {
          composingRef.current = true;
        }}
        onCompositionEnd={() => {
          composingRef.current = false;
        }}
        onChange={(event) => updateValue(event.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full resize-none border-0 bg-transparent text-[14px] leading-[22px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
      />
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--border-split)] pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {modes && modes.length > 0 && modes.map((mode) => {
            const active = selectedMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onModeChange?.(mode)}
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-[12px] leading-[18px] transition-colors',
                  active
                    ? 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                    : 'border-[var(--border-split)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                )}
              >
                {mode}
              </button>
            );
          })}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {isGenerating ? (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-[13px] text-[var(--text-primary)] transition-colors hover:border-[#ff4d4f] hover:text-[#ff4d4f]"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>{stopLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={disabled || !currentValue.trim()}
              onClick={handleTriggerSubmit}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--brand-primary)] px-3.5 text-[13px] text-white transition-colors hover:bg-[var(--brand-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>{submitLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
