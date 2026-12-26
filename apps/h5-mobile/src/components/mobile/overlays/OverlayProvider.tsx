import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

interface OverlayContextValue {
  root: HTMLDivElement | null;
  stackCount: number;
  registerOverlay: () => number;
  unregisterOverlay: (token: number) => void;
  clearOverlays: () => void;
}

const OverlayContext = createContext<OverlayContextValue>({
  root: null,
  stackCount: 0,
  registerOverlay: () => 0,
  unregisterOverlay: () => undefined,
  clearOverlays: () => undefined
});

export function OverlayProvider({
  root,
  children
}: {
  root: HTMLDivElement | null;
  children: React.ReactNode;
}) {
  const [stack, setStack] = useState<number[]>([]);
  const seqRef = useRef<number>(0);

  const registerOverlay = useCallback(() => {
    seqRef.current += 1;
    const token = seqRef.current;
    setStack((prev) => [...prev, token]);
    return token;
  }, []);

  const unregisterOverlay = useCallback((token: number) => {
    setStack((prev) => prev.filter((item) => item !== token));
  }, []);

  const clearOverlays = useCallback(() => {
    setStack([]);
  }, []);

  const value = useMemo<OverlayContextValue>(
    () => ({
      root,
      stackCount: stack.length,
      registerOverlay,
      unregisterOverlay,
      clearOverlays
    }),
    [root, stack.length, registerOverlay, unregisterOverlay, clearOverlays]
  );

  return <OverlayContext.Provider value={value}>{children}</OverlayContext.Provider>;
}

export function useOverlayRoot(): HTMLDivElement | null {
  return useContext(OverlayContext).root;
}

export function useOverlayStack() {
  const ctx = useContext(OverlayContext);
  return {
    stackCount: ctx.stackCount,
    hasOpenOverlay: ctx.stackCount > 0,
    registerOverlay: ctx.registerOverlay,
    unregisterOverlay: ctx.unregisterOverlay,
    clearOverlays: ctx.clearOverlays
  };
}
