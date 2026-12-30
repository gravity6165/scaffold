import { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability } from './templateDispatch';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  CheckSquare,
  Check,
  ChevronRight,
  FilePlus2,
  FileText,
  Layers,
  LayoutGrid,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCircle,
  XCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { AppShell, type BottomTabItem } from '../../components/mobile/AppShell';
import {
  MobileButton,
  MobileEmpty,
  MobileNavBar,
  MobileToastProvider,
  useMobileToast
} from '../../components/mobile/ui';
import { MobileBottomSheet } from '../../components/mobile/overlays/MobileBottomSheet';
import { DevicePreview } from '../../device';
import { useH5Store, type ApprovalItem } from '../../store/h5Store';
import { evaluateCondition, type ConditionExpr } from './evaluateCondition';
import { formatH5FieldValue, resolveH5FieldLabel } from './fieldDisplayHelpers';
import {
  createBlueprintRuntimeStore,
  useBlueprintStore,
  type BlueprintBundleInput,
  type BlueprintEntitySchema,
  type BlueprintFieldSchema,
  type BlueprintRecord,
  type BlueprintRoleEntry,
  type BlueprintRuntimeStore,
  type BlueprintStateMachine,
  type PendingApprovalItem
} from './blueprintRuntimeStore';

export type UniversalTopology =
  | '1:1'
  | '1:N'
  | '1:N:M'
  | 'tree'
  | 'effective-dated'
  | 'batch-aggregation';

export type UniversalFieldType =
  | 'text'
  | 'number'
  | 'select'
  | 'date'
  | 'boolean'
  | 'textarea';

export interface UniversalFieldSchema {
  key: string;
  label: string;
  type: UniversalFieldType;
  options?: string[];
  placeholder?: string;
  required?: boolean;
  defaultValue?: string | number | boolean;
  visibleWhen?: ConditionExpr;
  requiredWhen?: ConditionExpr;
  readOnlyWhen?: ConditionExpr;
}

export interface UniversalSubTableColumnSchema {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select';
  options?: string[];
  width?: string;
}

export interface UniversalSubTableSchema {
  key: string;
  label: string;
  minRows?: number;
  maxRows?: number;
  summaryKey?: string;
  summaryLabel?: string;
  columns: UniversalSubTableColumnSchema[];
}

export interface UniversalAttachmentSchema {
  key: string;
  label: string;
  required?: boolean;
  accept?: string;
  maxCount?: number;
}

export interface UniversalTransitionSchema {
  key: string;
  label: string;
  nextStatus: string;
  guardWhen?: ConditionExpr;
  variant?: 'primary' | 'default' | 'danger';
}

export interface UniversalVersionSnapshot {
  version: string;
  effectiveFrom: string;
  effectiveTo?: string;
  status: string;
  values: Record<string, unknown>;
}

export interface UniversalEntitySchema {
  key: string;
  label: string;
  topology: UniversalTopology;
  temporalMode?: 'current' | 'effective-dated';
  fields: UniversalFieldSchema[];
  subTables?: UniversalSubTableSchema[];
  attachments?: UniversalAttachmentSchema[];
  transitions?: UniversalTransitionSchema[];
  versions?: UniversalVersionSnapshot[];
}

export interface UniversalMobileAttachmentRecord {
  id: string;
  name: string;
  size: number;
}

export type ActiveBlueprintBundleInput = {
  readonly blueprintId: string;
  readonly manifest?: Readonly<Record<string, unknown>>;
  readonly roles?: readonly unknown[];
  readonly statusEnums?: Readonly<Record<string, unknown>>;
  readonly entityLabels?: Readonly<Record<string, string>>;
  readonly entityFieldLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly initialSeed?: Readonly<Record<string, readonly unknown[]>>;
  readonly createInitialSeed?: () => Record<string, unknown[]>;
  readonly stateMachines?: readonly unknown[];
  readonly pcRoutes?: readonly unknown[];
  readonly h5Routes?: readonly unknown[];
  readonly mobileBottomTabs?: readonly unknown[];
  readonly mobileWorkbenchTiles?: readonly unknown[];
  readonly getWorkbenchTilesForRole?: (role: string) => readonly unknown[];
  readonly surfaceManifest?: Readonly<Record<string, unknown>>;
  readonly permissions?: Readonly<Record<string, unknown>>;
  readonly demoScripts?: Readonly<Record<string, unknown>>;
};

export type UniversalMobileEngineProps =
  | {
      bundle: ActiveBlueprintBundleInput;
      schema?: undefined;
    }
  | {
      bundle?: undefined;
      schema: UniversalEntitySchema;
      initialValues?: Record<string, unknown>;
      approvalItem?: ApprovalItem;
      onBack: () => void;
      onSubmit?: (values: Record<string, unknown>) => void;
      onTransition?: (transition: UniversalTransitionSchema, values: Record<string, unknown>) => void;
    };

type L1TabKey = 'workspace' | 'messages' | 'todo' | 'profile';

type AdminSectionKey = 'audit' | 'menus' | 'roles' | 'org' | 'users';

type L2ViewState =
  | null
  | { kind: 'entity-list'; entityKey: string; initialTab?: L2DualTabKey }
  | { kind: 'entity-form'; entityKey: string }
  | { kind: 'entity-detail'; entityKey: string; recordId: string }
  | { kind: 'approval'; entityKey: string; recordId: string }
  | { kind: 'admin-section'; section: AdminSectionKey };

interface NormalizedRole {
  id: string;
  label: string;
}

interface NormalizedTile {
  id: string;
  label: string;
  shortLabel?: string;
  entityKey: string;
  category?: string;
  route?: string;
}

const MAX_GRID_TILES = 12;
const MAX_GRID_TILE_CHARS = 5;
const PREFERRED_CATEGORY_ORDER = ['业务流转', '基础档案', '审批协同', '质检安全'];

type ApprovalDecisionKey = 'approve' | 'reject' | 'transfer' | 'add_sign';

const APPROVAL_DECISION_OPTIONS: Array<{ key: ApprovalDecisionKey; label: string; cta: string }> = [
  { key: 'approve', label: '同意', cta: '确认同意' },
  { key: 'reject', label: '驳回', cta: '确认驳回' },
  { key: 'transfer', label: '转办', cta: '确认转办' },
  { key: 'add_sign', label: '加签', cta: '确认加签' }
];

const QUICK_OPINIONS = ['同意', '原则同意 请跟进', '已核实材料', '补充说明后重提'];

const STATUS_LABEL_MAP: Record<string, string> = {
  approved: '已通过',
  completed: '已完成',
  active: '生效中',
  credit_hold: '授信冻结',
  pending_audit: '待审核',
  discontinued: '已停产',
  inactive: '已停用',
  signed: '已签署',
  resolved: '已处理',
  verified: '已核验',
  paid: '已付款',
  settled: '已结算',
  closed: '已关闭',
  archived: '已归档',
  in_progress: '进行中',
  planning: '规划中',
  paused: '已暂停',
  delayed: '已延期',
  disputed: '存在争议',
  rejected: '已驳回',
  cancelled: '已取消',
  voided: '已作废',
  pending_approval: '待审批',
  pending_cost_audit: '待造价审核',
  pending_finance_approval: '待财务审批',
  pending_review: '待复核',
  pending_director: '待总监审批',
  pending_verify: '待核验',
  pending: '待处理',
  submitted: '已提交',
  draft: '草稿',
  available: '可用',
  frozen: '已冻结',
  near_expiry: '临期预警',
  locked: '已锁定',
  maintenance: '维护中',
  suspended: '已暂停',
  expired: '已过期',
  reserved: '已预留',
  quarantine: '待检隔离',
  damaged: '残次受损',
  scrapped: '已报废',
  retired: '已退役',
  normal: '正常',
  warning: '预警中',
  offline: '已离线',
  online: '在线',
  preparing: '筹备中',
  probation: '试用期',
  leave: '休假中',
  resigned: '已离职',
  onboarding: '入职中',
  terminated: '已终止',
  on_hold: '已挂起',
  published: '已发布',
  calibrated: '已校准',
  self_evaluated: '已自评',
  manager_scored: '已初评',
  obsolete: '已淘汰',
  deprecated: '已弃用',
  released: '已放行',
  analyzing: '分析中',
  verifying: '验证中'
};

const STATUS_BADGE_MAP: Record<string, string> = {
  approved: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  completed: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  active: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  signed: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  resolved: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  verified: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  paid: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  settled: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-success)]',
  in_progress: 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]',
  planning: 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]',
  submitted: 'border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]',
  rejected: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]',
  cancelled: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]',
  voided: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]',
  disputed: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-danger)]',
  delayed: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  paused: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending_approval: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending_cost_audit: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending_finance_approval: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending_review: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending_director: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending_verify: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  pending: 'border-[var(--m-border)] bg-[var(--m-surface)] text-[var(--h5-warning)]',
  inactive: 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]',
  closed: 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]',
  archived: 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]',
  draft: 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
};


const CLOCK_PRESETS = ['2026-07-01T09:00:00Z', '2026-07-15T14:30:00Z', '2026-08-01T10:00:00Z'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeRoles(rawRoles: readonly unknown[] | undefined): NormalizedRole[] {
  if (!Array.isArray(rawRoles) || rawRoles.length === 0) {
    return [{ id: 'admin', label: '管理员' }];
  }
  const result: NormalizedRole[] = [];
  for (const item of rawRoles) {
    if (typeof item === 'string' && item.trim()) {
      result.push({ id: item.trim(), label: item.trim() });
    } else if (isRecord(item)) {
      const id = String(item.id ?? item.key ?? item.code ?? '').trim();
      const label = String(item.label ?? item.name ?? id).trim();
      if (id) {
        result.push({ id, label: label || id });
      }
    }
  }
  return result.length > 0 ? result : [{ id: 'admin', label: '管理员' }];
}

interface RuntimeFieldDescriptor extends BlueprintFieldSchema {
  visibleWhen?: ConditionExpr;
  requiredWhen?: ConditionExpr;
  readOnlyWhen?: ConditionExpr;
  stepGroup?: string | number;
  conditionalSubTable?: string;
}

function asConditionExpr(value: unknown): ConditionExpr | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as ConditionExpr)
    : undefined;
}

function extractConditionRefs(expr: ConditionExpr | undefined, acc: Set<string> = new Set()): Set<string> {
  if (!expr || typeof expr !== 'object') {
    return acc;
  }
  if ('all' in expr && Array.isArray(expr.all)) {
    for (const child of expr.all) {
      extractConditionRefs(child, acc);
    }
    return acc;
  }
  if ('any' in expr && Array.isArray(expr.any)) {
    for (const child of expr.any) {
      extractConditionRefs(child, acc);
    }
    return acc;
  }
  if ('not' in expr && expr.not) {
    extractConditionRefs(expr.not, acc);
    return acc;
  }
  if ('field' in expr && typeof expr.field === 'string' && expr.field.trim()) {
    acc.add(expr.field.trim());
  }
  return acc;
}

function hasCrossFieldCondition(field: RuntimeFieldDescriptor): boolean {
  const selfName = String(field.name ?? '').trim();
  const refs = new Set<string>();
  extractConditionRefs(field.visibleWhen ?? field.when, refs);
  extractConditionRefs(field.requiredWhen, refs);
  for (const ref of refs) {
    if (ref !== selfName) {
      return true;
    }
  }
  return false;
}

export function hasConditionalBranch(fields: readonly RuntimeFieldDescriptor[]): boolean {
  if (!Array.isArray(fields) || fields.length === 0) {
    return false;
  }
  for (const field of fields) {
    if (hasCrossFieldCondition(field)) {
      return true;
    }
    if (field.stepGroup !== undefined && field.stepGroup !== null && String(field.stepGroup).trim() !== '') {
      return true;
    }
    if (typeof field.conditionalSubTable === 'string' && field.conditionalSubTable.trim() !== '') {
      return true;
    }
  }
  return false;
}

function resolveFieldVisibility(field: RuntimeFieldDescriptor, formValues: Record<string, unknown>): boolean {
  return evaluateCondition(field.visibleWhen ?? field.when, formValues);
}

function resolveFieldRequired(field: RuntimeFieldDescriptor, formValues: Record<string, unknown>): boolean {
  if (field.requiredWhen !== undefined) {
    return evaluateCondition(field.requiredWhen, formValues);
  }
  return Boolean(field.required);
}

function resolveFieldReadOnly(field: RuntimeFieldDescriptor, formValues: Record<string, unknown>): boolean {
  if (field.readOnlyWhen !== undefined) {
    return evaluateCondition(field.readOnlyWhen, formValues);
  }
  return false;
}

function getFieldOptionValue(opt: string | { label: string; value: string }): string {
  return typeof opt === 'string' ? opt : opt.value;
}

function getFieldOptionLabel(opt: string | { label: string; value: string }): string {
  return typeof opt === 'string' ? opt : opt.label;
}

function splitProgressiveFields(
  visibleFields: readonly RuntimeFieldDescriptor[],
  formValues: Record<string, unknown>
): { primary: RuntimeFieldDescriptor[]; supplemental: RuntimeFieldDescriptor[] } {
  if (visibleFields.length < 6) {
    return { primary: [...visibleFields], supplemental: [] };
  }
  const primarySet = new Set<string>();
  const requiredFields = visibleFields.filter((f) => resolveFieldRequired(f, formValues));
  if (requiredFields.length > 0 && requiredFields.length <= 4) {
    for (const f of requiredFields) {
      primarySet.add(f.name);
    }
  }
  for (const f of visibleFields) {
    if (primarySet.size >= 4) {
      break;
    }
    primarySet.add(f.name);
  }
  const primary: RuntimeFieldDescriptor[] = [];
  const supplemental: RuntimeFieldDescriptor[] = [];
  for (const f of visibleFields) {
    if (primarySet.has(f.name)) {
      primary.push(f);
    } else {
      supplemental.push(f);
    }
  }
  return { primary, supplemental };
}

function partitionWizardSteps(
  fields: readonly RuntimeFieldDescriptor[]
): { step1: RuntimeFieldDescriptor[]; step2: RuntimeFieldDescriptor[] } {
  const step1: RuntimeFieldDescriptor[] = [];
  const step2: RuntimeFieldDescriptor[] = [];
  for (const field of fields) {
    const groupStr = field.stepGroup !== undefined && field.stepGroup !== null ? String(field.stepGroup).trim() : '';
    if (groupStr === '2' || groupStr === 'detail' || groupStr === 'conditional') {
      step2.push(field);
    } else if (groupStr === '1' || groupStr === 'base') {
      step1.push(field);
    } else if (hasCrossFieldCondition(field) || (typeof field.conditionalSubTable === 'string' && field.conditionalSubTable.trim() !== '')) {
      step2.push(field);
    } else {
      step1.push(field);
    }
  }
  if (step1.length === 0 && step2.length > 0) {
    const pivot = Math.max(1, Math.ceil(step2.length / 2));
    return { step1: step2.slice(0, pivot), step2: step2.slice(pivot) };
  }
  if (step2.length === 0 && step1.length > 2) {
    const pivot = Math.max(1, Math.ceil(step1.length / 2));
    return { step1: step1.slice(0, pivot), step2: step1.slice(pivot) };
  }
  return { step1, step2 };
}

function isEntityExplicitWizard(entity: BlueprintEntitySchema): boolean {
  const raw = entity as unknown as Record<string, unknown>;
  if (raw.hasConditionalBranch === true) {
    return true;
  }
  const templateId = String(raw.templateId ?? '').trim().toUpperCase();
  const archetype = String(raw.formArchetype ?? raw.archetype ?? '').trim().toLowerCase();
  return templateId === 'TPL-30' || archetype === 'step-wizard';
}

function normalizeFieldList(rawFields: unknown): RuntimeFieldDescriptor[] {
  if (!Array.isArray(rawFields)) {
    return [];
  }
  const fields: RuntimeFieldDescriptor[] = [];
  for (const item of rawFields) {
    if (typeof item === 'string' && item.trim()) {
      const name = item.trim();
      fields.push({ name, label: name, type: 'text' });
    } else if (isRecord(item)) {
      const name = String(item.name ?? item.key ?? '').trim();
      if (!name) {
        continue;
      }
      const whenExpr = asConditionExpr(item.when);
      const visibleWhen = asConditionExpr(item.visibleWhen) ?? whenExpr;
      const requiredWhen = asConditionExpr(item.requiredWhen);
      const readOnlyWhen = asConditionExpr(item.readOnlyWhen);
      fields.push({
        name,
        label: String(item.label ?? name).trim(),
        type: typeof item.type === 'string' ? item.type : 'text',
        required: Boolean(item.required),
        defaultValue: item.defaultValue,
        when: whenExpr,
        visibleWhen,
        requiredWhen,
        readOnlyWhen,
        stepGroup: typeof item.stepGroup === 'string' || typeof item.stepGroup === 'number' ? item.stepGroup : undefined,
        conditionalSubTable: typeof item.conditionalSubTable === 'string' ? item.conditionalSubTable : undefined,
        options: Array.isArray(item.options)
          ? (item.options as Array<string | { label: string; value: string }>)
          : undefined
      });
    }
  }
  return fields;
}

