import React from 'react';
import { Moon, RotateCcw, Smartphone, Sun, Tablet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  MOBILE_CATALOG_CATEGORIES,
  findCategoryByPageId,
  type CatalogCategoryId,
  type CatalogPageId
} from '@/components/mobile/MobileCatalogRail';
import { cn } from '@/lib/utils';
import type { DesktopDeviceMode } from './devicePresets';
import { BRAND_PRESETS, type BrandKey, type ThemeMode } from '../store/h5Store';

export type { DesktopDeviceMode };

interface DeviceToolbarProps {
  mode: DesktopDeviceMode;
  onChangeMode: (mode: DesktopDeviceMode) => void;
  brand: BrandKey;
  onChangeBrand: (brand: BrandKey) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onResetDemoData: () => void;
  activePageId?: CatalogPageId;
  onSelectPage?: (pageId: CatalogPageId) => void;
  showCascadingCatalog?: boolean;
}

export function DeviceToolbar({
  mode,
  onChangeMode,
  brand,
  onChangeBrand,
  theme,
  onChangeTheme,
  onResetDemoData,
  activePageId = 'workspace',
  onSelectPage,
  showCascadingCatalog = false
}: DeviceToolbarProps) {
  const isDark = theme === 'dark';
  const currentCategory = findCategoryByPageId(activePageId);

  const handleCategoryChange = (catId: string) => {
    const nextCat = MOBILE_CATALOG_CATEGORIES.find((c) => c.id === (catId as CatalogCategoryId));
    if (nextCat && nextCat.items.length > 0 && onSelectPage) {
      onSelectPage(nextCat.items[0].id);
    }
  };

  const renderModeBtn = (target: DesktopDeviceMode, testId: string, label: string, icon: React.ReactNode) => {
    const active = mode === target;
    return (
      <Button
        type="button"
        variant={active ? 'default' : 'ghost'}
        size="sm"
        data-testid={testId}
        onClick={() => onChangeMode(target)}
        aria-pressed={active}
        className={cn(
          'h-8 gap-1.5 rounded-full px-3 text-sm font-medium',
          active
            ? 'bg-brand text-white'
            : 'bg-transparent text-m-secondary hover:text-m-primary'
        )}
      >
        {icon}
        <span>{label}</span>
      </Button>
    );
  };

  return (
    <div className="flex w-full max-w-full min-w-0 shrink-0 items-center justify-center px-3 pt-3 pb-1">
      <div
        data-testid="device-toolbar"
        className="inline-flex max-w-full min-w-0 flex-wrap items-center justify-center gap-2 rounded-2xl border border-m-border bg-m-chrome px-2.5 py-1.5 text-m-primary shadow-sm backdrop-blur-md"
      >
        <div className="inline-flex min-w-0 items-center gap-0.5">
          {renderModeBtn('device-slab', 'device-switch-slab', '直板机', <Smartphone className="h-3.5 w-3.5" />)}
          {renderModeBtn('device-fold', 'device-switch-fold', '折叠屏', <Tablet className="h-3.5 w-3.5" />)}
        </div>

        {showCascadingCatalog && onSelectPage ? (
          <div className="inline-flex min-w-0 flex-wrap items-center justify-center gap-1.5 sm:border-l sm:border-m-border sm:pl-2">
            <Select value={currentCategory.id} onValueChange={handleCategoryChange}>
              <SelectTrigger data-testid="h5-catalog-category-select" aria-label="页面分类" className="min-w-[88px] max-w-full">
                <SelectValue placeholder="页面分类" />
              </SelectTrigger>
              <SelectContent>
                {MOBILE_CATALOG_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={activePageId} onValueChange={(v) => onSelectPage(v as CatalogPageId)}>
              <SelectTrigger data-testid="h5-catalog-page-select" aria-label="典型页面" className="min-w-[88px] max-w-full">
                <SelectValue placeholder="选择页面" />
              </SelectTrigger>
              <SelectContent>
                {currentCategory.items.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="inline-flex min-w-0 items-center sm:border-l sm:border-m-border sm:pl-2">
          <Select value={brand} onValueChange={(v) => onChangeBrand(v as BrandKey)}>
            <SelectTrigger
              data-testid="h5-brand-select"
              aria-label="主题色"
              className="min-w-[88px] max-w-full"
            >
              <SelectValue placeholder="主题色" />
            </SelectTrigger>
            <SelectContent>
              {BRAND_PRESETS.map((item) => (
                <SelectItem
                  key={item.id}
                  value={item.id}
                  data-testid={`h5-brand-${item.id}`}
                >
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      data-brand={item.id}
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand"
                    />
                    <span>{item.label}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="inline-flex min-w-0 items-center gap-0.5 sm:border-l sm:border-m-border sm:pl-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="h5-theme-light"
            aria-label="浅色模式"
            aria-pressed={!isDark}
            onClick={() => onChangeTheme('light')}
            className={cn(
              'h-8 gap-1 rounded-full px-2.5 text-sm font-medium',
              !isDark
                ? 'bg-brand-soft text-brand hover:bg-brand-soft'
                : 'bg-transparent text-m-secondary'
            )}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>浅色</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="h5-theme-dark"
            aria-label="深色模式"
            aria-pressed={isDark}
            onClick={() => onChangeTheme('dark')}
            className={cn(
              'h-8 gap-1 rounded-full px-2.5 text-sm font-medium',
              isDark
                ? 'bg-brand-soft text-brand hover:bg-brand-soft'
                : 'bg-transparent text-m-secondary'
            )}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>深色</span>
          </Button>
        </div>

        <div className="min-w-0 sm:border-l sm:border-m-border sm:pl-2">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            data-testid="h5-reset-demo-data"
            onClick={onResetDemoData}
            className="h-8 gap-1 rounded-full border-transparent bg-h5-danger-soft px-2.5 text-sm font-medium text-h5-danger hover:opacity-90"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>重置数据</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
