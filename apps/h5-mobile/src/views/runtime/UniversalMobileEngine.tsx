import { H5_TEMPLATE_DISPATCH, lookupH5TemplateDispatch, resolveH5ModeByCapability } from './templateDispatch';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Clock,
  FilePlus2,
  FileText,
  Layers,
  LayoutGrid,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  ShieldCheck,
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
import { DevicePreview } from '../../device';
import { useH5Store, type ApprovalItem } from '../../store/h5Store';
import type { ConditionExpr } from './evaluateCondition';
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
  | { kind: 'entity-list'; entityKey: string }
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

const COMMON_FIELD_LABEL_MAP: Record<string, string> = {
  id: '单据编号',
  code: '编码',
  title: '标题',
  name: '名称',
  subject: '主题',
  status: '状态',
  applicant: '申请人',
  owner: '负责人',
  manager: '经理',
  department: '部门',
  createdBy: '创建人',
  updatedBy: '更新人',
  createdAt: '创建时间',
  updatedAt: '更新时间',
  effectiveDate: '生效日期',
  effectiveFrom: '生效时间',
  effectiveTo: '失效时间',
  expiryDate: '到期日期',
  startDate: '开始日期',
  endDate: '结束日期',
  dueDate: '截止日期',
  submitDate: '提交日期',
  approvalDate: '审批日期',
  paymentDate: '付款日期',
  version: '版本',
  versionNo: '版本号',
  remark: '备注',
  remarks: '备注',
  note: '说明',
  notes: '说明',
  description: '描述',
  opinion: '审批意见',
  reason: '原因',
  amount: '金额',
  totalAmount: '总金额',
  appliedAmount: '申报金额',
  approvedAmount: '核定金额',
  paidAmount: '已付金额',
  contractAmount: '合同金额',
  contractNo: '合同编号',
  contractName: '合同名称',
  projectId: '项目编号',
  projectCode: '项目编码',
  projectName: '项目名称',
  paymentDocNo: '请款单编号',
  billingPeriod: '结算周期',
  siteProgressPhotos: '现场进度影像',
  orderNo: '单号',
  changeOrderNo: '变更单编号',
  claimNo: '索赔单编号',
  settlementNo: '结算单编号',
  invoiceNo: '发票编号',
  subcontractor: '分包商',
  subcontractorName: '分包商名称',
  supplier: '供应商',
  supplierName: '供应商名称',
  customerName: '客户名称',
  currency: '币种',
  taxRate: '税率',
  priority: '优先级',
  category: '分类',
  type: '类型',
  location: '地点',
  progress: '进度'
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

function normalizeFieldList(rawFields: unknown): BlueprintFieldSchema[] {
  if (!Array.isArray(rawFields)) {
    return [];
  }
  const fields: BlueprintFieldSchema[] = [];
  for (const item of rawFields) {
    if (typeof item === 'string' && item.trim()) {
      const name = item.trim();
      fields.push({ name, label: name, type: 'text' });
    } else if (isRecord(item)) {
      const name = String(item.name ?? item.key ?? '').trim();
      if (!name) {
        continue;
      }
      fields.push({
        name,
        label: String(item.label ?? name).trim(),
        type: typeof item.type === 'string' ? item.type : 'text',
        required: Boolean(item.required),
        defaultValue: item.defaultValue,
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
    const subTables = Array.isArray(raw.subTables)
      ? (raw.subTables as BlueprintEntitySchema['subTables'])
      : undefined;
    entityMap.set(key, {
      key,
      id: key,
      label,
      codePrefix: typeof raw.codePrefix === 'string' ? raw.codePrefix : key.toUpperCase().slice(0, 4),
      topology: typeof raw.topology === 'string' ? raw.topology : undefined,
      temporalMode: typeof raw.temporalMode === 'string' ? raw.temporalMode : undefined,
      initialStatus: typeof raw.initialStatus === 'string' ? raw.initialStatus : undefined,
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
  const explicit = typeof explicitShortLabel === 'string' ? explicitShortLabel.trim() : '';
  if (explicit) {
    return explicit;
  }
  const base = label.trim();
  if (!base || !/[\u4e00-\u9fff]/.test(base)) {
    return base;
  }
  const stripped = base
    .replace(/(?:名录|申请单|签证单|排课表|管理|台账|列表|记录|明细|清单|信息|报表|汇总|中心|申请|单据|方案|审批|流程|配置|设置|档案)$/, '')
    .trim();
  if (stripped.length >= 2 && stripped.length <= 6) {
    return stripped;
  }
  return base;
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
    const id = String(raw.id ?? raw.key ?? raw.entityKey ?? '').trim();
    const entityKey = String(raw.entityKey ?? raw.entity ?? raw.targetEntity ?? id).trim();
    const rawLabel = String(raw.label ?? raw.title ?? raw.name ?? '').trim();
    const label = rawLabel && rawLabel !== entityKey ? rawLabel : entityLabels[entityKey] || rawLabel || entityKey;
    if (!id || !entityKey) {
      continue;
    }
    const resolvedLabel = label || entityKey;
    const category =
      typeof raw.category === 'string' && raw.category.trim()
        ? raw.category.trim()
        : inferTileCategory(entityKey, resolvedLabel);
    tiles.push({
      id,
      label: resolvedLabel,
      shortLabel: deriveShortTileLabel(resolvedLabel, raw.shortLabel),
      entityKey,
      category,
      route: typeof raw.route === 'string' ? raw.route : undefined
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
  entityFieldLabels?: Readonly<Record<string, string>>
): string {
  const mapped = entityFieldLabels?.[key];
  if (typeof mapped === 'string' && mapped.trim() && /[\u4e00-\u9fff]/.test(mapped)) {
    return mapped.trim();
  }
  const fields = Array.isArray(entity.fields) ? entity.fields : [];
  for (const field of fields) {
    if (typeof field !== 'string' && field.name === key && field.label && field.label.trim()) {
      return field.label.trim();
    }
  }
  if (COMMON_FIELD_LABEL_MAP[key]) {
    return COMMON_FIELD_LABEL_MAP[key];
  }
  return key;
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

function formatFieldValue(value: unknown): string {
  if (value === undefined || value === null || value === '') {
    return '-';
  }
  if (typeof value === 'boolean') {
    return value ? '是' : '否';
  }
  if (Array.isArray(value)) {
    return `${value.length} 项`;
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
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
            options: f.options
          })),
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
  const fields = useMemo<BlueprintFieldSchema[]>(() => {
    const raw = Array.isArray(entity.fields) ? entity.fields : [];
    const normalized = raw.map((f) =>
      typeof f === 'string' ? { name: f, label: f, type: 'text' } : f
    );
    return normalized.length > 0
      ? normalized
      : [{ name: 'title', label: '标题', type: 'text', required: true }];
  }, [entity.fields]);
  const attachments = useMemo(() => (Array.isArray(entity.attachments) ? entity.attachments : []), [entity.attachments]);

  const [values, setValues] = useState<Record<string, unknown>>(() => {
    const base: Record<string, unknown> = { ...(initialDraft ?? {}) };
    for (const f of fields) {
      if (base[f.name] === undefined && f.defaultValue !== undefined) {
        base[f.name] = f.defaultValue;
      }
    }
    return base;
  });
  const [uploadedMap, setUploadedMap] = useState<Record<string, UniversalMobileAttachmentRecord[]>>({});
  const [errorMsg, setErrorMsg] = useState<string>('');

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

  const handleSubmit = () => {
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
    showToast(result.message, 'success');
    onSuccess(result.data);
  };

  return (
    <div data-testid="blueprint-entity-form" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
      <MobileNavBar
        title={`新增${entity.label ?? entityKey}`}
        onBack={onBack}
        className="shrink-0"
      />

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

          <section className="space-y-3 rounded-lg border border-[var(--m-border-subtle)] bg-[var(--m-surface)] p-3">
            {fields.map((field) => {
              const label = resolveFieldLabel(field.name, entity, entityFieldLabels);
              const rawVal = values[field.name];
              const strVal = rawVal === undefined || rawVal === null ? '' : String(rawVal);

              return (
                <div key={field.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[var(--m-text-primary)]">
                      {label}
                      {field.required ? (
                        <span className="ml-1 text-[var(--h5-danger)]">*</span>
                      ) : null}
                    </span>
                  </div>
                  {field.type === 'textarea' ? (
                    <Textarea
                      data-testid={`field-${field.name}`}
                      value={strVal}
                      onChange={(e) => {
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
                            onClick={() => setValues((prev) => ({ ...prev, [field.name]: opt.val }))}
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
                      onChange={(e) => {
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
            })}
          </section>

          {attachments.length > 0 ? (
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
      </footer>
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
      value: String(v)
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
  const displayEntries = Object.entries(record).filter(([key]) => {
    if (key === 'versionHistory' || key === 'attachments') {
      return false;
    }
    if (hasDeclaredFields && syntheticMetaKeys.has(key) && !declaredFieldKeys.has(key)) {
      return false;
    }
    return true;
  });

  return (
    <div data-testid="blueprint-detail-screen" className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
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
                    {key === 'status' && typeof val === 'string'
                      ? resolveStatusLabel(val, statusEnums, entityKey)
                      : formatFieldValue(val)}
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
                          .map(([k, v]) => `${resolveFieldLabel(k, entity, entityFieldLabels)}: ${formatFieldValue(v)}`)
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
  const { state, desktopMode, setBrand, setTheme, setDesktopMode } = useH5Store();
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
    const current = window.location.pathname.replace(/\/+$/, '') || '/';
    if (current !== nextPath) {
      try {
        window.history.pushState(null, '', nextPath);
      } catch {
        return;
      }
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

  const cycleClock = () => {
    const idx = CLOCK_PRESETS.indexOf(snapshot.simulatedClock);
    const next = CLOCK_PRESETS[(idx + 1) % CLOCK_PRESETS.length];
    store.setSimulatedClock(next);
  };

  const externalControlStrip = (
    <div
      data-testid="external-blueprint-controls"
      className="pointer-events-auto flex flex-col gap-1.5 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-2.5 shadow-sm"
    >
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
                'h-7 rounded-md px-2 text-[11px]',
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
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="bundle-clock-btn"
          onClick={cycleClock}
          className="h-7 flex-1 gap-1 rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2 text-[11px] tabular-nums text-[var(--m-text-secondary)]"
        >
          <Clock className="h-3 w-3" />
          <span>{snapshot.simulatedClock.slice(0, 10)}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid="bundle-reset-btn"
          onClick={() => {
            store.resetAll();
            setL2View(null);
            setActiveTab('workspace');
          }}
          className="h-7 gap-1 rounded-md border border-[var(--m-border-subtle)] bg-[var(--m-surface-inset)] px-2 text-[11px] text-[var(--m-text-secondary)]"
        >
          <RotateCcw className="h-3 w-3" />
          <span>重置数据</span>
        </Button>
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

    if (l2Mode === 'list' && l2View.kind === 'entity-list') {
      const rows = store.listRecords(l2View.entityKey);
      return (
        <div data-testid="blueprint-entity-list" data-template-id={l2TemplateId} data-template-mode={l2Mode} className="flex h-full min-h-0 flex-col bg-[var(--m-canvas)]">
          <MobileNavBar
            title={entity.label ?? l2View.entityKey}
            onBack={() => setL2View(null)}
            right={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-testid="entity-list-add-btn"
                onClick={() => setL2View({ kind: 'entity-form', entityKey: l2View.entityKey })}
                className="h-7 gap-1 rounded-md bg-[var(--brand-primary)] px-2.5 text-[12px] font-medium text-white hover:bg-[var(--brand-primary-hover)] hover:text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>新增</span>
              </Button>
            }
            className="shrink-0"
          />
          <main className="scrollbar-none min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {rows.length === 0 ? (
              <div className="rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] py-8">
                <MobileEmpty
                  status="default"
                  title="暂无业务记录"
                  description="点击右上角新增创建第一条单据"
                />
              </div>
            ) : (
              rows.map((row) => (
                <article
                  key={row.id}
                  role="button"
                  tabIndex={0}
                  data-testid={`entity-card-${row.id}`}
                  onClick={() =>
                    setL2View({
                      kind: 'entity-detail',
                      entityKey: l2View.entityKey,
                      recordId: row.id
                    })
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setL2View({
                        kind: 'entity-detail',
                        entityKey: l2View.entityKey,
                        recordId: row.id
                      });
                    }
                  }}
                  className="flex cursor-pointer flex-col gap-2 rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)] p-3 transition-colors active:bg-[var(--m-surface-inset)]"
                >
                  {(() => {
                    const cardTitle = getRecordTitle(row, entity.label ?? l2View.entityKey);
                    const cardMeta = getRecordMeta(row, cardTitle);
                    const rowStatus = readRecordStatus(row);
                    const statusLabel = resolveStatusLabel(rowStatus, bundle.statusEnums, l2View.entityKey);
                    return (
                      <>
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
                          <span>{cardMeta}</span>
                          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                        </div>
                      </>
                    );
                  })()}
                </article>
              ))
            )}
          </main>
        </div>
      );
    }

    if (l2Mode === 'form' && l2View.kind === 'entity-form') {
      return (
        <BlueprintEntityFormScreen
          store={store}
          entity={entity}
          entityFieldLabels={bundle.entityFieldLabels?.[l2View.entityKey]}
          onBack={() => setL2View({ kind: 'entity-list', entityKey: l2View.entityKey })}
          onSuccess={() => setL2View({ kind: 'entity-list', entityKey: l2View.entityKey })}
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
        onBack={() => setL2View({ kind: 'entity-list', entityKey: l2View.entityKey })}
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

          <section
            data-testid="workbench-tile-group"
            data-workbench-nav-mode={workbenchNavMode}
            className={cn(
              'rounded-lg border border-[var(--m-border)] bg-[var(--m-surface)]',
              workbenchNavMode === 'left-rail-category'
                ? 'overflow-hidden'
                : 'flex flex-col gap-3 p-3'
            )}
          >
            <div
              className={cn(
                'flex items-center justify-between',
                workbenchNavMode === 'left-rail-category'
                  ? 'border-b border-[var(--m-divider)] px-3 py-2.5'
                  : ''
              )}
            >
              <h2 className="text-sm font-semibold text-[var(--m-text-primary)]">工作台应用</h2>
              <span className="text-[11px] tabular-nums text-[var(--m-text-secondary)]">
                {visibleTiles.length} 项
              </span>
            </div>
            {workbenchNavMode === 'grid-4col' ? (
              <div className="grid grid-cols-4 gap-x-2 gap-y-3">
                {visibleTiles.map((tile, idx) => {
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
                      className="flex h-auto min-h-[44px] flex-col items-center justify-start gap-1.5 rounded-lg px-0.5 py-1 hover:bg-[var(--m-surface-inset)] active:opacity-75"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[var(--brand-primary)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="line-clamp-2 w-full whitespace-normal break-words text-center text-[11px] font-medium leading-[15px] text-[var(--m-text-primary)]">
                        {tile.shortLabel || tile.label}
                      </span>
                    </Button>
                  );
                })}
              </div>
            ) : (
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
                        className="flex h-auto min-h-[52px] w-full items-center justify-start gap-2.5 whitespace-normal rounded-none px-3 py-2.5 text-left transition-colors hover:bg-[var(--m-surface-inset)] active:bg-[var(--m-surface-inset)]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--m-border)] bg-[var(--m-surface-inset)] text-[var(--brand-primary)]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="min-w-0 flex-1 break-words text-[14px] font-medium leading-5 text-[var(--m-text-primary)]">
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
            )}
          </section>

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