function inferEntitiesFromBundle(bundle: ActiveBlueprintBundleInput): BlueprintEntitySchema[] {
  const labels = bundle.entityLabels ?? {};
  const manifestEntities =
    bundle.manifest && Array.isArray(bundle.manifest.entities)
      ? (bundle.manifest.entities as unknown[])
      : [];
  const seed = bundle.initialSeed ?? {};
  const entityMap = new Map<string, BlueprintEntitySchema>();
  const surfaceList = Array.isArray(bundle.surfaceManifest) ? (bundle.surfaceManifest as unknown[]) : [];
  for (const rawEntry of surfaceList) {
    if (!isRecord(rawEntry)) continue;
    const key = String(rawEntry.entityId ?? rawEntry.id ?? '').trim();
    if (!key) continue;
    const prev = entityMap.get(key);
    const isH5Entry = String(rawEntry.surface ?? '') === 'h5';
    if (prev && !isH5Entry && prev.subTables && prev.subTables.length > 0 && prev.hasConditionalBranch) {
      continue;
    }
    const fields = normalizeFieldList(rawEntry.fields);
    const subTables = Array.isArray(rawEntry.subTables) && rawEntry.subTables.length > 0
      ? (rawEntry.subTables as BlueprintEntitySchema['subTables'])
      : prev?.subTables;
    const attachments = Array.isArray(rawEntry.attachments) && rawEntry.attachments.length > 0
      ? (rawEntry.attachments as BlueprintEntitySchema['attachments'])
      : prev?.attachments;
    const hasBranch = rawEntry.hasConditionalBranch === true || prev?.hasConditionalBranch === true;
    const formArchetype = typeof rawEntry.formArchetype === 'string' && rawEntry.formArchetype
      ? rawEntry.formArchetype
      : (prev?.formArchetype ?? (hasBranch ? 'step-wizard' : undefined));
    entityMap.set(key, {
      key,
      id: key,
      label: String(rawEntry.entityLabel ?? labels[key] ?? prev?.label ?? key).trim(),
      codePrefix: prev?.codePrefix ?? key.toUpperCase().slice(0, 4),
      topology: typeof rawEntry.topology === 'string' ? rawEntry.topology : prev?.topology,
      temporalMode: typeof rawEntry.temporalMode === 'string' ? rawEntry.temporalMode : prev?.temporalMode,
      hasConditionalBranch: hasBranch,
      formArchetype,
      templateId: hasBranch || formArchetype === 'step-wizard' ? 'TPL-30' : prev?.templateId,
      fields: fields.length > 0 ? fields : (prev?.fields ?? []),
      attachments,
      subTables
    });
  }

  for (const raw of manifestEntities) {
    if (!isRecord(raw)) {
      continue;
    }
    const key = String(raw.id ?? raw.key ?? '').trim();
    if (!key) {
      continue;
    }
    const label = String(raw.label ?? raw.name ?? labels[key] ?? key).trim();
    const fields = normalizeFieldList(raw.fields);
    const attachments = Array.isArray(raw.attachments)
      ? (raw.attachments as BlueprintEntitySchema['attachments'])
      : undefined;
    const rawLineItems = raw.lineItems;
    const derivedLineItemSubTables: BlueprintEntitySchema['subTables'] = Array.isArray(rawLineItems)
      ? (rawLineItems as unknown[])
          .filter(isRecord)
          .map((item, idx) => ({
            id: String(item.id ?? item.entity ?? item.name ?? `line_items_${idx + 1}`).trim(),
            name: String(item.name ?? item.entity ?? `明细项${idx + 1}`).trim(),
            label: String(item.label ?? item.title ?? item.name ?? '明细行').trim(),
            fields: normalizeFieldList(item.fields ?? item.columns)
          }))
      : isRecord(rawLineItems)
        ? [
            {
              id: String(rawLineItems.id ?? rawLineItems.entity ?? rawLineItems.name ?? 'line_items').trim(),
              name: String(rawLineItems.name ?? rawLineItems.entity ?? '明细行').trim(),
              label: String(rawLineItems.label ?? rawLineItems.title ?? '明细行').trim(),
              fields: normalizeFieldList(rawLineItems.fields ?? rawLineItems.columns)
            }
          ]
        : undefined;
    const subTables = Array.isArray(raw.subTables) && raw.subTables.length > 0
      ? (raw.subTables as BlueprintEntitySchema['subTables'])
      : derivedLineItemSubTables;
    entityMap.set(key, {
      key,
      id: key,
      label,
      codePrefix: typeof raw.codePrefix === 'string' ? raw.codePrefix : key.toUpperCase().slice(0, 4),
      topology: typeof raw.topology === 'string' ? raw.topology : undefined,
      temporalMode: typeof raw.temporalMode === 'string' ? raw.temporalMode : undefined,
      initialStatus: typeof raw.initialStatus === 'string' ? raw.initialStatus : undefined,
      hasConditionalBranch: raw.hasConditionalBranch === true,
      formArchetype: typeof raw.formArchetype === 'string' ? raw.formArchetype : (raw.hasConditionalBranch === true ? 'step-wizard' : undefined),
      templateId: typeof raw.templateId === 'string' ? raw.templateId : (raw.hasConditionalBranch === true ? 'TPL-30' : undefined),
      fields,
      attachments,
      subTables
    });
  }

  for (const [key, rows] of Object.entries(seed)) {
    const existing = entityMap.get(key);
    if (existing && Array.isArray(existing.fields) && existing.fields.length > 0) {
      continue;
    }
    const sample = Array.isArray(rows) && rows.length > 0 && isRecord(rows[0]) ? rows[0] : null;
    const inferredFields: BlueprintFieldSchema[] = sample
      ? Object.keys(sample)
          .filter((k) => !['id', 'createdAt', 'updatedAt', 'version', 'versionHistory', 'attachments'].includes(k))
          .slice(0, 10)
          .map((k) => ({
            name: k,
            label: k,
            type: typeof sample[k] === 'number' ? 'number' : typeof sample[k] === 'boolean' ? 'boolean' : 'text'
          }))
      : [{ name: 'title', label: '标题', type: 'text', required: true }];
    entityMap.set(key, {
      ...(existing ?? {}),
      key,
      id: key,
      label: existing?.label ?? labels[key] ?? key,
      fields: existing && Array.isArray(existing.fields) && existing.fields.length > 0 ? existing.fields : inferredFields
    });
  }

  for (const [key, label] of Object.entries(labels)) {
    if (!entityMap.has(key)) {
      entityMap.set(key, {
        key,
        id: key,
        label,
        fields: [{ name: 'title', label: '标题', type: 'text', required: true }]
      });
    }
  }

  return Array.from(entityMap.values());
}

function buildRuntimeBundleInput(bundle: ActiveBlueprintBundleInput): BlueprintBundleInput {
  const entities = inferEntitiesFromBundle(bundle);
  const roles = normalizeRoles(bundle.roles);
  const rawSeed = bundle.createInitialSeed ? bundle.createInitialSeed() : bundle.initialSeed ?? {};
  const seed: Record<string, BlueprintRecord[]> = {};
  for (const [key, rows] of Object.entries(rawSeed)) {
    if (!Array.isArray(rows)) {
      continue;
    }
    seed[key] = rows
      .filter(isRecord)
      .map((row, idx) => ({
        ...row,
        id: typeof row.id === 'string' && row.id.trim() ? row.id.trim() : `${key}-${String(idx + 1).padStart(3, '0')}`
      }));
  }

  const stateMachines: BlueprintStateMachine[] = Array.isArray(bundle.stateMachines)
    ? bundle.stateMachines
        .filter(isRecord)
        .filter((sm) => typeof sm.entity === 'string' && Array.isArray(sm.transitions))
        .map((sm) => ({
          entity: String(sm.entity),
          initialState: typeof sm.initialState === 'string' ? sm.initialState : undefined,
          states: Array.isArray(sm.states)
            ? (sm.states as BlueprintStateMachine['states'])
            : undefined,
          transitions: sm.transitions as BlueprintStateMachine['transitions']
        }))
    : [];

  const workspaceName =
    bundle.manifest && typeof bundle.manifest.name === 'string'
      ? bundle.manifest.name
      : bundle.manifest && typeof bundle.manifest.title === 'string'
        ? bundle.manifest.title
        : bundle.blueprintId;

  const roleEntries: BlueprintRoleEntry[] = roles.map((r) => ({ id: r.id, label: r.label }));

  return {
    slug: bundle.blueprintId,
    id: bundle.blueprintId,
    name: workspaceName,
    entities,
    seed,
    stateMachines,
    roles: roleEntries,
    initialRole: roles[0]?.id ?? 'admin'
  };
}

function inferTileCategory(entityKey: string, label: string): string {
  const key = entityKey.toLowerCase();
  const text = `${key} ${label}`;
  if (/approv|audit|review|adjust|claim|request/.test(key) || /审批|调餐|申诉|申请/.test(text)) {
    return '审批协同';
  }
  if (/qc|inspect|sample|safety|check|feedback/.test(key) || /质检|留样|验收|巡检|反馈/.test(text)) {
    return '质检安全';
  }
  if (
    /ingredient|supplier|recipe|dish|dict|allergen|sop|template|room|profile|config|rule|master|warehouse|product|catalog/.test(key) ||
    /主档|档案|食谱|字典|模板|画像|配置|规则/.test(text)
  ) {
    return '基础档案';
  }
  return '业务流转';
}

function deriveShortTileLabel(label: string, explicitShortLabel?: unknown): string {
  const cleanDangling = (s: string) => s.replace(/[名申与及的和\s]+$/, '').trim();
  const explicit = typeof explicitShortLabel === 'string' ? explicitShortLabel.trim() : '';
  if (explicit) {
    if (!/[\u4e00-\u9fff]/.test(explicit) || explicit.length <= 4) {
      return explicit;
    }
    const trimmed = cleanDangling(explicit.slice(0, 4));
    return trimmed.length >= 2 ? trimmed : explicit.slice(0, 4);
  }
  const base = label.trim();
  if (!base || !/[\u4e00-\u9fff]/.test(base)) {
    return base;
  }
  if (base.length <= 4) {
    return base;
  }
  let stripped = base
    .replace(/(?:名录|申请单|签证单|排课表|主档|管理|台账|列表|记录|明细|清单|信息|报表|汇总|中心|申请|单据|方案|审批|流程|配置|设置|档案|日历|矩阵|预警|异常|订单|派工单)$/, '')
    .trim();
  if (stripped.length >= 2 && stripped.length <= 4) {
    return cleanDangling(stripped) || stripped;
  }
  const parts = base.split(/[与及和/]/).map((part) => part.trim()).filter(Boolean);
  if (parts.length >= 2) {
    if (parts[0].length >= 2 && parts[0].length <= 4) {
      return cleanDangling(parts[0]) || parts[0];
    }
    const first = parts[0].replace(/(?:主机厂|有限|车间|设备|产线|线束|可用|切换|时间|超负荷)$/, '').trim() || parts[0];
    const second = parts[1].replace(/(?:主档|申请|异常|预警|日历|矩阵|管理|台账|列表|记录|单据|中心)$/, '').trim() || parts[1];
    const combo = first.slice(0, 2) + second.slice(0, 2);
    if (combo.length >= 2 && combo.length <= 4) {
      return cleanDangling(combo) || combo;
    }
  }
  stripped = base
    .replace(/^(?:集团|企业|多业态|专项|核心|智能|主机厂|有限|线束|车间|产线|班次|设备|产能|换型|标准|综合)/, '')
    .replace(/(?:主档|管理|台账|列表|记录|明细|清单|信息|报表|汇总|中心|申请|单据|方案|审批|流程|配置|设置|档案|时间|矩阵|日历|异常|预警)$/, '')
    .trim();
  if (stripped.length >= 2 && stripped.length <= 4) {
    return cleanDangling(stripped) || stripped;
  }
  const fallback = cleanDangling((stripped.length >= 2 ? stripped : base).slice(0, 4));
  return fallback.length >= 2 ? fallback : base.slice(0, 4);
}

function resolveTiles(
  bundle: ActiveBlueprintBundleInput,
  activeRole: string,
  entities: BlueprintEntitySchema[]
): NormalizedTile[] {
  const fromRole = bundle.getWorkbenchTilesForRole?.(activeRole);
  const rawList =
    Array.isArray(fromRole) && fromRole.length > 0
      ? fromRole
      : Array.isArray(bundle.mobileWorkbenchTiles) && bundle.mobileWorkbenchTiles.length > 0
        ? bundle.mobileWorkbenchTiles
        : [];

  const entityLabels = bundle.entityLabels ?? {};
  const tiles: NormalizedTile[] = [];
  for (const raw of rawList) {
    if (!isRecord(raw)) {
      continue;
    }
    const id = String(raw.id ?? raw.tileId ?? raw.key ?? raw.entityKey ?? raw.targetEntity ?? '').trim();
    const entityKey = String(raw.entityKey ?? raw.entity ?? raw.targetEntity ?? id).trim();
    const rawLabel = String(raw.label ?? raw.title ?? raw.name ?? '').trim();
    const label = rawLabel && rawLabel !== entityKey ? rawLabel : entityLabels[entityKey] || rawLabel || entityKey;
    if (!id || !entityKey) {
      continue;
    }
    const resolvedLabel = label || entityKey;
    const rawCat = typeof raw.category === 'string' && raw.category.trim()
      ? raw.category.trim()
      : (typeof raw.group === 'string' && raw.group.trim() ? raw.group.trim() : '');
    const category = rawCat || inferTileCategory(entityKey, resolvedLabel);
    const rawRoute = typeof raw.route === 'string' && raw.route.trim()
      ? raw.route.trim()
      : (typeof raw.targetRoute === 'string' && raw.targetRoute.trim() ? raw.targetRoute.trim() : undefined);
    tiles.push({
      id,
      label: resolvedLabel,
      shortLabel: deriveShortTileLabel(resolvedLabel, raw.shortLabel),
      entityKey,
      category,
      route: rawRoute
    });
  }

  if (tiles.length > 0) {
    return tiles;
  }
  return entities.map((entity) => {
    const key = String(entity.key ?? entity.id ?? '');
    const rawLabel = String(entity.label ?? '').trim();
    const resolvedLabel = rawLabel && rawLabel !== key ? rawLabel : entityLabels[key] || rawLabel || key;
    return {
      id: key,
      label: resolvedLabel,
      shortLabel: deriveShortTileLabel(resolvedLabel),
      entityKey: key,
      category: inferTileCategory(key, resolvedLabel)
    };
  });
}

const EXCLUDED_RECORD_TITLE_NAME_KEYS = new Set([
  'ownerName',
  'assigneeName',
  'creatorName',
  'approverName',
  'supplierName',
  'vendorName',
  'partnerName',
  'manufacturerName',
  'deptName',
  'roleName',
  'statusName',
  'updatedByName'
]);

