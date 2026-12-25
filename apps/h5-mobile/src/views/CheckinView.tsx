import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Crosshair, MapPin, RefreshCw } from 'lucide-react';
import { useH5Store } from '../store/h5Store';
import {
  MobileNavBar,
  MobileTag,
  useMobileToast
} from '../components/mobile';

interface CheckinViewProps {
  onBack: () => void;
}

function formatClock(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}时${pad(date.getMinutes())}分${pad(date.getSeconds())}秒`;
}

export function CheckinView({ onBack }: CheckinViewProps) {
  const { resetEpoch } = useH5Store();
  const { showToast } = useMobileToast();
  const [clockText, setClockText] = useState(() => formatClock(new Date()));
  const [clockedInAt, setClockedInAt] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState(8);
  const [distance, setDistance] = useState(34);
  const [inGeofence, setInGeofence] = useState(true);
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(formatClock(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setClockedInAt(null);
      setAccuracy(8);
      setDistance(34);
      setInGeofence(true);
    }
  }, [resetEpoch]);

  const handleToggleGeofence = () => {
    setInGeofence((prev) => {
      const next = !prev;
      setDistance(next ? 34 : 265);
      showToast(next ? '已模拟回到签到范围内' : '已模拟超出签到范围', next ? 'success' : 'warning');
      return next;
    });
  };

  const handleRelocate = () => {
    setAccuracy(6);
    setDistance(inGeofence ? 28 : 265);
    showToast('已更新定位 精度 6m', 'success');
  };

  const handleHeroClockIn = () => {
    const now = formatClock(new Date());
    setClockedInAt(now);
    showToast(`签到成功 ${now}`, 'success');
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-m-canvas" data-testid="h5-checkin-view">
      <MobileNavBar
        title="定位签到"
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => showToast('已显示今日打卡记录', 'info')}
            className="h-8 px-2 text-[13px] font-medium text-brand hover:bg-brand-soft hover:text-brand"
          >
            签到记录
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto pb-5">
        <div className="relative h-56 w-full overflow-hidden border-b border-m-border bg-m-inset">
          <svg
            aria-hidden="true"
            viewBox="0 0 390 224"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
          >
            <rect width="390" height="224" fill="var(--m-inset)" />
            <rect x="24" y="24" width="68" height="44" rx="4" fill="var(--m-border-subtle)" />
            <rect x="116" y="18" width="84" height="50" rx="4" fill="var(--m-border-subtle)" />
            <rect x="274" y="28" width="90" height="54" rx="4" fill="var(--m-border-subtle)" />
            <rect x="28" y="132" width="76" height="64" rx="4" fill="var(--m-border-subtle)" />
            <rect x="280" y="128" width="84" height="60" rx="4" fill="var(--m-border-subtle)" />
            <line x1="0" y1="92" x2="390" y2="92" stroke="var(--m-surface)" strokeWidth="10" />
            <line x1="104" y1="0" x2="104" y2="224" stroke="var(--m-surface)" strokeWidth="8" />
            <line x1="256" y1="0" x2="256" y2="224" stroke="var(--m-surface)" strokeWidth="10" />
            <line x1="0" y1="168" x2="390" y2="168" stroke="var(--m-surface)" strokeWidth="6" />
          </svg>

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative flex h-40 w-40 items-center justify-center rounded-full border border-dashed border-brand bg-brand/10">
              <span className="absolute -top-5 rounded bg-m-surface px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-brand">
                200m 范围
              </span>
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-white">
                <MapPin className="h-4 w-4" />
              </div>
              <span
                aria-hidden="true"
                className="absolute bottom-8 right-9 h-3 w-3 rounded-full border-2 border-m-surface bg-brand"
              />
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleRelocate}
            aria-label="重新定位"
            data-mobile-interactive="true"
            className="absolute bottom-7 right-3 flex h-8 w-8 items-center justify-center !rounded-full border border-m-border bg-m-surface p-0 text-m-primary hover:bg-m-surface-pressed"
          >
            <Crosshair className="h-4 w-4" />
          </Button>
        </div>

        <div className="relative z-10 mx-3 -mt-4 space-y-2 rounded-lg border border-m-border bg-m-surface px-3.5 py-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-testid="sim-geofence-toggle"
              onClick={handleToggleGeofence}
              className="h-auto p-0 hover:bg-transparent"
            >
              <MobileTag tone={inGeofence ? 'success' : 'warning'} dot>
                {inGeofence ? '在签到范围内' : '超出签到范围'}
              </MobileTag>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRelocate}
              className="h-7 gap-1 px-1.5 text-[12px] font-medium text-brand hover:bg-brand-soft hover:text-brand"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              重新定位
            </Button>
          </div>

          <div className="text-[15px] font-semibold text-m-primary">华东区域服务中心 A 座</div>

          <div className="text-[12px] tabular-nums text-m-secondary">
            定位精度 ±{accuracy}m 距中心点 {distance}m 2026年12月25日
          </div>

          <div className="border-t border-m-divider pt-2 text-[12px] tabular-nums text-m-secondary">
            当前班次 日常办公班 09时至18时
          </div>
        </div>

        <div className="flex flex-col items-center justify-center px-4 py-6">
          <div className="rounded-full bg-brand-soft p-2.5">
            <Button
              type="button"
              variant="default"
              onClick={handleHeroClockIn}
              data-mobile-interactive="true"
              className="flex h-36 w-36 flex-col items-center justify-center gap-1 !rounded-full bg-brand p-0 text-white hover:bg-brand/90"
            >
              <span className="text-[18px] font-semibold leading-tight">
                {clockedInAt ? '已签到' : '立即签到'}
              </span>
              <span className="text-[15px] font-normal tabular-nums text-white/90">
                {clockedInAt ?? clockText}
              </span>
            </Button>
          </div>
          <p className="mt-3 text-center text-[12px] text-m-secondary">
            当前已通过 GPS 与 Wi-Fi 双重位置校验
          </p>
        </div>

        <div className="mx-3 grid grid-cols-2 divide-x divide-m-divider rounded-lg border border-m-border bg-m-surface p-3">
          <div className="pr-3">
            <div className="text-[11px] text-m-secondary">签到时间</div>
            <div className="mt-1 text-[13px] font-semibold tabular-nums text-m-primary">
              {clockedInAt ?? '待打卡'}
            </div>
          </div>
          <div className="pl-3">
            <div className="text-[11px] text-m-secondary">签退时间</div>
            <div className="mt-1 text-[13px] tabular-nums text-m-secondary">待签退</div>
          </div>
        </div>
      </div>
    </div>
  );
}
