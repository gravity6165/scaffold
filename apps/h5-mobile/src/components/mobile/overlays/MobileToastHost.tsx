import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useOverlayRoot } from './OverlayProvider';

export type MobileToastTone =
  | 'default'
  | 'danger'
  | 'info'
  | 'success'
  | 'error'
  | 'warning'
  | 'loading';

export interface MobileToastOptions {
  message: string;
  tone?: MobileToastTone;
  duration?: number;
  allowMultiple?: boolean;
  maskClickable?: boolean;
}

export interface MobileToastHandle {
  close: () => void;
}

interface ToastEntry {
  id: number;
  message: string;
  tone: MobileToastTone;
  maskClickable: boolean;
}

type ShowToastFn = {
  (
    message: string,
    tone?: MobileToastTone,
    options?: Omit<MobileToastOptions, 'message' | 'tone'>
  ): MobileToastHandle;
  (options: MobileToastOptions): MobileToastHandle;
};

interface MobileToastContextValue {
  showToast: ShowToastFn;
  toast: ShowToastFn;
  clearToasts: () => void;
}

const NOOP_HANDLE: MobileToastHandle = {
  close: () => undefined
};

const MobileToastContext = createContext<MobileToastContextValue>({
  showToast: (() => NOOP_HANDLE) as ShowToastFn,
  toast: (() => NOOP_HANDLE) as ShowToastFn,
  clearToasts: () => undefined
});

function resolveToneClass(tone: MobileToastTone): string {
  if (tone === 'success') {
    return 'bg-h5-success-soft border-h5-success text-h5-success';
  }
  if (tone === 'danger' || tone === 'error') {
    return 'bg-h5-danger-soft border-h5-danger text-h5-danger';
  }
  if (tone === 'warning') {
    return 'bg-h5-warning-soft border-h5-warning text-h5-warning';
  }
  if (tone === 'info') {
    return 'bg-brand-soft border-brand-border text-brand';
  }
  return 'bg-m-elevated border-m-border-strong text-m-primary';
}

function renderToneIcon(tone: MobileToastTone): React.ReactNode {
  if (tone === 'success') {
    return <CheckCircle2 className="h-4 w-4 shrink-0" />;
  }
  if (tone === 'danger' || tone === 'error') {
    return <XCircle className="h-4 w-4 shrink-0" />;
  }
  if (tone === 'warning') {
    return <AlertTriangle className="h-4 w-4 shrink-0" />;
  }
  if (tone === 'loading') {
    return <Loader2 className="h-4 w-4 shrink-0 animate-spin" />;
  }
  if (tone === 'info') {
    return <Info className="h-4 w-4 shrink-0" />;
  }
  return null;
}

export function MobileToastProvider({ children }: { children: React.ReactNode }) {
  const overlayRoot = useOverlayRoot();
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const seqRef = useRef(0);
  const timersRef = useRef<Map<number, number>>(new Map());

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    timersRef.current.clear();
  }, []);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const closeById = useCallback((id: number) => {
    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    clearAllTimers();
    setToasts([]);
  }, [clearAllTimers]);

  const showToast = useCallback(
    (
      messageOrOptions: string | MobileToastOptions,
      toneArg?: MobileToastTone,
      extraOptions?: Omit<MobileToastOptions, 'message' | 'tone'>
    ): MobileToastHandle => {
      const normalized: MobileToastOptions =
        typeof messageOrOptions === 'string'
          ? {
              message: messageOrOptions,
              tone: toneArg ?? 'default',
              ...extraOptions
            }
          : messageOrOptions;

      const message = normalized.message;
      const tone = normalized.tone ?? 'default';
      const duration = normalized.duration ?? 2000;
      const allowMultiple = Boolean(normalized.allowMultiple);
      const maskClickable = normalized.maskClickable ?? true;

      seqRef.current += 1;
      const id = seqRef.current;
      const entry: ToastEntry = { id, message, tone, maskClickable };

      if (!allowMultiple) {
        clearAllTimers();
        setToasts([entry]);
      } else {
        setToasts((prev) => [...prev.slice(-2), entry]);
      }

      if (duration > 0) {
        const timer = window.setTimeout(() => {
          closeById(id);
        }, duration);
        timersRef.current.set(id, timer);
      }

      return {
        close: () => closeById(id)
      };
    },
    [clearAllTimers, closeById]
  ) as ShowToastFn;

  const blockClicks = toasts.some((item) => !item.maskClickable);

  const toastNode =
    overlayRoot && toasts.length > 0
      ? createPortal(
          <>
            {blockClicks ? (
              <div
                aria-hidden="true"
                data-toast-mask="true"
                className="pointer-events-auto absolute inset-0 z-[var(--m-z-toast)] bg-transparent"
              />
            ) : null}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[var(--m-z-toast)] flex flex-col items-center gap-2 px-4 pt-4">
              {toasts.map((item) => (
                <div
                  key={item.id}
                  role="status"
                  data-toast-tone={item.tone}
                  className={cn(
                    'mobile-overlay-surface inline-flex max-w-full items-center gap-1.5 rounded-m-pill border px-4 py-2 m-type-meta font-medium shadow-m-elevated',
                    resolveToneClass(item.tone)
                  )}
                >
                  {renderToneIcon(item.tone)}
                  <span>{item.message}</span>
                </div>
              ))}
            </div>
          </>,
          overlayRoot
        )
      : null;

  return (
    <MobileToastContext.Provider value={{ showToast, toast: showToast, clearToasts }}>
      {children}
      {toastNode}
    </MobileToastContext.Provider>
  );
}

export function useMobileToast(): MobileToastContextValue {
  return useContext(MobileToastContext);
}
