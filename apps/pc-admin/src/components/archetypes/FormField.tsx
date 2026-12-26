'use client';

import { Label } from '@/components/ui/label';
import type { FormFieldProps, FormGridProps } from './types';

export function FormField({
  label,
  required = false,
  error,
  children,
  className = ''
}: FormFieldProps) {
  return (
    <div data-slot="form-field" className={`space-y-1.5 ${className}`}>
      <Label className="block text-[14px] leading-[22px] font-normal text-[var(--text-primary)]">
        {required && (
          <span className="mr-1 text-[#ff4d4f]" data-slot="required-mark">
            *
          </span>
        )}
        <span>{label}</span>
      </Label>
      {children}
      {error && (
        <div data-slot="field-error" className="text-[12px] leading-[20px] text-[#ff4d4f]">
          {error}
        </div>
      )}
    </div>
  );
}

const GRID_CLASS_BY_COLUMNS: Record<1 | 2 | 3, string> = {
  1: 'grid grid-cols-1 gap-6',
  2: 'grid grid-cols-1 gap-6 md:grid-cols-2',
  3: 'grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3'
};

export function FormGrid({
  columns = 3,
  children,
  className = ''
}: FormGridProps) {
  return (
    <div
      data-slot="form-grid"
      className={`${GRID_CLASS_BY_COLUMNS[columns]} ${className}`}
    >
      {children}
    </div>
  );
}
