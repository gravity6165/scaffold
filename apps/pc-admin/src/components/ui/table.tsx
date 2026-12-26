import * as React from 'react';
import { cn } from '@/lib/utils';

export const Table = React.forwardRef<HTMLTableElement, React.HTMLAttributes<HTMLTableElement>>(
  ({ className, ...rest }, ref) => (
    <div className="relative w-full overflow-auto">
      <table ref={ref} className={cn('w-full caption-bottom text-[14px] leading-[22px]', className)} {...rest} />
    </div>
  )
);
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...rest }, ref) => (
  <thead
    ref={ref}
    className={cn('bg-[var(--surface-subtle)] text-[14px] font-semibold [&_tr]:border-b [&_tr]:border-[var(--border-split)]', className)}
    {...rest}
  />
));
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(
  ({ className, ...rest }, ref) => (
    <tbody ref={ref} className={cn('[&_tr:last-child]:border-0', className)} {...rest} />
  )
);
TableBody.displayName = 'TableBody';

export const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...rest }, ref) => (
  <tfoot
    ref={ref}
    className={cn('border-t border-[var(--border-split)] bg-[var(--surface-subtle)] font-semibold', className)}
    {...rest}
  />
));
TableFooter.displayName = 'TableFooter';

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...rest }, ref) => (
    <tr
      ref={ref}
      className={cn(
        'group border-b border-[var(--border-split)] transition-colors hover:bg-[var(--surface-subtle)] data-[state=selected]:bg-[var(--brand-primary-soft)]',
        className
      )}
      {...rest}
    />
  )
);
TableRow.displayName = 'TableRow';

export const TableHead = React.forwardRef<HTMLTableCellElement, React.ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...rest }, ref) => (
    <th
      ref={ref}
      className={cn(
        "relative px-4 py-3 text-left align-middle text-[14px] leading-[22px] font-semibold text-[var(--text-primary)] whitespace-nowrap [&:not(:last-child)]:after:content-[''] [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:top-1/2 [&:not(:last-child)]:after:-translate-y-1/2 [&:not(:last-child)]:after:h-[1.6em] [&:not(:last-child)]:after:w-px [&:not(:last-child)]:after:bg-[var(--border-split)] [&:not(:last-child)]:after:pointer-events-none",
        className
      )}
      {...rest}
    />
  )
);
TableHead.displayName = 'TableHead';

export const TableCell = React.forwardRef<HTMLTableCellElement, React.TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...rest }, ref) => (
    <td
      ref={ref}
      className={cn('px-4 py-3 align-middle text-[14px] leading-[22px] text-[var(--text-primary)]', className)}
      {...rest}
    />
  )
);
TableCell.displayName = 'TableCell';

export const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...rest }, ref) => (
  <caption ref={ref} className={cn('mt-4 text-[14px] leading-[22px] text-[var(--text-secondary)]', className)} {...rest} />
));
TableCaption.displayName = 'TableCaption';
