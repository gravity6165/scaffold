import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Camera,
  Clock,
  Images,
  MapPin,
  Mic,
  ShieldCheck,
  X
} from 'lucide-react';
import { useH5Store, type FieldCaptureItem } from '../store/h5Store';
import {
  MobileButton,
  MobileInput,
  MobileNavBar,
  MobileSegmented,
  MobileTag,
  MobileTextArea,
  useMobileToast
} from '../components/mobile';
import { PhotoPickerView, type PhotoAssetItem } from './PhotoPickerView';
import { cn } from '@/lib/utils';

interface CaptureViewProps {
  onBack: () => void;
}

interface WatermarkPhoto {
  label: string;
  capturedAt: string;
  storeName: string;
  personaName: string;
}

interface ChecklistRow {
  id: string;
  label: string;
  result: 'pass' | 'issue';
}

const CAPTURE_CATEGORIES: FieldCaptureItem['category'][] = ['巡检异常', '客户现场', '设备报修', '交接记录'];
const SAMPLE_PHOTOS = ['设备廊道实拍', '铭牌特写', '仪表示数'];
const SAMPLE_VOICES = [
  '二号门通道照明正常 空调回风口温度偏高需要复查',
  '客户现场物料已清点完毕 签收单据已交由店长归档'
];

const INITIAL_CHECKLIST: ChecklistRow[] = [
  { id: 'c-1', label: '设备铭牌与编号清晰可见', result: 'pass' },
  { id: 'c-2', label: '周边通道无杂物堆放', result: 'pass' },
  { id: 'c-3', label: '安全锁具及封签状态完好', result: 'pass' }
];

