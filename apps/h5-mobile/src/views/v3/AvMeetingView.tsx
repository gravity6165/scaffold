import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AudioWaveform,
  ChevronDown,
  Lock,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  RefreshCw,
  Video,
  VideoOff,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

export interface AvMeetingViewProps {
  onBack: () => void;
}

interface Participant {
  id: string;
  name: string;
  initials: string;
  speaking: boolean;
  muted: boolean;
  cameraOff: boolean;
  isSelf?: boolean;
  toneClass: string;
}

const PARTICIPANTS: Participant[] = [
  {
    id: 'p-1',
    name: '林嘉禾',
    initials: '林',
    speaking: true,
    muted: false,
    cameraOff: false,
    toneClass: 'from-neutral-700 to-neutral-800'
  },
  {
    id: 'p-2',
    name: '周宇航',
    initials: '周',
    speaking: false,
    muted: true,
    cameraOff: false,
    toneClass: 'from-zinc-700 to-zinc-800'
  },
  {
    id: 'p-3',
    name: '赵敏',
    initials: '赵',
    speaking: false,
    muted: false,
    cameraOff: false,
    toneClass: 'from-stone-700 to-stone-800'
  },
  {
    id: 'p-4',
    name: '陈明 本人',
    initials: '陈',
    speaking: false,
    muted: false,
    cameraOff: true,
    isSelf: true,
    toneClass: 'from-neutral-800 to-neutral-900'
  }
];

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}时${String(minutes).padStart(2, '0')}分${String(seconds).padStart(2, '0')}秒`;
}

export function AvMeetingView({ onBack }: AvMeetingViewProps) {
  const { showToast } = useMobileToast();
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(true);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [seconds, setSeconds] = useState(1458);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleHangup = () => {
    showToast('已退出音视频会议', 'info');
    onBack();
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-m-immersive text-white">
      <header className="safe-pt flex shrink-0 items-center justify-between gap-2 px-3 pb-2.5 pt-2">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="返回"
          data-mobile-interactive="true"
          className="h-8 w-8 shrink-0 rounded-full bg-m-surface/15 p-0 text-white hover:bg-m-surface/25 hover:text-white"
        >
          <ChevronDown className="h-4 w-4" />
        </Button>

        <div className="flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 bg-m-surface/10 px-3 py-1.5 text-[12px] text-white/90">
          <Lock className="h-3 w-3 shrink-0 text-emerald-400" />
          <span className="truncate">端到端加密</span>
          <span className="h-3 w-px shrink-0 bg-m-surface/20" />
          <span className="shrink-0 tabular-nums">{formatDuration(seconds)}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-full bg-m-surface/15 px-2.5 py-1 text-[12px] tabular-nums text-white/90">
            4 人
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => showToast('已切换前置与后置镜头', 'info')}
            aria-label="翻转镜头"
            data-mobile-interactive="true"
            className="h-8 w-8 rounded-full bg-m-surface/15 p-0 text-white hover:bg-m-surface/25 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-2 px-2.5 py-1.5">
        {PARTICIPANTS.map((person) => {
          const isMuted = person.isSelf ? micMuted : person.muted;
          const isCamOff = person.isSelf ? camOff : person.cameraOff;
          const isSpeaking = person.speaking && !isMuted;

          return (
            <div
              key={person.id}
              className={cn(
                'relative flex min-h-0 flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br transition',
                person.toneClass,
                isSpeaking ? 'ring-2 ring-[var(--brand-primary)]' : 'border border-white/10'
              )}
            >
              {isCamOff ? (
                <div className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-m-surface/15 text-[18px] font-semibold text-white">
                  {person.initials}
                </div>
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-m-surface/15 text-[22px] font-semibold text-white/90 ring-1 ring-white/15">
                  {person.initials}
                </div>
              )}

              <div className="absolute bottom-2 left-2 flex max-w-[85%] items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                <span className="truncate">{person.name}</span>
                {isSpeaking ? (
                  <AudioWaveform className="h-3 w-3 shrink-0 text-[var(--brand-primary)]" />
                ) : isMuted ? (
                  <MicOff className="h-3 w-3 shrink-0 text-rose-400" />
                ) : null}
              </div>
            </div>
          );
        })}
      </main>

      <div className="shrink-0 py-2 text-center text-[12px] text-white/60">
        华东协作平台二期周例会
      </div>

      <footer className="safe-pb shrink-0 px-3 pb-3 pt-1">
        <div className="grid grid-cols-5 gap-1 rounded-3xl border border-white/10 bg-m-surface/10 px-2.5 py-2.5 backdrop-blur-md">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setMicMuted((prev) => !prev)}
            aria-pressed={micMuted}
            data-mobile-interactive="true"
            className="flex h-auto flex-col items-center gap-1 rounded-xl p-1 text-[10px] text-white/75 hover:bg-m-surface/10 hover:text-white"
          >
            <span
              className={cn(
                'flex h-[46px] w-[46px] items-center justify-center rounded-full transition-colors',
                micMuted ? 'bg-red-600 text-white' : 'bg-m-surface/15 text-white'
              )}
            >
              {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </span>
            <span>静音</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => setCamOff((prev) => !prev)}
            aria-pressed={!camOff}
            data-mobile-interactive="true"
            className="flex h-auto flex-col items-center gap-1 rounded-xl p-1 text-[10px] text-white/75 hover:bg-m-surface/10 hover:text-white"
          >
            <span
              className={cn(
                'flex h-[46px] w-[46px] items-center justify-center rounded-full transition-colors',
                camOff ? 'bg-m-surface/15 text-white' : 'bg-[var(--brand-primary)] text-white'
              )}
            >
              {camOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
            </span>
            <span>视频</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => setSpeakerOn((prev) => !prev)}
            aria-pressed={speakerOn}
            data-mobile-interactive="true"
            className="flex h-auto flex-col items-center gap-1 rounded-xl p-1 text-[10px] text-white/90 hover:bg-m-surface/10 hover:text-white"
          >
            <span
              className={cn(
                'flex h-[46px] w-[46px] items-center justify-center rounded-full transition-colors',
                speakerOn ? 'bg-m-surface text-m-primary' : 'bg-m-surface/15 text-white'
              )}
            >
              {speakerOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </span>
            <span>免提</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSharing((prev) => {
                const next = !prev;
                showToast(next ? '已开启屏幕共享' : '已停止屏幕共享', 'info');
                return next;
              });
            }}
            aria-pressed={sharing}
            data-mobile-interactive="true"
            className="flex h-auto flex-col items-center gap-1 rounded-xl p-1 text-[10px] text-white/75 hover:bg-m-surface/10 hover:text-white"
          >
            <span
              className={cn(
                'flex h-[46px] w-[46px] items-center justify-center rounded-full transition-colors',
                sharing ? 'bg-[var(--brand-primary)] text-white' : 'bg-m-surface/15 text-white'
              )}
            >
              <MonitorUp className="h-5 w-5" />
            </span>
            <span>共享</span>
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={handleHangup}
            data-mobile-interactive="true"
            className="flex h-auto flex-col items-center gap-1 rounded-xl p-1 text-[10px] text-white/90 hover:bg-m-surface/10 hover:text-white"
          >
            <span className="flex h-[46px] w-[46px] items-center justify-center rounded-full bg-red-600 text-white">
              <PhoneOff className="h-5 w-5" />
            </span>
            <span>挂断</span>
          </Button>
        </div>
      </footer>
    </div>
  );
}
