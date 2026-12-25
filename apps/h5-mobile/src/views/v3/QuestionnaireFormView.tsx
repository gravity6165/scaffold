import React, { useMemo, useState } from 'react';
import { Check, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MobileNavBar, useMobileToast } from '../../components/mobile/ui';
import { cn } from '@/lib/utils';

const SINGLE_OPTIONS = ['非常顺畅', '基本顺畅', '有待改进'];
const MULTI_OPTIONS = ['审批流转', '文档中心', '排班日历'];
const LIKERT_VALUES = [1, 2, 3, 4, 5];

export interface QuestionnaireFormViewProps {
  onBack: () => void;
}

export function QuestionnaireFormView({ onBack }: QuestionnaireFormViewProps) {
  const { showToast } = useMobileToast();
  const [singleChoice, setSingleChoice] = useState<string>('非常顺畅');
  const [multiChoices, setMultiChoices] = useState<string[]>(['审批流转', '文档中心']);
  const [likert, setLikert] = useState<number>(4);
  const [rating, setRating] = useState<number>(0);

  const completedCount = useMemo(() => {
    let count = 0;
    if (singleChoice) count += 1;
    if (multiChoices.length > 0) count += 1;
    if (likert > 0) count += 1;
    if (rating > 0) count += 1;
    return count;
  }, [singleChoice, multiChoices, likert, rating]);

  const progress = Math.round((completedCount / 4) * 100);

  const toggleMulti = (option: string) => {
    setMultiChoices((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option]
    );
  };

  const handleSubmit = () => {
    if (!singleChoice || likert === 0 || rating === 0) {
      showToast('请先完成必答题目后再提交', 'warning');
      return;
    }
    showToast(`评估已提交 综合评分 ${rating}.0 分`, 'success');
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar title="协作体验评估" onBack={onBack} />

      <div className="shrink-0 border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-3 py-2.5">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-[var(--m-text-secondary)]">作答进度</span>
          <span className="font-semibold tabular-nums text-[var(--brand-primary)]">
            已完成 {completedCount} / 4 题 {progress}%
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--m-border-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--brand-primary)] transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
            <h2 className="mb-2.5 text-sm font-semibold tabular-nums text-[var(--m-text-primary)]">
              01 本季度跨部门沟通整体顺畅度如何 *
            </h2>
            <div className="space-y-2">
              {SINGLE_OPTIONS.map((option) => {
                const selected = singleChoice === option;
                return (
                  <Button
                    key={option}
                    type="button"
                    variant="ghost"
                    role="radio"
                    aria-checked={selected}
                    data-mobile-interactive="true"
                    onClick={() => setSingleChoice(option)}
                    className={cn(
                      'flex h-10 w-full items-center justify-start gap-2.5 rounded-md border px-3 text-[13px] font-normal',
                      selected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]'
                        : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                        selected
                          ? 'border-[var(--brand-primary)]'
                          : 'border-[var(--m-border-subtle)]'
                      )}
                    >
                      {selected ? (
                        <span className="h-2 w-2 rounded-full bg-[var(--brand-primary)]" />
                      ) : null}
                    </span>
                    <span>{option}</span>
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
            <h2 className="mb-2.5 text-sm font-semibold tabular-nums text-[var(--m-text-primary)]">
              02 您最常使用的协作能力有哪些 多选
            </h2>
            <div className="space-y-2">
              {MULTI_OPTIONS.map((option) => {
                const checked = multiChoices.includes(option);
                return (
                  <Button
                    key={option}
                    type="button"
                    variant="ghost"
                    role="checkbox"
                    aria-checked={checked}
                    data-mobile-interactive="true"
                    onClick={() => toggleMulti(option)}
                    className={cn(
                      'flex h-10 w-full items-center justify-start gap-2.5 rounded-md border px-3 text-[13px] font-normal',
                      checked
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]'
                        : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        checked
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                          : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)]'
                      )}
                    >
                      {checked ? <Check className="h-3 w-3" /> : null}
                    </span>
                    <span>{option}</span>
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
            <h2 className="mb-2.5 text-sm font-semibold tabular-nums text-[var(--m-text-primary)]">
              03 流程指引文档是否清晰易懂 *
            </h2>
            <div className="grid grid-cols-5 gap-1.5">
              {LIKERT_VALUES.map((val) => {
                const active = likert === val;
                return (
                  <Button
                    key={val}
                    type="button"
                    variant="ghost"
                    data-mobile-interactive="true"
                    onClick={() => setLikert(val)}
                    className={cn(
                      'h-10 rounded-md border text-sm font-semibold tabular-nums',
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary)] hover:text-white'
                        : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]'
                    )}
                  >
                    {val}
                  </Button>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--m-text-secondary)]">
              <span>完全不清晰</span>
              <span>非常清晰</span>
            </div>
          </section>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
            <h2 className="mb-3 text-sm font-semibold tabular-nums text-[var(--m-text-primary)]">
              04 对整体系统响应体验的综合评分 *
            </h2>
            <div className="flex items-center justify-center gap-3 py-1">
              {LIKERT_VALUES.map((star) => {
                const filled = rating >= star;
                return (
                  <Button
                    key={star}
                    type="button"
                    variant="ghost"
                    size="icon"
                    data-mobile-interactive="true"
                    aria-label={`${star} 星`}
                    aria-pressed={filled}
                    onClick={() => setRating(star)}
                    className={cn(
                      'h-10 w-10 rounded-full p-0 hover:bg-[var(--m-surface-inset)]',
                      filled ? 'text-amber-500' : 'text-[var(--m-border-subtle)]'
                    )}
                  >
                    <Star className={cn('h-7 w-7', filled && 'fill-current')} />
                  </Button>
                );
              })}
            </div>
            <div className="mt-2 text-center text-xs tabular-nums text-[var(--m-text-secondary)]">
              {rating > 0 ? `${rating}.0 / 5.0` : '点击星级评分'}
            </div>
          </section>
        </div>
      </main>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <Button
          type="button"
          data-mobile-interactive="true"
          onClick={handleSubmit}
          className="h-11 w-full rounded-lg bg-[var(--brand-primary)] text-sm font-semibold text-white hover:bg-[var(--brand-primary)]/90"
        >
          提交评估
        </Button>
      </footer>
    </div>
  );
}