function getRecordTitle(record: BlueprintRecord, fallback: string): string {
  for (const candidate of ['title', 'subject', 'name', 'projectName']) {
    const val = record[candidate];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  for (const [key, val] of Object.entries(record)) {
    if (/(?:Title|Subject|Topic|Summary)$/.test(key) && typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  for (const [key, val] of Object.entries(record)) {
    if (
      /Name$/.test(key) &&
      !EXCLUDED_RECORD_TITLE_NAME_KEYS.has(key) &&
      typeof val === 'string' &&
      val.trim()
    ) {
      return val.trim();
    }
  }
  for (const [key, val] of Object.entries(record)) {
    if (/(?:Theme|Headline|Label|Caption|Description)$/i.test(key) && typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  for (const candidate of ['orderNo', 'poNo', 'writeoffNo', 'billNo', 'planNo', 'ticketNo', 'docNo', 'batchNo', 'code']) {
    const val = record[candidate];
    if (typeof val === 'string' && val.trim()) {
      const code = val.trim();
      return fallback && !code.includes(fallback) ? `${fallback} ${code}` : code;
    }
  }
  const rawId = String(record.id ?? '').trim();
  if (rawId && fallback && !rawId.includes(fallback)) {
    return `${fallback} ${rawId}`;
  }
  return rawId || fallback;
}

function getRecordMeta(record: BlueprintRecord, titleText?: string): string {
  const normalizedTitle = (titleText ?? '').trim();
  const parts: string[] = [];
  const pushUnique = (raw: unknown) => {
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) return;
    if (normalizedTitle && (text === normalizedTitle || normalizedTitle.includes(text))) return;
    if (parts.some((existing) => existing === text || existing.includes(text))) return;
    parts.push(text);
  };
  pushUnique(record.id);
  for (const candidate of [
    'supplierName',
    'vendorName',
    'customerName',
    'scrapReason',
    'reason',
    'applicant',
    'owner',
    'department',
    'createdBy',
    'tempZone',
    'skuCode',
    'expectedArrival',
    'updatedAt'
  ]) {
    const before = parts.length;
    pushUnique(record[candidate]);
    if (parts.length > before && parts.length >= 2) {
      break;
    }
  }
  return parts.join(' · ') || '点击查看详情';
}

function getStatusBadgeClass(status: string | undefined): string {
  if (!status) {
    return STATUS_BADGE_MAP.draft;
  }
  return STATUS_BADGE_MAP[status] ?? 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]';
}

function findStatusLabelInGroup(group: unknown, status: string): string | null {
  if (isRecord(group) && typeof group[status] === 'string' && group[status].trim()) {
    return group[status].trim();
  }
  if (Array.isArray(group)) {
    for (const item of group) {
      if (isRecord(item) && (item.value === status || item.id === status) && typeof item.label === 'string' && item.label.trim()) {
        return item.label.trim();
      }
    }
  }
  return null;
}

function readRecordStatus(record: Record<string, unknown> | undefined | null): string {
  if (!record) return '';
  for (const key of ['status', 'state', 'approvalStatus', 'workflowStatus']) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

function resolveStatusLabel(
  status: string | undefined,
  statusEnums?: Readonly<Record<string, unknown>>,
  entityKey?: string
): string {
  const normalized = typeof status === 'string' ? status.trim() : '';
  if (!normalized) {
    return '';
  }
  status = normalized;
  if (entityKey && statusEnums && Object.prototype.hasOwnProperty.call(statusEnums, entityKey)) {
    const scoped = findStatusLabelInGroup(statusEnums[entityKey], status);
    if (scoped) {
      return scoped;
    }
  }
  if (STATUS_LABEL_MAP[status]) {
    return STATUS_LABEL_MAP[status];
  }
  if (statusEnums) {
    for (const group of Object.values(statusEnums)) {
      const matched = findStatusLabelInGroup(group, status);
      if (matched) {
        return matched;
      }
    }
  }
  return status;
}

function resolveFieldLabel(
  key: string,
  entity: BlueprintEntitySchema,
  entityFieldLabels?: Readonly<Record<string, string>>,
  extraFields?: readonly (string | BlueprintFieldSchema)[]
): string {
  return resolveH5FieldLabel(key, entity, entityFieldLabels, extraFields);
}

function getWorkspaceTitle(bundle: ActiveBlueprintBundleInput): string {
  if (bundle.manifest && typeof bundle.manifest.shortName === 'string' && bundle.manifest.shortName.trim()) {
    return bundle.manifest.shortName.trim();
  }
  if (bundle.manifest && typeof bundle.manifest.shortTitle === 'string' && bundle.manifest.shortTitle.trim()) {
    return bundle.manifest.shortTitle.trim();
  }
  if (bundle.manifest && typeof bundle.manifest.name === 'string' && bundle.manifest.name.trim()) {
    return bundle.manifest.name.trim();
  }
  if (bundle.manifest && typeof bundle.manifest.title === 'string' && bundle.manifest.title.trim()) {
    return bundle.manifest.title.trim();
  }
  return bundle.blueprintId;
}

function resolveEntity(entities: BlueprintEntitySchema[], entityKey: string): BlueprintEntitySchema {
  return (
    entities.find((e) => (e.key ?? e.id) === entityKey) ?? {
      key: entityKey,
      id: entityKey,
      label: entityKey,
      fields: [{ name: 'title', label: '标题', type: 'text', required: true }]
    }
  );
}

function formatFieldValue(
  value: unknown,
  fieldKey?: string,
  statusEnums?: Readonly<Record<string, unknown>>,
  entityKey?: string
): string {
  return formatH5FieldValue(value, fieldKey, (status) => resolveStatusLabel(status, statusEnums, entityKey));
}

function SchemaModeContent({
  schema,
  initialValues,
  onBack,
  onSubmit
}: {
  schema: UniversalEntitySchema;
  initialValues?: Record<string, unknown>;
  onBack: () => void;
  onSubmit?: (values: Record<string, unknown>) => void;
}) {
  const runtimeBundle = useMemo<BlueprintBundleInput>(
    () => ({
      slug: `schema-${schema.key}`,
      name: schema.label,
      entities: [
        {
          key: schema.key,
          id: schema.key,
          label: schema.label,
          fields: schema.fields.map((f) => ({
            name: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
            defaultValue: f.defaultValue,
            options: f.options,
            visibleWhen: f.visibleWhen,
            requiredWhen: f.requiredWhen,
            readOnlyWhen: f.readOnlyWhen
          })) as BlueprintFieldSchema[],
          attachments: schema.attachments?.map((a) => ({
            id: a.key,
            name: a.label,
            label: a.label,
            required: a.required,
            minCount: a.required ? 1 : 0
          }))
        }
      ],
      seed: {
        [schema.key]: initialValues ? [{ id: `${schema.key}-001`, ...initialValues }] : []
      }
    }),
    [schema, initialValues]
  );

  const store = useMemo(() => createBlueprintRuntimeStore(runtimeBundle), [runtimeBundle]);
  const entity = runtimeBundle.entities[0];

  return (
    <BlueprintEntityFormScreen
      store={store}
      entity={entity}
      initialDraft={initialValues}
      onBack={onBack}
      onSuccess={(record) => {
        onSubmit?.(record);
        onBack();
      }}
    />
  );
}

function BlueprintEntityFormScreen({
  store,
  entity,
  entityFieldLabels,
  initialDraft,
  onBack,
  onSuccess
}: {
  store: BlueprintRuntimeStore;
  entity: BlueprintEntitySchema;
  entityFieldLabels?: Readonly<Record<string, string>>;
  initialDraft?: Record<string, unknown>;
  onBack: () => void;
  onSuccess: (record: BlueprintRecord) => void;
}) {
  const { showToast } = useMobileToast();
  const entityKey = String(entity.key ?? entity.id ?? '');
  const fields = useMemo<RuntimeFieldDescriptor[]>(() => {
    const normalized = normalizeFieldList(entity.fields);
    return normalized.length > 0
      ? normalized
      : [{ name: 'title', label: '标题', type: 'text', required: true }];
  }, [entity.fields]);
  const attachments = useMemo(() => (Array.isArray(entity.attachments) ? entity.attachments : []), [entity.attachments]);
  const isWizardMode = useMemo(
    () => isEntityExplicitWizard(entity) || hasConditionalBranch(fields),
    [entity, fields]
  );
  const wizardBuckets = useMemo(() => partitionWizardSteps(fields), [fields]);

  const computeInitialValues = useCallback(() => {
    const base: Record<string, unknown> = { ...(initialDraft ?? {}) };
    for (const f of fields) {
      if (base[f.name] === undefined && f.defaultValue !== undefined) {
        base[f.name] = f.defaultValue;
      }
    }
    return base;
  }, [fields, initialDraft]);

  const [values, setValues] = useState<Record<string, unknown>>(computeInitialValues);
  const [uploadedMap, setUploadedMap] = useState<Record<string, UniversalMobileAttachmentRecord[]>>({});
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [wizardStep, setWizardStep] = useState<number>(0);
  const [supplementalOpen, setSupplementalOpen] = useState<boolean>(false);

  useEffect(() => {
    setValues(computeInitialValues());
    setUploadedMap({});
    setErrorMsg('');
    setWizardStep(0);
    setSupplementalOpen(false);
  }, [entityKey, computeInitialValues]);

  const visibleFields = useMemo(
    () => fields.filter((f) => resolveFieldVisibility(f, values)),
    [fields, values]
  );
  const step1VisibleFields = useMemo(
    () => wizardBuckets.step1.filter((f) => resolveFieldVisibility(f, values)),
    [wizardBuckets.step1, values]
  );
  const step2VisibleFields = useMemo(
    () => wizardBuckets.step2.filter((f) => resolveFieldVisibility(f, values)),
    [wizardBuckets.step2, values]
  );
  const progressiveSplit = useMemo(
    () => splitProgressiveFields(visibleFields, values),
    [visibleFields, values]
  );
  const hasEmptyRequiredInSupplemental = useMemo(
    () =>
      progressiveSplit.supplemental.some((f) => {
        if (!resolveFieldRequired(f, values)) return false;
        const val = values[f.name];
        return val === undefined || val === null || String(val).trim() === '';
      }),
    [progressiveSplit.supplemental, values]
  );
  const isSupplementalExpanded = supplementalOpen || hasEmptyRequiredInSupplemental;

  const validateFields = (targets: readonly RuntimeFieldDescriptor[]): boolean => {
    for (const field of targets) {
      if (!resolveFieldVisibility(field, values)) continue;
      if (!resolveFieldRequired(field, values)) continue;
      const val = values[field.name];
      if (val === undefined || val === null || String(val).trim() === '') {
        const lbl = resolveFieldLabel(field.name, entity, entityFieldLabels);
        const msg = `请填写必填项：${lbl}`;
        setErrorMsg(msg);
        showToast(msg, 'warning');
        return false;
      }
    }
    return true;
  };

  const handleUploadAttachment = (attId: string, attLabel: string) => {
    setUploadedMap((prev) => {
      const existing = prev[attId] ?? [];
      const nextItem: UniversalMobileAttachmentRecord = {
        id: `${attId}-${Date.now()}`,
        name: `${attLabel}-${existing.length + 1}.pdf`,
        size: 128
      };
      return { ...prev, [attId]: [...existing, nextItem] };
    });
    setErrorMsg('');
  };

  const handleNextStep = () => {
    if (wizardStep === 0 && !validateFields(step1VisibleFields)) {
      return;
    }
    if (wizardStep === 1 && !validateFields(step2VisibleFields)) {
      return;
    }
    setErrorMsg('');
    setWizardStep((prev) => Math.min(2, prev + 1));
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    setWizardStep((prev) => Math.max(0, prev - 1));
  };

  const handleSubmit = () => {
    if (!validateFields(visibleFields)) {
      return;
    }
    const payload: Record<string, unknown> = { ...values };
    for (const att of attachments) {
      const list = uploadedMap[att.id] ?? [];
      payload[att.id] = list;
    }
    const result = store.createRecord(entityKey, payload);
    if (!result.ok) {
      setErrorMsg(result.error);
      showToast(result.error, 'warning');
      return;
    }
    setErrorMsg('');
    setWizardStep(0);
    setSupplementalOpen(false);
    showToast(result.message, 'success');
    onSuccess(result.data);
  };

  const renderFieldControl = (field: RuntimeFieldDescriptor) => {
    const label = resolveFieldLabel(field.name, entity, entityFieldLabels);
    const rawVal = values[field.name];
    const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal);
    const isRequired = resolveFieldRequired(field, values);
    const isReadOnly = resolveFieldReadOnly(field, values);
    const options = Array.isArray(field.options) ? field.options : [];

    return (
      <div key={field.name} data-field-name={field.name} className="space-y-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-medium text-[var(--m-text-primary)]">
            {label}
            {isRequired ? (
              <span className="ml-1 text-[var(--h5-danger)]">*</span>
            ) : null}
          </span>
        </div>
        {field.type === 'select' && options.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {options.map((opt) => {
              const optVal = getFieldOptionValue(opt);
              const optLbl = getFieldOptionLabel(opt);
              const active = strVal === optVal;
              return (
                <Button
                  key={optVal}
                  type="button"
                  variant="ghost"
                  disabled={isReadOnly}
                  data-testid={`field-${field.name}-option-${optVal}`}
                  onClick={() => {
                    if (isReadOnly) return;
                    setValues((prev) => ({ ...prev, [field.name]: optVal }));
                    setErrorMsg('');
                  }}
                  className={cn(
                    'h-9 rounded-md border px-3 text-[13px]',
                    active
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)]'
                      : 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
                  )}
                >
                  {optLbl}
                </Button>
              );
            })}
          </div>
        ) : field.type === 'textarea' ? (
          <Textarea
            data-testid={`field-${field.name}`}
            value={strVal}
            readOnly={isReadOnly}
            disabled={isReadOnly}
            onChange={(e) => {
              if (isReadOnly) return;
              setValues((prev) => ({ ...prev, [field.name]: e.target.value }));
              setErrorMsg('');
            }}
            placeholder={`请输入${label}`}
            className="min-h-[84px] resize-none border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[13px] text-[var(--m-text-primary)]"
          />
        ) : field.type === 'boolean' ? (
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: '是', val: true },
              { label: '否', val: false }
            ].map((opt) => {
              const active = Boolean(rawVal) === opt.val;
              return (
                <Button
                  key={opt.label}
                  type="button"
                  variant="ghost"
                  disabled={isReadOnly}
                  onClick={() => {
                    if (isReadOnly) return;
                    setValues((prev) => ({ ...prev, [field.name]: opt.val }));
                  }}
                  className={cn(
                    'h-9 rounded-md border text-[13px]',
                    active
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)]'
                      : 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
                  )}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        ) : (
          <Input
            data-testid={`field-${field.name}`}
            type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
            value={strVal}
            readOnly={isReadOnly}
            disabled={isReadOnly}
            onChange={(e) => {
              if (isReadOnly) return;
              const nextVal = field.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value;
              setValues((prev) => ({ ...prev, [field.name]: nextVal }));
              setErrorMsg('');
            }}
            placeholder={`请输入${label}`}
            className="h-10 border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[13px] text-[var(--m-text-primary)]"
          />
        )}
      </div>
    );
  };

  const wizardSteps = [
    { index: 0, title: '基础信息' },
    { index: 1, title: '条件明细' },
    { index: 2, title: '核对提交' }
  ];

  return (
    <div
      data-testid="blueprint-entity-form"
      data-form-archetype={isWizardMode ? 'step-wizard' : 'single-page'}
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title={`新增${entity.label ?? entityKey}`}
        onBack={onBack}
        className="shrink-0"
      />

      {isWizardMode ? (
        <div
          data-testid="wizard-step-bar"
          className="grid shrink-0 grid-cols-3 gap-1 border-b border-[var(--m-divider)] bg-[var(--m-surface)] px-3 py-2.5"
        >
          {wizardSteps.map((step) => {
            const active = wizardStep === step.index;
            const completed = wizardStep > step.index;
            return (
              <Button
                key={step.index}
                type="button"
                variant="ghost"
                data-testid={`wizard-step-${step.index + 1}`}
                onClick={() => {
                  if (step.index <= wizardStep) {
                    setErrorMsg('');
                    setWizardStep(step.index);
                  }
                }}
                className="flex h-auto flex-col items-center gap-1 px-1 py-0.5 hover:bg-transparent"
              >
                <span
                  className={cn(
                    'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums',
                    active
                      ? 'bg-[var(--brand-primary)] text-[var(--m-surface)]'
                      : completed
                        ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                        : 'bg-[var(--m-surface-inset)] text-[var(--m-text-tertiary)]'
                  )}
                >
                  {completed ? <Check className="h-3.5 w-3.5" /> : step.index + 1}
                </span>
                <span
                  className={cn(
                    'text-[11px]',
                    active
                      ? 'font-semibold text-[var(--brand-primary)]'
                      : 'text-[var(--m-text-secondary)]'
                  )}
                >
                  {step.title}
                </span>
              </Button>
            );
          })}
        </div>
      ) : null}

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          {errorMsg ? (
            <div
              data-testid="form-error-banner"
              className="flex items-center gap-2 rounded-lg border border-[var(--h5-danger)] bg-[var(--m-surface)] px-3 py-2 text-[12px] text-[var(--h5-danger)]"
            >
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {isWizardMode ? (
            wizardStep === 0 ? (
              <section
                data-testid="wizard-panel-step-1"
                className="space-y-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3"
              >
                <div className="text-[13px] font-semibold text-[var(--m-text-primary)]">基础信息</div>
                {step1VisibleFields.map(renderFieldControl)}
              </section>
            ) : wizardStep === 1 ? (
              <section
                data-testid="wizard-panel-step-2"
                className="space-y-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3"
              >
                <div className="text-[13px] font-semibold text-[var(--m-text-primary)]">条件明细</div>
                {step2VisibleFields.length > 0 ? (
                  step2VisibleFields.map(renderFieldControl)
                ) : (
                  <div className="rounded-md bg-[var(--m-surface-inset)] px-3 py-4 text-center text-[12px] text-[var(--m-text-secondary)]">
                    当前分支无需额外补充明细，可直接进入下一步核对
                  </div>
                )}
              </section>
            ) : (
              <section
                data-testid="wizard-panel-step-3"
                className="space-y-2.5 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3"
              >
                <div className="text-[13px] font-semibold text-[var(--m-text-primary)]">核对提交</div>
                <div className="divide-y divide-[var(--m-divider)] rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)]">
                  {visibleFields.map((field) => {
                    const label = resolveFieldLabel(field.name, entity, entityFieldLabels);
                    const rawVal = values[field.name];
                    const displayVal = rawVal === undefined || rawVal === null || rawVal === '' ? '未填写' : typeof rawVal === 'boolean' ? (rawVal ? '是' : '否') : String(rawVal);
                    return (
                      <div key={field.name} className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]">
                        <span className="text-[var(--m-text-secondary)]">{label}</span>
                        <span className="max-w-[60%] break-words text-right font-medium text-[var(--m-text-primary)]">{displayVal}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )
          ) : (
            <>
              <section className="space-y-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
                {progressiveSplit.primary.map(renderFieldControl)}
              </section>

              {progressiveSplit.supplemental.length > 0 ? (
                <section
                  data-progressive-disclosure="collapsible"
                  data-expanded={String(isSupplementalExpanded)}
                  className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]"
                >
                  <Button
                    type="button"
                    variant="ghost"
                    data-testid="progressive-disclosure-toggle"
                    onClick={() => setSupplementalOpen((prev) => !prev)}
                    className="flex h-11 w-full items-center justify-between px-3 text-[13px] font-semibold text-[var(--m-text-primary)] hover:bg-transparent"
                  >
                    <span>补充信息</span>
                    <ChevronRight
                      className={cn(
                        'h-4 w-4 text-[var(--m-text-tertiary)] transition-transform',
                        isSupplementalExpanded ? 'rotate-90' : ''
                      )}
                    />
                  </Button>
                  {isSupplementalExpanded ? (
                    <div className="space-y-3 border-t border-[var(--m-divider)] p-3">
                      {progressiveSplit.supplemental.map(renderFieldControl)}
                    </div>
                  ) : null}
                </section>
              ) : null}
            </>
          )}

          {attachments.length > 0 && (!isWizardMode || wizardStep === 1) ? (
            <section className="space-y-2.5 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
              <div className="text-[13px] font-semibold text-[var(--m-text-primary)]">
                附件材料
              </div>
              {attachments.map((att) => {
                const attLabel = att.name || att.label || att.id;
                const list = uploadedMap[att.id] ?? [];
                return (
                  <div
                    key={att.id}
                    className="space-y-2 rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--m-text-primary)]">
                        <Paperclip className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                        <span>{attLabel}</span>
                        {att.required ? (
                          <span className="text-[var(--h5-danger)]">*</span>
                        ) : null}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        data-testid={`upload-att-${att.id}`}
                        onClick={() => handleUploadAttachment(att.id, attLabel)}
                        className="h-7 gap-1 rounded-md border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
                      >
                        <Upload className="h-3 w-3" />
                        <span>上传</span>
                      </Button>
                    </div>
                    {list.length > 0 ? (
                      <div className="space-y-1">
                        {list.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between rounded bg-[var(--m-surface)] px-2 py-1 text-[11px] text-[var(--m-text-secondary)]"
                          >
                            <span className="truncate">{file.name}</span>
                            <span className="shrink-0 tabular-nums">{file.size}KB</span>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ) : null}
        </div>
      </main>

      <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        {isWizardMode ? (
          <div className="flex items-center gap-2">
            {wizardStep > 0 ? (
              <MobileButton
                tone="default"
                size="large"
                data-testid="wizard-prev-btn"
                onClick={handlePrevStep}
                className="h-11 flex-1 rounded-lg text-[14px] font-semibold"
              >
                上一步
              </MobileButton>
            ) : null}
            {wizardStep < 2 ? (
              <MobileButton
                tone="primary"
                size="large"
                data-testid="wizard-next-btn"
                onClick={handleNextStep}
                className="h-11 flex-1 rounded-lg text-[14px] font-semibold"
              >
                下一步
              </MobileButton>
            ) : (
              <MobileButton
                tone="primary"
                size="large"
                data-testid="entity-form-submit-btn"
                onClick={handleSubmit}
                className="h-11 flex-1 rounded-lg text-[14px] font-semibold"
              >
                提交
              </MobileButton>
            )}
          </div>
        ) : (
          <MobileButton
            tone="primary"
            size="large"
            block
            data-testid="entity-form-submit-btn"
            onClick={handleSubmit}
            className="h-11 rounded-lg text-[14px] font-semibold"
          >
            提交
          </MobileButton>
        )}
      </footer>
    </div>
  );
}

type L2DualTabKey = 'create' | 'history';

function getDefaultL2Tab(_entity: BlueprintEntitySchema): L2DualTabKey {
  return 'create';
}

interface LookupOptionItem {
  value: string;
  label: string;
  subtitle: string;
}

interface DetailLineDraft {
  id: string;
  name: string;
  spec: string;
  qty: string;
  note: string;
}

const SYSTEM_FK_FIELD_RE = /(?:Id|No|Code|Order|Line|Supplier|Customer|Warehouse|Equipment|Product|Station|Material|Vendor|Route|Shift|Plan|Batch|Machine|Asset|Dept|Org|Project)$/i;

function resolveLookupOptionsForField(
  field: BlueprintFieldSchema,
  entity: BlueprintEntitySchema,
  allEntities: BlueprintEntitySchema[],
  store: BlueprintRuntimeStore
): LookupOptionItem[] {
  if (Array.isArray(field.options) && field.options.length > 0) {
    return field.options.map((opt) => ({
      value: String(opt),
      label: String(opt),
      subtitle: '系统可选项'
    }));
  }
  const currentKey = String(entity.key ?? entity.id ?? '');
  const fname = field.name;
  if (!SYSTEM_FK_FIELD_RE.test(fname) && field.type !== 'select') {
    return [];
  }
  const lower = fname.toLowerCase();
  const matchedEntity = allEntities.find((e) => {
    const k = String(e.key ?? e.id ?? '');
    if (!k || k === currentKey) return false;
    const kl = k.toLowerCase();
    const tokens = kl.split(/[_-]+/).filter((t) => t.length >= 3);
    return lower.includes(kl) || tokens.some((tok) => lower.includes(tok));
  });
  if (!matchedEntity) {
    return [];
  }
  const refKey = String(matchedEntity.key ?? matchedEntity.id ?? '');
  const refRows = store.listRecords(refKey);
  return refRows.slice(0, 30).map((row) => {
    const title = getRecordTitle(row, matchedEntity.label ?? refKey);
    const meta = getRecordMeta(row, title);
    const val = String(row.code ?? row.orderNo ?? row.name ?? row.title ?? row.id);
    return {
      value: val,
      label: title,
      subtitle: meta
    };
  });
}

function isMasterDetailEntity(entity: BlueprintEntitySchema, fields: BlueprintFieldSchema[]): boolean {
  const raw = entity as unknown as Record<string, unknown>;
  if (Array.isArray(raw.subTables) && raw.subTables.length > 0) return true;
  if (raw.topology === '1:N' || raw.topology === '1:N:M') return true;
  return fields.some((f) => /(?:items|lines|details|subItems|lineItems)/i.test(f.name));
}

function BlueprintEntityDualTabScreen({
  store,
  entity,
  allEntities,
  statusEnums,
  entityFieldLabels,
  initialTab,
  onBack,
  onOpenDetail
}: {
  store: BlueprintRuntimeStore;
  entity: BlueprintEntitySchema;
  allEntities: BlueprintEntitySchema[];
  statusEnums?: Readonly<Record<string, unknown>>;
  entityFieldLabels?: Readonly<Record<string, string>>;
  initialTab?: L2DualTabKey;
  onBack: () => void;
  onOpenDetail: (recordId: string) => void;
}) {
  const { showToast } = useMobileToast();
  const entityKey = String(entity.key ?? entity.id ?? '');
  const [activeSubTab, setActiveSubTab] = useState<L2DualTabKey>(initialTab ?? getDefaultL2Tab(entity));
  const fields = useMemo(() => normalizeFieldList(entity.fields), [entity]);
  const attachments = useMemo(() => (Array.isArray(entity.attachments) ? entity.attachments : []), [entity]);
  const hasDetailRepeater = useMemo(() => isMasterDetailEntity(entity, fields), [entity, fields]);

  const initialValues = useMemo(() => {
    const init: Record<string, unknown> = {};
    for (const field of fields) {
      if (field.defaultValue !== undefined) {
        init[field.name] = field.defaultValue;
      } else if (field.type === 'boolean') {
        init[field.name] = false;
      } else if (field.type === 'date') {
        init[field.name] = '2026-12-29';
      } else {
        init[field.name] = '';
      }
    }
    return init;
  }, [fields]);

  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [linkedMetaMap, setLinkedMetaMap] = useState<Record<string, string>>({});
  const [remark, setRemark] = useState('');
  const [detailRows, setDetailRows] = useState<DetailLineDraft[]>([]);
  const [uploadedMap, setUploadedMap] = useState<Record<string, Array<{ id: string; name: string; size: number }>>>({});
  const [errorMsg, setErrorMsg] = useState('');
  const [lookupField, setLookupField] = useState<{
    name: string;
    label: string;
    options: LookupOptionItem[];
  } | null>(null);
  const [lookupQuery, setLookupQuery] = useState('');
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [detailDraft, setDetailDraft] = useState<{ name: string; spec: string; qty: string; note: string }>({
    name: '',
    spec: '',
    qty: '1',
    note: ''
  });

  const [wizardStep, setWizardStep] = useState(0);
  const [supplementalOpen, setSupplementalOpen] = useState(false);

  const isWizardMode = useMemo(
    () => isEntityExplicitWizard(entity) || hasConditionalBranch(fields),
    [entity, fields]
  );
  const wizardBuckets = useMemo(() => partitionWizardSteps(fields), [fields]);

  useEffect(() => {
    setValues(initialValues);
    setLinkedMetaMap({});
    setRemark('');
    setDetailRows([]);
    setUploadedMap({});
    setErrorMsg('');
    setWizardStep(0);
    setSupplementalOpen(false);
  }, [entityKey, initialValues]);

  useEffect(() => {
    if (initialTab) {
      setActiveSubTab(initialTab);
    }
  }, [initialTab, entityKey]);

  const visibleFields = useMemo(
    () => fields.filter((f) => resolveFieldVisibility(f, values)),
    [fields, values]
  );
  const basicFields = useMemo(
    () => visibleFields.filter((f) => f.type !== 'textarea' && !/(?:reason|remark|note|description|comment)/i.test(f.name)),
    [visibleFields]
  );
  const reasonFields = useMemo(
    () => visibleFields.filter((f) => f.type === 'textarea' || /(?:reason|remark|note|description|comment)/i.test(f.name)),
    [visibleFields]
  );
  const step1VisibleFields = useMemo(
    () => wizardBuckets.step1.filter((f) => resolveFieldVisibility(f, values)),
    [wizardBuckets.step1, values]
  );
  const step2VisibleFields = useMemo(
    () => wizardBuckets.step2.filter((f) => resolveFieldVisibility(f, values)),
    [wizardBuckets.step2, values]
  );
  const progressiveSplit = useMemo(
    () => splitProgressiveFields(basicFields, values),
    [basicFields, values]
  );
  const hasEmptyRequiredInSupplemental = useMemo(
    () =>
      progressiveSplit.supplemental.some((f) => {
        if (!resolveFieldRequired(f, values)) return false;
        const val = values[f.name];
        return val === undefined || val === null || String(val).trim() === '';
      }),
    [progressiveSplit.supplemental, values]
  );
  const isSupplementalExpanded = supplementalOpen || hasEmptyRequiredInSupplemental;

  const filteredLookupOptions = useMemo(() => {
    if (!lookupField) return [];
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return lookupField.options;
    return lookupField.options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        opt.subtitle.toLowerCase().includes(q)
    );
  }, [lookupField, lookupQuery]);

  const handleUploadAttachment = (attId: string, attLabel: string) => {
    const current = uploadedMap[attId] ?? [];
    const nextFile = {
      id: `file-${Date.now()}-${current.length + 1}`,
      name: `${attLabel}-${current.length + 1}.jpg`,
      size: 168 + current.length * 24
    };
    setUploadedMap((prev) => ({ ...prev, [attId]: [...(prev[attId] ?? []), nextFile] }));
    setErrorMsg('');
    showToast(`已上传 ${nextFile.name}`, 'success');
  };

  const handleAddDetailRow = () => {
    const name = detailDraft.name.trim();
    if (!name) {
      showToast('请输入明细项名称', 'warning');
      return;
    }
    setDetailRows((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${prev.length + 1}`,
        name,
        spec: detailDraft.spec.trim() || '标准规格',
        qty: detailDraft.qty.trim() || '1',
        note: detailDraft.note.trim()
      }
    ]);
    setDetailDraft({ name: '', spec: '', qty: '1', note: '' });
    setDetailSheetOpen(false);
    showToast('已添加明细项', 'success');
  };

  const validateDualTabFields = (targets: readonly RuntimeFieldDescriptor[]): boolean => {
    for (const field of targets) {
      if (!resolveFieldVisibility(field, values)) continue;
      if (!resolveFieldRequired(field, values)) continue;
      const val = values[field.name];
      if (val === undefined || val === null || String(val).trim() === '') {
        const lbl = resolveFieldLabel(field.name, entity, entityFieldLabels);
        setErrorMsg(`请填写必填项：${lbl}`);
        return false;
      }
    }
    return true;
  };

  const handleNextStep = () => {
    if (wizardStep === 0 && !validateDualTabFields(step1VisibleFields)) {
      return;
    }
    if (wizardStep === 1 && !validateDualTabFields(step2VisibleFields)) {
      return;
    }
    setErrorMsg('');
    setWizardStep((prev) => Math.min(2, prev + 1));
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    setWizardStep((prev) => Math.max(0, prev - 1));
  };

  const handleSubmit = () => {
    if (!validateDualTabFields(visibleFields)) {
      return;
    }
    const payload: Record<string, unknown> = { ...values };
    if (remark.trim() && !payload.reason && !payload.remark) {
      payload.reason = remark.trim();
    }
    if (detailRows.length > 0) {
      payload.items = detailRows;
    }
    const allUploaded = Object.values(uploadedMap).flat().map((f) => f.name);
    if (allUploaded.length > 0) {
      payload.attachments = allUploaded;
    }
    const result = store.createRecord(entityKey, payload);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    showToast('已提交并同步至历史记录', 'success');
    setValues(initialValues);
    setLinkedMetaMap({});
    setRemark('');
    setDetailRows([]);
    setUploadedMap({});
    setErrorMsg('');
    setWizardStep(0);
    setSupplementalOpen(false);
    setActiveSubTab('history');
  };

  const renderDualTabField = (field: RuntimeFieldDescriptor) => {
    const label = resolveFieldLabel(field.name, entity, entityFieldLabels);
    const rawVal = values[field.name];
    const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal);
    const lookupOptions = resolveLookupOptionsForField(field, entity, allEntities, store);
    const linkedMeta = linkedMetaMap[field.name];
    const isRequired = resolveFieldRequired(field, values);
    const isReadOnly = resolveFieldReadOnly(field, values);
    const options = Array.isArray(field.options) ? field.options : [];

    return (
      <div key={field.name} data-field-name={field.name} className="space-y-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-medium text-[var(--m-text-primary)]">
            {label}
            {isRequired ? <span className="ml-1 text-[var(--h5-danger)]">*</span> : null}
          </span>
        </div>
        {lookupOptions.length > 0 ? (
          <div className="space-y-1">
            <Button
              variant="ghost"
              type="button"
              disabled={isReadOnly}
              data-testid={`field-lookup-${field.name}`}
              onClick={() => {
                if (isReadOnly) return;
                setLookupQuery('');
                setLookupField({ name: field.name, label, options: lookupOptions });
              }}
              className="flex h-10 w-full items-center justify-between rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-3 text-left text-[13px] transition-colors active:bg-[var(--m-surface)]"
            >
              <span className={cn('truncate', strVal ? 'text-[var(--m-text-primary)]' : 'text-[var(--m-text-tertiary)]')}>
                {strVal || `请选择${label}`}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
            </Button>
            {linkedMeta ? (
              <div
                data-testid={`field-lookup-summary-${field.name}`}
                className="rounded-md bg-[var(--m-surface-inset)] px-2.5 py-1 text-[11px] text-[var(--m-text-secondary)]"
              >
                关联信息：{linkedMeta}
              </div>
            ) : null}
          </div>
        ) : field.type === 'select' && options.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {options.map((opt) => {
              const optVal = getFieldOptionValue(opt);
              const optLbl = getFieldOptionLabel(opt);
              const active = strVal === optVal;
              return (
                <Button
                  key={optVal}
                  type="button"
                  variant="ghost"
                  disabled={isReadOnly}
                  data-testid={`field-${field.name}-option-${optVal}`}
                  onClick={() => {
                    if (isReadOnly) return;
                    setValues((prev) => ({ ...prev, [field.name]: optVal }));
                    setErrorMsg('');
                  }}
                  className={cn(
                    'h-9 rounded-md border px-3 text-[13px]',
                    active
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)]'
                      : 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
                  )}
                >
                  {optLbl}
                </Button>
              );
            })}
          </div>
        ) : field.type === 'boolean' ? (
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: '是', val: true },
              { label: '否', val: false }
            ].map((opt) => {
              const active = Boolean(rawVal) === opt.val;
              return (
                <Button
                  key={opt.label}
                  type="button"
                  variant="ghost"
                  disabled={isReadOnly}
                  onClick={() => {
                    if (isReadOnly) return;
                    setValues((prev) => ({ ...prev, [field.name]: opt.val }));
                  }}
                  className={cn(
                    'h-9 rounded-md border text-[13px]',
                    active
                      ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)]'
                      : 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
                  )}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        ) : field.type === 'textarea' ? (
          <Textarea
            data-testid={`field-${field.name}`}
            value={strVal}
            readOnly={isReadOnly}
            disabled={isReadOnly}
            onChange={(e) => {
              if (isReadOnly) return;
              setValues((prev) => ({ ...prev, [field.name]: e.target.value.slice(0, 200) }));
              setErrorMsg('');
            }}
            placeholder={`请输入${label}`}
            className="min-h-[84px] resize-none rounded-lg border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[13px] text-[var(--m-text-primary)]"
          />
        ) : (
          <Input
            data-testid={`field-${field.name}`}
            type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
            value={strVal}
            readOnly={isReadOnly}
            disabled={isReadOnly}
            onChange={(e) => {
              if (isReadOnly) return;
              const nextVal = field.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value;
              setValues((prev) => ({ ...prev, [field.name]: nextVal }));
              setErrorMsg('');
            }}
            placeholder={`请输入${label}`}
            className="h-10 rounded-lg border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[13px] text-[var(--m-text-primary)]"
          />
        )}
      </div>
    );
  };

  const rows = store.listRecords(entityKey);
  const wizardSteps = [
    { index: 0, title: '基础信息' },
    { index: 1, title: '条件明细' },
    { index: 2, title: '核对提交' }
  ];

  return (
    <div
      data-testid="blueprint-entity-list"
      data-template-id="TPL-47"
      data-template-mode="dual-tab"
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar
        title={entity.label ?? entityKey}
        onBack={onBack}
        className="shrink-0"
      />

      <div
        data-testid="l2-dual-tab-bar"
        role="tablist"
        aria-label="业务操作切换"
        className="grid shrink-0 grid-cols-2 border-b border-[var(--m-divider)] bg-[var(--m-surface)]"
      >
        <Button variant="ghost"
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'create'}
          data-testid="l2-tab-create"
          onClick={() => setActiveSubTab('create')}
          className={cn(
            'relative flex h-11 items-center justify-center text-[14px] transition-colors',
            activeSubTab === 'create'
              ? 'font-semibold text-[var(--brand-primary)]'
              : 'font-normal text-[var(--m-text-secondary)]'
          )}
        >
          <span>新增填报</span>
          {activeSubTab === 'create' ? (
            <span className="absolute bottom-0 left-1/2 h-[2.5px] w-14 -translate-x-1/2 rounded-full bg-[var(--brand-primary)]" />
          ) : null}
        </Button>
        <Button variant="ghost"
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'history'}
          data-testid="l2-tab-history"
          onClick={() => setActiveSubTab('history')}
          className={cn(
            'relative flex h-11 items-center justify-center gap-1.5 text-[14px] transition-colors',
            activeSubTab === 'history'
              ? 'font-semibold text-[var(--brand-primary)]'
              : 'font-normal text-[var(--m-text-secondary)]'
          )}
        >
          <span>历史记录</span>
          <span className="rounded-full bg-[var(--m-surface-inset)] px-1.5 py-0.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
            {rows.length}
          </span>
          {activeSubTab === 'history' ? (
            <span className="absolute bottom-0 left-1/2 h-[2.5px] w-14 -translate-x-1/2 rounded-full bg-[var(--brand-primary)]" />
          ) : null}
        </Button>
      </div>

      {activeSubTab === 'create' ? (
        <>
          {isWizardMode ? (
            <div
              data-testid="wizard-step-bar"
              className="grid shrink-0 grid-cols-3 gap-1 border-b border-[var(--m-divider)] bg-[var(--m-surface)] px-3 py-2.5"
            >
              {wizardSteps.map((step) => {
                const active = wizardStep === step.index;
                const completed = wizardStep > step.index;
                return (
                  <Button
                    key={step.index}
                    type="button"
                    variant="ghost"
                    data-testid={`wizard-step-${step.index + 1}`}
                    onClick={() => {
                      if (step.index <= wizardStep) {
                        setErrorMsg('');
                        setWizardStep(step.index);
                      }
                    }}
                    className="flex h-auto flex-col items-center gap-1 px-1 py-0.5 hover:bg-transparent"
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums',
                        active
                          ? 'bg-[var(--brand-primary)] text-[var(--m-surface)]'
                          : completed
                            ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]'
                            : 'bg-[var(--m-surface-inset)] text-[var(--m-text-tertiary)]'
                      )}
                    >
                      {completed ? <Check className="h-3.5 w-3.5" /> : step.index + 1}
                    </span>
                    <span
                      className={cn(
                        'text-[11px]',
                        active
                          ? 'font-semibold text-[var(--brand-primary)]'
                          : 'text-[var(--m-text-secondary)]'
                      )}
                    >
                      {step.title}
                    </span>
                  </Button>
                );
              })}
            </div>
          ) : null}

          <main
            data-testid="l2-create-panel"
            data-form-archetype={isWizardMode ? 'step-wizard' : 'single-page'}
            className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3"
          >
            <div className="space-y-3">
              {errorMsg ? (
                <div
                  data-testid="form-error-banner"
                  className="flex items-center gap-2 rounded-lg border border-[var(--h5-danger)] bg-[var(--m-surface)] px-3 py-2 text-[12px] text-[var(--h5-danger)]"
                >
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}

              {isWizardMode ? (
                wizardStep === 0 ? (
                  <section
                    data-testid="wizard-panel-step-1"
                    className="space-y-3 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5"
                  >
                    <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">基础信息</div>
                    {step1VisibleFields.map(renderDualTabField)}
                  </section>
                ) : wizardStep === 1 ? (
                  <section
                    data-testid="wizard-panel-step-2"
                    className="space-y-3 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5"
                  >
                    <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">条件明细</div>
                    {step2VisibleFields.length > 0 ? (
                      step2VisibleFields.map(renderDualTabField)
                    ) : (
                      <div className="rounded-md bg-[var(--m-surface-inset)] px-3 py-4 text-center text-[12px] text-[var(--m-text-secondary)]">
                        当前分支无需额外补充明细，可直接进入下一步核对
                      </div>
                    )}
                  </section>
                ) : (
                  <section
                    data-testid="wizard-panel-step-3"
                    className="space-y-2.5 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5"
                  >
                    <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">核对提交</div>
                    <div className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)]">
                      {visibleFields.map((field) => {
                        const label = resolveFieldLabel(field.name, entity, entityFieldLabels);
                        const rawVal = values[field.name];
                        const displayVal = rawVal === undefined || rawVal === null || rawVal === '' ? '未填写' : typeof rawVal === 'boolean' ? (rawVal ? '是' : '否') : String(rawVal);
                        return (
                          <div key={field.name} className="flex items-center justify-between gap-3 px-3 py-2 text-[12px]">
                            <span className="text-[var(--m-text-secondary)]">{label}</span>
                            <span className="max-w-[60%] break-words text-right font-medium text-[var(--m-text-primary)]">{displayVal}</span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )
              ) : (
                <>
                  <section className="space-y-3 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
                    <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">基本信息</div>
                    {progressiveSplit.primary.map(renderDualTabField)}
                  </section>

                  {progressiveSplit.supplemental.length > 0 ? (
                    <section
                      data-progressive-disclosure="collapsible"
                      data-expanded={String(isSupplementalExpanded)}
                      className="rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)]"
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        data-testid="progressive-disclosure-toggle"
                        onClick={() => setSupplementalOpen((prev) => !prev)}
                        className="flex h-11 w-full items-center justify-between px-3.5 text-[14px] font-semibold text-[var(--m-text-primary)] hover:bg-transparent"
                      >
                        <span>补充信息</span>
                        <ChevronRight
                          className={cn(
                            'h-4 w-4 text-[var(--m-text-tertiary)] transition-transform',
                            isSupplementalExpanded ? 'rotate-90' : ''
                          )}
                        />
                      </Button>
                      {isSupplementalExpanded ? (
                        <div className="space-y-3 border-t border-[var(--m-divider)] p-3.5">
                          {progressiveSplit.supplemental.map(renderDualTabField)}
                        </div>
                      ) : null}
                    </section>
                  ) : null}
                </>
              )}

              {hasDetailRepeater ? (
                <section
                  data-testid="form-detail-items-card"
                  className="space-y-2.5 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-[var(--m-text-primary)]">单据明细</span>
                    <span className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                      共 {detailRows.length} 项
                    </span>
                  </div>
                  {detailRows.length > 0 ? (
                    <div className="space-y-2">
                      {detailRows.map((row) => (
                        <div
                          key={row.id}
                          className="flex items-start justify-between gap-2 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-3 py-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">{row.name}</div>
                            <div className="mt-0.5 text-[11px] text-[var(--m-text-secondary)]">
                              {row.spec} / 数量 {row.qty}{row.note ? ` / ${row.note}` : ''}
                            </div>
                          </div>
                          <Button variant="ghost"
                            type="button"
                            aria-label="删除明细"
                            onClick={() => setDetailRows((prev) => prev.filter((item) => item.id !== row.id))}
                            className="shrink-0 rounded p-1 text-[var(--m-text-tertiary)] hover:text-[var(--h5-danger)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <Button variant="ghost"
                    type="button"
                    data-testid="form-add-detail-btn"
                    onClick={() => setDetailSheetOpen(true)}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] text-[13px] font-medium text-[var(--brand-primary)]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>添加明细</span>
                  </Button>
                </section>
              ) : null}

              <section className="space-y-3 rounded-xl border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3.5">
                <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">原因与附件</div>
                {reasonFields.length > 0 ? (
                  reasonFields.map((field) => {
                    const label = resolveFieldLabel(field.name, entity, entityFieldLabels);
                    const strVal = values[field.name] === undefined || values[field.name] === null ? '' : String(values[field.name]);
                    return (
                      <div key={field.name} className="space-y-1.5">
                        <div className="text-[12px] font-medium text-[var(--m-text-primary)]">
                          {label}
                          {field.required ? <span className="ml-1 text-[var(--h5-danger)]">*</span> : null}
                        </div>
                        <Textarea
                          data-testid={`field-${field.name}`}
                          value={strVal}
                          onChange={(e) => {
                            setValues((prev) => ({ ...prev, [field.name]: e.target.value.slice(0, 200) }));
                            setErrorMsg('');
                          }}
                          placeholder={`请输入${label}`}
                          className="min-h-[84px] resize-none rounded-lg border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[13px] text-[var(--m-text-primary)]"
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-medium text-[var(--m-text-primary)]">补充说明</div>
                    <div className="relative">
                      <Textarea
                        data-testid="field-remark-fallback"
                        value={remark}
                        onChange={(e) => setRemark(e.target.value.slice(0, 200))}
                        placeholder="请输入业务原因、交期要求或现场备注"
                        className="min-h-[84px] resize-none rounded-lg border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] pb-6 text-[13px] text-[var(--m-text-primary)]"
                      />
                      <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
                        {remark.length}/200
                      </span>
                    </div>
                  </div>
                )}

                {attachments.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    {attachments.map((att) => {
                      const attLabel = att.name || att.label || att.id;
                      const list = uploadedMap[att.id] ?? [];
                      return (
                        <div
                          key={att.id}
                          className="space-y-2 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-[12px] font-medium text-[var(--m-text-primary)]">
                              <Paperclip className="h-3.5 w-3.5 text-[var(--m-text-tertiary)]" />
                              <span>{attLabel}</span>
                              {att.required ? <span className="text-[var(--h5-danger)]">*</span> : null}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              data-testid={`upload-att-${att.id}`}
                              onClick={() => handleUploadAttachment(att.id, attLabel)}
                              className="h-7 gap-1 rounded-md border border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)] px-2 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
                            >
                              <Upload className="h-3 w-3" />
                              <span>上传</span>
                            </Button>
                          </div>
                          {list.length > 0 ? (
                            <div className="space-y-1">
                              {list.map((file) => (
                                <div
                                  key={file.id}
                                  className="flex items-center justify-between rounded bg-[var(--m-surface)] px-2 py-1 text-[11px] text-[var(--m-text-secondary)]"
                                >
                                  <span className="truncate">{file.name}</span>
                                  <span className="shrink-0 tabular-nums">{file.size}KB</span>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-medium text-[var(--m-text-primary)]">现场照片或附件</span>
                      <span className="text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
                        {(uploadedMap.default ?? []).length}/5
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {(uploadedMap.default ?? []).map((file) => (
                        <span
                          key={file.id}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5 py-1.5 text-[11px] text-[var(--m-text-secondary)]"
                        >
                          <Paperclip className="h-3 w-3" />
                          {file.name}
                        </span>
                      ))}
                      <Button variant="ghost"
                        type="button"
                        data-testid="upload-att-default"
                        onClick={() => handleUploadAttachment('default', '现场附件')}
                        className="flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[10px] text-[var(--m-text-secondary)]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>图片/文件</span>
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </main>

          <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
            {isWizardMode ? (
              <div className="flex items-center gap-2">
                {wizardStep > 0 ? (
                  <MobileButton
                    tone="default"
                    size="large"
                    data-testid="wizard-prev-btn"
                    onClick={handlePrevStep}
                    className="h-11 flex-1 rounded-lg text-[14px] font-semibold"
                  >
                    上一步
                  </MobileButton>
                ) : null}
                {wizardStep < 2 ? (
                  <MobileButton
                    tone="primary"
                    size="large"
                    data-testid="wizard-next-btn"
                    onClick={handleNextStep}
                    className="h-11 flex-1 rounded-lg text-[14px] font-semibold"
                  >
                    下一步
                  </MobileButton>
                ) : (
                  <MobileButton
                    tone="primary"
                    size="large"
                    data-testid="entity-form-submit-btn"
                    onClick={handleSubmit}
                    className="h-11 flex-1 rounded-lg text-[14px] font-semibold"
                  >
                    提交申请
                  </MobileButton>
                )}
              </div>
            ) : (
              <MobileButton
                tone="primary"
                size="large"
                block
                data-testid="entity-form-submit-btn"
                onClick={handleSubmit}
                className="h-11 rounded-lg text-[14px] font-semibold"
              >
                提交申请
              </MobileButton>
            )}
          </footer>
        </>
      ) : (
        <main data-testid="l2-history-panel" className="scrollbar-none min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
          {rows.length === 0 ? (
            <div className="rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] py-8">
              <MobileEmpty
                status="default"
                title="暂无历史记录"
                description="切换至「新增填报」创建第一条业务单据"
              />
            </div>
          ) : (
            rows.map((row) => {
              const cardTitle = getRecordTitle(row, entity.label ?? entityKey);
              const cardMeta = getRecordMeta(row, cardTitle);
              const rowStatus = readRecordStatus(row);
              const statusLabel = resolveStatusLabel(rowStatus, statusEnums, entityKey);
              return (
                <article
                  key={row.id}
                  role="button"
                  tabIndex={0}
                  data-testid={`entity-card-${row.id}`}
                  onClick={() => onOpenDetail(row.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenDetail(row.id);
                    }
                  }}
                  className="flex cursor-pointer flex-col gap-2 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 transition-colors active:bg-[var(--m-surface-inset)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 text-[14px] font-semibold text-[var(--m-text-primary)]">
                      {cardTitle}
                    </div>
                    {statusLabel ? (
                      <span className={cn('shrink-0 rounded border px-1.5 py-0.5 text-[11px]', getStatusBadgeClass(rowStatus))}>
                        {statusLabel}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between text-[12px] tabular-nums text-[var(--m-text-secondary)]">
                    <span className="truncate">{cardMeta}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  </div>
                </article>
              );
            })
          )}
        </main>
      )}

      <MobileBottomSheet
        open={Boolean(lookupField)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setLookupField(null);
        }}
        title={lookupField ? `选择${lookupField.label}` : '选择关联项'}
        description="从系统主档实时检索并回填"
      >
        <div data-testid="system-lookup-sheet" className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--m-text-tertiary)]" />
            <Input
              data-testid="system-lookup-search"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="输入编号或名称筛选"
              className="h-9 rounded-lg border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] pl-9 text-[13px]"
            />
          </div>
          <div className="max-h-[45vh] space-y-1.5 overflow-y-auto">
            {filteredLookupOptions.length === 0 ? (
              <div className="py-6 text-center text-[12px] text-[var(--m-text-secondary)]">未找到匹配项</div>
            ) : (
              filteredLookupOptions.map((opt) => {
                const selected = lookupField && String(values[lookupField.name] ?? '') === opt.value;
                return (
                  <Button variant="ghost"
                    key={opt.value}
                    type="button"
                    data-testid={`lookup-option-${opt.value}`}
                    onClick={() => {
                      if (!lookupField) return;
                      setValues((prev) => ({ ...prev, [lookupField.name]: opt.value }));
                      setLinkedMetaMap((prev) => ({ ...prev, [lookupField.name]: `${opt.label} / ${opt.subtitle}` }));
                      setErrorMsg('');
                      setLookupField(null);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors',
                      selected
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                        : 'border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)]'
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-medium text-[var(--m-text-primary)]">{opt.label}</div>
                      <div className="mt-0.5 truncate text-[11px] text-[var(--m-text-secondary)]">{opt.subtitle}</div>
                    </div>
                    {selected ? <Check className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" /> : null}
                  </Button>
                );
              })
            )}
          </div>
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet
        open={detailSheetOpen}
        onOpenChange={setDetailSheetOpen}
        title="添加明细项"
        description="填写后将追加至单据明细卡片"
      >
        <div data-testid="add-detail-sheet" className="space-y-3">
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[var(--m-text-primary)]">物料/项目名称 *</label>
            <Input
              data-testid="detail-draft-name"
              value={detailDraft.name}
              onChange={(e) => setDetailDraft((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="例如：高压主线束总成"
              className="h-9 text-[13px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[var(--m-text-primary)]">规格型号</label>
            <Input
              data-testid="detail-draft-spec"
              value={detailDraft.spec}
              onChange={(e) => setDetailDraft((prev) => ({ ...prev, spec: e.target.value }))}
              placeholder="例如：800V 屏蔽"
              className="h-9 text-[13px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[var(--m-text-primary)]">数量</label>
            <Input
              data-testid="detail-draft-qty"
              type="number"
              value={detailDraft.qty}
              onChange={(e) => setDetailDraft((prev) => ({ ...prev, qty: e.target.value }))}
              placeholder="1"
              className="h-9 text-[13px]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] font-medium text-[var(--m-text-primary)]">备注</label>
            <Input
              data-testid="detail-draft-note"
              value={detailDraft.note}
              onChange={(e) => setDetailDraft((prev) => ({ ...prev, note: e.target.value }))}
              placeholder="选填"
              className="h-9 text-[13px]"
            />
          </div>
          <MobileButton
            tone="primary"
            size="large"
            block
            data-testid="detail-draft-confirm-btn"
            onClick={handleAddDetailRow}
            className="h-10 rounded-lg text-[14px] font-semibold"
          >
            确认添加
          </MobileButton>
        </div>
      </MobileBottomSheet>
    </div>
  );
}

function BlueprintApprovalScreen({
  store,
  entity,
  record,
  statusEnums,
  entityFieldLabels,
  onBack,
  onOpenDetail,
  onDone
}: {
  store: BlueprintRuntimeStore;
  entity: BlueprintEntitySchema;
  record: BlueprintRecord;
  statusEnums?: Readonly<Record<string, unknown>>;
  entityFieldLabels?: Readonly<Record<string, string>>;
  onBack: () => void;
  onOpenDetail?: () => void;
  onDone: () => void;
}) {
  const { showToast } = useMobileToast();
  const [decision, setDecision] = useState<ApprovalDecisionKey>('approve');
  const [opinion, setOpinion] = useState<string>('');
  const entityKey = String(entity.key ?? entity.id ?? '');
  const relatedLogs = store.auditLogs.filter(
    (log) => log.entityKey === entityKey && log.recordId === record.id
  );
  const canDecide = store.canRoleDecideApproval(entityKey, record.id);
  const activeOption = APPROVAL_DECISION_OPTIONS.find((item) => item.key === decision) ?? APPROVAL_DECISION_OPTIONS[0];
  const requester = String(record.owner ?? record.requester ?? record.applicant ?? '').trim();
  const submittedAt = String(record.createdAt ?? record.updatedAt ?? '').trim();
  const recordCode = String(record.code ?? '').trim();
  const reasonText = String(record.reason ?? record.description ?? record.summary ?? record.note ?? '').trim();
  const excludedKeys = new Set([
    'id',
    'code',
    'status',
    'title',
    'name',
    'summary',
    'description',
    'note',
    'reason',
    'createdAt',
    'updatedAt',
    'owner',
    'requester',
    'applicant'
  ]);
  const summaryFields = Object.entries(record)
    .filter(([k, v]) => !excludedKeys.has(k) && v !== null && v !== undefined && v !== '' && typeof v !== 'object')
    .map(([k, v]) => ({
      key: k,
      label: resolveFieldLabel(k, entity, entityFieldLabels),
      value: formatFieldValue(v, k, statusEnums, entityKey)
    }))
    .filter((item) => /[\u4e00-\u9fff]/.test(item.label))
    .slice(0, 3);
  const metaParts = [recordCode, requester, submittedAt].filter(Boolean);

  const handleSubmit = () => {
    if (!canDecide) {
      return;
    }
    if (decision === 'reject' && !opinion.trim()) {
      showToast('驳回时请先填写审批意见', 'warning');
      return;
    }
    if (decision === 'transfer') {
      showToast('已提交转办申请', 'success');
      onDone();
      return;
    }
    if (decision === 'add_sign') {
      showToast('已发起加签流程', 'success');
      onDone();
      return;
    }
    const mapped = decision === 'reject' ? 'rejected' : 'approved';
    const result = store.decideApproval(entityKey, record.id, mapped, opinion);
    if (!result.ok) {
      showToast(result.error, 'warning');
      return;
    }
    showToast(mapped === 'approved' ? '已确认同意并流转下一节点' : '已驳回并通知发起人', mapped === 'approved' ? 'success' : 'warning');
    onDone();
  };

  return (
    <div data-testid="blueprint-approval-screen" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar title="审批签批" onBack={onBack} className="shrink-0" />

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-[var(--m-text-primary)]">
                  {getRecordTitle(record, entity.label ?? entityKey)}
                </div>
                {metaParts.length > 0 ? (
                  <div className="mt-0.5 truncate text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                    {metaParts.join(' ')}
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {(() => {
                  const st = readRecordStatus(record);
                  const lbl = resolveStatusLabel(st, statusEnums, entityKey);
                  if (!lbl) return null;
                  return (
                    <span className={cn('shrink-0 rounded px-1.5 py-0.5 text-[11px]', getStatusBadgeClass(st))}>
                      {lbl}
                    </span>
                  );
                })()}
                {onOpenDetail ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    data-testid="approval-view-detail-btn"
                    onClick={onOpenDetail}
                    className="h-auto shrink-0 px-1.5 py-1 text-[12px] font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
                  >
                    查看详情
                  </Button>
                ) : null}
              </div>
            </div>
            {summaryFields.length > 0 ? (
              <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[var(--m-divider)] pt-2.5">
                {summaryFields.map((item) => (
                  <div key={item.key} className="min-w-0">
                    <div className="truncate text-[10px] text-[var(--m-text-tertiary)]">
                      {item.label}
                    </div>
                    <div className="truncate text-[12px] font-medium tabular-nums text-[var(--m-text-primary)]">
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
            {reasonText ? (
              <div className="mt-2.5 border-t border-[var(--m-divider)] pt-2 text-[12px] text-[var(--m-text-secondary)]">
                <span className="text-[var(--m-text-tertiary)]">申请事由：</span>
                <span>{reasonText}</span>
              </div>
            ) : null}
            {Array.isArray(record.attachments) && record.attachments.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--m-divider)] pt-2">
                {record.attachments.slice(0, 3).map((att: unknown, idx: number) => (
                  <span key={idx} className="rounded bg-[var(--m-surface-inset)] px-2 py-0.5 text-[11px] text-[var(--m-text-secondary)]">
                    {typeof att === 'string' ? att : `附件${idx + 1}`}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            <div className="mb-2.5 text-[13px] font-semibold text-[var(--m-text-primary)]">
              审批决策
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {APPROVAL_DECISION_OPTIONS.map((opt) => {
                const active = decision === opt.key;
                return (
                  <Button
                    key={opt.key}
                    type="button"
                    variant="ghost"
                    data-testid={`approval-decision-${opt.key}`}
                    onClick={() => setDecision(opt.key)}
                    className={cn(
                      'h-[38px] rounded-md px-0 text-[13px] transition-colors',
                      active
                        ? 'border border-[var(--brand-primary)] bg-[var(--brand-primary-soft)] font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]'
                        : 'border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] font-normal text-[var(--m-text-primary)] hover:bg-[var(--m-surface-inset)]'
                    )}
                  >
                    {opt.label}
                  </Button>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--m-text-primary)]">
                审批意见
              </span>
              <span className="text-[11px] text-[var(--m-text-secondary)]">
                选填 驳回必填
              </span>
            </div>
            <div className="relative rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)]">
              <Textarea
                data-testid="approval-opinion-input"
                value={opinion}
                onChange={(e) => setOpinion(e.target.value.slice(0, 500))}
                placeholder="请输入审批意见"
                className="min-h-[96px] resize-none border-0 bg-transparent px-3 py-2.5 pb-7 text-[13px] leading-5 text-[var(--m-text-primary)] shadow-none placeholder:text-[var(--m-text-tertiary)] focus-visible:ring-0"
              />
              <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                {opinion.length}/500
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_OPINIONS.map((chip) => (
                <Button
                  key={chip}
                  type="button"
                  variant="ghost"
                  onClick={() => setOpinion(chip)}
                  className="h-[26px] rounded-full border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2.5 text-[12px] font-normal text-[var(--m-text-primary)] hover:bg-[var(--brand-primary-soft)] hover:text-[var(--brand-primary)]"
                >
                  {chip}
                </Button>
              ))}
            </div>
          </section>

          {relatedLogs.length > 0 ? (
            <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
              <div className="mb-2 text-[13px] font-semibold text-[var(--m-text-primary)]">
                审批轨迹
              </div>
              <div className="space-y-2">
                {relatedLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="rounded-md bg-[var(--m-surface-inset)] px-2.5 py-2 text-[12px]"
                  >
                    <div className="font-medium text-[var(--m-text-primary)]">{log.summary}</div>
                    <div className="mt-0.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                      {log.timestamp}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <footer className="safe-pb shrink-0 space-y-2 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
        {!canDecide ? (
          <div
            data-testid="approval-readonly-hint"
            className="rounded-md bg-[var(--m-surface-inset)] px-2.5 py-1.5 text-center text-[12px] text-[var(--m-text-secondary)]"
          >
            当前角色仅可查看
          </div>
        ) : null}
        <MobileButton
          tone={decision === 'reject' ? 'danger' : 'primary'}
          size="large"
          block
          disabled={!canDecide}
          data-testid={decision === 'reject' ? 'approval-reject-btn' : 'approval-approve-btn'}
          onClick={handleSubmit}
          className="h-11 rounded-lg text-[14px] font-semibold"
        >
          {activeOption.cta}
        </MobileButton>
      </footer>
    </div>
  );
}

function resolveH5DetailTemplateId(
  entity: BlueprintEntitySchema,
  hasWorkflow: boolean
): 'TPL-13' | 'TPL-15' | 'TPL-43' {
  const entityToken = `${String(entity.key ?? entity.id ?? '')} ${String(entity.label ?? '')}`.toLowerCase();
  if (/voucher|coupon|ticket|pass|凭证|卡券|券/.test(entityToken)) {
    return 'TPL-43';
  }
  if (entity.templateId === 'TPL-43' || entity.templateId === 'TPL-15' || entity.templateId === 'TPL-13') {
    return entity.templateId;
  }
  if (!hasWorkflow && (!entity.topology || entity.topology === '1:1' || entity.topology === 'tree')) {
    return 'TPL-15';
  }
  return 'TPL-13';
}

function BlueprintDetailScreen({
  store,
  entity,
  record,
  statusEnums,
  entityFieldLabels,
  onBack,
  onOpenApproval
}: {
  store: BlueprintRuntimeStore;
  entity: BlueprintEntitySchema;
  record: BlueprintRecord;
  statusEnums?: Readonly<Record<string, unknown>>;
  entityFieldLabels?: Readonly<Record<string, string>>;
  onBack: () => void;
  onOpenApproval: () => void;
}) {
  const entityKey = String(entity.key ?? entity.id ?? '');
  const subTables = Array.isArray(entity.subTables) ? entity.subTables : [];
  const isPending = store
    .listPendingApprovals()
    .some((item) => item.entityKey === entityKey && item.record.id === record.id);
  const declaredFields = Array.isArray(entity.fields) ? entity.fields : [];
  const declaredFieldKeys = new Set(
    declaredFields
      .map((field) => (typeof field === 'string' ? field : field.name))
      .filter(Boolean)
  );
  const hasDeclaredFields = declaredFieldKeys.size > 0;
  const syntheticMetaKeys = new Set(['parentId', 'level', 'path']);
  const subTableKeys = new Set(subTables.map((sub) => sub.id).filter(Boolean));
  const displayEntries = Object.entries(record).filter(([key]) => {
    if (key === 'versionHistory' || key === 'attachments' || subTableKeys.has(key)) {
      return false;
    }
    if (hasDeclaredFields && syntheticMetaKeys.has(key) && !declaredFieldKeys.has(key)) {
      return false;
    }
    return true;
  });

  const detailTemplateId = resolveH5DetailTemplateId(entity, isPending || Boolean(readRecordStatus(record)));
  const detailDispatch = lookupH5TemplateDispatch(detailTemplateId);

  return (
    <div
      data-testid="blueprint-detail-screen"
      data-template-id={detailTemplateId}
      data-template-capability={detailDispatch?.capability ?? 'document-flow-detail'}
      className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
    >
      <MobileNavBar title={`${entity.label ?? entityKey}详情`} onBack={onBack} className="shrink-0" />

      <main className="scrollbar-none min-h-0 flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-3">
          <section className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">
                  {getRecordTitle(record, entity.label ?? entityKey)}
                </div>
                <div className="mt-0.5 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                  {record.id}
                </div>
              </div>
              {(() => {
                const st = readRecordStatus(record);
                const lbl = resolveStatusLabel(st, statusEnums, entityKey);
                if (!lbl) return null;
                return (
                  <span className={cn('shrink-0 rounded border px-1.5 py-0.5 text-[11px]', getStatusBadgeClass(st))}>
                    {lbl}
                  </span>
                );
              })()}
            </div>

            <div className="mt-3 divide-y divide-[var(--m-divider)] border-t border-[var(--m-divider)]">
              {displayEntries.map(([key, val]) => (
                <div key={key} className="flex items-start justify-between gap-3 py-2 text-[12px]">
                  <span className="shrink-0 text-[var(--m-text-secondary)]">{resolveFieldLabel(key, entity, entityFieldLabels)}</span>
                  <span className="min-w-0 break-all text-right text-[var(--m-text-primary)]">
                    {formatFieldValue(val, key, statusEnums, entityKey)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {subTables.map((sub) => {
            const rows = Array.isArray(record[sub.id]) ? (record[sub.id] as Record<string, unknown>[]) : [];
            return (
              <section
                key={sub.id}
                className="rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3"
              >
                <div className="mb-2 flex items-center justify-between text-[13px] font-semibold text-[var(--m-text-primary)]">
                  <span>{sub.label || sub.name || sub.id}</span>
                  <span className="text-[11px] font-normal text-[var(--m-text-secondary)]">
                    {rows.length} 条
                  </span>
                </div>
                {rows.length === 0 ? (
                  <div className="text-[12px] text-[var(--m-text-secondary)]">暂无明细行</div>
                ) : (
                  <div className="space-y-2">
                    {rows.map((row, idx) => (
                      <div
                        key={String(row.id ?? idx)}
                        className="rounded-md bg-[var(--m-surface-inset)] px-2.5 py-2 text-[12px] text-[var(--m-text-primary)]"
                      >
                        {Object.entries(row)
                          .slice(0, 4)
                          .map(([k, v]) => `${resolveFieldLabel(k, entity, entityFieldLabels, sub.fields)}: ${formatFieldValue(v, k, statusEnums, entityKey)}`)
                          .join(' / ')}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </main>

      {isPending ? (
        <footer className="safe-pb shrink-0 border-t border-[var(--m-border-subtle)] bg-[var(--m-chrome-bg)] px-3 py-2.5">
          <MobileButton
            tone="primary"
            size="large"
            block
            data-testid="detail-open-approval-btn"
            onClick={onOpenApproval}
            className="h-11 rounded-lg text-[14px] font-semibold"
          >
            前往审批签批
          </MobileButton>
        </footer>
      ) : null}
    </div>
  );
}

function toKebabSlug(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

function normalizeSlugKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

function matchEntityKeyFromSegment(
  segment: string,
  tiles: readonly NormalizedTile[],
  entities: readonly BlueprintEntitySchema[]
): string | null {
  const norm = normalizeSlugKey(segment);
  if (!norm) return null;
  for (const tile of tiles) {
    if (normalizeSlugKey(tile.entityKey) === norm || normalizeSlugKey(tile.route || '') === norm) {
      return tile.entityKey;
    }
  }
  for (const entity of entities) {
    if (entity.key && normalizeSlugKey(entity.key) === norm) {
      return entity.key;
    }
  }
  return null;
}

function parseH5Location(
  pathname: string,
  hash: string,
  tiles: readonly NormalizedTile[],
  entities: readonly BlueprintEntitySchema[]
): { tab: L1TabKey; l2View: L2ViewState } | null {
  const rawHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const rawTarget = rawHash && rawHash.startsWith('/') ? rawHash : pathname;
  const cleanPath = rawTarget.split('?')[0].replace(/^\/+|\/+$/g, '');
  if (!cleanPath) {
    return { tab: 'workspace', l2View: null };
  }
  const segments = cleanPath.split('/').filter(Boolean);
  const first = segments[0]?.toLowerCase() || '';
  if (first === 'todo' || first === 'approvals' || first === 'inbox') {
    return { tab: 'todo', l2View: null };
  }
  if (first === 'messages' || first === 'im' || first === 'im-list') {
    return { tab: 'messages', l2View: null };
  }
  if (first === 'profile' || first === 'me') {
    return { tab: 'profile', l2View: null };
  }
  if (first === 'workspace' || first === 'home') {
    return { tab: 'workspace', l2View: null };
  }
  if (first === 'audit' || first === 'menus' || first === 'roles' || first === 'org' || first === 'users') {
    return { tab: 'profile', l2View: { kind: 'admin-section', section: first } };
  }
  const matchedKey = matchEntityKeyFromSegment(segments[0], tiles, entities);
  if (!matchedKey) {
    return null;
  }
  const second = segments[1];
  if (second === 'new' || second === 'create') {
    return { tab: 'workspace', l2View: { kind: 'entity-form', entityKey: matchedKey } };
  }
  if (second) {
    return {
      tab: 'workspace',
      l2View: { kind: 'entity-detail', entityKey: matchedKey, recordId: decodeURIComponent(second) }
    };
  }
  return { tab: 'workspace', l2View: { kind: 'entity-list', entityKey: matchedKey } };
}

function buildH5Path(tab: L1TabKey, l2View: L2ViewState): string {
  if (l2View) {
    if (l2View.kind === 'admin-section') {
      return `/${l2View.section}`;
    }
    const slug = toKebabSlug(l2View.entityKey);
    if (l2View.kind === 'entity-list') return `/${slug}`;
    if (l2View.kind === 'entity-form') return `/${slug}/new`;
    return `/${slug}/${encodeURIComponent(l2View.recordId)}`;
  }
  if (tab === 'todo') return '/todo';
  if (tab === 'messages') return '/messages';
  if (tab === 'profile') return '/profile';
  return '/';
}

function BlueprintEngineShell({ bundle }: { bundle: ActiveBlueprintBundleInput }) {
  const { state, desktopMode, setBrand, setTheme, setDesktopMode, resetAllData } = useH5Store();
  const { showToast } = useMobileToast();
  const runtimeBundle = useMemo(() => buildRuntimeBundleInput(bundle), [bundle]);
  const store = useMemo(() => createBlueprintRuntimeStore(runtimeBundle), [runtimeBundle]);
  const snapshot = useBlueprintStore(store);
  const roles = useMemo(() => normalizeRoles(bundle.roles), [bundle.roles]);
  const entities = runtimeBundle.entities;
  const workspaceTitle = getWorkspaceTitle(bundle);

  const initialTiles = useMemo(
    () => resolveTiles(bundle, snapshot.activeRole, entities),
    [bundle, snapshot.activeRole, entities]
  );

  const [activeTab, setActiveTabState] = useState<L1TabKey>(() => {
    if (typeof window === 'undefined') return 'workspace';
    return parseH5Location(window.location.pathname, window.location.hash, initialTiles, entities)?.tab ?? 'workspace';
  });
  const [l2View, setL2ViewState] = useState<L2ViewState>(() => {
    if (typeof window === 'undefined') return null;
    return parseH5Location(window.location.pathname, window.location.hash, initialTiles, entities)?.l2View ?? null;
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  const syncBrowserUrl = useCallback((nextTab: L1TabKey, nextL2: L2ViewState) => {
    if (typeof window === 'undefined') return;
    const nextPath = buildH5Path(nextTab, nextL2);
    const nextSegments = nextPath.split('/').filter(Boolean);
    const useHash = nextSegments.length >= 2 || window.location.pathname.includes('/h5/') || window.location.hash.startsWith('#/');
    try {
      if (useHash) {
        const nextHash = `#${nextPath}`;
        if (window.location.hash !== nextHash) {
          window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
        }
        return;
      }
      const current = window.location.pathname.replace(/\/+$/, '') || '/';
      if (current !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
    } catch {
      return;
    }
  }, []);

  const setActiveTab = useCallback(
    (nextTab: L1TabKey) => {
      setActiveTabState(nextTab);
      setL2ViewState(null);
      syncBrowserUrl(nextTab, null);
    },
    [syncBrowserUrl]
  );

  const setL2View = useCallback(
    (nextL2: L2ViewState) => {
      setL2ViewState(nextL2);
      syncBrowserUrl(nextL2 ? 'workspace' : activeTab, nextL2);
    },
    [activeTab, syncBrowserUrl]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyFromLocation = () => {
      const parsed = parseH5Location(window.location.pathname, window.location.hash, initialTiles, entities);
      if (!parsed) return;
      setActiveTabState(parsed.tab);
      setL2ViewState(parsed.l2View);
    };
    window.addEventListener('popstate', applyFromLocation);
    window.addEventListener('hashchange', applyFromLocation);
    return () => {
      window.removeEventListener('popstate', applyFromLocation);
      window.removeEventListener('hashchange', applyFromLocation);
    };
  }, [initialTiles, entities]);

  const pendingApprovals = useMemo(() => {
    void snapshot.revision;
    void snapshot.activeRole;
    return store
      .listPendingApprovals()
      .filter((item) => store.canRoleDecideApproval(item.entityKey, item.record.id));
  }, [store, snapshot.revision, snapshot.activeRole]);

  const totalRecordCount = useMemo(() => {
    return Object.values(snapshot.records).reduce((sum, rows) => sum + (Array.isArray(rows) ? rows.length : 0), 0);
  }, [snapshot.records]);

  const visibleTiles = useMemo(
    () => resolveTiles(bundle, snapshot.activeRole, entities),
    [bundle, snapshot.activeRole, entities]
  );

  const groupedCategories = useMemo(() => {
    const map = new Map<string, NormalizedTile[]>();
    for (const tile of visibleTiles) {
      const cat =
        typeof tile.category === 'string' && tile.category.trim()
          ? tile.category.trim()
          : inferTileCategory(tile.entityKey, tile.label);
      const existing = map.get(cat);
      if (existing) {
        existing.push(tile);
      } else {
        map.set(cat, [tile]);
      }
    }
    const keys = Array.from(map.keys());
    keys.sort((a, b) => {
      const idxA = PREFERRED_CATEGORY_ORDER.indexOf(a);
      const idxB = PREFERRED_CATEGORY_ORDER.indexOf(b);
      if (idxA !== -1 && idxB !== -1) {
        return idxA - idxB;
      }
      if (idxA !== -1) {
        return -1;
      }
      if (idxB !== -1) {
        return 1;
      }
      return a.localeCompare(b, 'zh-CN');
    });
    return keys.map((key) => ({
      name: key,
      items: map.get(key) ?? []
    }));
  }, [visibleTiles]);

  const maxTiles = MAX_GRID_TILES;
  const maxChars = MAX_GRID_TILE_CHARS;
  const workbenchNavMode: 'grid-4col' | 'left-rail-category' =
    visibleTiles.length > maxTiles ||
    (groupedCategories.length > 3 &&
      visibleTiles.some((t) => (t.shortLabel || t.label).length > maxChars))
      ? 'left-rail-category'
      : 'grid-4col';

  const activeCategory = groupedCategories.some((c) => c.name === selectedCategory)
    ? selectedCategory
    : (groupedCategories[0]?.name ?? '业务流转');

  const activeCategoryTiles =
    groupedCategories.find((c) => c.name === activeCategory)?.items ?? visibleTiles;

  const activeRoleObj = roles.find((r) => r.id === snapshot.activeRole) ?? roles[0];

  const tabs: BottomTabItem[] = [
    {
      id: 'workspace',
      label: '工作台',
      icon: <LayoutGrid className="h-5 w-5" strokeWidth={1.75} />,
      activeIcon: <LayoutGrid className="h-5 w-5" strokeWidth={2.3} />
    },
    {
      id: 'messages',
      label: '消息',
      icon: <MessageSquare className="h-5 w-5" strokeWidth={1.75} />,
      activeIcon: <MessageSquare className="h-5 w-5" strokeWidth={2.3} />,
      badge: snapshot.auditLogs.length
    },
    {
      id: 'todo',
      label: '待办',
      icon: <CheckSquare className="h-5 w-5" strokeWidth={1.75} />,
      activeIcon: <CheckSquare className="h-5 w-5" strokeWidth={2.3} />,
      badge: pendingApprovals.length
    },
    {
      id: 'profile',
      label: '我的',
      icon: <UserCircle className="h-5 w-5" strokeWidth={1.75} />,
      activeIcon: <UserCircle className="h-5 w-5" strokeWidth={2.3} />
    }
  ];

  const externalControlStrip = (
    <div
      data-testid="external-blueprint-controls"
      className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3 shadow-sm"
    >
      <div className="text-[11px] font-medium text-[var(--m-text-secondary)]">角色切换</div>
      <div className="flex flex-wrap items-center gap-1.5">
        {roles.map((r) => {
          const active = r.id === snapshot.activeRole;
          return (
            <Button
              key={r.id}
              type="button"
              variant="ghost"
              size="sm"
              data-testid={`bundle-role-btn-${r.id}`}
              onClick={() => store.setActiveRole(r.id)}
              className={cn(
                'h-7 rounded-md px-2.5 text-[12px]',
                active
                  ? 'bg-[var(--brand-primary)] font-semibold text-white hover:bg-[var(--brand-primary)] hover:text-white'
                  : 'border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
              )}
            >
              {r.label}
            </Button>
          );
        })}
      </div>
    </div>
  );

  const renderL2 = () => {
    if (!l2View) {
      return null;
    }
    if (l2View.kind === 'admin-section') {
      const sectionMeta: Record<AdminSectionKey, { title: string; emptyText: string }> = {
        audit: { title: '审计日志', emptyText: '暂无审计日志记录' },
        menus: { title: '菜单导航', emptyText: '暂无可展示菜单' },
        roles: { title: '角色权限', emptyText: '暂无角色配置' },
        org: { title: '组织架构', emptyText: '暂无组织节点' },
        users: { title: '人员目录', emptyText: '暂无人员信息' }
      };
      const meta = sectionMeta[l2View.section];
      const rawBundle = bundle as Record<string, unknown>;
      const rawOrgs = Array.isArray(rawBundle.organizations) ? rawBundle.organizations : [];
      const rawUsers = Array.isArray(rawBundle.users) ? rawBundle.users : [];
      const rawMenus = Array.isArray(rawBundle.menus) ? rawBundle.menus : [];
      return (
        <div
          data-testid={`blueprint-admin-${l2View.section}`}
          data-admin-section={l2View.section}
          className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]"
        >
          <MobileNavBar
            title={meta.title}
            onBack={() => setL2View(null)}
            className="shrink-0"
          />
          <main className="scrollbar-none min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {l2View.section === 'audit' &&
              (snapshot.auditLogs.length === 0 ? (
                <MobileEmpty title={meta.emptyText} />
              ) : (
                snapshot.auditLogs.map((log, idx) => (
                  <article
                    key={log.id || `audit-${idx}`}
                    className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 text-[14px] font-semibold text-[var(--m-text-primary)]">
                        {log.action || log.summary || '状态流转'}
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                        {log.timestamp || ''}
                      </span>
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                      {[log.role, log.entityKey, log.recordId, log.note].filter(Boolean).join(' · ') || '系统操作记录'}
                    </div>
                  </article>
                ))
              ))}

            {l2View.section === 'menus' &&
              (groupedCategories.length === 0 && rawMenus.length === 0 ? (
                <MobileEmpty title={meta.emptyText} />
              ) : (
                <div className="space-y-2.5">
                  {groupedCategories.map((group) => (
                    <section
                      key={group.name}
                      className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                    >
                      <div className="mb-2 text-[12px] font-semibold text-[var(--m-text-secondary)]">
                        {group.name}
                      </div>
                      <div className="divide-y divide-[var(--m-divider)]">
                        {group.items.map((tile) => (
                          <MobileButton
                            key={tile.id}
                            tone="ghost"
                            size="small"
                            block
                            onClick={() => setL2View({ kind: 'entity-list', entityKey: tile.entityKey })}
                            className="flex h-auto min-h-[40px] w-full items-center justify-between rounded-none px-0 py-2 text-left text-[13px] font-normal text-[var(--m-text-primary)]"
                          >
                            <span>{tile.label}</span>
                            <ChevronRight className="h-3.5 w-3.5 text-[var(--m-text-secondary)]" />
                          </MobileButton>
                        ))}
                      </div>
                    </section>
                  ))}
                  {rawMenus.length > 0 && groupedCategories.length === 0 &&
                    rawMenus.map((m, idx) => {
                      const obj = isRecord(m) ? m : {};
                      return (
                        <article
                          key={String(obj.id ?? idx)}
                          className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                        >
                          <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">
                            {String(obj.title ?? obj.label ?? obj.name ?? `菜单 ${idx + 1}`)}
                          </div>
                          <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                            {String(obj.route ?? obj.path ?? '')}
                          </div>
                        </article>
                      );
                    })}
                </div>
              ))}

            {l2View.section === 'roles' &&
              (roles.length === 0 ? (
                <MobileEmpty title={meta.emptyText} />
              ) : (
                roles.map((r) => {
                  const isActive = r.id === snapshot.activeRole;
                  return (
                    <MobileButton
                      key={r.id}
                      tone="ghost"
                      size="medium"
                      block
                      onClick={() => {
                        store.setActiveRole(r.id);
                        showToast(`已切换至角色：${r.label}`, 'info');
                      }}
                      className={cn(
                        'flex h-auto w-full items-center justify-between rounded-lg border p-3 text-left font-normal transition-colors',
                        isActive
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-soft)]'
                          : 'border-[var(--m-border)] bg-[var(--m-surface)]'
                      )}
                    >
                      <div>
                        <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">{r.label}</div>
                        <div className="mt-0.5 text-[11px] font-mono text-[var(--m-text-secondary)]">{r.id}</div>
                      </div>
                      <span
                        className={cn(
                          'rounded px-2 py-0.5 text-[11px]',
                          isActive
                            ? 'bg-[var(--brand-primary)] text-white'
                            : 'bg-[var(--m-surface-inset)] text-[var(--m-text-secondary)]'
                        )}
                      >
                        {isActive ? '当前角色' : '切换'}
                      </span>
                    </MobileButton>
                  );
                })
              ))}

            {l2View.section === 'org' &&
              (rawOrgs.length === 0 ? (
                <div className="space-y-2.5">
                  <article className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
                    <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">
                      {workspaceTitle}
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                      总部根节点，{roles.length} 个业务角色，{visibleTiles.length} 个模块入口
                    </div>
                  </article>
                  {groupedCategories.map((group) => (
                    <article
                      key={group.name}
                      className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                    >
                      <div className="text-[13px] font-semibold text-[var(--m-text-primary)]">{group.name}</div>
                      <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                        关联模块：{group.items.map((t) => t.label).join('、')}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                rawOrgs.map((org, idx) => {
                  const obj = isRecord(org) ? org : {};
                  return (
                    <article
                      key={String(obj.id ?? idx)}
                      className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                    >
                      <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">
                        {String(obj.name ?? obj.label ?? `组织节点 ${idx + 1}`)}
                      </div>
                      <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                        {String(obj.type ?? obj.level ?? obj.parentId ?? '业务单元')}
                      </div>
                    </article>
                  );
                })
              ))}

            {l2View.section === 'users' &&
              (rawUsers.length === 0 ? (
                roles.map((r, idx) => (
                  <article
                    key={r.id || `user-${idx}`}
                    className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">
                        {r.label}
                      </div>
                      <span className="rounded bg-[var(--m-surface-inset)] px-2 py-0.5 text-[11px] text-[var(--m-text-secondary)]">
                        {r.id === snapshot.activeRole ? '当前会话' : '可切换'}
                      </span>
                    </div>
                    <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                      角色标识：{r.id}
                    </div>
                  </article>
                ))
              ) : (
                rawUsers.map((user, idx) => {
                  const obj = isRecord(user) ? user : {};
                  const roleLabel =
                    roles.find((r) => r.id === String(obj.roleId ?? obj.role ?? ''))?.label ||
                    String(obj.roleName ?? obj.roleId ?? '业务成员');
                  return (
                    <article
                      key={String(obj.id ?? idx)}
                      className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[14px] font-semibold text-[var(--m-text-primary)]">
                          {String(obj.name ?? obj.username ?? `成员 ${idx + 1}`)}
                        </div>
                        <span className="rounded bg-[var(--m-surface-inset)] px-2 py-0.5 text-[11px] text-[var(--m-text-secondary)]">
                          {roleLabel}
                        </span>
                      </div>
                      <div className="mt-1 text-[12px] text-[var(--m-text-secondary)]">
                        {[obj.orgName, obj.department, obj.phone, obj.email].filter(Boolean).join(' · ') || '正常在岗'}
                      </div>
                    </article>
                  );
                })
              ))}
          </main>
        </div>
      );
    }
    const entity = resolveEntity(entities, l2View.entityKey);
    const l2TemplateId =
      l2View.kind === 'entity-list'
        ? 'TPL-27'
        : l2View.kind === 'entity-form'
          ? 'TPL-17'
          : l2View.kind === 'approval'
            ? 'TPL-14'
            : 'TPL-13';
    const l2Dispatch = lookupH5TemplateDispatch(l2TemplateId);
    const l2Mode = l2Dispatch?.mode ?? resolveH5ModeByCapability(entity.key) ?? 'detail';

    if (l2View.kind === 'entity-list' || l2View.kind === 'entity-form') {
      const initialSubTab: L2DualTabKey =
        l2View.kind === 'entity-form' ? 'create' : (l2View.initialTab ?? getDefaultL2Tab(entity));
      return (
        <BlueprintEntityDualTabScreen
          store={store}
          entity={entity}
          allEntities={entities}
          statusEnums={bundle.statusEnums}
          entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}
          initialTab={initialSubTab}
          onBack={() => setL2View(null)}
          onOpenDetail={(recordId) =>
            setL2View({
              kind: 'entity-detail',
              entityKey: l2View.entityKey,
              recordId
            })
          }
        />
      );
    }

    const recordId = 'recordId' in l2View ? l2View.recordId : '';
    const record = recordId ? store.getRecord(l2View.entityKey, recordId) : undefined;
    if (!record) {
      return (
        <div className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
          <MobileNavBar title="记录不存在" onBack={() => setL2View(null)} className="shrink-0" />
          <div className="flex flex-1 items-center justify-center p-4">
            <MobileEmpty status="default" title="未找到该记录" description="请返回列表重新选择" />
          </div>
        </div>
      );
    }

    if (l2Mode === 'approval' && l2View.kind === 'approval') {
      return (
        <BlueprintApprovalScreen
          store={store}
          entity={entity}
          record={record}
          statusEnums={bundle.statusEnums}
          entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}
          onBack={() => setL2View(null)}
          onOpenDetail={() =>
            setL2View({
              kind: 'entity-detail',
              entityKey: l2View.entityKey,
              recordId: record.id
            })
          }
          onDone={() => {
            setL2View(null);
            setActiveTab('todo');
          }}
        />
      );
    }

    return (
      <BlueprintDetailScreen
        store={store}
        entity={entity}
        record={record}
        statusEnums={bundle.statusEnums}
        entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}
        onBack={() => setL2View({ kind: 'entity-list', entityKey: l2View.entityKey, initialTab: 'history' })}
        onOpenApproval={() =>
          setL2View({
            kind: 'approval',
            entityKey: l2View.entityKey,
            recordId: record.id
          })
        }
      />
    );
  };

  const renderL1 = () => {
    const l1TemplateId =
      activeTab === 'messages'
        ? 'TPL-09'
        : activeTab === 'todo'
          ? 'TPL-10'
          : activeTab === 'profile'
            ? 'TPL-06'
            : 'TPL-04';
    const l1Mode = lookupH5TemplateDispatch(l1TemplateId)?.mode ?? resolveH5ModeByCapability('app-launcher') ?? 'workspace';
    if (l1Mode === 'messages') {
      const logs = snapshot.auditLogs;
      return (
        <div data-testid="blueprint-messages-tab" data-template-id={l1TemplateId} data-template-mode={l1Mode} className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
          <MobileNavBar title="消息" className="shrink-0" />
          <main className="scrollbar-none min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {logs.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center pb-14">
                <MobileEmpty
                  fullPage={true}
                  status="empty"
                  className="bg-transparent"
                  icon={
                    <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
                      <rect x="8" y="14" width="36" height="26" rx="6" fill="#EFF6FF" stroke="#94A3B8" strokeWidth="2" />
                      <path d="M16 40v8l9-8" fill="#EFF6FF" stroke="#94A3B8" strokeWidth="2" strokeLinejoin="round" />
                      <line x1="16" y1="24" x2="34" y2="24" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                      <line x1="16" y1="31" x2="28" y2="31" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="46" cy="20" r="10" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
                      <path d="M46 15.5a3.5 3.5 0 0 0-3.5 3.5v2.2l-1 1.3h9l-1-1.3V19a3.5 3.5 0 0 0-3.5-3.5Z" stroke="#2563EB" strokeWidth="1.6" strokeLinejoin="round" />
                    </svg>
                  }
                  title="暂无新消息"
                  description="业务流转与签批动态会实时展示在此"
                />
              </div>
            ) : (
              logs.map((log) => {
                const entityName = bundle.entityLabels?.[log.entityKey] || log.entityKey || '业务单据';
                const statusTag = /驳回|reject/i.test(log.action) ? '已驳回' : /同意|approve/i.test(log.action) ? '已通过' : '流转通知';
                return (
                  <div
                    key={log.id}
                    data-testid="notification-item-structured"
                    className="flex items-start gap-2.5 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-primary-soft)] text-[var(--brand-primary)]">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-[13px] font-medium leading-snug text-[var(--m-text-primary)]">
                          {log.action || log.summary}
                        </div>
                        <span className="shrink-0 rounded bg-[var(--m-surface-inset)] px-1.5 py-0.5 text-[10px] text-[var(--m-text-secondary)]">
                          {statusTag}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--m-text-secondary)]">
                        <span className="truncate font-mono">{entityName} {log.recordId || ''}</span>
                        <span className="shrink-0 tabular-nums text-[var(--m-text-tertiary)]">{log.timestamp}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </main>
        </div>
      );
    }

    if (l1Mode === 'todo') {
      return (
        <div data-testid="blueprint-todo-tab" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
          <MobileNavBar title="待办" className="shrink-0" />
          <main className="scrollbar-none min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {pendingApprovals.length === 0 ? (
              <div className="flex min-h-full flex-col items-center justify-center pb-14">
                <MobileEmpty
                  fullPage={true}
                  status="empty"
                  className="bg-transparent"
                  icon={
                    <svg viewBox="0 0 64 64" className="h-14 w-14" fill="none" aria-hidden="true">
                      <rect x="12" y="10" width="32" height="40" rx="5" fill="#F0FDF4" stroke="#94A3B8" strokeWidth="2" />
                      <rect x="21" y="7" width="14" height="6" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
                      <line x1="20" y1="22" x2="36" y2="22" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                      <line x1="20" y1="30" x2="32" y2="30" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                      <line x1="20" y1="38" x2="28" y2="38" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
                      <circle cx="44" cy="40" r="11" fill="#DCFCE7" stroke="var(--h5-success)" strokeWidth="2" />
                      <path d="M39.5 40.5l3 3 6-6.5" stroke="var(--h5-success)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  }
                  title="暂无待办审批"
                  description="所有待审批单据已处理完成"
                />
              </div>
            ) : (
              pendingApprovals.map((item: PendingApprovalItem) => {
                const resolvedEntityLabel =
                  bundle.entityLabels?.[item.entityKey] || item.entityLabel || item.entityKey;
                return (
                <article
                  key={`${item.entityKey}-${item.record.id}`}
                  role="button"
                  tabIndex={0}
                  data-testid={`blueprint-approval-${item.entityKey}-${item.record.id}`}
                  onClick={() =>
                    setL2View({
                      kind: 'approval',
                      entityKey: item.entityKey,
                      recordId: item.record.id
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setL2View({
                        kind: 'approval',
                        entityKey: item.entityKey,
                        recordId: item.record.id
                      });
                    }
                  }}
                  className="flex cursor-pointer flex-col gap-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3 transition-colors active:bg-[var(--m-surface-inset)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 truncate text-[14px] font-semibold text-[var(--m-text-primary)]">
                      {getRecordTitle(item.record, resolvedEntityLabel)}
                    </div>
                    {(() => {
                      const st = readRecordStatus(item.record);
                      const lbl = resolveStatusLabel(st, bundle.statusEnums, item.entityKey);
                      if (!lbl) return null;
                      return (
                        <span className={cn('shrink-0 rounded border px-1.5 py-0.5 text-[11px]', getStatusBadgeClass(st))}>
                          {lbl}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="truncate text-[12px] text-[var(--m-text-secondary)]">
                    {(() => {
                      const cardTitle = getRecordTitle(item.record, resolvedEntityLabel);
                      return cardTitle !== resolvedEntityLabel && cardTitle !== item.record.id
                        ? `${resolvedEntityLabel} ${item.record.id}`
                        : resolvedEntityLabel;
                    })()}
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--m-divider)] pt-2">
                    <span className="text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
                      {item.record.updatedAt ?? item.record.createdAt ?? '-'}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[var(--brand-primary)]">
                      <span>审批</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
                );
              })
            )}
          </main>
        </div>
      );
    }

    if (l1Mode === 'profile') {
      return (
        <div data-testid="blueprint-profile-tab" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
          <MobileNavBar title="我的" className="shrink-0" />
          <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
            <section className="flex items-center gap-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary-soft)] text-[16px] font-semibold text-[var(--brand-primary)]">
                {activeRoleObj.label.slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-semibold leading-snug text-[var(--m-text-primary)]">
                  {activeRoleObj.label}
                </div>
                <div className="mt-0.5 break-words text-[12px] leading-snug text-[var(--m-text-secondary)]">
                  {workspaceTitle}
                </div>
              </div>
            </section>

            <section className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
              <div className="flex items-start justify-between gap-3 px-3 py-3 text-[13px]">
                <span className="shrink-0 text-[var(--m-text-secondary)]">当前空间</span>
                <span className="max-w-[65%] break-words text-right font-medium leading-snug text-[var(--m-text-primary)]">
                  {workspaceTitle}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3 py-3 text-[13px]">
                <span className="shrink-0 text-[var(--m-text-secondary)]">业务角色</span>
                <span className="text-right font-medium text-[var(--m-text-primary)]">{activeRoleObj.label}</span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3 py-3 text-[13px]">
                <span className="shrink-0 text-[var(--m-text-secondary)]">待办数量</span>
                <span className="font-medium tabular-nums text-[var(--m-text-primary)]">
                  {pendingApprovals.length} 项
                </span>
              </div>
            </section>

            <section className="divide-y divide-[var(--m-divider)] rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)]">
              <div className="flex items-center justify-between px-3 py-3 text-[13px]">
                <span className="text-[var(--m-text-secondary)]">应用入口</span>
                <span className="font-medium tabular-nums text-[var(--m-text-primary)]">{visibleTiles.length} 项</span>
              </div>
              <div className="flex items-center justify-between px-3 py-3 text-[13px]">
                <span className="text-[var(--m-text-secondary)]">业务记录</span>
                <span className="font-medium tabular-nums text-[var(--m-text-primary)]">{totalRecordCount} 条</span>
              </div>
            </section>
          </main>
        </div>
      );
    }

    return (
      <div data-testid="blueprint-workspace-tab" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
        <MobileNavBar title={workspaceTitle} subtitle={activeRoleObj.label} className="shrink-0" />
        <main className="scrollbar-none min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3">
          <section
            className={cn(
              'grid gap-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3',
              snapshot.auditLogs.length > 0 ? 'grid-cols-3' : 'grid-cols-2'
            )}
          >
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                {pendingApprovals.length}
              </span>
              <span className="text-[11px] text-[var(--m-text-secondary)]">待审批</span>
            </div>
            <div
              className={cn(
                'flex flex-col items-center gap-0.5 border-l border-[var(--m-divider)]',
                snapshot.auditLogs.length > 0 ? 'border-r' : ''
              )}
            >
              <span className="text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                {totalRecordCount}
              </span>
              <span className="text-[11px] text-[var(--m-text-secondary)]">总记录</span>
            </div>
            {snapshot.auditLogs.length > 0 ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-[18px] font-semibold tabular-nums text-[var(--m-text-primary)]">
                  {snapshot.auditLogs.length}
                </span>
                <span className="text-[11px] text-[var(--m-text-secondary)]">动态数</span>
              </div>
            ) : null}
          </section>

          <div
            data-testid="workbench-tile-group"
            data-workbench-nav-mode={workbenchNavMode}
            className="space-y-3"
          >
            {workbenchNavMode === 'grid-4col' ? (
              groupedCategories.map((group) => (
                <section
                  key={group.name}
                  data-testid="workbench-category-group"
                  data-category-name={group.name}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)] p-3"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-[13px] font-semibold text-[var(--m-text-primary)]">{group.name}</h2>
                    <span className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                      {group.items.length} 项
                    </span>
                  </div>
                  <div
                    data-testid="workbench-tile-grid"
                    className={cn(
                      'grid gap-x-2 gap-y-3',
                      desktopMode === 'device-fold' ? 'grid-cols-6' : 'grid-cols-4'
                    )}
                  >
                    {group.items.map((tile, idx) => {
                      const Icon =
                        idx % 4 === 0
                          ? FilePlus2
                          : idx % 4 === 1
                            ? FileText
                            : idx % 4 === 2
                              ? Layers
                              : ShieldCheck;
                      return (
                        <Button
                          key={tile.id}
                          type="button"
                          variant="ghost"
                          data-testid={`blueprint-tile-${tile.entityKey}`}
                          onClick={() => setL2View({ kind: 'entity-list', entityKey: tile.entityKey })}
                          className="flex h-auto min-h-[56px] w-full flex-col items-center justify-start gap-1.5 rounded-lg px-0.5 py-1 hover:bg-[var(--m-surface-inset)] active:opacity-75"
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[var(--brand-primary)]">
                            <Icon className="h-5 w-5" />
                          </div>
                          <span className="w-full whitespace-nowrap truncate text-center text-[11px] font-medium leading-[15px] text-[var(--m-text-primary)]">
                            {tile.shortLabel || tile.label}
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                </section>
              ))
            ) : (
              <section className="overflow-hidden rounded-xl border border-[var(--m-border)] bg-[var(--m-surface)]">
                <div className="flex items-center justify-between border-b border-[var(--m-divider)] px-3 py-2.5">
                  <h2 className="text-sm font-semibold text-[var(--m-text-primary)]">工作台应用</h2>
                  <span className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                    {visibleTiles.length} 项
                  </span>
                </div>
                <div className="flex min-h-[220px]">
                  <nav
                    aria-label="应用分类"
                    className="w-[88px] shrink-0 border-r border-[var(--m-divider)] bg-[var(--m-surface-inset)]"
                  >
                    {groupedCategories.map((cat) => {
                      const isActive = cat.name === activeCategory;
                      return (
                        <Button
                          key={cat.name}
                          type="button"
                          variant="ghost"
                          data-testid={`workbench-category-${cat.name}`}
                          aria-current={isActive ? 'true' : undefined}
                          onClick={() => setSelectedCategory(cat.name)}
                          className={cn(
                            'flex h-auto min-h-[44px] w-full items-center justify-start whitespace-normal rounded-none border-l-2 px-2 py-2.5 text-left text-[12px] leading-4 transition-colors',
                            isActive
                              ? 'border-[var(--brand-primary)] bg-[var(--m-surface)] font-semibold text-[var(--brand-primary)] hover:bg-[var(--m-surface)] hover:text-[var(--brand-primary)]'
                              : 'border-transparent font-normal text-[var(--m-text-secondary)] hover:bg-[var(--m-surface)] hover:text-[var(--m-text-primary)]'
                          )}
                        >
                          <span className="break-words">{cat.name}</span>
                        </Button>
                      );
                    })}
                  </nav>
                  <div className="min-w-0 flex-1 divide-y divide-[var(--m-divider)] bg-[var(--m-surface)]">
                    {activeCategoryTiles.map((tile, idx) => {
                      const Icon =
                        idx % 4 === 0
                          ? FilePlus2
                          : idx % 4 === 1
                            ? FileText
                            : idx % 4 === 2
                              ? Layers
                              : ShieldCheck;
                      const count = store.listRecords(tile.entityKey).length;
                      return (
                        <Button
                          key={tile.id}
                          type="button"
                          variant="ghost"
                          data-testid={`blueprint-tile-${tile.entityKey}`}
                          onClick={() => setL2View({ kind: 'entity-list', entityKey: tile.entityKey })}
                          className="flex h-auto min-h-[52px] w-full items-center justify-start gap-2.5 rounded-none px-3 py-2.5 text-left transition-colors hover:bg-[var(--m-surface-inset)] active:bg-[var(--m-surface-inset)]"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[var(--brand-primary)]">
                            <Icon className="h-4 w-4" />
                          </div>
                          <span className="min-w-0 flex-1 whitespace-nowrap truncate text-[14px] font-medium leading-5 text-[var(--m-text-primary)]">
                            {tile.shortLabel || tile.label}
                          </span>
                          <span className="shrink-0 rounded-full bg-[var(--m-surface-inset)] px-2 py-0.5 text-[11px] font-normal tabular-nums text-[var(--m-text-secondary)]">
                            {count} 条
                          </span>
                          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--m-text-tertiary)]" />
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </section>
            )}
          </div>

          {snapshot.auditLogs.length > 0 ? (
            <section className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--m-text-primary)]">近期动态</h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveTab('messages')}
                  className="h-auto p-0 text-[12px] text-[var(--brand-primary)] hover:bg-transparent"
                >
                  全部
                </Button>
              </div>
              <div className="space-y-2">
                {snapshot.auditLogs.slice(0, 3).map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between gap-2 text-[12px]"
                  >
                    <span className="min-w-0 flex-1 truncate text-[var(--m-text-primary)]">{log.summary}</span>
                    <span className="shrink-0 text-[11px] tabular-nums text-[var(--m-text-tertiary)]">
                      {log.timestamp.slice(5, 10)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </main>
      </div>
    );
  };

  return (
    <DevicePreview
      theme={state.theme}
      brand={state.brand}
      desktopMode={desktopMode}
      onChangeDesktopMode={setDesktopMode}
      onChangeBrand={setBrand}
      onChangeTheme={setTheme}
      onResetDemoData={() => {
        store.resetAll();
        resetAllData();
        setL2View(null);
        setActiveTab('workspace');
      }}
      activePageId={activeTab === 'messages' ? 'im-list' : activeTab === 'todo' ? 'inbox' : activeTab === 'profile' ? 'profile' : 'workspace'}
      onSelectPage={(pageId) => {
        setL2View(null);
        if (pageId === 'im-list') {
          setActiveTab('messages');
        } else if (pageId === 'inbox') {
          setActiveTab('todo');
        } else if (pageId === 'profile') {
          setActiveTab('profile');
        } else {
          setActiveTab('workspace');
        }
      }}
      hideGalleryChrome={true}
      rightPanel={externalControlStrip}
    >
      <MobileToastProvider>
        <AppShell
          orgName={workspaceTitle}
          roleName={activeRoleObj.label}
          worldClass="world-internal"
          isSecondary={l2View !== null}
          fullBleed={true}
          hideNavBar={true}
          showTabs={l2View === null}
          tabs={tabs}
          activeTab={activeTab}
          onTabChange={(id) => {
            setL2View(null);
            setActiveTab(id as L1TabKey);
          }}
        >
          {l2View !== null ? renderL2() : renderL1()}
        </AppShell>
      </MobileToastProvider>
    </DevicePreview>
  );
}

export function UniversalMobileEngine(props: UniversalMobileEngineProps) {
  if (props.bundle) {
    return <BlueprintEngineShell bundle={props.bundle} />;
  }
  return (
    <SchemaModeContent
      schema={props.schema}
      initialValues={props.initialValues}
      onBack={props.onBack}
      onSubmit={props.onSubmit}
    />
  );
}

export { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability };
