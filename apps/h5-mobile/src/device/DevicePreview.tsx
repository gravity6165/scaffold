import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useIsMobile } from '@/hooks/useIsMobile';
import {
  MobileCatalogRail,
  type CatalogPageId
} from '@/components/mobile/MobileCatalogRail';
import { DEVICE_PRESETS, type DesktopDeviceMode } from './devicePresets';
import { DeviceHomeIndicator, DeviceStatusBar } from './DeviceStatusBar';
import { DeviceToolbar } from './DeviceToolbar';
import { DirectorConsole } from './DirectorConsole';
import { OverlayProvider, useOverlayStack } from '../components/mobile/overlays/OverlayProvider';
import type { BrandKey, ThemeMode } from '../store/h5Store';

export type PreviewMode = DesktopDeviceMode | 'native';

interface DevicePreviewProps {
  theme: ThemeMode;
  brand: BrandKey;
  desktopMode: DesktopDeviceMode;
  onChangeDesktopMode: (mode: DesktopDeviceMode) => void;
  onChangeBrand: (brand: BrandKey) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onResetDemoData: () => void;
  activePageId: CatalogPageId;
  onSelectPage: (pageId: CatalogPageId) => void;
  onOpenLogin?: () => void;
  onOpenSettings?: () => void;
  floatingOutside?: React.ReactNode;
  hideGalleryChrome?: boolean;
  rightPanel?: React.ReactNode;
  children: React.ReactNode;
}

function ViewportBodyGuard({
  className,
  children
}: {
  className: string;
  children: React.ReactNode;
}) {
  const { hasOpenOverlay } = useOverlayStack();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    if (hasOpenOverlay) {
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('inert', '');
    } else {
      el.removeAttribute('aria-hidden');
      el.removeAttribute('inert');
    }
  }, [hasOpenOverlay]);

  return (
    <div ref={ref} data-testid="mobile-page-root" className={className}>
      {children}
    </div>
  );
}

