import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Compass,
  Crosshair,
  List,
  Map as MapIcon,
  MapPin,
  Minus,
  Navigation,
  Phone,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  MobileBottomSheet,
  MobileButton,
  MobileEmpty,
  MobileTag,
  useMobileToast,
  type MobileTagTone
} from '../../components/mobile/ui';
import {
  H5_DISTRICTS,
  H5_INITIAL_SITES,
  H5_SHENZHEN_CENTER,
  H5_USER_LOCATION,
  computeH5DistrictClusters,
  filterAndSortH5Sites,
  getH5AmapConfig,
  h5ProjectLngLat,
  h5StatusLabel,
  loadH5AmapScript,
  type H5DistrictId,
  type H5MapSite,
  type H5MapSiteCategory,
  type H5MapSiteStatus,
  type H5MapSortMode
} from './mapSiteData';

export interface MapSiteFinderViewProps {
  onBack: () => void;
  initialViewMode?: 'map' | 'list';
}

const DISTRICT_CHIPS: Array<{ id: H5DistrictId; label: string }> = [
  { id: 'all', label: '全深圳' },
  { id: 'nanshan', label: '南山' },
  { id: 'futian', label: '福田' },
  { id: 'baoan', label: '宝安' },
  { id: 'longgang', label: '龙岗' }
];

const STATUS_CHIPS: Array<{ id: 'all' | H5MapSiteStatus; label: string }> = [
  { id: 'all', label: '全部状态' },
  { id: 'normal', label: '正常' },
  { id: 'warning', label: '告警' },
  { id: 'offline', label: '离线' }
];

const CATEGORY_CHIPS: Array<{ id: 'all' | H5MapSiteCategory; label: string }> = [
  { id: 'all', label: '全部类型' },
  { id: '核心站点', label: '核心站点' },
  { id: '标准网点', label: '标准网点' },
  { id: '巡检节点', label: '巡检节点' }
];

const SORT_CYCLE: Array<{ id: H5MapSortMode; label: string }> = [
  { id: 'distance', label: '距离最近' },
  { id: 'abnormal', label: '异常优先' },
  { id: 'load', label: '负载最高' }
];

function statusTone(status: H5MapSiteStatus): MobileTagTone {
  if (status === 'normal') return 'success';
  if (status === 'warning') return 'warning';
  return 'danger';
}

