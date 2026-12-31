'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  SHENZHEN_CENTER,
  SHENZHEN_CORRIDOR_PATH,
  SHENZHEN_DISTRICTS,
  computeDistrictClusters,
  getPcAmapConfig,
  loadAmapScript,
  projectLngLat,
  statusToLabel,
  type MapSiteItem,
  type SpatialQueryMode
} from '@/lib/mapSiteData';

interface DualModeMapCanvasProps {
  sites: MapSiteItem[];
  zoom: number;
  selectedDistrictId: string;
  selectedSiteId: string | null;
  spatialMode: SpatialQueryMode;
  circleCenter: [number, number];
  onZoomChange: (nextZoom: number) => void;
  onClusterClick: (districtId: string) => void;
  onSiteClick: (site: MapSiteItem) => void;
  onResetView: () => void;
}

const SVG_W = 1000;
const SVG_H = 560;

export function DualModeMapCanvas({
  sites,
  zoom,
  selectedDistrictId,
  selectedSiteId,
  spatialMode,
  circleCenter,
  onZoomChange,
  onClusterClick,
  onSiteClick,
  onResetView
}: DualModeMapCanvasProps) {
  const [engineMode, setEngineMode] = useState<'svg' | 'amap'>('svg');
  const amapContainerRef = useRef<HTMLDivElement | null>(null);
  const amapInstanceRef = useRef<unknown>(null);

  useEffect(() => {
    const { key, securityCode } = getPcAmapConfig();
    if (!key) {
      setEngineMode('svg');
      return;
    }
    let cancelled = false;
    loadAmapScript(key, securityCode).then((AMapObj) => {
      if (cancelled || !AMapObj || !amapContainerRef.current) {
        if (!cancelled) setEngineMode('svg');
        return;
      }
      try {
        const AMapCtor = AMapObj as { Map?: new (el: HTMLElement, opts: Record<string, unknown>) => unknown };
        if (typeof AMapCtor.Map === 'function') {
          amapInstanceRef.current = new AMapCtor.Map(amapContainerRef.current, {
            zoom,
            center: SHENZHEN_CENTER,
            viewMode: '2D'
          });
          setEngineMode('amap');
        } else {
          setEngineMode('svg');
        }
      } catch {
        setEngineMode('svg');
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const clusters = useMemo(() => computeDistrictClusters(sites), [sites]);
  const isMacro = zoom <= 11 && selectedDistrictId === 'all' && spatialMode === 'none';

  const circlePos = useMemo(
    () => projectLngLat(circleCenter[0], circleCenter[1], SVG_W, SVG_H),
    [circleCenter]
  );

  const corridorPointsAttr = useMemo(
    () =>
      SHENZHEN_CORRIDOR_PATH.map(([lng, lat]) => {
        const pt = projectLngLat(lng, lat, SVG_W, SVG_H);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(' '),
    []
  );

  const scaleLabel = zoom <= 10 ? '5 公里' : zoom === 11 ? '2 公里' : zoom === 12 ? '1 公里' : '500 米';

  const visibleScale = useMemo(() => {
    if (selectedDistrictId !== 'all') {
      const dist = SHENZHEN_DISTRICTS.find((d) => d.id === selectedDistrictId);
      if (dist) {
        const pt = projectLngLat(dist.center[0], dist.center[1], SVG_W, SVG_H);
        const s = 1.25;
        const tx = SVG_W / 2 - pt.x * s;
        const ty = SVG_H / 2 - pt.y * s;
        return `translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${s})`;
      }
    }
    return '';
  }, [selectedDistrictId]);

  return (
    <div
      data-testid="pc-map-canvas"
      data-map-engine={engineMode}
      data-zoom-level={String(zoom)}
      data-view-mode={isMacro ? 'cluster' : 'markers'}
      className="relative h-[560px] w-full overflow-hidden rounded-[8px] border border-[var(--border-subtle)] bg-[#eef3f8] select-none"
    >
      <div
        ref={amapContainerRef}
        className={engineMode === 'amap' ? 'absolute inset-0 z-0' : 'hidden'}
        aria-hidden={engineMode !== 'amap'}
      />

      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className={`h-full w-full ${engineMode === 'amap' ? 'pointer-events-none relative z-10 opacity-90' : 'relative z-0'}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="深圳运营点位分布矢量底图"
      >
        {engineMode === 'svg' ? (
          <g transform={visibleScale || undefined}>
            <rect width={SVG_W} height={SVG_H} fill="#eef3f8" />
            <path
              d="M 0 470 C 160 445, 290 510, 440 485 C 600 460, 770 430, 1000 460 L 1000 560 L 0 560 Z"
              fill="#d8e8fa"
            />
            <rect x="82" y="135" width="96" height="62" rx="10" fill="#e1f2e7" />
            <rect x="465" y="155" width="110" height="58" rx="10" fill="#e1f2e7" />
            <rect x="740" y="128" width="128" height="74" rx="12" fill="#e1f2e7" />
            {SHENZHEN_DISTRICTS.map((dist) => {
              const isFocus = selectedDistrictId === dist.id;
              return (
                <g key={dist.id}>
                  <polygon
                    points={dist.svgPolygon}
                    fill={isFocus ? 'rgba(22, 119, 255, 0.12)' : 'rgba(255, 255, 255, 0.65)'}
                    stroke={isFocus ? '#1677ff' : '#cbd5e1'}
                    strokeWidth={isFocus ? 2.2 : 1.3}
                    strokeDasharray={isFocus ? undefined : '6 4'}
                  />
                  <text
                    x={dist.labelX}
                    y={dist.labelY}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="13"
                    fontWeight="600"
                  >
                    {dist.name}
                  </text>
                </g>
              );
            })}
            <path
              d="M 30 295 Q 320 355 560 335 T 970 195"
              stroke="#ffffff"
              strokeWidth="10"
              fill="none"
            />
            <path
              d="M 30 295 Q 320 355 560 335 T 970 195"
              stroke="#dbe4ee"
              strokeWidth="1.5"
              fill="none"
            />
            <path
              d="M 190 60 L 285 500 M 515 70 L 535 480 M 760 65 L 725 460"
              stroke="#ffffff"
              strokeWidth="7"
              fill="none"
            />
            <path
              d="M 85 190 L 920 265 M 115 415 L 890 365"
              stroke="#ffffff"
              strokeWidth="5"
              fill="none"
            />
            {spatialMode === 'circle' ? (
              <g data-testid="pc-spatial-circle-overlay">
                <circle
                  cx={circlePos.x}
                  cy={circlePos.y}
                  r={125}
                  fill="rgba(22, 119, 255, 0.14)"
                  stroke="#1677ff"
                  strokeWidth="2"
                  strokeDasharray="6 4"
                />
                <circle cx={circlePos.x} cy={circlePos.y} r={5} fill="#1677ff" />
              </g>
            ) : null}
            {spatialMode === 'corridor' ? (
              <g data-testid="pc-spatial-corridor-overlay">
                <polyline
                  points={corridorPointsAttr}
                  fill="none"
                  stroke="rgba(22, 119, 255, 0.22)"
                  strokeWidth="44"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={corridorPointsAttr}
                  fill="none"
                  stroke="#1677ff"
                  strokeWidth="3"
                  strokeDasharray="8 5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ) : null}
          </g>
        ) : null}
      </svg>

      <div className="pointer-events-none absolute inset-0 z-20">
        {isMacro
          ? clusters.map((cluster) => {
              const pt = projectLngLat(cluster.center[0], cluster.center[1], SVG_W, SVG_H);
              const leftPct = (pt.x / SVG_W) * 100;
              const topPct = (pt.y / SVG_H) * 100;
              const hasAbnormal = cluster.abnormalCount > 0;
              return (
                <button
                  key={cluster.districtId}
                  type="button"
                  data-cluster={cluster.districtId}
                  data-testid={`pc-cluster-${cluster.districtId}`}
                  onClick={() => onClusterClick(cluster.districtId)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full border-2 text-white shadow-md transition-transform hover:scale-105 ${
                    hasAbnormal
                      ? 'border-amber-200 bg-amber-600/95'
                      : 'border-blue-200 bg-[#1677ff]/95'
                  }`}
                >
                  <span className="text-[12px] font-semibold leading-tight">{cluster.districtName}</span>
                  <span className="mt-0.5 font-mono text-[13px] font-bold tabular-nums leading-none">
                    {cluster.total}点
                  </span>
                  {hasAbnormal ? (
                    <span className="mt-0.5 rounded-full bg-black/20 px-1.5 text-[10px] tabular-nums">
                      异常 {cluster.abnormalCount}
                    </span>
                  ) : null}
                </button>
              );
            })
          : sites.map((site) => {
              const pt = projectLngLat(site.lng, site.lat, SVG_W, SVG_H);
              const leftPct = (pt.x / SVG_W) * 100;
              const topPct = (pt.y / SVG_H) * 100;
              const isSelected = site.id === selectedSiteId;
              const toneClass =
                site.status === 'offline'
                  ? 'bg-rose-600 border-rose-200'
                  : site.status === 'warning'
                    ? 'bg-amber-600 border-amber-200'
                    : 'bg-[#1677ff] border-blue-200';
              return (
                <button
                  key={site.id}
                  type="button"
                  data-site={site.id}
                  data-status={site.status}
                  data-testid={`pc-site-marker-${site.id}`}
                  onClick={() => onSiteClick(site)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium text-white shadow-md transition-transform hover:scale-105 ${toneClass} ${
                    isSelected ? 'ring-4 ring-blue-300/70 scale-105 z-30' : ''
                  }`}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
                  <span className="whitespace-nowrap">{site.name}</span>
                  <span className="rounded bg-black/15 px-1 text-[10px]">{statusToLabel(site.status)}</span>
                </button>
              );
            })}
      </div>

      <div className="absolute bottom-4 left-4 z-30 flex items-center gap-3 rounded-[6px] border border-[var(--border-subtle)] bg-white/95 px-3 py-1.5 text-[12px] text-[var(--text-secondary)] shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
          <span className="tabular-nums">深圳 {scaleLabel}</span>
        </span>
        <span className="text-[var(--border-default)]">|</span>
        <span data-testid="pc-map-engine-label">
          {engineMode === 'amap' ? '高德实时底图' : '离线矢量底图'}
        </span>
        <span className="text-[var(--border-default)]">|</span>
        <span className="tabular-nums">层级 Z{zoom}</span>
      </div>

      <div className="absolute bottom-4 right-4 z-30 flex flex-col gap-1.5">
        <button
          type="button"
          data-testid="pc-map-zoom-in"
          aria-label="放大地图"
          onClick={() => onZoomChange(Math.min(15, zoom + 1))}
          className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-hover)]"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-testid="pc-map-zoom-out"
          aria-label="缩小地图"
          onClick={() => onZoomChange(Math.max(10, zoom - 1))}
          className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-hover)]"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          data-testid="pc-map-reset-view"
          aria-label="重置地图视野"
          onClick={onResetView}
          className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-subtle)] bg-white text-[var(--text-primary)] shadow-sm hover:bg-[var(--bg-hover)]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
