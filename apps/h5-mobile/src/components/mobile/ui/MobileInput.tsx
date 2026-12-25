import React, { useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useMobileViewport } from '../behaviors/MobileViewportManager';

export interface MobileInputProps {
  label?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  readOnly?: boolean;
  type?: 'text' | 'tel' | 'number' | 'search';
  testId?: string;
  onEnter?: () => void;
  onCompositionStart?: React.CompositionEventHandler<HTMLInputElement>;
  onCompositionEnd?: React.CompositionEventHandler<HTMLInputElement>;
  className?: string;
}

export function MobileInput({
  label,
  placeholder,
  value,
  onChange,
  error,
  disabled = false,
  readOnly = false,
  type = 'text',
  testId,
  onEnter,
  onCompositionStart,
  onCompositionEnd,
  className = ''
}: MobileInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const { ensureElementVisible } = useMobileViewport();

  return (
    <div className={cn('space-y-1.5', className)}>
      {label ? (
        <div className="m-type-meta font-medium text-[var(--m-text-secondary)]">{label}</div>
      ) : null}
      <Input
        ref={inputRef}
        type={type}
        data-testid={testId}
        data-mobile-interactive="true"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(e) => onChange(e.target.value)}
        onCompositionStart={(e) => {
          setIsComposing(true);
          onCompositionStart?.(e);
        }}
        onCompositionEnd={(e) => {
          setIsComposing(false);
          onCompositionEnd?.(e);
        }}
        onFocus={() => ensureElementVisible(inputRef.current)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !isComposing && onEnter) {
            onEnter();
          }
        }}
        className={cn(
          'min-h-[44px] m-type-body',
          error && 'border-[var(--h5-danger)] focus-visible:border-[var(--h5-danger)] focus-visible:ring-[var(--h5-danger-soft)]'
        )}
      />
      {error ? <div className="m-type-micro text-[var(--h5-danger)]">{error}</div> : null}
    </div>
  );
}
