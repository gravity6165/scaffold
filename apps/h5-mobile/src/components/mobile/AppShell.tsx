import React from 'react';
import { MobileNavBar, MobileTabBar, type MobileTabItem } from './ui';

export type BottomTabItem = MobileTabItem;

interface AppShellProps {
  orgName: string;
  roleName: string;
  worldClass?: string;
  headerRight?: React.ReactNode;
  hideNavBar?: boolean;
  showTabs?: boolean;
  isSecondary?: boolean;
  fullBleed?: boolean;
  darkSurface?: boolean;
  tabs?: BottomTabItem[];
  activeTab?: string;
  onTabChange?: (id: string) => void;
  children: React.ReactNode;
}

export function AppShell({
  orgName,
  roleName,
  worldClass = 'world-internal',
  headerRight,
  hideNavBar = false,
  showTabs = true,
  isSecondary = false,
  fullBleed = true,
  darkSurface = false,
  tabs = [],
  activeTab,
  onTabChange,
  children
}: AppShellProps) {
  const showGlobalNavBar = !isSecondary && !hideNavBar && !fullBleed;
  const showGlobalTabs = !isSecondary && showTabs && tabs.length > 0;
  return (
    <div
      data-shell-level={isSecondary ? 'L2' : 'L1'}
      className={`${worldClass} flex h-full w-full flex-col overflow-hidden ${darkSurface ? 'bg-m-immersive text-white' : 'bg-[var(--m-canvas)] text-[var(--m-text-primary)]'}`}
    >
      {showGlobalNavBar ? (
        <MobileNavBar
          title={orgName}
          subtitle={roleName}
          right={headerRight}
        />
      ) : null}

      <main className="scrollbar-none min-h-0 flex-1 overflow-hidden">
        {children}
      </main>

      {showGlobalTabs ? (
        <MobileTabBar
          items={tabs}
          activeId={activeTab}
          onChange={onTabChange}
        />
      ) : null}
    </div>
  );
}
