import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MobileNavBar, MobileSwitch, useMobileToast } from '../components/mobile/ui';
import { useH5Store } from '../store/h5Store';
import { cn } from '@/lib/utils';

interface WizardFormViewProps {
  onBack: () => void;
  onOpenLedger: () => void;
}

const STEPS = [
  { key: 'base', label: '基本信息' },
  { key: 'schedule', label: '资源与排期' },
  { key: 'confirm', label: '确认提交' }
];

const SUBJECT_OPTIONS = [
  '华东区域服务组',
  '华南区域服务组',
  '项目交付一部',
  '综合行政组'
];

export function WizardFormView({ onBack, onOpenLedger }: WizardFormViewProps) {
  const { addRecord, resetEpoch } = useH5Store();
  const { showToast } = useMobileToast();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('华东协作平台二期申报');
  const [subject, setSubject] = useState('华东区域服务组');
  const [amount, setAmount] = useState('15000');
  const [startDate, setStartDate] = useState('2027-01-15');
  const [endDate, setEndDate] = useState('2027-04-30');
  const [headcount, setHeadcount] = useState('6');
  const [crossDept, setCrossDept] = useState(true);
  const [note, setNote] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const epochRef = useRef(resetEpoch);

  useEffect(() => {
    if (epochRef.current !== resetEpoch) {
      epochRef.current = resetEpoch;
      setStep(1);
      setTitle('华东协作平台二期申报');
      setSubject('华东区域服务组');
      setAmount('15000');
      setStartDate('2027-01-15');
      setEndDate('2027-04-30');
      setHeadcount('6');
      setCrossDept(true);
      setNote('');
      setErrorMessage('');
    }
  }, [resetEpoch]);

  const numericAmount = Math.max(0, Number(amount) || 0);

  const handleNext = () => {
    if (step === 0 && !title.trim()) {
      setErrorMessage('请填写申报标题');
      return;
    }
    if (step === 1 && (!startDate.trim() || !endDate.trim())) {
      setErrorMessage('请填写预计开始与完成日期');
      return;
    }
    setErrorMessage('');
    setStep((prev) => Math.min(STEPS.length - 1, prev + 1));
  };

  const handleSubmit = () => {
    addRecord({
      title: title.trim() || '项目申报向导记录',
      category: '向导填报',
      subject,
      amount: numericAmount,
      status: '审批中'
    });
    showToast('项目申报已提交', 'success');
    onOpenLedger();
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar title="项目申报向导" onBack={onBack} />

      <div className="shrink-0 border-b border-[var(--m-border-subtle)] bg-[var(--m-surface)] px-5 py-3.5">
        <div className="flex items-start justify-between">
          {STEPS.map((item, idx) => {
            const completed = idx < step;
            const active = idx === step;
            return (
              <React.Fragment key={item.key}>
                <div className="flex flex-col items-center gap-1.5">
                  <span
                    className={cn(
                      'flex h-[22px] w-[22px] items-center justify-center rounded-full text-xs font-semibold tabular-nums',
                      completed &&
                        'border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]',
                      active && 'bg-[var(--brand-primary)] text-white',
                      !completed &&
                        !active &&
                        'border border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[var(--m-text-tertiary)]'
                    )}
                  >
                    {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span
                    className={cn(
                      'text-[11px]',
                      completed && 'text-[var(--brand-primary)]',
                      active && 'font-semibold text-[var(--brand-primary)]',
                      !completed && !active && 'text-[var(--m-text-secondary)]'
                    )}
                  >
                    {item.label}
                  </span>
                </div>
                {idx < STEPS.length - 1 ? (
                  <div
                    className={cn(
                      'mt-[11px] h-px flex-1 mx-2',
                      idx < step ? 'bg-[var(--brand-primary)]' : 'bg-[var(--m-border-subtle)]'
                    )}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <section className="space-y-4 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-4">
          {step === 0 ? (
            <>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--m-text-primary)]">
                  第 1 步 基本信息
                </h2>
                <p className="mt-1 text-xs text-[var(--m-text-secondary)]">
                  请确认申报标题与归属部门
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wizard-title" className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  申报标题 *
                </label>
                <Input
                  id="wizard-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  placeholder="请输入项目申报标题"
                  data-mobile-interactive="true"
                  className="h-11 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-sm text-[var(--m-text-primary)]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  归属部门
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {SUBJECT_OPTIONS.map((option) => {
                    const selected = subject === option;
                    return (
                      <Button
                        key={option}
                        type="button"
                        variant="ghost"
                        data-mobile-interactive="true"
                        onClick={() => setSubject(option)}
                        className={cn(
                          'h-10 rounded-md border text-[13px] font-medium',
                          selected
                            ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                            : 'border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[var(--m-text-primary)]'
                        )}
                      >
                        {option}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wizard-amount" className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  预估金额 元
                </label>
                <Input
                  id="wizard-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  data-mobile-interactive="true"
                  className="h-11 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-sm tabular-nums text-[var(--m-text-primary)]"
                />
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--m-text-primary)]">
                  第 2 步 资源与排期
                </h2>
                <p className="mt-1 text-xs text-[var(--m-text-secondary)]">
                  请填写预计周期与核心资源需求
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wizard-start" className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  预计开始日期 *
                </label>
                <div className="relative flex items-center">
                  <Input
                    id="wizard-start"
                    type="text"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    data-mobile-interactive="true"
                    className="h-11 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface)] pr-9 text-sm tabular-nums text-[var(--m-text-primary)]"
                  />
                  <Calendar className="pointer-events-none absolute right-3 h-4 w-4 text-[var(--m-text-tertiary)]" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wizard-end" className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  预计完成日期 *
                </label>
                <div className="relative flex items-center">
                  <Input
                    id="wizard-end"
                    type="text"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    data-mobile-interactive="true"
                    className="h-11 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface)] pr-9 text-sm tabular-nums text-[var(--m-text-primary)]"
                  />
                  <Calendar className="pointer-events-none absolute right-3 h-4 w-4 text-[var(--m-text-tertiary)]" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wizard-headcount" className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  预计投入人数
                </label>
                <div className="relative flex items-center">
                  <Input
                    id="wizard-headcount"
                    type="number"
                    value={headcount}
                    onChange={(e) => setHeadcount(e.target.value)}
                    data-mobile-interactive="true"
                    className="h-11 rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface)] pr-9 text-sm tabular-nums text-[var(--m-text-primary)]"
                  />
                  <span className="pointer-events-none absolute right-3 text-xs text-[var(--m-text-secondary)]">
                    人
                  </span>
                </div>
              </div>

              <div className="flex h-11 items-center justify-between border-y border-[var(--m-border-subtle)]">
                <span className="text-[13px] font-medium text-[var(--m-text-primary)]">
                  是否需要跨部门协同
                </span>
                <MobileSwitch checked={crossDept} onChange={setCrossDept} />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wizard-note" className="block text-[13px] font-medium text-[var(--m-text-primary)]">
                  补充说明
                </label>
                <Textarea
                  id="wizard-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="请输入关键依赖项或风险备注"
                  data-mobile-interactive="true"
                  className="rounded-md border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-sm text-[var(--m-text-primary)]"
                />
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div>
                <h2 className="text-[15px] font-semibold text-[var(--m-text-primary)]">
                  第 3 步 确认提交
                </h2>
                <p className="mt-1 text-xs text-[var(--m-text-secondary)]">
                  请核对以下申报内容后提交审批
                </p>
              </div>

              <div className="divide-y divide-[var(--m-border-subtle)] rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-3">
                <div className="flex h-11 items-center justify-between text-[13px]">
                  <span className="text-[var(--m-text-secondary)]">申报标题</span>
                  <span className="truncate pl-4 font-medium text-[var(--m-text-primary)]">
                    {title || '未填写'}
                  </span>
                </div>
                <div className="flex h-11 items-center justify-between text-[13px]">
                  <span className="text-[var(--m-text-secondary)]">归属部门</span>
                  <span className="font-medium text-[var(--m-text-primary)]">{subject}</span>
                </div>
                <div className="flex h-11 items-center justify-between text-[13px]">
                  <span className="text-[var(--m-text-secondary)]">预估金额</span>
                  <span className="font-semibold tabular-nums text-[var(--brand-primary)]">
                    ¥{numericAmount.toLocaleString('zh-CN')}
                  </span>
                </div>
                <div className="flex h-11 items-center justify-between text-[13px]">
                  <span className="text-[var(--m-text-secondary)]">预计周期</span>
                  <span className="tabular-nums text-[var(--m-text-primary)]">
                    {startDate} 至 {endDate}
                  </span>
                </div>
                <div className="flex h-11 items-center justify-between text-[13px]">
                  <span className="text-[var(--m-text-secondary)]">投入人数</span>
                  <span className="tabular-nums text-[var(--m-text-primary)]">{headcount || '0'} 人</span>
                </div>
                <div className="flex h-11 items-center justify-between text-[13px]">
                  <span className="text-[var(--m-text-secondary)]">跨部门协同</span>
                  <span className="text-[var(--m-text-primary)]">{crossDept ? '是' : '否'}</span>
                </div>
              </div>
            </>
          ) : null}

          {errorMessage ? (
            <div className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">
              {errorMessage}
            </div>
          ) : null}
        </section>
      </main>

      <footer className="safe-pb flex shrink-0 items-center gap-2 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        <Button
          type="button"
          variant="ghost"
          disabled={step === 0}
          data-mobile-interactive="true"
          onClick={() => {
            setErrorMessage('');
            setStep((prev) => Math.max(0, prev - 1));
          }}
          className="h-[42px] w-[84px] shrink-0 rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[13px] font-medium text-[var(--m-text-primary)]"
        >
          上一步
        </Button>

        <Button
          type="button"
          variant="ghost"
          data-mobile-interactive="true"
          onClick={() => showToast('向导草稿已保存', 'info')}
          className="h-[42px] w-[84px] shrink-0 rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface)] text-[13px] font-medium text-[var(--m-text-secondary)]"
        >
          存草稿
        </Button>

        {step < STEPS.length - 1 ? (
          <Button
            type="button"
            data-mobile-interactive="true"
            onClick={handleNext}
            className="h-[42px] flex-1 rounded-lg bg-[var(--brand-primary)] text-sm font-semibold text-white hover:bg-[var(--brand-primary)]/90"
          >
            下一步
          </Button>
        ) : (
          <Button
            type="button"
            data-testid="wizard-form-submit-btn"
            data-mobile-interactive="true"
            onClick={handleSubmit}
            className="h-[42px] flex-1 rounded-lg bg-[var(--brand-primary)] text-sm font-semibold text-white hover:bg-[var(--brand-primary)]/90"
          >
            确认提交
          </Button>
        )}
      </footer>
    </div>
  );
}
