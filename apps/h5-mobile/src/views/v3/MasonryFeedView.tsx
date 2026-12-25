import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Heart, Plus, Search } from 'lucide-react';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

type FeedCategory = '全部' | '最佳实践' | '现场实拍' | '案例展示' | '参考图库';

interface FeedItem {
  id: string;
  column: 'left' | 'right';
  category: Exclude<FeedCategory, '全部'>;
  tag: string;
  title: string;
  author: string;
  initial: string;
  likes: number;
  mediaHeight: string;
  mediaVariant: 'workspace' | 'binders' | 'whiteboard' | 'rack' | 'desk';
}

const FILTERS: FeedCategory[] = ['全部', '最佳实践', '现场实拍', '案例展示', '参考图库'];

const FEED_ITEMS: FeedItem[] = [
  {
    id: 'l1',
    column: 'left',
    category: '参考图库',
    tag: '空间规范',
    title: '华东协作中心工位与会议室标准化陈列参考',
    author: '林嘉禾',
    initial: '林',
    likes: 42,
    mediaHeight: 'h-48',
    mediaVariant: 'workspace'
  },
  {
    id: 'l2',
    column: 'left',
    category: '最佳实践',
    tag: '归档模板',
    title: '季度资料库封面标签与目录整理示例',
    author: '综合行政组',
    initial: '行',
    likes: 28,
    mediaHeight: 'h-32',
    mediaVariant: 'binders'
  },
  {
    id: 'r1',
    column: 'right',
    category: '最佳实践',
    tag: '最佳实践',
    title: '跨部门项目里程碑复盘看板搭建思路',
    author: '陈明',
    initial: '陈',
    likes: 65,
    mediaHeight: 'h-40',
    mediaVariant: 'whiteboard'
  },
  {
    id: 'r2',
    column: 'right',
    category: '现场实拍',
    tag: '现场实拍',
    title: '标准机柜布线与铭牌编号对照样例',
    author: '陆远',
    initial: '陆',
    likes: 19,
    mediaHeight: 'h-44',
    mediaVariant: 'rack'
  },
  {
    id: 'r3',
    column: 'right',
    category: '案例展示',
    tag: '案例展示',
    title: '新人入职首周学习路径清单模板',
    author: '周宇航',
    initial: '周',
    likes: 34,
    mediaHeight: 'h-32',
    mediaVariant: 'desk'
  }
];

