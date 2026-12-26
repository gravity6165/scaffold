import React from 'react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;

interface SheetPortalProps extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Portal> {
  container?: HTMLElement | null;
}

const SheetPortal = ({ container, ...props }: SheetPortalProps) => (
  <SheetPrimitive.Portal container={container ?? undefined} {...props} />
);
SheetPortal.displayName = 'SheetPortal';

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    ref={ref}
    className={cn(
      'pointer-events-auto absolute inset-0 z-[var(--m-z-overlay)] bg-black/40',
      className
    )}
    {...props}
  />
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

const sheetVariants = cva(
  'mobile-overlay-surface pointer-events-auto absolute z-[var(--m-z-overlay)] flex flex-col border-[var(--m-border-default)] bg-[var(--m-surface-elevated)] text-[var(--m-text-primary)] shadow-[var(--m-shadow-elevated)] outline-none',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 border-b rounded-b-m-sheet',
        bottom: 'inset-x-0 bottom-0 border-t rounded-t-m-sheet',
        left: 'inset-y-0 left-0 h-full w-3/4 max-w-[320px] border-r',
        right: 'inset-y-0 right-0 h-full w-3/4 max-w-[320px] border-l'
      }
    },
    defaultVariants: {
      side: 'bottom'
    }
  }
);

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {
  container?: HTMLElement | null;
  hideClose?: boolean;
}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = 'bottom', className, children, container, hideClose = false, ...props }, ref) => (
  <SheetPortal container={container}>
    <SheetOverlay />
    <SheetPrimitive.Content
      ref={ref}
      className={cn(sheetVariants({ side }), className)}
      {...props}
    >
      {children}
      {hideClose ? null : (
        <SheetPrimitive.Close
          aria-label="关闭弹窗"
          className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-[var(--m-text-secondary)] transition-colors hover:bg-[var(--m-surface-inset)]"
        >
          <X className="h-4 w-4" />
        </SheetPrimitive.Close>
      )}
    </SheetPrimitive.Content>
  </SheetPortal>
));
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col gap-1 px-4 pt-4 pb-2', className)} {...props} />
);
SheetHeader.displayName = 'SheetHeader';

const SheetFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      'shrink-0 border-t border-[var(--m-border-default)] bg-[var(--m-surface-elevated)] px-4 py-3',
      className
    )}
    {...props}
  />
);
SheetFooter.displayName = 'SheetFooter';

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn('m-type-title text-[var(--m-text-primary)]', className)}
    {...props}
  />
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn('m-type-micro text-[var(--m-text-secondary)]', className)}
    {...props}
  />
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription
};
