import React, { useState } from 'react';
import {
  Bookmark,
  Download,
  FileText,
  Share2,
  ThumbsUp
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  MobileCard,
  MobileNavBar,
  MobileTag,
  useMobileToast
} from '../../components/mobile/ui';

export interface RichArticleViewProps {
  onBack: () => void;
}

export function RichArticleView({ onBack }: RichArticleViewProps) {
  const { showToast } = useMobileToast();
  const [liked, setLiked] = useState<boolean>(false);
  const [bookmarked, setBookmarked] = useState<boolean>(false);
  const [acknowledged, setAcknowledged] = useState<boolean>(false);

  const likeCount = liked ? 29 : 28;

  return (
    <div
      data-testid="v3-rich-article-view"
      className="flex h-full min-h-0 flex-col bg-[var(--m-surface)]"
    >
      <MobileNavBar
        title="公告详情"
        onBack={onBack}
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="分享公告"
            onClick={() => showToast('已复制公告链接', 'info')}
            className="h-9 w-9 text-[var(--m-text-primary)]"
          >
            <Share2 className="h-[18px] w-[18px]" />
          </Button>
        }
      />

      <div className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <article className="space-y-4">
          <div className="space-y-2.5">
            <MobileTag tone="brand">系统公告</MobileTag>
            <h1 className="text-[20px] font-semibold leading-7 text-[var(--m-text-primary)]">
              关于 2027 年一季度协作平台规范与资料库升级的通知
            </h1>
          </div>

          <div className="flex items-center justify-between gap-2 border-b border-[var(--m-border-subtle)] pb-3">
            <div className="flex min-w-0 items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--m-surface-inset)] text-[11px] font-semibold text-[var(--m-text-secondary)]">
                综
              </div>
              <span className="truncate text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                综合行政组 发布于 2026-12-24
              </span>
            </div>
            <span className="shrink-0 text-[12px] tabular-nums text-[var(--m-text-secondary)]">
              已读 142
            </span>
          </div>

          <div className="aspect-video w-full overflow-hidden rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)]">
            <svg
              viewBox="0 0 360 202"
              className="h-full w-full"
              role="img"
              aria-label="现代简约办公空间封面"
            >
              <rect width="360" height="202" fill="var(--m-surface-inset)" />
              <rect x="0" y="138" width="360" height="64" fill="var(--m-canvas)" />
              <rect x="34" y="34" width="128" height="104" rx="4" fill="var(--m-surface)" stroke="var(--m-border-subtle)" />
              <rect x="178" y="54" width="148" height="84" rx="4" fill="var(--m-surface)" stroke="var(--m-border-subtle)" />
              <rect x="52" y="58" width="92" height="6" rx="3" fill="var(--m-border-subtle)" />
              <rect x="52" y="76" width="74" height="6" rx="3" fill="var(--m-border-subtle)" />
              <rect x="52" y="94" width="52" height="22" rx="3" fill="var(--brand-primary-soft)" />
              <rect x="196" y="74" width="112" height="44" rx="3" fill="var(--m-surface-inset)" />
              <line x1="0" y1="138" x2="360" y2="138" stroke="var(--m-border-subtle)" strokeWidth="1" />
            </svg>
          </div>

          <div className="space-y-4 text-[14px] leading-6 text-[var(--m-text-primary)]">
            <p>
              为进一步提升跨部门协作效率与文档检索准确性，平台将于 2027 年 1 月起启用新版季度资料库目录分类标准。
            </p>

            <section className="space-y-2">
              <h2 className="text-[15px] font-semibold text-[var(--m-text-primary)]">
                一 主要变更事项
              </h2>
              <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-6 text-[var(--m-text-primary)]">
                <li>统一跨区域项目文档命名规则与归档层级</li>
                <li>启用基于组织空间的细粒度只读与编辑授权</li>
                <li>支持按季度自动生成资料目录索引清单</li>
              </ul>
            </section>

            <div className="rounded-md border border-[var(--m-border-subtle)] border-l-[3px] border-l-[var(--brand-primary)] bg-[var(--m-surface-inset)] p-3 text-[13px] leading-5 text-[var(--m-text-secondary)]">
              提示 历史归档文档将自动保留原访问链接，无需手动迁移。
            </div>

            <MobileCard
              interactive
              testId="article-attachment-card"
              onClick={() => showToast('已开始下载 目录分类规范说明_v3.pdf', 'success')}
              className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2.5 shadow-none"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                  <FileText className="h-[18px] w-[18px]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">
                    目录分类规范说明_v3.pdf
                  </div>
                  <div className="mt-0.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                    1.8 MB
                  </div>
                </div>
                <Download className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
              </div>
            </MobileCard>
          </div>
        </article>
      </div>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setLiked((prev) => !prev);
                showToast(liked ? '已取消点赞' : '已点赞', 'info');
              }}
              className={cn(
                'h-[38px] gap-1.5 rounded-lg px-2.5 text-[13px] font-normal tabular-nums',
                liked
                  ? 'text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                  : 'text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]'
              )}
            >
              <ThumbsUp className={cn('h-4 w-4', liked && 'fill-current')} />
              <span>点赞 {likeCount}</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              data-testid="article-bookmark-btn"
              onClick={() => {
                setBookmarked((prev) => !prev);
                showToast(bookmarked ? '已取消收藏' : '已收藏公告', 'info');
              }}
              className={cn(
                'h-[38px] gap-1.5 rounded-lg px-2.5 text-[13px] font-normal',
                bookmarked
                  ? 'text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                  : 'text-[var(--m-text-secondary)] hover:bg-[var(--m-surface-inset)]'
              )}
            >
              <Bookmark className={cn('h-4 w-4', bookmarked && 'fill-current')} />
              <span>收藏</span>
            </Button>
          </div>

          <Button
            type="button"
            data-testid="article-ack-btn"
            onClick={() => {
              setAcknowledged((prev) => !prev);
              showToast(acknowledged ? '已取消已读确认' : '已确认阅读', 'success');
            }}
            className={cn(
              'h-[38px] rounded-lg px-5 text-[13px] font-semibold',
              acknowledged
                ? 'border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]'
                : 'bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary)]/90'
            )}
          >
            {acknowledged ? '已确认' : '确认已读'}
          </Button>
        </div>
      </footer>
    </div>
  );
}
