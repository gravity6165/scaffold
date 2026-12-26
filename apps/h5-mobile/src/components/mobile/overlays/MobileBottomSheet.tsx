import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle
} from '@/components/ui/drawer';
import { cn } from '@/lib/utils';
import { useOverlayRoot, useOverlayStack } from './OverlayProvider';
import { useMobileViewport } from '../behaviors/MobileViewportManager';

export type MobileSheetHeightMode = 'content' | 'half' | 'full';

export interface MobileBottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  heightMode?: MobileSheetHeightMode;
  testId?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

const HEIGHT_CLASS: Record<MobileSheetHeightMode, string> = {
  content: 'max-h-[82%]',
  half: 'h-[56%] max-h-[82%]',
  full: 'h-[88%] max-h-[92%]'
};

export function MobileBottomSheet({
  open,
  onOpenChange,
  title,
  description,
  heightMode = 'content',
  testId = 'mobile-bottom-sheet',
  children,
  footer
}: MobileBottomSheetProps) {
  const overlayRoot = useOverlayRoot();
  const { registerOverlay, unregisterOverlay } = useOverlayStack();
  const { keyboardInset, ensureElementVisible } = useMobileViewport();
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const dragStartYRef = useRef<number | null>(null);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button')) {
      return;
    }
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleHeaderPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) {
      return;
    }
    const deltaY = e.clientY - dragStartYRef.current;
    dragStartYRef.current = null;
    if (deltaY > 100) {
      onOpenChange(false);
    }
  };

  const handleHeaderPointerCancel = () => {
    dragStartYRef.current = null;
  };

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const token = registerOverlay();
    return () => unregisterOverlay(token);
  }, [open, registerOverlay, unregisterOverlay]);

  useEffect(() => {
    if (!open || keyboardInset <= 0 || !bodyRef.current) {
      return;
    }
    const active = document.activeElement;
    if (active instanceof HTMLElement && bodyRef.current.contains(active)) {
      ensureElementVisible(active);
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [open, keyboardInset, ensureElementVisible]);

  if (!overlayRoot) {
    return null;
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false} dismissible closeThreshold={0.15} modal>
      <DrawerContent
        container={overlayRoot}
        data-testid={testId}
        onCloseAutoFocus={(e) => {
          if (openerRef.current && openerRef.current.isConnected) {
            e.preventDefault();
            openerRef.current.focus();
          }
        }}
        className={cn(
          HEIGHT_CLASS[heightMode],
          keyboardInset > 0 && 'max-h-[calc(100%-12px)]'
        )}
        style={keyboardInset > 0 ? { paddingBottom: keyboardInset } : undefined}
      >
        <DrawerHeader
          data-testid="mobile-bottom-sheet-handle"
          className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
          onPointerDown={handleHeaderPointerDown}
          onPointerUp={handleHeaderPointerUp}
          onPointerCancel={handleHeaderPointerCancel}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <DrawerTitle>{title}</DrawerTitle>
              <DrawerDescription className={description ? 'truncate' : 'sr-only'}>
                {description || title}
              </DrawerDescription>
            </div>
            <DrawerClose
              data-mobile-interactive="true"
              aria-label="关闭弹窗"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-m-secondary transition-colors hover:bg-m-inset"
            >
              <X className="h-4 w-4" />
            </DrawerClose>
          </div>
        </DrawerHeader>

        <div
          ref={bodyRef}
          data-testid="mobile-bottom-sheet-body"
          className="min-h-0 flex-1 overflow-y-auto px-4 pb-4"
        >
          {children}
        </div>

        {footer ? <DrawerFooter>{footer}</DrawerFooter> : null}
      </DrawerContent>
    </Drawer>
  );
}
