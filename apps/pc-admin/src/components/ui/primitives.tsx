'use client';

import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button as ShadcnButton } from './button';
import { Input as ShadcnInput } from './input';
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from './select';
import { cn } from '@/lib/utils';
import { Card as ShadcnCard, CardContent, CardHeader, CardTitle } from './card';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from './sheet';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from './alert-dialog';
import { Skeleton } from './skeleton';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'default' | 'ghost' | 'danger' | 'link' | 'danger-link';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  'data-slot'?: string;
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  'data-slot'?: string;
}

export function Button({
  variant = 'default',
  size = 'md',
  type = 'button',
  loading = false,
  disabled,
  className = '',
  children,
  'data-slot': dataSlot,
  ...props
}: ButtonProps) {
  return (
    <ShadcnButton
      type={type}
      variant={variant}
      size={variant === 'link' || variant === 'danger-link' ? undefined : size}
      loading={loading}
      disabled={disabled}
      data-slot={dataSlot}
      className={className}
      {...props}
    >
      {children}
    </ShadcnButton>
  );
}

export function Input({
  className = '',
  'data-slot': dataSlot,
  ...props
}: InputProps) {
  return (
    <ShadcnInput
      data-slot={dataSlot}
      className={className}
      {...props}
    />
  );
}

const EMPTY_OPTION_VALUE = '__EMPTY_OPTION__';

interface ParsedSelectOption {
  value: string;
  label: string;
  disabled: boolean;
  key: string;
}

function extractOptionText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return '';
  }
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractOptionText).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractOptionText(node.props.children);
  }
  return '';
}

function parseSelectOptions(children: React.ReactNode, acc: ParsedSelectOption[] = []): ParsedSelectOption[] {
  React.Children.forEach(children, (child, index) => {
    if (child === null || child === undefined || typeof child === 'boolean') {
      return;
    }
    if (Array.isArray(child)) {
      parseSelectOptions(child, acc);
      return;
    }
    if (!React.isValidElement<{ value?: string | number | readonly string[]; disabled?: boolean; children?: React.ReactNode }>(child)) {
      return;
    }
    if (child.type === React.Fragment) {
      parseSelectOptions(child.props.children, acc);
      return;
    }
    if (child.type === 'option') {
      const label = extractOptionText(child.props.children);
      const rawValue = child.props.value !== undefined ? String(child.props.value) : label;
      const mappedValue = rawValue === '' ? EMPTY_OPTION_VALUE : rawValue;
      acc.push({
        value: mappedValue,
        label: label || rawValue,
        disabled: Boolean(child.props.disabled),
        key: child.key !== null ? String(child.key) : `${mappedValue}-${acc.length}-${index}`
      });
    }
  });
  return acc;
}

