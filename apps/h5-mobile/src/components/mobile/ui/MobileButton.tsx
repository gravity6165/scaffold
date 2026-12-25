import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type MobileButtonTone = 'primary' | 'default' | 'danger' | 'ghost';
export type MobileButtonSize = 'large' | 'medium' | 'small';

export interface MobileButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: MobileButtonTone;
  size?: MobileButtonSize;
  loading?: boolean | 'auto';
  loadingText?: string;
  block?: boolean;
}

const TONE_TO_VARIANT = {
  primary: 'default',
  default: 'outline',
  danger: 'destructive',
  ghost: 'ghost'
} as const;

const SIZE_CLASSES: Record<MobileButtonSize, string> = {
  large: 'h-12 min-h-[48px] px-5 text-[15px] font-semibold',
  medium: 'h-11 min-h-[44px] px-4 text-[14px] font-medium',
  small: 'h-11 min-h-[44px] px-3 text-[13px] font-medium'
};

export function MobileButton({
  tone = 'default',
  size = 'medium',
  loading = false,
  loadingText,
  block = false,
  disabled,
  className = '',
  style,
  type = 'button',
  onClick,
  children,
  ...rest
}: MobileButtonProps) {
  const [autoLoading, setAutoLoading] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const isLoading = loading === 'auto' ? autoLoading : Boolean(loading);
  const isDisabled = Boolean(disabled || isLoading);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      return;
    }
    const ret = onClick?.(event) as unknown;
    if (loading === 'auto' && ret && typeof (ret as PromiseLike<unknown>).then === 'function') {
      setAutoLoading(true);
      Promise.resolve(ret).then(
        () => {
          if (mountedRef.current) {
            setAutoLoading(false);
          }
        },
        () => {
          if (mountedRef.current) {
            setAutoLoading(false);
          }
        }
      );
    }
  };

  return (
    <Button
      type={type}
      variant={TONE_TO_VARIANT[tone]}
      disabled={isDisabled}
      aria-busy={isLoading ? 'true' : undefined}
      data-mobile-interactive="true"
      onClick={handleClick}
      className={cn(SIZE_CLASSES[size], block && 'w-full', className)}
      style={style}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
      {isLoading && loadingText ? loadingText : children}
    </Button>
  );
}
