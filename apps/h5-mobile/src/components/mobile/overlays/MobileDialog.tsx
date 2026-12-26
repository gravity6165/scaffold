import React, { useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useOverlayRoot, useOverlayStack } from './OverlayProvider';

export interface MobileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  testId?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}

export function MobileDialog({
  open,
  onOpenChange,
  title,
  description,
  testId,
  children,
  footer
}: MobileDialogProps) {
  const overlayRoot = useOverlayRoot();
  const { registerOverlay, unregisterOverlay } = useOverlayStack();
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const token = registerOverlay();
    return () => unregisterOverlay(token);
  }, [open, registerOverlay, unregisterOverlay]);

  if (!overlayRoot) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal>
      <DialogContent
        container={overlayRoot}
        data-testid={testId}
        onCloseAutoFocus={(e) => {
          if (openerRef.current && openerRef.current.isConnected) {
            e.preventDefault();
            openerRef.current.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className={description ? undefined : 'sr-only'}>
            {description || title}
          </DialogDescription>
        </DialogHeader>
        {children ? <div className="m-type-body">{children}</div> : null}
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}
