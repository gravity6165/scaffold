import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useH5Store } from '../store/h5Store';
import {
  MobileBottomSheet,
  MobileNavBar,
  MobileSwitch,
  MobileTag
} from '../components/mobile';

export type PhotoAlbumId = '最近项目' | '门店巡检' | '单据凭证';

export type PhotoSceneKey =
  | 'facade'
  | 'office'
  | 'receipt'
  | 'shelf'
  | 'hardware'
  | 'sheet'
  | 'corridor'
  | 'safety'
  | 'invoice'
  | 'board'
  | 'archive'
  | 'meeting';

export interface PhotoAssetItem {
  id: string;
  label: string;
  album: Exclude<PhotoAlbumId, '最近项目'>;
  tone: 'brand' | 'success' | 'warning' | 'danger' | 'neutral';
  scene: PhotoSceneKey;
  capturedLabel: string;
  sizeLabel: string;
}

export interface PhotoPickerViewProps {
  maxSelect?: number;
  initialSelectedIds?: string[];
  onConfirm?: (selected: PhotoAssetItem[]) => void;
  onBack: () => void;
}

const ALBUM_TABS: PhotoAlbumId[] = ['最近项目', '门店巡检', '单据凭证'];

export const SAMPLE_PHOTO_ASSETS: PhotoAssetItem[] = [
  { id: 'photo-01', label: '门头全景', album: '门店巡检', tone: 'brand', scene: 'facade', capturedLabel: '今日 09点12分', sizeLabel: '2.4MB' },
  { id: 'photo-02', label: '办公工位', album: '门店巡检', tone: 'warning', scene: 'office', capturedLabel: '今日 09点26分', sizeLabel: '1.8MB' },
  { id: 'photo-03', label: '收货签单', album: '单据凭证', tone: 'success', scene: 'receipt', capturedLabel: '今日 10点04分', sizeLabel: '1.2MB' },
  { id: 'photo-04', label: '货架陈列', album: '门店巡检', tone: 'neutral', scene: 'shelf', capturedLabel: '今日 10点35分', sizeLabel: '2.1MB' },
  { id: 'photo-05', label: '设备机柜', album: '门店巡检', tone: 'brand', scene: 'hardware', capturedLabel: '今日 11点18分', sizeLabel: '1.9MB' },
  { id: 'photo-06', label: '出库清单', album: '单据凭证', tone: 'success', scene: 'sheet', capturedLabel: '昨日 16点42分', sizeLabel: '1.1MB' },
  { id: 'photo-07', label: '采光走廊', album: '门店巡检', tone: 'danger', scene: 'corridor', capturedLabel: '昨日 15点10分', sizeLabel: '2.6MB' },
  { id: 'photo-08', label: '消防点检', album: '门店巡检', tone: 'success', scene: 'safety', capturedLabel: '昨日 14点20分', sizeLabel: '2.0MB' },
  { id: 'photo-09', label: '报销发票', album: '单据凭证', tone: 'warning', scene: 'invoice', capturedLabel: '昨日 13点05分', sizeLabel: '0.9MB' },
  { id: 'photo-10', label: '白板纪要', album: '单据凭证', tone: 'brand', scene: 'board', capturedLabel: '12月22日', sizeLabel: '1.4MB' },
  { id: 'photo-11', label: '归档文件夹', album: '单据凭证', tone: 'neutral', scene: 'archive', capturedLabel: '12月21日', sizeLabel: '1.3MB' },
  { id: 'photo-12', label: '会议空间', album: '门店巡检', tone: 'brand', scene: 'meeting', capturedLabel: '12月20日', sizeLabel: '2.2MB' }
];

function PhotoSceneThumbnail({ scene }: { scene: PhotoSceneKey }) {
  if (scene === 'facade') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="sky-facade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B6EA5" />
            <stop offset="100%" stopColor="#8DB4D8" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#sky-facade)" />
        <polygon points="0,100 0,34 44,24 44,100" fill="#1E3148" />
        <polygon points="44,100 44,16 100,28 100,100" fill="#2A4461" />
        <rect x="8" y="38" width="12" height="14" fill="#A9C8E4" opacity="0.65" />
        <rect x="24" y="36" width="12" height="14" fill="#CBE0F2" opacity="0.8" />
        <rect x="8" y="58" width="12" height="14" fill="#7DA2C6" opacity="0.6" />
        <rect x="24" y="56" width="12" height="14" fill="#B5D1EA" opacity="0.7" />
        <rect x="52" y="28" width="18" height="16" fill="#D4E6F6" opacity="0.85" />
        <rect x="74" y="32" width="18" height="16" fill="#9BC0E2" opacity="0.7" />
        <rect x="52" y="50" width="18" height="16" fill="#8BB2D6" opacity="0.7" />
        <rect x="74" y="54" width="18" height="16" fill="#E3EFFA" opacity="0.85" />
        <rect x="0" y="84" width="100" height="16" fill="#172331" opacity="0.8" />
      </svg>
    );
  }
  if (scene === 'office') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bg-office" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6B5E51" />
            <stop offset="100%" stopColor="#B8A99A" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#bg-office)" />
        <rect x="8" y="10" width="52" height="36" fill="#DCE6EE" opacity="0.9" />
        <rect x="0" y="62" width="100" height="38" fill="#4A3F35" />
        <rect x="14" y="54" width="44" height="24" rx="2" fill="#23272E" />
        <rect x="17" y="57" width="38" height="18" fill="#5D8AB8" />
        <rect x="66" y="58" width="18" height="12" rx="2" fill="#D9D3C7" />
        <rect x="68" y="48" width="8" height="12" rx="1" fill="#EFECE6" />
        <rect x="0" y="76" width="100" height="24" fill="#3B3128" opacity="0.65" />
      </svg>
    );
  }
  if (scene === 'receipt' || scene === 'sheet' || scene === 'invoice') {
    const accent = scene === 'receipt' ? '#1E6F5C' : scene === 'sheet' ? '#2B5B84' : '#8C5B2B';
    const paper = scene === 'invoice' ? '#F5EFE6' : '#F3F5F7';
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="100" height="100" fill="#2F353D" />
        <rect x="16" y="10" width="68" height="82" rx="2" fill={paper} transform="rotate(-4 50 50)" />
        <rect x="26" y="22" width="48" height="6" rx="1" fill={accent} opacity="0.9" transform="rotate(-4 50 50)" />
        <rect x="26" y="34" width="36" height="4" rx="1" fill="#8C96A4" transform="rotate(-4 50 50)" />
        <rect x="26" y="44" width="46" height="3" rx="1" fill="#B6BEC9" transform="rotate(-4 50 50)" />
        <rect x="26" y="52" width="42" height="3" rx="1" fill="#B6BEC9" transform="rotate(-4 50 50)" />
        <rect x="26" y="60" width="48" height="3" rx="1" fill="#B6BEC9" transform="rotate(-4 50 50)" />
        <rect x="52" y="72" width="22" height="7" rx="1" fill={accent} opacity="0.75" transform="rotate(-4 50 50)" />
      </svg>
    );
  }
  if (scene === 'shelf') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="100" height="100" fill="#3D434C" />
        <rect x="0" y="28" width="100" height="6" fill="#22262C" />
        <rect x="0" y="62" width="100" height="6" fill="#22262C" />
        <rect x="10" y="8" width="18" height="20" rx="1" fill="#8FA4B8" />
        <rect x="34" y="10" width="22" height="18" rx="1" fill="#C49E76" />
        <rect x="64" y="6" width="24" height="22" rx="1" fill="#6F8A7B" />
        <rect x="8" y="40" width="26" height="22" rx="1" fill="#D1C7B7" />
        <rect x="40" y="42" width="18" height="20" rx="1" fill="#5D738A" />
        <rect x="66" y="38" width="22" height="24" rx="1" fill="#9E7E67" />
        <rect x="14" y="74" width="24" height="20" rx="1" fill="#7D8C9C" />
        <rect x="48" y="76" width="28" height="18" rx="1" fill="#B5A48E" />
      </svg>
    );
  }
  if (scene === 'hardware') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="100" height="100" fill="#1D2229" />
        <rect x="14" y="10" width="72" height="80" rx="2" fill="#2B323C" />
        <rect x="20" y="18" width="60" height="10" fill="#1A1F26" />
        <rect x="20" y="34" width="60" height="10" fill="#1A1F26" />
        <rect x="20" y="50" width="60" height="10" fill="#1A1F26" />
        <rect x="20" y="66" width="60" height="10" fill="#1A1F26" />
        <circle cx="28" cy="23" r="2" fill="#34D399" />
        <circle cx="35" cy="23" r="2" fill="#60A5FA" />
        <circle cx="28" cy="39" r="2" fill="#34D399" />
        <circle cx="28" cy="55" r="2" fill="#FBBF24" />
        <circle cx="28" cy="71" r="2" fill="#34D399" />
        <rect x="52" y="21" width="22" height="4" fill="#3E4959" />
        <rect x="52" y="37" width="22" height="4" fill="#3E4959" />
        <rect x="52" y="53" width="22" height="4" fill="#3E4959" />
        <rect x="52" y="69" width="22" height="4" fill="#3E4959" />
      </svg>
    );
  }
  if (scene === 'corridor') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bg-corridor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B424D" />
            <stop offset="100%" stopColor="#7C8794" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" fill="url(#bg-corridor)" />
        <polygon points="0,0 40,34 40,66 0,100" fill="#2A3038" />
        <polygon points="100,0 60,34 60,66 100,100" fill="#46505E" />
        <rect x="40" y="34" width="20" height="32" fill="#C9D8E8" />
        <polygon points="0,100 40,66 60,66 100,100" fill="#5D6673" />
        <polygon points="0,0 40,34 60,34 100,0" fill="#232830" />
        <rect x="42" y="10" width="16" height="4" fill="#E9F1FA" opacity="0.9" />
        <rect x="46" y="22" width="8" height="3" fill="#E9F1FA" opacity="0.7" />
      </svg>
    );
  }
  if (scene === 'safety') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="100" height="100" fill="#2E3B3E" />
        <rect x="0" y="72" width="100" height="28" fill="#1F292B" />
        <rect x="34" y="26" width="32" height="50" rx="8" fill="#B91C1C" />
        <rect x="42" y="18" width="16" height="10" rx="2" fill="#374151" />
        <rect x="38" y="42" width="24" height="16" rx="1" fill="#F3F4F6" />
        <rect x="42" y="46" width="16" height="3" fill="#B91C1C" />
        <rect x="42" y="52" width="12" height="2" fill="#6B7280" />
      </svg>
    );
  }
  if (scene === 'board' || scene === 'archive') {
    const bg = scene === 'board' ? '#4C5664' : '#3E4652';
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="100" height="100" fill={bg} />
        <rect x="10" y="16" width="80" height="62" rx="2" fill="#EBF0F5" />
        <rect x="18" y="26" width="34" height="4" rx="1" fill="#2563EB" opacity="0.8" />
        <rect x="18" y="36" width="52" height="3" rx="1" fill="#64748B" />
        <rect x="18" y="45" width="44" height="3" rx="1" fill="#64748B" />
        <rect x="18" y="54" width="20" height="16" rx="1" fill="#F59E0B" opacity="0.7" />
        <rect x="44" y="54" width="20" height="16" rx="1" fill="#10B981" opacity="0.7" />
        <rect x="70" y="54" width="12" height="16" rx="1" fill="#3B82F6" opacity="0.6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bg-meeting" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2D3748" />
          <stop offset="100%" stopColor="#4A5568" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#bg-meeting)" />
      <rect x="14" y="14" width="72" height="34" fill="#90B4D4" opacity="0.75" />
      <polygon points="10,78 90,78 80,58 20,58" fill="#8C6E52" />
      <rect x="18" y="78" width="6" height="16" fill="#2D241C" />
      <rect x="76" y="78" width="6" height="16" fill="#2D241C" />
      <rect x="34" y="50" width="32" height="10" rx="2" fill="#E2E8F0" opacity="0.7" />
    </svg>
  );
}

export function PhotoPickerView({
  maxSelect = 9,
  initialSelectedIds = [],
  onConfirm,
  onBack
}: PhotoPickerViewProps) {
  const { resetEpoch } = useH5Store();
  const [album, setAlbum] = useState<PhotoAlbumId>('最近项目');
  const [albumSheetOpen, setAlbumSheetOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [originalQuality, setOriginalQuality] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [limitHint, setLimitHint] = useState('');
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setAlbum('最近项目');
      setAlbumSheetOpen(false);
      setSelectedIds([]);
      setOriginalQuality(false);
      setPreviewOpen(false);
      setLimitHint('');
    }
  }, [resetEpoch]);

  const visibleAssets = useMemo(() => {
    if (album === '最近项目') {
      return SAMPLE_PHOTO_ASSETS;
    }
    return SAMPLE_PHOTO_ASSETS.filter((item) => item.album === album);
  }, [album]);

  const selectedAssets = useMemo(() => {
    const map = new Map(SAMPLE_PHOTO_ASSETS.map((item) => [item.id, item]));
    return selectedIds
      .map((id) => map.get(id))
      .filter((item): item is PhotoAssetItem => Boolean(item));
  }, [selectedIds]);

  const toggleAsset = (id: string) => {
    setLimitHint('');
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= maxSelect) {
        setLimitHint(`最多选择 ${maxSelect} 张照片`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm(selectedAssets);
      return;
    }
    onBack();
  };

  return (
    <div
      data-testid="photo-picker-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-surface-card)]"
    >
      <MobileNavBar
        title={album}
        onBack={onBack}
        backLabel="返回"
        className="shrink-0"
        right={
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="切换相册"
              onClick={() => setAlbumSheetOpen(true)}
              className="h-8 gap-0.5 px-1.5 text-[13px] font-normal text-[var(--m-text-primary)]"
            >
              相册
              <ChevronDown className="h-3.5 w-3.5 text-[var(--m-text-secondary)]" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="h-8 px-1.5 text-[13px] font-normal text-[var(--m-text-secondary)]"
            >
              取消
            </Button>
          </div>
        }
      />

      {limitHint ? (
        <div className="shrink-0 bg-[var(--h5-warning-soft)] px-3 py-1.5 text-center text-[12px] text-[var(--h5-warning)]">
          {limitHint}
        </div>
      ) : null}

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto p-0.5">
        <div className="grid grid-cols-4 gap-0.5">
          {visibleAssets.map((asset) => {
            const orderIndex = selectedIds.indexOf(asset.id);
            const isSelected = orderIndex >= 0;
            return (
              <Button
                key={asset.id}
                type="button"
                variant="ghost"
                data-testid={`photo-tile-${asset.id}`}
                aria-pressed={isSelected}
                aria-label={asset.label}
                onClick={() => toggleAsset(asset.id)}
                className="relative aspect-square h-auto w-full overflow-hidden rounded-none border-0 p-0 shadow-none hover:opacity-95"
              >
                <div className="h-full w-full">
                  <PhotoSceneThumbnail scene={asset.scene} />
                </div>
                {isSelected ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-[var(--brand-primary)]"
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className={`absolute right-1.5 top-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                    isSelected
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'border-2 border-white bg-[var(--m-immersive-bg)]/40 text-transparent'
                  }`}
                >
                  {isSelected ? orderIndex + 1 : <Check className="h-3 w-3" />}
                </span>
              </Button>
            );
          })}
        </div>
      </div>

      <div className="safe-pb shrink-0 border-t border-[var(--m-divider)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={selectedIds.length === 0}
              onClick={() => setPreviewOpen(true)}
              className="h-9 px-1 text-[14px] font-normal text-[var(--m-text-primary)]"
            >
              预览
            </Button>
            <div className="flex items-center gap-1.5 text-[13px] text-[var(--m-text-secondary)]">
              <MobileSwitch
                checked={originalQuality}
                onChange={setOriginalQuality}
                label="原图"
                testId="photo-picker-original-toggle"
              />
              <span>原图</span>
            </div>
          </div>

          <Button
            type="button"
            disabled={selectedIds.length === 0}
            data-testid="photo-picker-confirm"
            onClick={handleConfirm}
            className="h-9 rounded-lg bg-[var(--brand-primary)] px-4 text-[13px] font-semibold tabular-nums text-white hover:bg-[var(--brand-primary-hover)]"
          >
            完成 {selectedIds.length}/{maxSelect}
          </Button>
        </div>
      </div>

      <MobileBottomSheet
        open={albumSheetOpen}
        title="选择相册"
        onOpenChange={setAlbumSheetOpen}
        heightMode="content"
      >
        <div className="space-y-1">
          {ALBUM_TABS.map((tab) => {
            const active = album === tab;
            const count =
              tab === '最近项目'
                ? SAMPLE_PHOTO_ASSETS.length
                : SAMPLE_PHOTO_ASSETS.filter((item) => item.album === tab).length;
            return (
              <Button
                key={tab}
                type="button"
                variant="ghost"
                data-testid={`photo-album-${tab}`}
                onClick={() => {
                  setAlbum(tab);
                  setAlbumSheetOpen(false);
                }}
                className={`flex h-11 w-full items-center justify-between rounded-md px-3 text-[14px] font-normal ${active ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]' : 'text-[var(--m-text-primary)]'}`}
              >
                <span>{tab}</span>
                <span className="flex items-center gap-2 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                  <span>{count}</span>
                  {active ? <Check className="h-4 w-4 text-[var(--brand-primary)]" /> : null}
                </span>
              </Button>
            );
          })}
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet
        open={previewOpen}
        title="已选照片预览"
        onOpenChange={setPreviewOpen}
        heightMode="content"
      >
        <div className="space-y-2">
          {selectedAssets.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--m-divider)] bg-[var(--m-surface-inset)] p-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md">
                  <PhotoSceneThumbnail scene={item.scene} />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-[var(--m-text-primary)]">
                    {idx + 1} {item.label}
                  </div>
                  <div className="text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
                    {item.capturedLabel} {originalQuality ? item.sizeLabel : '标准压缩'}
                  </div>
                </div>
              </div>
              <MobileTag tone="brand">{item.album}</MobileTag>
            </div>
          ))}
        </div>
      </MobileBottomSheet>
    </div>
  );
}
