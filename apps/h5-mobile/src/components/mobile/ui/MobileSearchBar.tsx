import React, { useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { useMobileViewport } from '../behaviors/MobileViewportManager';

export interface MobileSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  testId?: string;
  onSearch?: (value: string) => void;
  className?: string;
}

export function MobileSearchBar({
  value,
  onChange,
  placeholder = '输入关键词搜索',
  testId,
  onSearch,
  className = ''
}: MobileSearchBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isComposing, setIsComposing] = useState(false);
  const { ensureElementVisible } = useMobileViewport();

  return (
    <div
      className={cn(
        'flex min-h-[44px] items-center gap-2 rounded-m-control border border-m-border bg-m-inset px-3',
        className
      )}
    >
      <Search className="h-4 w-4 shrink-0 text-m-tertiary" />
      <Input
        ref={inputRef}
        type="text"
        value={value}
        placeholder={placeholder}
        data-testid={testId}
        data-mobile-interactive="true"
        onChange={(e) => onChange(e.target.value)}
        onCompositionStart={() => setIsComposing(true)}
        onCompositionEnd={() => setIsComposing(false)}
        onFocus={() => ensureElementVisible(inputRef.current)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !isComposing && onSearch) {
            onSearch(value);
          }
        }}
        className="h-auto min-h-[44px] min-w-0 flex-1 border-0 bg-transparent px-0 m-type-body text-m-primary shadow-none focus-visible:ring-0"
      />
      {value ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="清空搜索"
          data-mobile-interactive="true"
          onClick={() => onChange('')}
          className="h-7 w-7 shrink-0 rounded-full bg-m-surface-3 p-0 text-m-secondary hover:bg-m-surface-3"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      ) : null}
    </div>
  );
}
