import React, { useRef, useState } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useMobileViewport } from '../behaviors/MobileViewportManager';

export interface MobileTextAreaProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  maxLength?: number;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  testId?: string;
  className?: string;
}

export function MobileTextArea({
  label,
  placeholder,
  value,
  onChange,
  rows = 3,
  maxLength,
  error,
  disabled = false,
  readOnly = false,
  testId,
  className = ''
}: MobileTextAreaProps) {
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const { ensureElementVisible } = useMobileViewport();

  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <div className="m-type-meta font-medium text-m-secondary">{label}</div>
      ) : null}
      <div className="relative">
        <Textarea
          ref={areaRef}
          rows={rows}
          maxLength={maxLength}
          data-testid={testId}
          data-mobile-interactive="true"
          data-composing={isComposing ? 'true' : 'false'}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          onFocus={() => ensureElementVisible(areaRef.current)}
          className={cn(
            error && 'border-h5-danger focus-visible:border-h5-danger focus-visible:ring-h5-danger-soft'
          )}
        />
      </div>
      {error || typeof maxLength === 'number' ? (
        <div className="flex items-center justify-between gap-2 m-type-micro">
          <span className="text-h5-danger">{error || ''}</span>
          {typeof maxLength === 'number' ? (
            <span className="tabular-nums text-m-tertiary">
              {value.length}/{maxLength}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