export function DevicePreview({
  theme,
  brand,
  desktopMode,
  onChangeDesktopMode,
  onChangeBrand,
  onChangeTheme,
  onResetDemoData,
  activePageId,
  onSelectPage,
  onOpenLogin,
  onOpenSettings,
  floatingOutside,
  hideGalleryChrome = false,
  rightPanel,
  children
}: DevicePreviewProps) {
  const isNative = useIsMobile(640);
  const isNarrow = useIsMobile(1024);
  const [overlayRoot, setOverlayRoot] = useState<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() => {
    if (typeof window === 'undefined') {
      return { width: 960, height: 800 };
    }
    return {
      width: Math.max(320, window.innerWidth - 280),
      height: Math.max(480, window.innerHeight - 96)
    };
  });

  useLayoutEffect(() => {
    if (isNative || !stageRef.current || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const el = stageRef.current;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize((prev) =>
          prev.width === rect.width && prev.height === rect.height
            ? prev
            : { width: rect.width, height: rect.height }
        );
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNative]);

  const resolvedDesktopMode: DesktopDeviceMode = desktopMode === 'device-fold' ? 'device-fold' : 'device-slab';
  const mode: PreviewMode = isNative ? 'native' : resolvedDesktopMode;
  const isDark = theme === 'dark';

  if (mode === 'native') {
    return (
      <OverlayProvider root={overlayRoot}>
        <div
          id="mobile-viewport"
          data-testid="device-viewport"
          data-device-mode="native"
          className="device-viewport relative h-dvh w-full overflow-hidden bg-[var(--m-surface-page)] text-[var(--m-text-primary)]"
        >
          <ViewportBodyGuard className="relative h-full w-full overflow-hidden">
            {children}
          </ViewportBodyGuard>
          <div
            ref={setOverlayRoot}
            id="mobile-overlay-root"
            data-testid="mobile-overlay-root"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{ zIndex: 'var(--m-z-overlay)' }}
          />
        </div>
        {floatingOutside}
      </OverlayProvider>
    );
  }

  const preset = DEVICE_PRESETS[desktopMode];
  const outerW = preset.screenWidth + preset.bezelWidth * 2;
  const outerH = preset.screenHeight + preset.bezelWidth * 2;
  const maxButtonProtrusion = preset.sideButtons.reduce(
    (max, btn) => Math.max(max, btn.thickness),
    0
  );
  const footprintW = outerW + Math.max(8, maxButtonProtrusion * 2 + 2);
  const scale = Math.max(
    0.25,
    Math.min(1, (stageSize.width - 24) / footprintW, (stageSize.height - 24) / outerH)
  );
  const scaledW = Math.round(footprintW * scale * 100) / 100;
  const scaledH = Math.round(outerH * scale * 100) / 100;
  const buttonOffset = Math.max(0, (footprintW - outerW) / 2);

  const isImmersiveDarkPage =
    activePageId === 'single-scan' ||
    activePageId === 'batch-scan-split' ||
    activePageId === 'av-meeting';
  const statusSurfaceTone = isImmersiveDarkPage ? 'dark' : 'chrome';

  const frameBgColor = isDark ? '#14171D' : '#1C1F26';
  const frameBorderColor = isDark ? 'rgba(255, 255, 255, 0.14)' : '#2E333E';
  const frameShadow = isDark
    ? '0 24px 60px rgba(0, 0, 0, 0.56), 0 6px 18px rgba(0, 0, 0, 0.36)'
    : '0 22px 54px rgba(15, 23, 42, 0.16), 0 6px 16px rgba(15, 23, 42, 0.08)';
  const viewportRimShadow = isDark
    ? 'inset 0 0 0 1px rgba(255,255,255,0.06)'
    : 'inset 0 0 0 1px rgba(15,23,42,0.08)';

  return (
    <OverlayProvider root={overlayRoot}>
      <div
        className="desktop-preview relative flex h-dvh w-full overflow-hidden"
        style={{
          backgroundColor: isDark ? '#101216' : '#E8ECF2',
          color: isDark ? '#e8eaed' : '#1f2329'
        }}
      >
        {hideGalleryChrome || isNarrow ? null : (
          <MobileCatalogRail
            activePageId={activePageId}
            onSelectPage={onSelectPage}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <DeviceToolbar
            mode={desktopMode}
            onChangeMode={onChangeDesktopMode}
            brand={brand}
            onChangeBrand={onChangeBrand}
            theme={theme}
            onChangeTheme={onChangeTheme}
            onResetDemoData={onResetDemoData}
            activePageId={activePageId}
            onSelectPage={onSelectPage}
            showCascadingCatalog={hideGalleryChrome ? false : isNarrow}
          />

          <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
            <div
              ref={stageRef}
              className="preview-stage flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-auto p-3"
            >
              <div
                className="relative shrink-0"
                style={{ width: scaledW, height: scaledH }}
              >
                <div
                  data-testid="device-frame"
                  data-device-mode={mode}
                  className="device-frame relative shrink-0 select-none"
                  style={{
                    width: outerW,
                    height: outerH,
                    padding: preset.bezelWidth,
                    borderRadius: preset.outerRadius,
                    border: `1px solid ${frameBorderColor}`,
                    backgroundColor: frameBgColor,
                    boxShadow: frameShadow,
                    marginLeft: buttonOffset * scale,
                    transform: scale === 1 ? 'none' : `scale(${scale})`,
                    transformOrigin: 'top left'
                  }}
                >
              <div
                aria-hidden="true"
                data-testid="device-side-buttons"
                className="pointer-events-none absolute inset-0"
              >
                {preset.sideButtons.map((btn) => {
                  const isLeft = btn.side === 'left';
                  return (
                    <span
                      key={`${btn.side}-${btn.top}`}
                      className={isLeft ? 'absolute rounded-l-sm' : 'absolute rounded-r-sm'}
                      style={{
                        top: btn.top,
                        height: btn.height,
                        width: btn.thickness,
                        ...(isLeft ? { left: -btn.thickness } : { right: -btn.thickness }),
                        backgroundColor: frameBgColor
                      }}
                    />
                  );
                })}

                {preset.showHingeCaps ? (
                  <>
                    <span
                      className="absolute -top-[2px] left-1/2 h-[6px] w-14 -translate-x-1/2 rounded-t-sm"
                      style={{ backgroundColor: frameBgColor }}
                    />
                    <span
                      className="absolute -bottom-[2px] left-1/2 h-[6px] w-14 -translate-x-1/2 rounded-b-sm"
                      style={{ backgroundColor: frameBgColor }}
                    />
                  </>
                ) : null}
              </div>

              <div
                className="relative h-full w-full overflow-hidden"
                style={{
                  borderRadius: preset.innerRadius + 2,
                  backgroundColor: '#000000',
                  padding: 2
                }}
              >
                <div
                  id="mobile-viewport"
                  data-testid="device-viewport"
                  data-device-mode={mode}
                  className="device-viewport relative flex h-full w-full flex-col overflow-hidden bg-[var(--m-surface-page)] text-[var(--m-text-primary)]"
                  style={{
                    borderRadius: preset.innerRadius,
                    boxShadow: viewportRimShadow
                  }}
                >
                  <DeviceStatusBar preset={preset} theme={theme} surfaceTone={statusSurfaceTone} />

                  <ViewportBodyGuard className="relative min-h-0 flex-1 overflow-hidden">
                    {children}
                  </ViewportBodyGuard>

                  <DeviceHomeIndicator theme={theme} surfaceTone={statusSurfaceTone} />

                  {preset.showCrease ? (
                    <div
                      aria-hidden="true"
                      data-testid="device-fold-crease"
                      className="pointer-events-none absolute inset-y-0 left-1/2 z-40 w-[2px] -translate-x-1/2"
                      style={{
                        backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)'
                      }}
                    />
                  ) : null}

                  <div
                    ref={setOverlayRoot}
                    id="mobile-overlay-root"
                    data-testid="mobile-overlay-root"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{ zIndex: 'var(--m-z-overlay)' }}
                  />
                </div>
              </div>
              </div>
              </div>
            </div>

            {hideGalleryChrome ? (
              rightPanel ? (
                <div className="hidden shrink-0 xl:flex xl:flex-col xl:items-end xl:justify-start xl:pr-6 xl:pt-6">
                  <div className="w-[240px]">{rightPanel}</div>
                </div>
              ) : null
            ) : (
              <div className="hidden shrink-0 xl:flex xl:flex-col xl:items-end xl:justify-start xl:pr-6 xl:pt-6">
                <DirectorConsole onOpenLogin={onOpenLogin} onOpenSettings={onOpenSettings} />
              </div>
            )}
          </div>
        </div>

        {floatingOutside}
      </div>
    </OverlayProvider>
  );
}
