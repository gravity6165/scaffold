import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { MobileNavBar, useMobileToast } from '../components/mobile';
import { useH5Store } from '../store/h5Store';

interface WorkflowFormViewProps {
  onBack: () => void;
  onOpenLedger: () => void;
}

type PriorityLevel = 'normal' | 'important' | 'urgent';

const SPACE_OPTIONS = ['华东区域服务组', '运营协同中心', '综合行政组'];
const DATE_OPTIONS = ['2027-01-15', '2027-01-20', '2027-02-01'];

const PRIORITY_OPTIONS: Array<{ value: PriorityLevel; label: string }> = [
  { value: 'normal', label: '普通' },
  { value: 'important', label: '重要' },
  { value: 'urgent', label: '紧急' }
];

export function WorkflowFormView({ onBack, onOpenLedger }: WorkflowFormViewProps) {
  const { addRecord, createApproval, resetEpoch, isEpochCurrent, activeUser, activePersona } = useH5Store();
  const { showToast } = useMobileToast();
  const [title, setTitle] = useState('');
  const [spaceIdx, setSpaceIdx] = useState(0);
  const [dateIdx, setDateIdx] = useState(0);
  const [ccLead, setCcLead] = useState(true);
  const [priority, setPriority] = useState<PriorityLevel>('normal');
  const [note, setNote] = useState('');
  const [titleError, setTitleError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const epochRef = useRef(resetEpoch);
  const submitTimerRef = useRef<number | null>(null);
  const submittingLockRef = useRef(false);
  const titleFieldRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
        submitTimerRef.current = null;
      }
      submittingLockRef.current = false;
      setSubmitting(false);
      setTitle('');
      setSpaceIdx(0);
      setDateIdx(0);
      setCcLead(true);
      setPriority('normal');
      setNote('');
      setTitleError('');
    }
  }, [resetEpoch]);

  useEffect(() => {
    return () => {
      if (submitTimerRef.current !== null) {
        window.clearTimeout(submitTimerRef.current);
      }
    };
  }, []);

  const selectedSpace = SPACE_OPTIONS[spaceIdx];
  const selectedDate = DATE_OPTIONS[dateIdx];

  const handleSaveDraft = () => {
    showToast('已保存为草稿', 'info');
  };

  const handleSubmit = () => {
    if (submitting || submittingLockRef.current) {
      return;
    }
    submittingLockRef.current = true;
    setSubmitting(true);

    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setTitleError('请输入申请标题');
      submittingLockRef.current = false;
      setSubmitting(false);
      window.requestAnimationFrame(() => {
        titleFieldRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    setTitleError('');
    const capturedEpoch = resetEpoch;
    const dept = activePersona.department || activeUser.title || selectedSpace;
    const detailText = note.trim() || `${cleanTitle} 所属空间 ${selectedSpace} 生效日期 ${selectedDate}`;

    createApproval({
      title: cleanTitle,
      department: dept,
      category: '审批申请',
      amount: 0,
      detail: detailText,
      flowTier: 'approval'
    });
    addRecord({
      title: cleanTitle,
      category: '审批申请',
      subject: selectedSpace,
      amount: 0,
      status: '审批中'
    });
    showToast('审批申请已提交', 'success');

    submitTimerRef.current = window.setTimeout(() => {
      submitTimerRef.current = null;
      if (!isEpochCurrent(capturedEpoch)) {
        return;
      }
      submittingLockRef.current = false;
      setSubmitting(false);
      onOpenLedger();
    }, 500);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title="新建申请"
        onBack={onBack}
        className="shrink-0"
        right={
          <Button
            type="button"
            variant="ghost"
            onClick={handleSaveDraft}
            className="h-8 px-1.5 text-[13px] font-normal text-[var(--m-text-secondary)] hover:bg-transparent"
          >
            存草稿
          </Button>
        }
      />

      <main className="scrollbar-none flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 py-3">
        <section className="flex flex-col gap-3.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
          <h2 className="text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
            基本信息
          </h2>

          <div
            ref={titleFieldRef}
            data-field-error={titleError ? 'true' : undefined}
            className="flex flex-col gap-1.5"
          >
            <label className="text-[13px] leading-[18px] text-[var(--m-text-primary)]">
              申请标题 <span className="text-[var(--h5-danger)]">*</span>
            </label>
            <Input
              type="text"
              value={title}
              placeholder="例如 项目立项申请"
              data-testid="workflow-form-title-input"
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) {
                  setTitleError('');
                }
              }}
              className={cn(
                'h-11 rounded-md bg-[var(--m-surface)] px-3 text-[14px] text-[var(--m-text-primary)] placeholder:text-[var(--m-text-tertiary)]',
                titleError
                  ? 'border-[var(--h5-danger)] focus-visible:ring-[var(--h5-danger)]'
                  : 'border-[var(--m-border)] focus-visible:border-[var(--brand-primary)] focus-visible:ring-[var(--brand-primary)]'
              )}
            />
            {titleError ? (
              <p className="text-[12px] text-[var(--h5-danger)]">{titleError}</p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] leading-[18px] text-[var(--m-text-primary)]">
              所属空间 <span className="text-[var(--h5-danger)]">*</span>
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSpaceIdx((prev) => (prev + 1) % SPACE_OPTIONS.length)}
              className="flex h-11 w-full items-center justify-between rounded-md border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-left font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
            >
              <span className="text-[14px]">{selectedSpace}</span>
              <ChevronRight className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] leading-[18px] text-[var(--m-text-primary)]">
              期望生效日期 <span className="text-[var(--h5-danger)]">*</span>
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDateIdx((prev) => (prev + 1) % DATE_OPTIONS.length)}
              className="flex h-11 w-full items-center justify-between rounded-md border-[var(--m-border)] bg-[var(--m-surface)] px-3 text-left font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-inset)]"
            >
              <span className="text-[14px] tabular-nums">{selectedDate}</span>
              <Calendar className="h-[18px] w-[18px] text-[var(--m-text-secondary)]" />
            </Button>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3.5">
          <h2 className="text-[13px] font-semibold leading-[18px] text-[var(--m-text-primary)]">
            补充配置
          </h2>

          <div className="flex h-11 items-center justify-between">
            <span className="text-[14px] text-[var(--m-text-primary)]">需要同步抄送团队负责人</span>
            <Button
              type="button"
              role="switch"
              aria-checked={ccLead}
              aria-label="同步抄送团队负责人"
              variant="ghost"
              onClick={() => setCcLead((prev) => !prev)}
              className={cn(
                'flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 hover:opacity-95',
                ccLead
                  ? 'justify-end bg-[var(--brand-primary)] hover:bg-[var(--brand-primary)]'
                  : 'justify-start bg-[var(--m-border-strong)] hover:bg-[var(--m-border-strong)]'
              )}
            >
              <span className="h-5 w-5 rounded-full bg-[var(--m-surface)]" />
            </Button>
          </div>

          <div className="h-px bg-[var(--m-border)]" />

          <div className="flex h-11 items-center justify-between gap-2">
            <span className="text-[14px] text-[var(--m-text-primary)]">优先级</span>
            <div className="flex items-center gap-1.5">
              {PRIORITY_OPTIONS.map((opt) => {
                const active = priority === opt.value;
                return (
                  <Button
                    key={opt.value}
                    type="button"
                    variant="ghost"
                    onClick={() => setPriority(opt.value)}
                    className={cn(
                      'h-7 rounded-full border px-2.5 text-[12px] hover:bg-transparent',
                      active
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-medium text-[var(--m-text-primary)]'
                        : 'border-[var(--m-border)] bg-[var(--m-inset)] font-normal text-[var(--m-text-secondary)]'
                    )}
                  >
                    {opt.label}
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="h-px bg-[var(--m-border)]" />

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] leading-[18px] text-[var(--m-text-primary)]">详细说明</span>
            <div className="flex h-24 flex-col justify-between rounded-md border border-[var(--m-border)] bg-[var(--m-inset)] p-2.5">
              <Textarea
                value={note}
                maxLength={300}
                placeholder="请填写申请背景与预期目标"
                onChange={(e) => setNote(e.target.value)}
                className="flex-1 resize-none border-0 bg-transparent p-0 text-[14px] leading-5 text-[var(--m-text-primary)] shadow-none placeholder:text-[var(--m-text-tertiary)] focus-visible:ring-0"
              />
              <span className="text-right text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                {note.length}/300
              </span>
            </div>
          </label>
        </section>
      </main>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border)] bg-[var(--m-surface)] px-3 pt-2.5">
        <Button
          type="button"
          variant="default"
          disabled={submitting}
          data-testid="workflow-form-submit-btn"
          onClick={handleSubmit}
          className="flex h-11 w-full items-center justify-center rounded-lg bg-[var(--brand-primary)] text-[14px] font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
        >
          {submitting ? '提交中' : '提交申请'}
        </Button>
      </footer>
    </div>
  );
}
