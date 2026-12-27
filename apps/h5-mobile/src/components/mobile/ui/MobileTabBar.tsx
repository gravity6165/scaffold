import React from 'react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export interface MobileTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  activeIcon?: React.ReactNode;
  badge?: number;
  testId?: string;
}

export interface MobileTabBarProps {
  items: MobileTabItem[];
  activeId?: string;
  onChange?: (id: string) => void;
  testId?: string;
  className?: string;
}

export function MobileTabBar({
  items,
  activeId,
  onChange,
  testId = 'h5-bottom-bar',
  className = ''
}: MobileTabBarProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <nav
      data-testid={testId}
      className={cn(
        'safe-pb shrink-0 border-t border-m-divider bg-m-chrome px-2 pt-1.5',
        className
      )}
    >
      <Tabs
        value={activeId ?? items[0].id}
        onValueChange={(nextId) => onChange?.(nextId)}
        className="w-full"
      >
        <TabsList className="flex w-full rounded-none border-0 bg-transparent p-0">
          {items.map((tab) => {
            const active = tab.id === activeId;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                data-testid={tab.testId || `h5-tab-${tab.id}`}
                data-mobile-interactive="true"
                aria-current={active ? 'page' : undefined}
                onClick={() => onChange?.(tab.id)}
                className={cn(
                  'relative flex min-h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-none bg-transparent py-1 transition-opacity focus:outline-none focus-visible:outline-none focus-visible:ring-0 active:opacity-75 data-[state=active]:bg-transparent data-[state=active]:shadow-none',
                  active
                    ? 'text-brand data-[state=active]:text-brand'
                    : 'text-m-secondary data-[state=active]:text-m-secondary'
                )}
              >
                <span className="relative inline-flex items-center justify-center">
                  {active && tab.activeIcon ? tab.activeIcon : tab.icon}
                  {typeof tab.badge === 'number' && tab.badge > 0 ? (
                    <span
                      data-tabbar-badge="true"
                      className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-h5-danger px-1 text-xs font-semibold leading-none text-white tabular-nums"
                    >
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </span>
                  ) : null}
                </span>
                <span
                  className={cn(
                    'text-11 leading-none',
                    active ? 'font-semibold' : 'font-medium'
                  )}
                >
                  {tab.label}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>
    </nav>
  );
}
