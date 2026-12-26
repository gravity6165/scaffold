import React, { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { useOverlayRoot, useOverlayStack } from './OverlayProvider';

export interface MobileActionItem {
  id: string;
  label: string;
  destructive?: boolean;
  disabled?: boolean;
  onSelect: () => void;
}

export interface MobileActionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  actions: MobileActionItem[];
  cancelLabel?: string;
  testId?: string;
}

export function MobileActionSheet({
  open,
  onOpenChange,
  title = '选择操作',
  description,
  actions,
  cancelLabel = '取消',
  testId = 'mobile-action-sheet'
}: MobileActionSheetProps) {
  const overlayRoot = useOverlayRoot();
  const { registerOverlay, unregisterOverlay } = useOverlayStack();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const token = registerOverlay();
    return () => unregisterOverlay(token);
  }, [open, registerOverlay, unregisterOverlay]);

  if (!overlayRoot) {
    return null;
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal>
      <SheetContent
        side="bottom"
        container={overlayRoot}
        hideClose
        data-testid={testId}
        className="z-[var(--m-z-action-sheet)] gap-2 border-0 bg-transparent p-3 shadow-none"
      >
        <div className="overflow-hidden rounded-m-sheet border border-m-border bg-m-elevated shadow-m-elevated">
          <div className="border-b border-m-border px-4 py-3 text-center">
            <SheetTitle className="m-type-meta font-semibold text-m-secondary">
              {title}
            </SheetTitle>
            <SheetDescription className={description ? 'mt-0.5 m-type-micro text-m-tertiary' : 'sr-only'}>
              {description || title}
            </SheetDescription>
          </div>
          {actions.map((action, idx) => (
            <Button
              key={action.id}
              type="button"
              variant="ghost"
              disabled={action.disabled}
              data-mobile-interactive="true"
              onClick={() => {
                onOpenChange(false);
                action.onSelect();
              }}
              className={cn(
                'flex h-auto min-h-[48px] w-full items-center justify-center rounded-none border-0 px-4 m-type-body font-medium transition-opacity active:opacity-75 disabled:opacity-45',
                idx > 0 && 'border-t border-m-border',
                action.destructive ? 'text-h5-danger hover:text-h5-danger' : 'text-m-primary'
              )}
            >
              {action.label}
            </Button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          data-mobile-interactive="true"
          onClick={() => onOpenChange(false)}
          className="flex h-auto min-h-[48px] w-full items-center justify-center rounded-m-sheet border border-m-border bg-m-elevated px-4 m-type-body font-semibold text-m-primary shadow-m-elevated transition-opacity active:opacity-75"
        >
          {cancelLabel}
        </Button>
      </SheetContent>
    </Sheet>
  );
}