function EditorialCover({ variant }: { variant: FeedItem['mediaVariant'] }) {
  if (variant === 'workspace') {
    return (
      <svg
        viewBox="0 0 240 240"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ws-wall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DCEBFF" />
            <stop offset="55%" stopColor="#EDF4FC" />
            <stop offset="100%" stopColor="#F8FAFC" />
          </linearGradient>
          <linearGradient id="ws-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E4D4BE" />
            <stop offset="100%" stopColor="#CBB292" />
          </linearGradient>
          <linearGradient id="ws-sun" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="240" height="240" fill="url(#ws-wall)" />
        <polygon points="0,152 240,152 240,240 0,240" fill="url(#ws-floor)" />
        <rect x="20" y="24" width="138" height="92" rx="6" fill="#FFFFFF" stroke="#B7CEEC" strokeWidth="3" />
        <rect x="28" y="32" width="58" height="76" rx="2" fill="#BFD9F8" />
        <rect x="92" y="32" width="58" height="76" rx="2" fill="#D4E6FC" />
        <polygon points="28,32 86,32 135,152 55,152" fill="url(#ws-sun)" />
        <rect x="174" y="38" width="46" height="58" rx="4" fill="#FFFFFF" stroke="#D1DBE8" strokeWidth="2" />
        <rect x="182" y="48" width="30" height="22" rx="2" fill="#0D65E8" opacity="0.82" />
        <rect x="182" y="76" width="22" height="5" rx="2" fill="#94A3B8" />
        <rect x="182" y="85" width="28" height="4" rx="2" fill="#CBD5E1" />
        <rect x="34" y="136" width="118" height="10" rx="3" fill="#8C6239" />
        <rect x="42" y="146" width="6" height="46" fill="#5D4037" />
        <rect x="138" y="146" width="6" height="46" fill="#5D4037" />
        <rect x="64" y="108" width="48" height="28" rx="3" fill="#1E293B" />
        <rect x="68" y="112" width="40" height="20" rx="1.5" fill="#3B82F6" />
        <rect x="84" y="136" width="8" height="4" fill="#334155" />
        <rect x="122" y="122" width="18" height="14" rx="2" fill="#E2E8F0" />
        <rect x="125" y="126" width="12" height="2" rx="1" fill="#64748B" />
        <rect x="168" y="156" width="24" height="34" rx="4" fill="#D97706" />
        <path d="M180 156 C168 138 162 122 174 114 C180 126 180 140 180 156 Z" fill="#16A34A" />
        <path d="M180 156 C194 140 202 126 190 112 C182 124 180 142 180 156 Z" fill="#15803D" />
        <path d="M180 156 C178 132 176 116 182 104 C188 118 184 138 180 156 Z" fill="#22C55E" />
        <rect x="52" y="154" width="38" height="36" rx="10" fill="#1D4ED8" opacity="0.92" />
        <rect x="46" y="182" width="50" height="10" rx="5" fill="#1E3A8A" />
      </svg>
    );
  }
  if (variant === 'binders') {
    return (
      <svg
        viewBox="0 0 240 160"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bd-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="50%" stopColor="#FFFBEB" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="240" height="160" fill="url(#bd-bg)" />
        <rect x="0" y="132" width="240" height="28" fill="#D4B895" />
        <rect x="28" y="34" width="34" height="98" rx="4" fill="#0D65E8" />
        <rect x="35" y="48" width="20" height="30" rx="2" fill="#FFFFFF" />
        <circle cx="45" cy="112" r="6" fill="#DBEAFE" />
        <rect x="68" y="20" width="38" height="112" rx="4" fill="#0F766E" />
        <rect x="76" y="36" width="22" height="34" rx="2" fill="#FFFFFF" />
        <rect x="80" y="44" width="14" height="4" rx="1" fill="#0F766E" />
        <rect x="80" y="52" width="10" height="3" rx="1" fill="#99F6E4" />
        <circle cx="87" cy="110" r="6" fill="#CCFBF1" />
        <rect x="112" y="42" width="32" height="90" rx="4" fill="#D97706" />
        <rect x="118" y="56" width="20" height="24" rx="2" fill="#FFFFFF" />
        <circle cx="128" cy="112" r="5" fill="#FEF3C7" />
        <rect x="150" y="28" width="36" height="104" rx="4" fill="#1E293B" />
        <rect x="158" y="44" width="20" height="30" rx="2" fill="#FFFFFF" />
        <rect x="162" y="52" width="12" height="4" rx="1" fill="#0D65E8" />
        <circle cx="168" cy="110" r="6" fill="#64748B" />
        <rect x="192" y="52" width="26" height="80" rx="4" fill="#DC2626" opacity="0.88" />
        <rect x="198" y="64" width="14" height="22" rx="2" fill="#FFFFFF" />
      </svg>
    );
  }
  if (variant === 'whiteboard') {
    return (
      <svg
        viewBox="0 0 240 200"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wb-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EFF6FF" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
        </defs>
        <rect width="240" height="200" fill="url(#wb-bg)" />
        <rect x="14" y="18" width="212" height="164" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="3" />
        <rect x="28" y="34" width="54" height="16" rx="4" fill="#0D65E8" opacity="0.14" />
        <rect x="93" y="34" width="54" height="16" rx="4" fill="#D97706" opacity="0.18" />
        <rect x="158" y="34" width="54" height="16" rx="4" fill="#16A34A" opacity="0.18" />
        <rect x="28" y="60" width="54" height="36" rx="4" fill="#DBEAFE" />
        <rect x="34" y="68" width="38" height="5" rx="2" fill="#1D4ED8" />
        <rect x="34" y="78" width="26" height="4" rx="2" fill="#60A5FA" />
        <rect x="28" y="104" width="54" height="32" rx="4" fill="#FDE68A" />
        <rect x="34" y="112" width="40" height="5" rx="2" fill="#B45309" />
        <rect x="34" y="122" width="28" height="4" rx="2" fill="#F59E0B" />
        <rect x="93" y="60" width="54" height="44" rx="4" fill="#FEF3C7" />
        <rect x="99" y="68" width="42" height="5" rx="2" fill="#D97706" />
        <rect x="99" y="78" width="32" height="4" rx="2" fill="#FBBF24" />
        <rect x="99" y="88" width="22" height="4" rx="2" fill="#FBBF24" />
        <rect x="93" y="112" width="54" height="30" rx="4" fill="#E0E7FF" />
        <rect x="99" y="120" width="34" height="5" rx="2" fill="#4338CA" />
        <rect x="158" y="60" width="54" height="32" rx="4" fill="#DCFCE7" />
        <rect x="164" y="68" width="36" height="5" rx="2" fill="#15803D" />
        <rect x="164" y="78" width="28" height="4" rx="2" fill="#4ADE80" />
        <rect x="158" y="100" width="54" height="32" rx="4" fill="#DCFCE7" />
        <rect x="164" y="108" width="40" height="5" rx="2" fill="#15803D" />
        <rect x="28" y="154" width="184" height="10" rx="5" fill="#F1F5F9" />
        <rect x="28" y="154" width="128" height="10" rx="5" fill="#0D65E8" />
      </svg>
    );
  }
  if (variant === 'rack') {
    return (
      <svg
        viewBox="0 0 240 220"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="rk-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
        </defs>
        <rect width="240" height="220" fill="url(#rk-bg)" />
        <rect x="24" y="18" width="192" height="184" rx="8" fill="#111827" stroke="#334155" strokeWidth="3" />
        <rect x="36" y="32" width="168" height="28" rx="4" fill="#1F2937" stroke="#475569" strokeWidth="1" />
        <circle cx="52" cy="46" r="4" fill="#22C55E" />
        <circle cx="66" cy="46" r="4" fill="#22C55E" />
        <circle cx="80" cy="46" r="4" fill="#3B82F6" />
        <rect x="104" y="40" width="84" height="12" rx="2" fill="#0F172A" />
        <rect x="36" y="70" width="168" height="28" rx="4" fill="#1F2937" stroke="#475569" strokeWidth="1" />
        <rect x="46" y="78" width="14" height="12" rx="2" fill="#0D65E8" />
        <rect x="64" y="78" width="14" height="12" rx="2" fill="#0D65E8" />
        <rect x="82" y="78" width="14" height="12" rx="2" fill="#F59E0B" />
        <rect x="100" y="78" width="14" height="12" rx="2" fill="#0D65E8" />
        <rect x="118" y="78" width="14" height="12" rx="2" fill="#22C55E" />
        <rect x="148" y="80" width="44" height="8" rx="2" fill="#38BDF8" opacity="0.6" />
        <rect x="36" y="108" width="168" height="28" rx="4" fill="#1F2937" stroke="#475569" strokeWidth="1" />
        <circle cx="52" cy="122" r="4" fill="#22C55E" />
        <circle cx="66" cy="122" r="4" fill="#F59E0B" />
        <rect x="86" y="116" width="102" height="12" rx="2" fill="#0F172A" />
        <path d="M53 90 C53 102 44 140 56 160" fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <path d="M71 90 C71 106 88 136 82 162" fill="none" stroke="#0D65E8" strokeWidth="3" strokeLinecap="round" />
        <path d="M89 90 C96 108 118 132 114 162" fill="none" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        <path d="M125 90 C134 114 148 136 144 162" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" />
        <rect x="36" y="156" width="168" height="30" rx="4" fill="#1F2937" stroke="#475569" strokeWidth="1" />
        <rect x="46" y="166" width="148" height="10" rx="2" fill="#0D65E8" opacity="0.35" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 240 160"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="dk-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="60%" stopColor="#F0FDF4" />
          <stop offset="100%" stopColor="#FEF9C3" />
        </linearGradient>
      </defs>
      <rect width="240" height="160" fill="url(#dk-bg)" />
      <rect x="46" y="20" width="148" height="122" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="86" y="12" width="68" height="16" rx="6" fill="#0D65E8" />
      <circle cx="72" cy="54" r="7" fill="#16A34A" />
      <path d="M68.5 54 L71 56.5 L75.5 51.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="88" y="49" width="82" height="10" rx="3" fill="#1E293B" />
      <circle cx="72" cy="84" r="7" fill="#16A34A" />
      <path d="M68.5 84 L71 86.5 L75.5 81.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="88" y="79" width="66" height="10" rx="3" fill="#475569" />
      <circle cx="72" cy="114" r="7" fill="none" stroke="#0D65E8" strokeWidth="2.5" />
      <rect x="88" y="109" width="76" height="10" rx="3" fill="#94A3B8" />
      <rect x="192" y="96" width="24" height="32" rx="5" fill="#F59E0B" />
      <rect x="198" y="104" width="12" height="14" rx="2" fill="#FFFFFF" />
    </svg>
  );
}

export interface MasonryFeedViewProps {
  onBack: () => void;
}

export function MasonryFeedView({ onBack }: MasonryFeedViewProps) {
  const { showToast } = useMobileToast();
  const [filter, setFilter] = useState<FeedCategory>('全部');
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(() => {
    if (filter === '全部') {
      return FEED_ITEMS;
    }
    return FEED_ITEMS.filter((item) => item.category === filter);
  }, [filter]);

  const leftItems = useMemo(
    () =>
      visibleItems.filter((_, idx) =>
        filter === '全部' ? visibleItems[idx].column === 'left' : idx % 2 === 0
      ),
    [filter, visibleItems]
  );

  const rightItems = useMemo(
    () =>
      visibleItems.filter((_, idx) =>
        filter === '全部' ? visibleItems[idx].column === 'right' : idx % 2 === 1
      ),
    [filter, visibleItems]
  );

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderCard = (item: FeedItem) => {
    const liked = Boolean(likedIds[item.id]);
    const likeCount = item.likes + (liked ? 1 : 0);
    return (
      <article
        key={item.id}
        className="overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]"
      >
        <div
          className={cn(
            'w-full overflow-hidden border-b border-[var(--m-divider)]',
            item.mediaHeight
          )}
        >
          <EditorialCover variant={item.mediaVariant} />
        </div>
        <div className="space-y-2 p-2.5">
          <span className="inline-block rounded bg-[var(--brand-primary-soft)] px-2 py-0.5 text-[11px] font-medium leading-[16px] text-[var(--brand-primary)]">
            {item.tag}
          </span>
          <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-[var(--m-text-primary)]">
            {item.title}
          </h3>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[10px] font-semibold leading-none text-[var(--m-text-primary)]">
                {item.initial}
              </span>
              <span className="truncate text-[11px] leading-[16px] text-[var(--m-text-secondary)]">
                {item.author}
              </span>
            </div>
            <Button
              type="button"
              variant="ghost"
              data-mobile-interactive="true"
              aria-pressed={liked}
              onClick={() => toggleLike(item.id)}
              className={cn(
                'flex h-auto shrink-0 items-center gap-1 rounded px-1 py-0.5 text-[11px] font-normal leading-[16px] hover:bg-[var(--m-surface-inset)]',
                liked
                  ? 'text-[var(--h5-danger)] hover:text-[var(--h5-danger)]'
                  : 'text-[var(--m-text-secondary)] hover:text-[var(--m-text-primary)]'
              )}
            >
              <Heart className={cn('h-3.5 w-3.5', liked && 'fill-current')} />
              <span className="tabular-nums">{likeCount}</span>
            </Button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title="发现"
        onBack={onBack}
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="搜索内容"
            data-mobile-interactive="true"
            onClick={() => showToast('正在打开内容搜索', 'info')}
            className="h-9 w-9 rounded-full text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]"
          >
            <Search className="h-4 w-4" />
          </Button>
        }
      />

      <div className="scrollbar-none shrink-0 overflow-x-auto border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2">
        <div className="flex items-center gap-2">
          {FILTERS.map((cat) => {
            const active = filter === cat;
            return (
              <Button
                key={cat}
                type="button"
                variant="ghost"
                data-mobile-interactive="true"
                aria-pressed={active}
                onClick={() => setFilter(cat)}
                className={cn(
                  'h-7 shrink-0 rounded-full border px-3 text-[12px] leading-[16px] transition-colors',
                  active
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                    : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)] font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)] hover:text-[var(--m-text-primary)]'
                )}
              >
                {cat}
              </Button>
            );
          })}
        </div>
      </div>

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <div className="grid grid-cols-2 items-start gap-2 pb-20">
          <div className="space-y-2">{leftItems.map(renderCard)}</div>
          <div className="space-y-2">{rightItems.map(renderCard)}</div>
        </div>
      </main>

      <Button
        type="button"
        variant="default"
        size="icon"
        aria-label="发布内容"
        data-mobile-interactive="true"
        onClick={() => showToast('正在打开内容发布', 'info')}
        className="absolute bottom-4 right-3 z-20 h-11 w-11 rounded-full bg-[var(--brand-primary)] text-white shadow-lg hover:bg-[var(--brand-primary)]"
      >
        <Plus className="h-5 w-5" />
      </Button>
    </div>
  );
}
