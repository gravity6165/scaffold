import React from 'react';
import { Switch } from '@/components/ui/switch';

export interface MobileSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  testId?: string;
  className?: string;
}

export function MobileSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  testId,
  className = ''
}: MobileSwitchProps) {
  return (
    <Switch
      checked={checked}
      onCheckedChange={onChange}
      disabled={disabled}
      aria-label={label}
      data-testid={testId}
      data-mobile-interactive="true"
      className={className}
    />
  );
}
