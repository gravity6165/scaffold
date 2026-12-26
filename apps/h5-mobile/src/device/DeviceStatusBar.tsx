import React from 'react';
import type { DevicePreset } from './devicePresets';

export type DeviceSurfaceTone = 'light' | 'dark' | 'chrome';

interface DeviceStatusBarProps {
  preset: DevicePreset;
  theme: 'light' | 'dark';
  surfaceTone?: DeviceSurfaceTone;
}

export function DeviceStatusBar({ preset, theme, surfaceTone = 'chrome' }: DeviceStatusBarProps) {
  const isDarkSurface = surfaceTone === 'dark' || (surfaceTone === 'chrome' && theme === 'dark');
  const ink = isDarkSurface ? '#f5f7fa' : '#181c24';
  const surfaceClass = surfaceTone === 'dark'
    ? 'bg-[#191b1f]'
    : surfaceTone === 'light'
      ? 'bg-white'
      : 'bg-[var(--m-chrome-bg)]';
  const inkClass = isDarkSurface ? 'text-[#f5f7fa]' : 'text-[#181c24]';

  return (
    <div
      data-testid="device-status-bar"
      className={`relative flex h-11 shrink-0 select-none items-center justify-between px-6 ${surfaceClass} ${inkClass}`}
    >
      <span className="text-base font-semibold tracking-tight tabular-nums">9:41</span>

      {preset.showDynamicIsland ? (
        <div
          className="absolute left-1/2 top-2.5 flex h-[30px] w-[108px] -translate-x-1/2 items-center justify-end rounded-full bg-neutral-950 pr-2.5 shadow-sm ring-1 ring-neutral-800/60"
        >
          <span
            className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-neutral-900 ring-1 ring-neutral-700/50"
          >
            <span
              className="relative h-2 w-2 rounded-full bg-radial ring-1 ring-neutral-600/40"
              style={{
                background: 'radial-gradient(circle at 34% 32%, #4c7ab8 0%, #1c3558 34%, #09101c 70%, #04060b 100%)'
              }}
            >
              <span
                className="absolute left-[1.5px] top-[1.5px] h-[2px] w-[2px] rounded-full bg-sky-200/50"
              />
            </span>
          </span>
        </div>
      ) : null}

      <div className="flex items-center gap-1.5">
        <svg width="16" height="11" viewBox="0 0 16 11" fill="none" aria-hidden="true">
          <rect x="0.5" y="7" width="2.6" height="3.5" rx="0.8" fill={ink} />
          <rect x="4.3" y="5" width="2.6" height="5.5" rx="0.8" fill={ink} />
          <rect x="8.1" y="2.8" width="2.6" height="7.7" rx="0.8" fill={ink} />
          <rect x="11.9" y="0.6" width="2.6" height="9.9" rx="0.8" fill={ink} />
        </svg>

        <svg width="15" height="11" viewBox="0 0 15 11" fill="none" aria-hidden="true">
          <path d="M1.2 3.4C4.7 0.2 10.3 0.2 13.8 3.4" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M3.6 6C5.8 4 9.2 4 11.4 6" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="7.5" cy="9.2" r="1.4" fill={ink} />
        </svg>

        <svg width="24" height="12" viewBox="0 0 24 12" fill="none" aria-hidden="true">
          <rect x="0.6" y="1" width="19.8" height="10" rx="2.8" stroke={ink} strokeOpacity="0.4" strokeWidth="1" />
          <rect x="2.2" y="2.6" width="16.6" height="6.8" rx="1.6" fill={ink} />
          <path d="M21.8 4.2V7.8C22.7 7.4 23.2 6.8 23.2 6C23.2 5.2 22.7 4.6 21.8 4.2Z" fill={ink} fillOpacity="0.45" />
        </svg>
      </div>
    </div>
  );
}

export function DeviceHomeIndicator({
  theme,
  surfaceTone = 'chrome'
}: {
  theme: 'light' | 'dark';
  surfaceTone?: DeviceSurfaceTone;
}) {
  const isDarkSurface = surfaceTone === 'dark' || (surfaceTone === 'chrome' && theme === 'dark');
  const surfaceClass = surfaceTone === 'dark'
    ? 'bg-[#191b1f]'
    : surfaceTone === 'light'
      ? 'bg-white'
      : 'bg-[var(--m-chrome-bg)]';
  const barClass = isDarkSurface ? 'bg-white/30' : 'bg-[#1f2329]/[0.22]';

  return (
    <div
      data-testid="device-home-indicator"
      className={`pointer-events-none flex h-5 shrink-0 items-center justify-center ${surfaceClass}`}
    >
      <span className={`h-1 w-32 rounded-full ${barClass}`} />
    </div>
  );
}