export function Select({
  className = '',
  children,
  value,
  defaultValue,
  onChange,
  disabled,
  id,
  name,
  'aria-label': ariaLabel,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { 'data-slot'?: string }) {
  const options = React.useMemo(() => parseSelectOptions(children), [children]);
  const toRadixValue = (raw: string | number | readonly string[] | undefined): string | undefined => {
    if (raw === undefined) {
      return undefined;
    }
    const str = String(raw);
    return str === '' ? EMPTY_OPTION_VALUE : str;
  };
  const controlledValue = value !== undefined ? toRadixValue(value) : undefined;
  const initialValue = defaultValue !== undefined ? toRadixValue(defaultValue) : undefined;
  const dataSlot = props['data-slot'];

  const handleValueChange = (nextRadixValue: string) => {
    if (!onChange) {
      return;
    }
    const nextVal = nextRadixValue === EMPTY_OPTION_VALUE ? '' : nextRadixValue;
    const fieldName = name ?? '';
    const syntheticEvent = {
      target: { value: nextVal, name: fieldName },
      currentTarget: { value: nextVal, name: fieldName }
    } as React.ChangeEvent<HTMLSelectElement>;
    onChange(syntheticEvent);
  };

  return (
    <RadixSelect
      value={controlledValue}
      defaultValue={initialValue}
      onValueChange={handleValueChange}
      disabled={disabled}
      name={name}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        data-slot={dataSlot}
        className={cn(className)}
      >
        <SelectValue placeholder="请选择" />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.key} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </RadixSelect>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const trimmed = (status ?? '').trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '--') {
    return <span className="text-[14px] leading-[22px] text-[var(--text-secondary)]">-</span>;
  }
  const successSet = new Set([
    '启用', '成功', '已完成', '可见', '已通过', '已办结', '正常', '已发布',
    '已上线', '已生效', '已确认', '已核销', '已验收', '已发货', '已结算', '低'
  ]);
  const warningSet = new Set([
    '待审批', '待处理', '待审核', '待跟进', '警告', '草稿', '暂停', '挂起',
    '中', '已延期', '待确认', '待发货', '待结算', '风险'
  ]);
  const dangerSet = new Set([
    '停用', '失败', '高', '已驳回', '已拒绝', '异常', '已取消', '已关闭',
    '已过期', '逾期', '错误'
  ]);
  const neutralSet = new Set(['未开始', '已归档', '已下线', '不可见', '隐藏']);

  const dotToneClass = successSet.has(status)
    ? 'bg-emerald-500'
    : warningSet.has(status)
      ? 'bg-amber-500'
      : dangerSet.has(status)
        ? 'bg-rose-500'
        : neutralSet.has(status)
          ? 'bg-slate-400'
          : 'bg-[var(--brand-primary)]';

  return (
    <span
      data-status-badge="dot"
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] leading-[22px] text-[var(--text-primary)]"
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotToneClass}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function Card({
  title,
  extra,
  children,
  className = ''
}: {
  title?: string;
  extra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <ShadcnCard className={`rounded-[8px] ${className}`}>
      {(title || extra) && (
        <CardHeader className="flex-row items-center justify-between space-y-0 px-6 py-4">
          {title ? <CardTitle>{title}</CardTitle> : <div />}
          {extra}
        </CardHeader>
      )}
      <CardContent className="p-6">{children}</CardContent>
    </ShadcnCard>
  );
}

export interface PageHeaderProps {
  title: string;
  actions?: React.ReactNode;
  className?: string;
  subtitle?: never;
  description?: never;
}

export function PageHeader({
  title,
  actions,
  className = ''
}: PageHeaderProps) {
  return (
    <div className={cn(className, 'flex min-h-[var(--control-height)] items-center justify-between')}>
      <h1 className="text-[20px] leading-[28px] font-semibold text-[var(--text-primary)]">{title}</h1>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Drawer({
  open,
  title,
  onClose,
  footer,
  children
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
    >
      <SheetContent side="right" className="w-full max-w-[460px] p-0">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <SheetBody className="scrollbar-thin space-y-[var(--antd-form-item-gap)]">
          {children}
        </SheetBody>
        {footer && <SheetFooter>{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = '确认',
  cancelText = '取消',
  danger = false,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent data-slot="confirm-dialog">
        <AlertDialogHeader>
          <div className="flex items-start gap-3">
            {danger && (
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <AlertTriangle className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <AlertDialogTitle>{title}</AlertDialogTitle>
              <AlertDialogDescription>{message}</AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button onClick={onCancel}>{cancelText}</Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmText}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function LoadingSpinner({
  label,
  size = 'md',
  className = ''
}: {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const iconClass = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  return (
    <span
      data-loading-spinner="true"
      className={`inline-flex items-center gap-2 text-[14px] leading-[22px] text-[var(--text-secondary)] ${className}`}
    >
      <Loader2 className={`${iconClass} animate-spin text-[var(--brand-primary)]`} aria-hidden="true" />
      {label && <span>{label}</span>}
    </span>
  );
}

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <Skeleton aria-hidden="true" className={className} />;
}

export function SkeletonCardGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-[var(--layout-gap)] lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-6"
        >
          <SkeletonBlock className="h-3.5 w-20" />
          <SkeletonBlock className="mt-3 h-7 w-28" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({
  rows = 5,
  cols = 5
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="overflow-hidden rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)]">
      <div
        className="grid gap-3 border-b border-[var(--border-split)] bg-[var(--surface-subtle)] px-4 py-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, idx) => (
          <SkeletonBlock key={idx} className="h-3.5 w-16" />
        ))}
      </div>
      <div className="divide-y divide-[var(--border-split)]">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="grid gap-3 px-4 py-3"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((__, colIdx) => (
              <SkeletonBlock key={colIdx} className={colIdx === 0 ? 'h-4 w-24' : 'h-4 w-full'} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
