import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-8 w-full rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 py-1 text-[14px] leading-[22px] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] transition-colors file:border-0 file:bg-transparent file:text-[14px] file:font-normal hover:border-[var(--brand-primary)] focus-visible:outline-none focus-visible:border-[var(--brand-primary)] focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]/20 disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };
