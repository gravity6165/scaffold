'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CircleDot,
  MapPin,
  RotateCcw,
  Route,
  Search
} from 'lucide-react';
import { Button, Drawer, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { DualModeMapCanvas } from '@/components/map/DualModeMapCanvas';
import {
  INITIAL_SHENZHEN_SITES,
  SHENZHEN_CENTER,
  SHENZHEN_DISTRICTS,
  filterMapSites,
  statusToLabel,
  type MapFilterState,
  type MapSiteItem,
  type SiteStatus,
  type SiteType
} from '@/lib/mapSiteData';

const DEFAULT_FILTERS: MapFilterState = {
  districtId: 'all',
  status: 'all',
  siteType: 'all',
  onlyPending: false,
  keyword: '',
  spatialMode: 'none'
};

export function MapSiteFinderWorkspace() {
  const [sites, setSites] = useState<MapSiteItem[]>(INITIAL_SHENZHEN_SITES);
  const [filters, setFilters] = useState<MapFilterState>(DEFAULT_FILTERS);
  const [zoom, setZoom] = useState<number>(11);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);

  const visibleSites = useMemo(
    () => filterMapSites(sites, filters, SHENZHEN_CENTER),
    [sites, filters]
  );

  const abnormalCount = useMemo(
    () => visibleSites.filter((s) => s.status === 'warning' || s.status === 'offline').length,
    [visibleSites]
  );

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId) ?? null,
    [sites, selectedSiteId]
  );

  const handleDistrictSwitch = (districtId: string) => {
    setFilters((prev) => ({ ...prev, districtId }));
    setZoom(districtId === 'all' ? 11 : 13);
  };

  const handleClusterClick = (districtId: string) => {
    setFilters((prev) => ({ ...prev, districtId }));
    setZoom(13);
  };

  const handleResetAll = () => {
    setFilters(DEFAULT_FILTERS);
    setZoom(11);
    setSelectedSiteId(null);
  };

  const handleToggleTaskDone = (siteId: string, taskId: string) => {
    setSites((prev) =>
      prev.map((site) => {
        if (site.id !== siteId) return site;
        return {
          ...site,
          pendingTasks: site.pendingTasks.map((task) =>
            task.id === taskId ? { ...task, done: !task.done } : task
          )
        };
      })
    );
  };

  return (
    <div className="space-y-4" data-testid="pc-map-site-finder-page">
      <PageHeader
        title="地图找点"
        actions={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={filters.spatialMode === 'circle' ? 'primary' : 'default'}
              data-testid="pc-tool-circle"
              onClick={() => {
                setFilters((prev) => ({
                  ...prev,
                  spatialMode: prev.spatialMode === 'circle' ? 'none' : 'circle'
                }));
                setZoom((prev) => Math.max(12, prev));
              }}
            >
              <CircleDot className="mr-1.5 h-3.5 w-3.5" />
              画圈查点
            </Button>
            <Button
              size="sm"
              variant={filters.spatialMode === 'corridor' ? 'primary' : 'default'}
              data-testid="pc-tool-corridor"
              onClick={() => {
                setFilters((prev) => ({
                  ...prev,
                  spatialMode: prev.spatialMode === 'corridor' ? 'none' : 'corridor'
                }));
                setZoom((prev) => Math.max(12, prev));
              }}
            >
              <Route className="mr-1.5 h-3.5 w-3.5" />
              沿线查点
            </Button>
            {filters.spatialMode !== 'none' ? (
              <Button
                size="sm"
                variant="ghost"
                data-testid="pc-tool-clear-spatial"
                onClick={() => setFilters((prev) => ({ ...prev, spatialMode: 'none' }))}
              >
                清除空间范围
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="rounded-[8px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="片区切换">
            <Button
              size="sm"
              variant={filters.districtId === 'all' ? 'primary' : 'default'}
              data-testid="pc-district-all"
              onClick={() => handleDistrictSwitch('all')}
            >
              全部片区
            </Button>
            {SHENZHEN_DISTRICTS.map((dist) => (
              <Button
                key={dist.id}
                size="sm"
                variant={filters.districtId === dist.id ? 'primary' : 'default'}
                data-testid={`pc-district-${dist.id}`}
                onClick={() => handleDistrictSwitch(dist.id)}
              >
                {dist.name}
              </Button>
            ))}
          </div>

          <div className="relative min-w-[210px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]" />
            <Input
              value={filters.keyword}
              onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value }))}
              placeholder="搜索点位名称、编号、负责人或地址"
              data-testid="pc-map-keyword-input"
              className="h-8 pl-8 text-[12px]"
            />
          </div>

          <div className="w-[120px]">
            <Select
              aria-label="状态筛选"
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, status: e.target.value as 'all' | SiteStatus }))
              }
              className="h-8 text-[12px]"
            >
              <option value="all">全部状态</option>
              <option value="normal">正常</option>
              <option value="warning">告警</option>
              <option value="offline">离线</option>
            </Select>
          </div>

          <div className="w-[128px]">
            <Select
              aria-label="类型筛选"
              value={filters.siteType}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, siteType: e.target.value as 'all' | SiteType }))
              }
              className="h-8 text-[12px]"
            >
              <option value="all">全部类型</option>
              <option value="核心站点">核心站点</option>
              <option value="标准网点">标准网点</option>
              <option value="无人驿站">无人驿站</option>
            </Select>
          </div>

          <Button
            size="sm"
            variant={filters.onlyPending ? 'primary' : 'default'}
            data-testid="pc-filter-pending"
            onClick={() => setFilters((prev) => ({ ...prev, onlyPending: !prev.onlyPending }))}
          >
            仅看有待办
          </Button>

          <Button size="sm" variant="default" data-testid="pc-filter-reset" onClick={handleResetAll}>
            <RotateCcw className="mr-1 h-3.5 w-3.5" />
            重置
          </Button>
        </div>
      </div>

      <div className="relative">
        <div
          data-testid="pc-map-viewport-stats"
          className="absolute left-4 top-4 z-30 flex items-center gap-4 rounded-[8px] border border-[var(--border-subtle)] bg-white/95 px-4 py-2 text-[12px] shadow-md"
        >
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-[var(--brand-primary)]" />
            <span className="text-[var(--text-secondary)]">当前可视点位</span>
            <span
              data-testid="pc-visible-total"
              className="font-mono text-[14px] font-bold text-[var(--text-primary)] tabular-nums"
            >
              {visibleSites.length}
            </span>
          </div>
          <span className="text-[var(--border-default)]">|</span>
          <div className="flex items-center gap-1.5">
            <span className="text-[var(--text-secondary)]">异常点位</span>
            <span
              data-testid="pc-visible-abnormal"
              className={`font-mono text-[14px] font-bold tabular-nums ${
                abnormalCount > 0 ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {abnormalCount}
            </span>
          </div>
          {filters.spatialMode !== 'none' ? (
            <>
              <span className="text-[var(--border-default)]">|</span>
              <span className="font-medium text-[var(--brand-primary)]">
                {filters.spatialMode === 'circle' ? '已启用画圈查点' : '已启用沿线查点'}
              </span>
            </>
          ) : null}
        </div>

        <DualModeMapCanvas
          sites={visibleSites}
          zoom={zoom}
          selectedDistrictId={filters.districtId}
          selectedSiteId={selectedSiteId}
          spatialMode={filters.spatialMode}
          circleCenter={SHENZHEN_CENTER}
          onZoomChange={setZoom}
          onClusterClick={handleClusterClick}
          onSiteClick={(site) => setSelectedSiteId(site.id)}
          onResetView={handleResetAll}
        />
      </div>

      <Drawer
        open={Boolean(selectedSite)}
        onClose={() => setSelectedSiteId(null)}
        title={selectedSite ? selectedSite.name : '点位详情'}
      >
        {selectedSite ? (
          <div className="space-y-4 text-[13px]" data-testid="pc-site-detail-drawer">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="space-y-1">
                <div className="font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">
                  {selectedSite.code}
                </div>
                <div className="text-[12px] text-[var(--text-secondary)]">
                  {selectedSite.districtName} | {selectedSite.siteType}
                </div>
              </div>
              <StatusBadge status={statusToLabel(selectedSite.status)} />
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-[8px] bg-[var(--bg-subtle)] p-3">
              <div>
                <div className="text-[12px] text-[var(--text-secondary)]">当前负载</div>
                <div className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {selectedSite.loadPct}%
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[var(--text-secondary)]">日均处理单量</div>
                <div className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                  {selectedSite.dailyTasks}
                </div>
              </div>
              <div>
                <div className="text-[12px] text-[var(--text-secondary)]">负责人</div>
                <div className="mt-0.5 font-medium text-[var(--text-primary)]">{selectedSite.manager}</div>
              </div>
              <div>
                <div className="text-[12px] text-[var(--text-secondary)]">最近心跳</div>
                <div className="mt-0.5 font-mono text-[13px] text-[var(--text-primary)] tabular-nums">
                  {selectedSite.lastHeartbeat}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[12px] text-[var(--text-secondary)]">点位地址</div>
              <div className="text-[13px] text-[var(--text-primary)]">{selectedSite.address}</div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">待办巡检任务</span>
                <span className="font-mono text-[12px] text-[var(--text-secondary)] tabular-nums">
                  {selectedSite.pendingTasks.filter((t) => !t.done).length} 项待处理
                </span>
              </div>
              {selectedSite.pendingTasks.length === 0 ? (
                <div className="rounded-[6px] border border-[var(--border-subtle)] p-3 text-center text-[12px] text-[var(--text-secondary)]">
                  当前无待办巡检任务
                </div>
              ) : (
                <div className="space-y-2">
                  {selectedSite.pendingTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-start justify-between gap-2 rounded-[6px] border border-[var(--border-subtle)] p-3"
                    >
                      <div className="space-y-1">
                        <div
                          className={`text-[13px] font-medium ${
                            task.done ? 'line-through text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                          {task.assignee} | 截止 {task.dueText} | 优先级 {task.priority}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={task.done ? 'ghost' : 'default'}
                        data-testid={`pc-task-toggle-${task.id}`}
                        onClick={() => handleToggleTaskDone(selectedSite.id, task.id)}
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                        {task.done ? '已完成' : '办结'}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
