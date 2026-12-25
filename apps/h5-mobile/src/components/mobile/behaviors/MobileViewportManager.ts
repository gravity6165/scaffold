import { useCallback, useEffect, useState } from 'react';

export const MOBILE_VIEWPORT_EVENT = 'mobile-visual-viewport-change';

export interface MobileViewportState {
  keyboardInset: number;
  isKeyboardOpen: boolean;
  ensureElementVisible: (el: HTMLElement | null) => void;
}

function readVisualViewportInset(): number {
  if (typeof window === 'undefined' || !window.visualViewport) {
    return 0;
  }
  const vv = window.visualViewport;
  return Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
}

export function ensureElementVisibleInScroll(el: HTMLElement | null): void {
  if (!el || typeof window === 'undefined') {
    return;
  }
  window.requestAnimationFrame(() => {
    try {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch {
      el.scrollIntoView();
    }
  });
}

export function useMobileViewport(): MobileViewportState {
  const [keyboardInset, setKeyboardInset] = useState<number>(() => readVisualViewportInset());

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const syncFromVisualViewport = () => {
      setKeyboardInset(readVisualViewportInset());
    };

    const onCustomViewportEvent = (event: Event) => {
      const custom = event as CustomEvent<{ keyboardInset?: number }>;
      const raw = custom.detail?.keyboardInset;
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        setKeyboardInset(Math.max(0, Math.round(raw)));
      } else {
        syncFromVisualViewport();
      }
    };

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncFromVisualViewport);
      vv.addEventListener('scroll', syncFromVisualViewport);
    }
    window.addEventListener(MOBILE_VIEWPORT_EVENT, onCustomViewportEvent);

    return () => {
      if (vv) {
        vv.removeEventListener('resize', syncFromVisualViewport);
        vv.removeEventListener('scroll', syncFromVisualViewport);
      }
      window.removeEventListener(MOBILE_VIEWPORT_EVENT, onCustomViewportEvent);
    };
  }, []);

  const ensureElementVisible = useCallback((el: HTMLElement | null) => {
    ensureElementVisibleInScroll(el);
  }, []);

  return {
    keyboardInset,
    isKeyboardOpen: keyboardInset > 0,
    ensureElementVisible
  };
}

export function useBodyScrollLock(locked: boolean): void {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') {
      return undefined;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [locked]);
}
