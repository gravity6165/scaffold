import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../../store/h5Store';
import { MobileButton, MobileSearchBar } from './ui';

export interface MobileHeroHeaderProps {
  orgName: string;
  userName?: string;
  roleName: string;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
}

export function MobileHeroHeader({
  orgName,
  userName,
  roleName,
  theme,
  onToggleTheme,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = '搜索功能、单据或门店',
  children
}: MobileHeroHeaderProps) {
  const monogram = (userName || orgName || '管').slice(0, 1);

  return (
    <header className="m-hero-surface safe-pt px-3.5 pb-2.5 pt-3">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold leading-6 tracking-tight text-[var(--m-text-primary)]">
            {orgName}
          </h1>
          <div className="mt-0.5 flex items-center gap-2 truncate text-xs text-[var(--m-text-secondary)]">
            {userName ? <span>{userName}</span> : null}
            <span>{roleName}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onToggleTheme ? (
            <MobileButton
              tone="ghost"
              size="small"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
              data-testid="h5-theme-toggle"
              className="m-hero-theme-btn px-2"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </MobileButton>
          ) : null}
          <div className="m-avatar-badge flex shrink-0 items-center justify-center text-sm font-bold">
            {monogram}
          </div>
        </div>
      </div>

      {onSearchChange ? (
        <MobileSearchBar
          value={searchValue}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          testId="h5-workspace-search"
          className="m-hero-search mb-2.5"
        />
      ) : null}

      {children}
    </header>
  );
}