function formatWatermarkTime(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}年${pad(d.getMonth() + 1)}月${pad(d.getDate())}日 ${pad(d.getHours())}时${pad(d.getMinutes())}分`;
}

export function CaptureView({ onBack }: CaptureViewProps) {
  const { state, resetEpoch, addFieldCapture, activeOrg, activePersona, reducedMotion } = useH5Store();
  const { showToast } = useMobileToast();
  const [category, setCategory] = useState<FieldCaptureItem['category']>('巡检异常');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [photos, setPhotos] = useState<WatermarkPhoto[]>([]);
  const [voiceText, setVoiceText] = useState('');
  const [checklist, setChecklist] = useState<ChecklistRow[]>(INITIAL_CHECKLIST);
  const [feedback, setFeedback] = useState('');
  const [flashing, setFlashing] = useState(false);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const flashTimerRef = useRef<number | null>(null);
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setCategory('巡检异常');
      setTitle('');
      setNote('');
      setPhotos([]);
      setVoiceText('');
      setChecklist(INITIAL_CHECKLIST);
      setFeedback('');
      setFlashing(false);
      setShowPhotoPicker(false);
    }
  }, [resetEpoch]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  const handleAddPhoto = () => {
    if (photos.length >= 9) {
      showToast('最多上传 9 张现场凭证照片', 'warning');
      return;
    }
    const nextPhoto = SAMPLE_PHOTOS[photos.length % SAMPLE_PHOTOS.length];
    if (!reducedMotion) {
      setFlashing(true);
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
      flashTimerRef.current = window.setTimeout(() => {
        setFlashing(false);
      }, 180);
    }
    setPhotos((prev) => [
      ...prev,
      {
        label: `${nextPhoto}${prev.length + 1}`,
        capturedAt: formatWatermarkTime(),
        storeName: activeOrg.name,
        personaName: activePersona.name
      }
    ]);
  };

  const handleAddVoice = () => {
    const snippet = SAMPLE_VOICES[state.fieldCaptures.length % SAMPLE_VOICES.length];
    setVoiceText((prev) => (prev ? `${prev} ${snippet}` : snippet));
  };

  const handleToggleChecklist = (id: string, result: 'pass' | 'issue') => {
    setChecklist((prev) =>
      prev.map((row) => (row.id === id ? { ...row, result } : row))
    );
  };

  const handleSubmit = () => {
    const capturedEpoch = resetEpoch;
    const effectiveTitle = title.trim() || `${category}快速记录`;
    const ok = addFieldCapture({
      category,
      title: effectiveTitle,
      note,
      photos: photos.map((p) => p.label),
      voiceText
    });
    if (ok && epochRef.current === capturedEpoch) {
      setTitle('');
      setNote('');
      setPhotos([]);
      setVoiceText('');
      setFeedback('已提交取证记录并同步日志');
      showToast('已提交取证记录', 'success');
    }
  };

  const handleConfirmPhotos = (selected: PhotoAssetItem[]) => {
    const capturedAt = formatWatermarkTime();
    setPhotos((prev) =>
      [
        ...prev,
        ...selected.map((asset) => ({
          label: asset.label,
          capturedAt,
          storeName: activeOrg.name,
          personaName: activePersona.name
        }))
      ].slice(0, 9)
    );
    setShowPhotoPicker(false);
  };

  if (showPhotoPicker) {
    return (
      <PhotoPickerView
        maxSelect={9}
        onConfirm={handleConfirmPhotos}
        onBack={() => setShowPhotoPicker(false)}
      />
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-m-canvas" data-testid="h5-capture-view">
      {flashing ? (
        <div className="pointer-events-none absolute inset-0 z-30 bg-m-surface/80 transition-opacity duration-150" />
      ) : null}

      <MobileNavBar
        title="现场拍照取证"
        onBack={onBack}
        right={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => showToast('草稿已保存', 'info')}
            className="h-8 px-2 text-[13px] font-medium text-brand hover:bg-brand-soft hover:text-brand"
          >
            存草稿
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
        <div className="space-y-1.5 rounded-lg border border-m-border bg-m-surface px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-h5-success" />
            <MobileTag tone="success">防篡改水印已启用</MobileTag>
          </div>
          <div className="flex items-center gap-1.5 text-[12px] tabular-nums text-m-primary">
            <Clock className="h-3.5 w-3.5 shrink-0 text-m-secondary" />
            <span>{formatWatermarkTime()} 网络授时</span>
          </div>
          <div className="flex items-center gap-1.5 text-[12px] tabular-nums text-m-secondary">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-m-secondary" />
            <span className="truncate">31.2304N 121.4737E {activeOrg.name}</span>
          </div>
        </div>

        <div className="space-y-2.5 rounded-lg border border-m-border bg-m-surface p-3">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-semibold text-m-primary">现场凭证照片</div>
            <div className="text-[12px] tabular-nums text-m-secondary">{photos.length}/9 张</div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo, idx) => (
              <div
                key={`${photo.label}-${idx}`}
                data-testid="sim-watermark-photo"
                className="relative flex aspect-square flex-col justify-between overflow-hidden rounded-md border border-m-border bg-m-inset p-1.5"
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="truncate rounded bg-brand-soft px-1 py-0.5 text-[10px] font-medium text-brand">
                    {photo.label}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="移除照片"
                    onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                    className="h-5 w-5 shrink-0 rounded-full bg-m-surface p-0 text-m-secondary hover:text-m-primary"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
                <div className="rounded bg-black/55 px-1.5 py-1 text-[10px] leading-tight tabular-nums text-white">
                  <div className="truncate">{photo.capturedAt}</div>
                  <div className="truncate opacity-85">{photo.storeName}</div>
                </div>
              </div>
            ))}

            <Button
              type="button"
              variant="ghost"
              data-testid="h5-capture-add-photo"
              onClick={handleAddPhoto}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-m-border-strong bg-m-inset p-1 text-m-secondary hover:bg-m-surface-pressed hover:text-m-primary"
            >
              <Camera className="h-5 w-5 text-brand" />
              <span className="text-[11px] font-normal">拍摄添加</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-testid="h5-capture-open-album"
              onClick={() => setShowPhotoPicker(true)}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-m-border-strong bg-m-inset p-1 text-m-secondary hover:bg-m-surface-pressed hover:text-m-primary"
            >
              <Images className="h-5 w-5 text-brand" />
              <span className="text-[11px] font-normal">相册选图</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-testid="h5-capture-add-voice"
              onClick={handleAddVoice}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-m-border-strong bg-m-inset p-1 text-m-secondary hover:bg-m-surface-pressed hover:text-m-primary"
            >
              <Mic className="h-5 w-5 text-brand" />
              <span className="text-[11px] font-normal">语音录入</span>
            </Button>
          </div>

          {voiceText ? (
            <div className="rounded-md bg-brand-soft px-2.5 py-2 text-[12px] leading-relaxed text-m-primary">
              语音转写 {voiceText}
            </div>
          ) : null}
        </div>

        <div className="rounded-lg border border-m-border bg-m-surface p-3">
          <div className="pb-1 text-[13px] font-semibold text-m-primary">现场检查项</div>
          <div className="divide-y divide-m-divider">
            {checklist.map((row) => (
              <div key={row.id} className="flex h-10 items-center justify-between gap-2">
                <span className="truncate text-[12px] text-m-primary">{row.label}</span>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleChecklist(row.id, 'pass')}
                    className={cn(
                      'h-6 rounded px-2 text-[11px] font-medium',
                      row.result === 'pass'
                        ? 'bg-brand-soft text-brand hover:bg-brand-soft'
                        : 'bg-m-inset text-m-secondary hover:bg-m-inset'
                    )}
                  >
                    符合
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleChecklist(row.id, 'issue')}
                    className={cn(
                      'h-6 rounded px-2 text-[11px] font-medium',
                      row.result === 'issue'
                        ? 'bg-h5-danger/10 text-h5-danger hover:bg-h5-danger/10'
                        : 'bg-m-inset text-m-secondary hover:bg-m-inset'
                    )}
                  >
                    异常
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 rounded-lg border border-m-border bg-m-surface p-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-semibold text-m-primary">现场备注说明</span>
            <span className="text-[11px] text-m-secondary">选填</span>
          </div>

          <MobileSegmented
            options={CAPTURE_CATEGORIES.map((item) => ({ value: item, label: item }))}
            value={category}
            onChange={setCategory}
            block={true}
            className="w-full [&_button]:min-h-[36px] [&_button]:px-1 [&_button]:text-[12px]"
          />

          <MobileInput
            value={title}
            onChange={setTitle}
            placeholder="输入记录标题"
            testId="h5-capture-title"
          />

          <MobileTextArea
            rows={3}
            maxLength={300}
            value={note}
            onChange={setNote}
            placeholder="补充现场核查情况说明"
          />

          {feedback ? (
            <div className="text-center text-[12px] font-medium text-h5-success">{feedback}</div>
          ) : null}
        </div>

        <div className="flex items-center justify-between px-0.5">
          <div className="text-[13px] font-semibold text-m-primary">近期现场记录</div>
          <span
            data-testid="h5-capture-count"
            className="text-[12px] tabular-nums text-m-secondary"
          >
            共{state.fieldCaptures.length}条
          </span>
        </div>

        {state.fieldCaptures.length > 0 ? (
          <div className="space-y-2">
            {state.fieldCaptures.map((rec) => (
              <div
                key={rec.id}
                className="space-y-1.5 rounded-lg border border-m-border bg-m-surface p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate text-[13px] font-semibold text-m-primary">
                    {rec.title}
                  </div>
                  <MobileTag tone="brand">{rec.category}</MobileTag>
                </div>
                {rec.note ? (
                  <p className="text-[12px] leading-relaxed text-m-secondary">{rec.note}</p>
                ) : null}
                <div className="flex items-center justify-between text-[11px] tabular-nums text-m-tertiary">
                  <span>附件 {rec.photos.length}张</span>
                  <span>{rec.createdAt}</span>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <div className="safe-pb shrink-0 border-t border-m-border bg-m-chrome px-3 py-2.5">
        <MobileButton
          tone="primary"
          size="large"
          block
          data-testid="h5-submit-capture"
          onClick={handleSubmit}
          className="rounded-lg text-[14px] font-semibold"
        >
          提交取证记录
        </MobileButton>
      </div>
    </div>
  );
}
