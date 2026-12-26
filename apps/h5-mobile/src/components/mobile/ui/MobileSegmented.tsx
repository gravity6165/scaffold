import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export interface MobileSegmentedOption<T extends string = string> {
  value: T;
  label: string;
  testId?: string;
}

export interface MobileSegmentedProps<T extends string = string> {
  options: Array<MobileSegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  block?: boolean;
  className?: string;
}

export function MobileSegmented<T extends string = string>({
  options,
  value,
  onChange,
  block = true,
  className = ''
}: MobileSegmentedProps<T>) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as T)} className={cn(block ? 'w-full' : 'inline-flex', className)}>
      <TabsList
        className={cn(
          'gap-1 rounded-xl bg-m-inset p-1',
          block ? 'flex w-full' : 'inline-flex overflow-x-auto scrollbar-none'
        )}
      >
        {options.map((opt) => (
          <TabsTrigger
            key={opt.value}
            value={opt.value}
            data-testid={opt.testId}
            data-mobile-interactive="true"
            className={cn(
              'min-h-[44px] rounded-lg text-m-secondary data-[state=active]:bg-m-surface data-[state=active]:font-semibold data-[state=active]:text-m-primary data-[state=active]:shadow-sm',
              block ? 'min-w-0 flex-1' : 'shrink-0'
            )}
          >
            {opt.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
