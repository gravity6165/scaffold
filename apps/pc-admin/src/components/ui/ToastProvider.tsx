'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { toast } from 'sonner';
import { Toaster } from './sonner';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastApi {
  success: (message: string, durationMs?: number) => void;
  info: (message: string, durationMs?: number) => void;
  warning: (message: string, durationMs?: number) => void;
  error: (message: string, durationMs?: number) => void;
}

const NOOP_API: ToastApi = {
  success: () => {},
  info: () => {},
  warning: () => {},
  error: () => {}
};

const ToastContext = createContext<ToastApi>(NOOP_API);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const api = useMemo<ToastApi>(
    () => ({
      success: (message, durationMs = 3000) => {
        toast.success(message, { duration: durationMs });
      },
      info: (message, durationMs = 3000) => {
        toast.info(message, { duration: durationMs });
      },
      warning: (message, durationMs = 3000) => {
        toast.warning(message, { duration: durationMs });
      },
      error: (message, durationMs = 3000) => {
        toast.error(message, { duration: durationMs });
      }
    }),
    []
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Toaster position="top-right" richColors />
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