export function MapSiteFinderView({
  onBack,
  initialViewMode = 'map'
}: MapSiteFinderViewProps) {
  const { showToast } = useMobileToast();
  const [sites, setSites] = useState<H5MapSite[]>(H5_INITIAL_SITES);
  const [viewMode, setViewMode] = useState<'map' | 'list'>(initialViewMode);
  const [districtId, setDistrictId] = useState<H5DistrictId>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | H5MapSiteStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | H5MapSiteCategory>('all');
  const [sortMode, setSortMode] = useState<H5MapSortMode>('distance');
  const [keyword, setKeyword] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [circleOnly, setCircleOnly] = useState(false);
  const [zoom, setZoom] = useState(12);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [engineMode, setEngineMode] = useState<'amap' | 'svg'>('svg');

  const amapContainerRef = useRef<HTMLDivElement | null>(null);
  const amapInstanceRef = useRef<{
    destroy?: () => void;
    clearMap?: () => void;
    add?: (overlay: unknown) => void;
    setZoomAndCenter?: (z: number, center: [number, number]) => void;
  } | null>(null);

  const visibleSites = useMemo(
    () =>
      filterAndSortH5Sites(sites, {
        districtId,
        status: statusFilter,
        category: categoryFilter,
        keyword,
        circleOnly,
        sortMode
      }),
    [sites, districtId, statusFilter, categoryFilter, keyword, circleOnly, sortMode]
  );

  const clusters = useMemo(() => computeH5DistrictClusters(visibleSites), [visibleSites]);

  const abnormalCount = useMemo(
    () => visibleSites.filter((item) => item.status !== 'normal').length,
    [visibleSites]
  );

  const selectedSite = useMemo(
    () => sites.find((item) => item.id === selectedSiteId) ?? null,
    [sites, selectedSiteId]
  );

  const isMacro = zoom <= 11 && districtId === 'all' && !circleOnly;

  useEffect(() => {
    if (viewMode !== 'map') {
      return undefined;
    }
    const { key, securityCode } = getH5AmapConfig();
    if (!key || !amapContainerRef.current) {
      setEngineMode('svg');
      return undefined;
    }
    let cancelled = false;
    loadH5AmapScript(key, securityCode).then((AMapRaw) => {
      if (cancelled || !AMapRaw || !amapContainerRef.current) {
        if (!cancelled) setEngineMode('svg');
        return;
      }
      const AMap = AMapRaw as {
        Map: new (
          el: HTMLElement,
          opts: { zoom: number; center: [number, number]; viewMode: string }
        ) => {
          destroy?: () => void;
          clearMap?: () => void;
          add?: (overlay: unknown) => void;
          setZoomAndCenter?: (z: number, center: [number, number]) => void;
        };
      };
      try {
        const instance = new AMap.Map(amapContainerRef.current, {
          zoom,
          center: H5_SHENZHEN_CENTER,
          viewMode: '2D'
        });
        amapInstanceRef.current = instance;
        setEngineMode('amap');
      } catch {
        setEngineMode('svg');
      }
    });
    return () => {
      cancelled = true;
      if (amapInstanceRef.current?.destroy) {
        amapInstanceRef.current.destroy();
      }
      amapInstanceRef.current = null;
    };
  }, [viewMode]);

  useEffect(() => {
    if (engineMode !== 'amap' || !amapInstanceRef.current) return;
    const AMap = (window as unknown as { AMap?: { Marker: new (opts: Record<string, unknown>) => { on?: (evt: string, fn: () => void) => void } } }).AMap;
    if (!AMap) return;
    const map = amapInstanceRef.current;
    map.clearMap?.();
    visibleSites.forEach((site) => {
      const marker = new AMap.Marker({
        position: [site.lng, site.lat],
        title: site.name
      });
      marker.on?.('click', () => setSelectedSiteId(site.id));
      map.add?.(marker);
    });
  }, [engineMode, visibleSites]);

  const handleResetFilters = () => {
    setDistrictId('all');
    setStatusFilter('all');
    setCategoryFilter('all');
    setKeyword('');
    setCircleOnly(false);
    setSortMode('distance');
    setZoom(12);
    setSelectedSiteId(null);
    showToast('已重置筛选条件', 'info');
  };

  const handleCycleSort = () => {
    const idx = SORT_CYCLE.findIndex((item) => item.id === sortMode);
    const next = SORT_CYCLE[(idx + 1) % SORT_CYCLE.length];
    setSortMode(next.id);
    showToast(`已切换为${next.label}`, 'info');
  };

  const handleLocateMe = () => {
    setDistrictId('all');
    setZoom(12);
    showToast('已定位至深圳中心片区', 'success');
  };

  const handleToggleTask = (siteId: string, taskId: string) => {
    setSites((prev) =>
      prev.map((site) =>
        site.id !== siteId
          ? site
          : {
              ...site,
              tasks: site.tasks.map((task) =>
                task.id === taskId ? { ...task, done: !task.done } : task
              )
            }
      )
    );
    showToast('已更新巡检任务状态', 'success');
  };

  const currentSortLabel = SORT_CYCLE.find((item) => item.id === sortMode)?.label ?? '距离最近';
  const userPos = h5ProjectLngLat(H5_USER_LOCATION[0], H5_USER_LOCATION[1], 390, 560);

  return (
    <div
      data-testid={viewMode === 'list' ? 'v3-map-site-list-view' : 'v3-map-site-finder-view'}
      data-map-engine={engineMode}
      className="relative flex h-full min-h-0 w-full flex-col overflow-x-hidden bg-[var(--m-canvas)]"
    >
      <header className="safe-pt z-20 shrink-0 border-b border-m-divider bg-[var(--m-chrome-bg)]">
        <div className="flex h-11 items-center justify-between gap-2 px-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="返回"
            data-mobile-interactive="true"
            onClick={onBack}
            className="h-9 w-9 shrink-0 rounded-full text-m-primary"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate text-[15px] font-semibold text-m-primary">
              {viewMode === 'list' ? `可视范围内共 ${visibleSites.length} 个` : '地图找点'}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="搜索点位"
              data-testid="h5-map-search-toggle"
              onClick={() => setSearchOpen((prev) => !prev)}
              className="h-8 w-8 rounded-full text-m-primary"
            >
              <Search className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              data-testid="h5-map-view-toggle"
              onClick={() => setViewMode((prev) => (prev === 'map' ? 'list' : 'map'))}
              className="h-8 gap-1 rounded-m-pill px-2.5 text-[12px] font-medium text-brand"
            >
              {viewMode === 'map' ? (
                <>
                  <List className="h-3.5 w-3.5" />
                  <span>列表</span>
                </>
              ) : (
                <>
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>地图</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {searchOpen ? (
          <div className="flex items-center gap-1.5 border-t border-m-divider px-3 py-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-m-tertiary" />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索点位名称、编号或片区"
                data-testid="h5-map-search-input"
                className="h-8 bg-m-inset pl-8 pr-7 text-[12px]"
              />
              {keyword ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="清空搜索"
                  onClick={() => setKeyword('')}
                  className="absolute right-0.5 top-1/2 h-7 w-7 -translate-y-1/2 rounded-full text-m-tertiary"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        <div
          data-testid="h5-map-filter-capsules"
          className="scrollbar-none flex items-center gap-1.5 overflow-x-auto border-t border-m-divider px-3 py-2"
        >
          {DISTRICT_CHIPS.map((chip) => {
            const active = districtId === chip.id;
            return (
              <Button
                key={chip.id}
                type="button"
                variant={active ? 'default' : 'secondary'}
                size="sm"
                data-testid={`h5-chip-district-${chip.id}`}
                onClick={() => {
                  setDistrictId(chip.id);
                  if (chip.id !== 'all') setZoom(13);
                }}
                className="h-7 shrink-0 rounded-m-pill px-2.5 text-[12px]"
              >
                {chip.label}
              </Button>
            );
          })}

          {STATUS_CHIPS.filter((c) => c.id !== 'all').map((chip) => {
            const active = statusFilter === chip.id;
            return (
              <Button
                key={chip.id}
                type="button"
                variant={active ? 'default' : 'outline'}
                size="sm"
                data-testid={`h5-chip-status-${chip.id}`}
                onClick={() => setStatusFilter((prev) => (prev === chip.id ? 'all' : chip.id))}
                className="h-7 shrink-0 rounded-m-pill px-2.5 text-[12px]"
              >
                {chip.label}
              </Button>
            );
          })}

          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="h5-sort-cycle-btn"
            onClick={handleCycleSort}
            className="h-7 shrink-0 gap-1 rounded-m-pill px-2.5 text-[12px]"
          >
            <span>{currentSortLabel}</span>
            <ChevronDown className="h-3 w-3" />
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            data-testid="h5-more-filter-btn"
            onClick={() => setFilterSheetOpen(true)}
            className="h-7 shrink-0 gap-1 rounded-m-pill px-2.5 text-[12px]"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>筛选</span>
          </Button>
        </div>
      </header>

      {viewMode === 'map' ? (
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-m-page">
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <div ref={amapContainerRef} className="absolute inset-0 h-full w-full" />

            {engineMode === 'svg' ? (
              <div className="absolute inset-0 h-full w-full bg-m-page">
                <svg
                  viewBox="0 0 390 560"
                  preserveAspectRatio="none"
                  className="h-full w-full"
                  aria-label="深圳点位矢量地图"
                >
                  <rect x="0" y="0" width="390" height="560" fill="var(--m-surface-page)" />
                  <g stroke="var(--m-border-default)" strokeWidth="1" opacity="0.7">
                    <line x1="0" y1="140" x2="390" y2="140" />
                    <line x1="0" y1="280" x2="390" y2="280" />
                    <line x1="0" y1="420" x2="390" y2="420" />
                    <line x1="98" y1="0" x2="98" y2="560" />
                    <line x1="195" y1="0" x2="195" y2="560" />
                    <line x1="292" y1="0" x2="292" y2="560" />
                  </g>
                  <path
                    d="M 24 385 Q 140 340 250 315 T 370 180"
                    fill="none"
                    stroke="var(--brand-primary-border)"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 65 95 Q 160 220 225 460"
                    fill="none"
                    stroke="var(--m-border-strong)"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />

                  {H5_DISTRICTS.map((district) => {
                    const points = district.polygon
                      .map(([lng, lat]) => {
                        const pt = h5ProjectLngLat(lng, lat, 390, 560);
                        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
                      })
                      .join(' ');
                    const center = h5ProjectLngLat(district.center[0], district.center[1], 390, 560);
                    const active = districtId === district.id;
                    return (
                      <g key={district.id}>
                        <polygon
                          points={points}
                          fill={active ? 'var(--brand-primary-soft)' : 'var(--m-surface-card)'}
                          fillOpacity={active ? '0.88' : '0.78'}
                          stroke={active ? 'var(--brand-primary)' : 'var(--m-border-strong)'}
                          strokeWidth={active ? '1.8' : '1.1'}
                        />
                        <text
                          x={center.x}
                          y={center.y + 24}
                          textAnchor="middle"
                          fill="var(--m-text-tertiary)"
                          fontSize="11"
                          fontWeight="600"
                        >
                          {district.name}
                        </text>
                      </g>
                    );
                  })}

                  {circleOnly ? (
                    <circle
                      cx={userPos.x}
                      cy={userPos.y}
                      r="96"
                      fill="var(--brand-primary-soft)"
                      fillOpacity="0.45"
                      stroke="var(--brand-primary)"
                      strokeWidth="1.8"
                      strokeDasharray="5 4"
                    />
                  ) : null}

                  <circle
                    cx={userPos.x}
                    cy={userPos.y}
                    r="12"
                    fill="var(--brand-primary-soft)"
                  />
                  <circle
                    cx={userPos.x}
                    cy={userPos.y}
                    r="5"
                    fill="var(--brand-primary)"
                    stroke="var(--m-surface-card)"
                    strokeWidth="2"
                  />
                </svg>

                {isMacro
                  ? clusters.map((cluster) => {
                      const pt = h5ProjectLngLat(cluster.center[0], cluster.center[1], 390, 560);
                      const leftPct = `${(pt.x / 390) * 100}%`;
                      const topPct = `${(pt.y / 560) * 100}%`;
                      return (
                        <Button
                          key={cluster.districtId}
                          type="button"
                          variant="default"
                          data-cluster={cluster.districtId}
                          data-testid={`h5-cluster-${cluster.districtId}`}
                          onClick={() => {
                            setDistrictId(cluster.districtId);
                            setZoom(13);
                          }}
                          style={{ left: leftPct, top: topPct }}
                          className="absolute h-16 w-16 -translate-x-1/2 -translate-y-1/2 flex-col gap-0 rounded-full p-0 shadow-m-elevated"
                        >
                          <span className="text-[11px] font-medium leading-tight">{cluster.shortName}</span>
                          <span className="text-[14px] font-bold leading-tight tabular-nums">
                            {cluster.total}
                          </span>
                          {cluster.abnormal > 0 ? (
                            <span className="text-[10px] leading-tight opacity-90">
                              异常 {cluster.abnormal}
                            </span>
                          ) : null}
                        </Button>
                      );
                    })
                  : visibleSites.map((site) => {
                      const pt = h5ProjectLngLat(site.lng, site.lat, 390, 560);
                      const leftPct = `${(pt.x / 390) * 100}%`;
                      const topPct = `${(pt.y / 560) * 100}%`;
                      const selected = selectedSiteId === site.id;
                      return (
                        <Button
                          key={site.id}
                          type="button"
                          variant={selected ? 'default' : 'secondary'}
                          size="sm"
                          data-site={site.id}
                          data-testid={`h5-site-marker-${site.id}`}
                          onClick={() => setSelectedSiteId(site.id)}
                          style={{ left: leftPct, top: topPct }}
                          className={
                            selected
                              ? 'absolute z-20 h-7 max-w-[140px] -translate-x-1/2 -translate-y-1/2 gap-1 rounded-m-pill border border-m-surface px-2.5 text-[11px] font-semibold shadow-m-elevated'
                              : 'absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-m-surface bg-m-surface p-0 shadow-m-card'
                          }
                          aria-label={site.name}
                        >
                          <span
                            className={
                              site.status === 'offline'
                                ? 'h-2.5 w-2.5 shrink-0 rounded-full bg-h5-danger'
                                : site.status === 'warning'
                                  ? 'h-2.5 w-2.5 shrink-0 rounded-full bg-h5-warning'
                                  : 'h-2.5 w-2.5 shrink-0 rounded-full bg-h5-success'
                            }
                          />
                          {selected ? <span className="truncate">{site.name}</span> : null}
                        </Button>
                      );
                    })}
              </div>
            ) : null}

            <div
              data-testid="h5-map-stats-pill"
              className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-m-pill border border-m-border bg-m-surface px-3 py-1.5 text-[11px] shadow-m-card"
            >
              <span className="font-medium text-m-primary tabular-nums">
                当前 {visibleSites.length} 个点位
              </span>
              <span className="text-m-divider">|</span>
              <span
                className={
                  abnormalCount > 0
                    ? 'font-semibold text-h5-danger tabular-nums'
                    : 'text-m-secondary tabular-nums'
                }
              >
                异常 {abnormalCount}
              </span>
            </div>

            <div className="absolute right-3 top-3 z-10 flex flex-col overflow-hidden rounded-m-container border border-m-border bg-m-surface shadow-m-card">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="放大地图"
                data-testid="h5-map-zoom-in"
                onClick={() => setZoom((z) => Math.min(15, z + 1))}
                className="h-9 w-9 rounded-none border-b border-m-divider text-m-primary"
              >
                <Plus className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="缩小地图"
                data-testid="h5-map-zoom-out"
                onClick={() => setZoom((z) => Math.max(10, z - 1))}
                className="h-9 w-9 rounded-none border-b border-m-divider text-m-primary"
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant={circleOnly ? 'default' : 'ghost'}
                size="icon"
                aria-label="附近圈选"
                data-testid="h5-map-circle-toggle"
                onClick={() => {
                  setCircleOnly((prev) => !prev);
                  showToast(circleOnly ? '已关闭附近 6km 圈选' : '已开启附近 6km 圈选', 'info');
                }}
                className="h-9 w-9 rounded-none border-b border-m-divider"
              >
                <CircleDot className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="回到当前位置"
                data-testid="h5-map-locate-btn"
                onClick={handleLocateMe}
                className="h-9 w-9 rounded-none text-m-primary"
              >
                <Crosshair className="h-4 w-4" />
              </Button>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex items-center gap-1.5 rounded-m-control border border-m-border bg-m-surface px-2 py-0.5 text-[10px] text-m-secondary shadow-m-card">
              <span className="h-1.5 w-6 border-b border-l border-r border-m-secondary" />
              <span className="tabular-nums">{zoom <= 11 ? '2公里' : '500米'}</span>
            </div>
          </div>

          <div className="safe-pb z-20 shrink-0 border-t border-m-divider bg-m-surface px-3 py-2.5 shadow-m-elevated">
            {selectedSite ? (
              <div data-testid="h5-map-summary-card" className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[14px] font-semibold text-m-primary">
                        {selectedSite.name}
                      </span>
                      <MobileTag tone={statusTone(selectedSite.status)}>
                        {h5StatusLabel(selectedSite.status)}
                      </MobileTag>
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-m-secondary">
                      {selectedSite.category} | {selectedSite.districtName} | 距你{' '}
                      <span className="tabular-nums">{selectedSite.distanceKm.toFixed(1)} km</span>
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="关闭摘要卡"
                    data-testid="h5-summary-close"
                    onClick={() => setSelectedSiteId(null)}
                    className="h-7 w-7 shrink-0 rounded-full text-m-tertiary"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center justify-between rounded-m-card bg-m-inset px-2.5 py-1.5 text-[12px] text-m-secondary">
                  <span className="truncate">{selectedSite.address}</span>
                  <span className="shrink-0 font-medium text-m-primary tabular-nums">
                    {selectedSite.status === 'offline'
                      ? `离线 ${selectedSite.offlineMinutes} 分钟`
                      : `负载 ${selectedSite.loadRate}%`}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <MobileButton
                    tone="default"
                    size="small"
                    data-testid="h5-summary-detail-btn"
                    onClick={() => setDetailOpen(true)}
                  >
                    查看详情
                  </MobileButton>
                  <MobileButton
                    tone="primary"
                    size="small"
                    data-testid="h5-summary-nav-btn"
                    onClick={() => setNavOpen(true)}
                  >
                    路线导航
                  </MobileButton>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                data-testid="h5-peek-list-btn"
                onClick={() => setViewMode('list')}
                className="flex h-10 w-full items-center justify-between px-1 text-[13px] font-medium text-m-primary"
              >
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brand" />
                  <span>可视范围内点位列表</span>
                  <span className="text-[12px] text-m-secondary tabular-nums">
                    共 {visibleSites.length} 个
                  </span>
                </span>
                <ChevronUp className="h-4 w-4 text-m-tertiary" />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div
          data-testid="h5-map-list-container"
          className="safe-pb min-h-0 flex-1 overflow-y-auto bg-m-surface"
        >
          {visibleSites.length === 0 ? (
            <div className="p-6">
              <MobileEmpty
                title="暂无匹配点位"
                description="请调整片区、状态或关键词条件"
                action={
                  <MobileButton tone="default" size="small" onClick={handleResetFilters}>
                    重置筛选
                  </MobileButton>
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-m-divider">
              {visibleSites.map((site) => {
                const pendingTasks = site.tasks.filter((task) => !task.done).length;
                return (
                  <Button
                    key={site.id}
                    type="button"
                    variant="ghost"
                    data-testid={`h5-list-item-${site.id}`}
                    onClick={() => {
                      setSelectedSiteId(site.id);
                      setDetailOpen(true);
                    }}
                    className="flex h-auto w-full flex-col items-stretch gap-1.5 rounded-none px-4 py-3 text-left font-normal"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-m-primary">
                        {site.name}
                      </span>
                      <MobileTag tone={statusTone(site.status)}>
                        {h5StatusLabel(site.status)}
                      </MobileTag>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-m-secondary">
                      <span className="truncate">
                        {site.category} | {site.districtName} | 距你{' '}
                        <span className="tabular-nums">{site.distanceKm.toFixed(1)} km</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-m-tertiary" />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[12px] text-m-tertiary tabular-nums">
                      <span>
                        {site.status === 'offline'
                          ? `离线 ${site.offlineMinutes} 分钟`
                          : `负载 ${site.loadRate}%`}
                      </span>
                      <span>
                        {site.status === 'offline'
                          ? `最近心跳 ${site.lastHeartbeat}`
                          : `日均处理 ${site.dailyVolume.toLocaleString()} 单`}
                      </span>
                      <span>待办 {pendingTasks} 项</span>
                    </div>
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <MobileBottomSheet
        open={detailOpen && Boolean(selectedSite)}
        onOpenChange={setDetailOpen}
        title={selectedSite?.name ?? '点位详情'}
        description={selectedSite ? `${selectedSite.code} | ${selectedSite.districtName}` : undefined}
        heightMode="half"
        testId="h5-site-detail-sheet"
        footer={
          selectedSite ? (
            <div className="grid grid-cols-2 gap-2">
              <MobileButton
                tone="default"
                size="small"
                onClick={() => {
                  setDetailOpen(false);
                  setViewMode('map');
                }}
              >
                地图定位
              </MobileButton>
              <MobileButton
                tone="primary"
                size="small"
                onClick={() => {
                  setDetailOpen(false);
                  setNavOpen(true);
                }}
              >
                路线导航
              </MobileButton>
            </div>
          ) : undefined
        }
      >
        {selectedSite ? (
          <div className="space-y-3 pb-2">
            <div className="flex items-center justify-between rounded-m-card bg-m-inset px-3 py-2">
              <div className="text-[12px] text-m-secondary">当前运行状态</div>
              <MobileTag tone={statusTone(selectedSite.status)}>
                {h5StatusLabel(selectedSite.status)}
              </MobileTag>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-m-card border border-m-border bg-m-surface p-2.5 text-center">
                <div className="text-[11px] text-m-tertiary">距你距离</div>
                <div className="mt-0.5 text-[14px] font-semibold text-m-primary tabular-nums">
                  {selectedSite.distanceKm.toFixed(1)} km
                </div>
              </div>
              <div className="rounded-m-card border border-m-border bg-m-surface p-2.5 text-center">
                <div className="text-[11px] text-m-tertiary">当前负载</div>
                <div className="mt-0.5 text-[14px] font-semibold text-m-primary tabular-nums">
                  {selectedSite.loadRate}%
                </div>
              </div>
              <div className="rounded-m-card border border-m-border bg-m-surface p-2.5 text-center">
                <div className="text-[11px] text-m-tertiary">最近心跳</div>
                <div className="mt-0.5 text-[14px] font-semibold text-m-primary tabular-nums">
                  {selectedSite.lastHeartbeat}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 rounded-m-card border border-m-border bg-m-surface p-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-m-tertiary">详细地址</span>
                <span className="text-right text-m-primary">{selectedSite.address}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-m-tertiary">片区负责人</span>
                <span className="flex items-center gap-1 text-m-primary">
                  <Phone className="h-3 w-3 text-m-tertiary" />
                  <span>
                    {selectedSite.ownerName} {selectedSite.ownerPhone}
                  </span>
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-m-primary">待办巡检任务</div>
              {selectedSite.tasks.length === 0 ? (
                <div className="rounded-m-card bg-m-inset px-3 py-2.5 text-[12px] text-m-secondary">
                  当前无待办巡检任务
                </div>
              ) : (
                selectedSite.tasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 rounded-m-card border border-m-border bg-m-surface p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-m-primary">
                        {task.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-m-tertiary">
                        优先级 {task.priority} | 截止 {task.dueText}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={task.done ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={() => handleToggleTask(selectedSite.id, task.id)}
                      className="h-7 shrink-0 px-2.5 text-[11px]"
                    >
                      {task.done ? '已完成' : '标记完成'}
                    </Button>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
      </MobileBottomSheet>

      <MobileBottomSheet
        open={navOpen && Boolean(selectedSite)}
        onOpenChange={setNavOpen}
        title="路线导航"
        description={selectedSite ? `前往 ${selectedSite.name}` : undefined}
        heightMode="content"
        testId="h5-site-nav-sheet"
        footer={
          <MobileButton
            tone="primary"
            size="small"
            onClick={() => {
              setNavOpen(false);
              showToast(`已启动前往 ${selectedSite?.name ?? '目标点位'} 的导航`, 'success');
            }}
          >
            开始导航
          </MobileButton>
        }
      >
        {selectedSite ? (
          <div className="space-y-3 pb-2">
            <div className="flex items-center justify-between rounded-m-card bg-brand-soft px-3 py-2.5">
              <div className="flex items-center gap-2 text-brand">
                <Navigation className="h-4 w-4" />
                <span className="text-[13px] font-semibold">推荐驾车路线</span>
              </div>
              <span className="text-[12px] font-semibold text-brand tabular-nums">
                {selectedSite.distanceKm.toFixed(1)} km | 约{' '}
                {Math.max(6, Math.round(selectedSite.distanceKm * 3.2))} 分钟
              </span>
            </div>
            <div className="space-y-2 rounded-m-card border border-m-border bg-m-surface p-3 text-[12px] text-m-secondary">
              <div className="flex items-center gap-2">
                <Compass className="h-3.5 w-3.5 shrink-0 text-brand" />
                <span>起点 深圳福田中心当前位置</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-h5-danger" />
                <span>终点 {selectedSite.address}</span>
              </div>
            </div>
          </div>
        ) : null}
      </MobileBottomSheet>

      <MobileBottomSheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        title="更多筛选条件"
        heightMode="content"
        testId="h5-site-filter-sheet"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <MobileButton
              tone="default"
              size="small"
              onClick={() => {
                handleResetFilters();
                setFilterSheetOpen(false);
              }}
            >
              <RotateCcw className="mr-1 h-3.5 w-3.5" />
              重置
            </MobileButton>
            <MobileButton tone="primary" size="small" onClick={() => setFilterSheetOpen(false)}>
              查看 {visibleSites.length} 个点位
            </MobileButton>
          </div>
        }
      >
        <div className="space-y-4 pb-2">
          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-m-primary">点位类型</div>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_CHIPS.map((chip) => (
                <Button
                  key={chip.id}
                  type="button"
                  variant={categoryFilter === chip.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setCategoryFilter(chip.id)}
                  className="h-8 rounded-m-pill px-3 text-[12px]"
                >
                  {chip.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[12px] font-semibold text-m-primary">空间范围</div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant={!circleOnly ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCircleOnly(false)}
                className="h-8 rounded-m-pill px-3 text-[12px]"
              >
                全城视野
              </Button>
              <Button
                type="button"
                variant={circleOnly ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCircleOnly(true)}
                className="h-8 rounded-m-pill px-3 text-[12px]"
              >
                附近 6km 圈选
              </Button>
            </div>
          </div>
        </div>
      </MobileBottomSheet>
    </div>
  );
}
