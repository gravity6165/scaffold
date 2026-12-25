'use client';

import * as React from 'react';
import { Toaster as SonnerToaster } from 'sonner';

type ToasterProps = React.ComponentProps<typeof SonnerToaster>;

export function Toaster({ ...rest }: ToasterProps) {
  return (
    <SonnerToaster
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            'group toast rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] text-[var(--text-primary)] shadow-antd-popup text-[14px] leading-[22px]',
          description: 'text-[var(--text-secondary)]',
          actionButton: 'bg-[var(--brand-primary)] text-white rounded-[6px]',
          cancelButton: 'bg-[var(--surface-subtle)] text-[var(--text-primary)] rounded-[6px]'
        }
      }}
      {...rest}
    />
  );
}
