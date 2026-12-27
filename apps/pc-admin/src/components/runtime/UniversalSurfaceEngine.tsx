'use client';
import { lookupPcArchetypeDispatch, PC_ARCHETYPE_DISPATCH } from './archetypeDispatch';


import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Columns3,
  FileText,
  History,
  LayoutGrid,
  List,
  Paperclip,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  AdvancedDetailShell,
  CalendarMonthDayView,
  ResultStatusShell,
  DomainCrudPage,
  EditableSubTable,
  FormField,
  FormGrid,
  FormPageShell,
  StepWizardShell,
  TreeTableShell,
  type DetailMetaItem,
  type DetailTabItem,
  type DetailWorkflowStep,
  type DomainCrudRow,
  type EditableSubTableColumn,
  type FormSectionSpec,
  type TreeNodeItem,
  type WizardStepItem
} from '@/components/archetypes';
import { SpecChart } from '@/components/charts/SpecChart';
import type { ChartSpec } from '@/components/charts/types';
import { DataTable, KpiRow, type ColumnDef, type KpiMetric } from '@/components/ui/DataTable';
import { ResponsiveChartBox } from '@/components/ui/ResponsiveChartBox';
import { SegmentedFilter, type SegmentedFilterOption } from '@/components/ui/SegmentedFilter';
import {
  Button,
  Card,
  ConfirmDialog,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/components/ui/primitives';
import { useToast } from '@/components/ui/ToastProvider';
import { evaluateCondition, type ConditionExpr } from './evaluateCondition';
import {
  ACTIVE_BLUEPRINT_BUNDLE,
  type ActiveBlueprintBundle,
  type BlueprintPcRouteEntry,
  type BlueprintSurfaceManifestEntry
} from './blueprintBundle';
import {
  createBlueprintRuntimeStore,
  useBlueprintStore,
  type BlueprintAttachmentSchema,
  type BlueprintBundleInput,
  type BlueprintEntitySchema,
  type BlueprintFieldSchema,
  type BlueprintRecord,
  type BlueprintRuntimeStore,
  type BlueprintStateMachine,
  type BlueprintSubTableSchema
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
  backHref?: string;
  fields: UniversalFieldSchema[];
  subTables?: UniversalSubTableSchema[];
  attachments?: UniversalAttachmentSchema[];
  transitions?: UniversalTransitionSchema[];
  versions?: UniversalVersionSnapshot[];
  treeNodes?: TreeNodeItem[];
}

export interface UniversalSubTableRow {
  id: string;
  [key: string]: string | number;
}

export interface UniversalAttachmentRecord {
  id: string;
  name: string;
  size: number;
  type: string;
}

export interface UniversalSubmitPayload {
  values: Record<string, unknown>;
  subTables: Record<string, UniversalSubTableRow[]>;
  attachments: Record<string, UniversalAttachmentRecord[]>;
}

export interface UniversalSurfaceEngineProps {
  schema: UniversalEntitySchema;
  initialValues?: Record<string, unknown>;
  initialSubTableRows?: Record<string, UniversalSubTableRow[]>;
  initialAttachments?: Record<string, UniversalAttachmentRecord[]>;
  initialRows?: DomainCrudRow[];
  readOnly?: boolean;
  className?: string;
  onSubmit?: (payload: UniversalSubmitPayload) => void;
  onTransition?: (transition: UniversalTransitionSchema, payload: UniversalSubmitPayload) => void;
  onSaveDraft?: (payload: UniversalSubmitPayload) => void;
}

interface BatchGroupSummaryRow {
  id: string;
  groupKey: string;
  count: number;
  total: number;
}

interface VersionRowItem {
  id: string;
  version: string;
  effectiveFrom: string;
  effectiveTo: string;
  status: string;
  archivedAt: string;
}

interface PendingApprovalRow {
  id: string;
  entityKey: string;
  entityLabel: string;
  recordId: string;
  title: string;
  owner: string;
  status: string;
  updatedAt: string;
}

const PENDING_STATUS_RE = /(?:pending|submitted|review|audit|verify|待审批|待审核|待复核|待核验|待造价|待财务|待总监)/i;

const TERMINAL_STATUS_SET = new Set<string>([
  'paid',
  'closed',
  'archived',
  'completed',
  'rejected',
  'voided',
  'disputed',
  'cancelled',
  'discontinued',
  'inactive',
  'retired',
  'scrapped',
  'resigned',
  'terminated',
  'obsolete',
  'deprecated'
]);

interface RolePermissionEntry {
  entity?: string;
  actions?: string[];
}

interface RolePermissionsConfigItem {
  role?: string;
  permissions?: RolePermissionEntry[];
}

interface RolePermissionsObjectEntry {
  entities?: Record<string, unknown>;
  permissions?: RolePermissionEntry[];
  modules?: string[];
}

function hasConfiguredPermissions(permissionsConfig: unknown): boolean {
  if (Array.isArray(permissionsConfig)) {
    return permissionsConfig.length > 0;
  }
  if (permissionsConfig && typeof permissionsConfig === 'object') {
    return Object.keys(permissionsConfig as Record<string, unknown>).length > 0;
  }
  return false;
}

function resolveRoleEntityActions(
  permissionsConfig: unknown,
  roleId: string,
  entityKey: string
): string[] | null {
  if (!hasConfiguredPermissions(permissionsConfig)) {
    return ['*'];
  }
  if (!roleId || !entityKey) {
    return null;
  }
  if (Array.isArray(permissionsConfig)) {
    const roleEntry = permissionsConfig.find(
      (item): item is RolePermissionsConfigItem =>
        Boolean(item) && typeof item === 'object' && (item as RolePermissionsConfigItem).role === roleId
    );
    if (!roleEntry || !Array.isArray(roleEntry.permissions)) {
      return null;
    }
    const entityEntry = roleEntry.permissions.find(
      (perm) => perm && typeof perm === 'object' && perm.entity === entityKey
    );
    if (!entityEntry || !Array.isArray(entityEntry.actions)) {
      return null;
    }
    return entityEntry.actions.map((a) => String(a).trim().toLowerCase()).filter(Boolean);
  }
  if (typeof permissionsConfig === 'object') {
    const record = permissionsConfig as Record<string, unknown>;
    const rawRole = record[roleId];
    if (!rawRole || typeof rawRole !== 'object') {
      return null;
    }
    const roleObj = rawRole as RolePermissionsObjectEntry;
    if (roleObj.entities && typeof roleObj.entities === 'object' && !Array.isArray(roleObj.entities)) {
      const rawActions = roleObj.entities[entityKey];
      if (!Array.isArray(rawActions)) {
        return null;
      }
      return rawActions.map((a) => String(a).trim().toLowerCase()).filter(Boolean);
    }
    if (Array.isArray(roleObj.permissions)) {
      const entityEntry = roleObj.permissions.find(
        (perm) => perm && typeof perm === 'object' && perm.entity === entityKey
      );
      if (!entityEntry || !Array.isArray(entityEntry.actions)) {
        return null;
      }
      return entityEntry.actions.map((a) => String(a).trim().toLowerCase()).filter(Boolean);
    }
  }
  return null;
}

export function canRolePerformEntityAction(
  permissionsConfig: unknown,
  roleId: string,
  entityKey: string,
  action: 'create' | 'update' | 'delete'
): boolean {
  const actions = resolveRoleEntityActions(permissionsConfig, roleId, entityKey);
  if (!actions || actions.length === 0) {
    return false;
  }
  const actionSet = new Set(actions);
  return actionSet.has(action) || actionSet.has('write') || actionSet.has('*') || actionSet.has('all');
}

export function canRoleViewEntity(
  permissionsConfig: unknown,
  roleId: string,
  entityKey: string
): boolean {
  const actions = resolveRoleEntityActions(permissionsConfig, roleId, entityKey);
  return Boolean(actions && actions.length > 0);
}

const NON_NEGATIVE_FIELD_RE = /(?:amount|qty|quantity|rate|duration|days|weight|price|cost|budget|total|count|hours|minutes|percent|ratio|period|cycle|score|number)/i;

function isPendingApprovalStatus(status: string): boolean {
  const trimmed = status.trim();
  if (!trimmed || /^draft$/i.test(trimmed) || trimmed.includes('草稿')) {
    return false;
  }
  return PENDING_STATUS_RE.test(trimmed);
}

function isTerminalRecordStatus(
  status: string,
  stateMachine?: BlueprintStateMachine
): boolean {
  const normalized = status.trim().toLowerCase();
  if (!normalized) {
    return false;
  }
  if (TERMINAL_STATUS_SET.has(normalized)) {
    return true;
  }
  if (stateMachine && Array.isArray(stateMachine.transitions) && stateMachine.transitions.length > 0) {
    const hasOutgoing = stateMachine.transitions.some((tr) => tr.from === status);
    const knownState =
      Array.isArray(stateMachine.states) && stateMachine.states.some((st) => st.id === status);
    if (knownState && !hasOutgoing) {
      return true;
    }
  }
  return false;
}

function isEditableWorkflowStatus(
  status: string,
  stateMachine?: BlueprintStateMachine
): boolean {
  const normalized = status.trim().toLowerCase();
  if (stateMachine && Array.isArray(stateMachine.transitions) && stateMachine.transitions.length > 0) {
    return normalized === '' || normalized === 'draft' || normalized === 'rejected';
  }
  return !isTerminalRecordStatus(status, stateMachine);
}

function isNonNegativeNumberField(fieldKey: string): boolean {
  return NON_NEGATIVE_FIELD_RE.test(fieldKey);
}

function validateBlueprintFormBatch(
  fields: UniversalFieldSchema[],
  values: Record<string, unknown>,
  requirePrimaryText: boolean
): string | null {
  for (const field of fields) {
    const val = values[field.key];
    const label = resolveFieldLabel(field.key, field);
    if (field.type === 'number' && val !== '' && val !== undefined && val !== null) {
      const num = Number(val);
      if (Number.isNaN(num)) {
        return `${label}必须为有效数字`;
      }
      if (isNonNegativeNumberField(field.key) && num < 0) {
        return `${label}不能为负数`;
      }
    }
    if ((field.type === 'text' || field.type === 'textarea') && typeof val === 'string') {
      if (val.length > 100) {
        return `${label}长度不能超过100个字符`;
      }
    }
  }
  if (requirePrimaryText) {
    const textFields = fields.filter(
      (f) => (f.type === 'text' || f.type === 'textarea') && !CODE_FIELD_SET.has(f.key)
    );
    if (textFields.length > 0) {
      const hasNonEmpty = textFields.some((f) => {
        const v = values[f.key];
        return typeof v === 'string' && v.trim().length > 0;
      });
      if (!hasNonEmpty) {
        const firstLabel = resolveFieldLabel(textFields[0].key, textFields[0]);
        return `请至少填写「${firstLabel}」等一项核心信息`;
      }
    }
  }
  return null;
}

const HIDDEN_FIELD_KEYS = new Set<string>([
  'id',
  'version',
  'versionNo',
  'versionHistory',
  'attachments',
  'createdAt',
  'updatedAt',
  'archivedAt'
]);

const FIELD_LABEL_MAP: Record<string, string> = {
  id: '编号',
  docNo: '单据编号',
  motherProfileId: '产妇档案',
  roomId: '房号',
  planId: '餐单方案',
  targetServiceDate: '用餐日期',
  submittedAt: '提交时间',
  cutoffTimeSnapshot: '截单时刻',
  submittedAfterCutoff: '是否超点',
  approvalRequired: '需要审批',
  requesterRole: '申请角色',
  approverId: '审批人',
  decisionNote: '审批意见',
  serviceDate: '服务日期',
  mealSlotCode: '餐次',
  actionType: '调整类型',
  originalDishId: '原菜品',
  targetDishId: '目标菜品',
  tasteModifierIds: '口味偏好',
  reasonText: '原因说明',
  code: '编码',
  name: '名称',
  title: '标题',
  category: '分类',
  type: '类型',
  owner: '负责人',
  applicant: '申请人',
  assignee: '处理人',
  department: '部门',
  orgName: '所属组织',
  parentId: '上级节点',
  amount: '金额',
  totalAmount: '总金额',
  budget: '预算',
  quantity: '数量',
  count: '数量',
  price: '单价',
  unit: '单位',
  status: '状态',
  priority: '优先级',
  level: '等级',
  effectiveFrom: '生效日期',
  effectiveTo: '失效日期',
  startDate: '开始日期',
  endDate: '结束日期',
  dueDate: '截止日期',
  date: '日期',
  createdAt: '创建时间',
  updatedAt: '更新时间',
  remark: '备注',
  description: '说明',
  reason: '原因',
  note: '备注',
  phone: '联系电话',
  email: '邮箱',
  location: '地点',
  vendor: '供应商',
  customer: '客户',
  templateCode: '模板编码',
  templateName: '模板名称',
  deliveryMode: '分娩方式',
  postpartumStage: '产后阶段',
  mealSlot: '餐次',
  roomNo: '房号',
  motherName: '产妇姓名',
  dishName: '菜品名称',
  supplierName: '供应商',
  yieldRate: '出成率',
  allergenTags: '过敏原标签',
  tasteModifiers: '口味要求',
  weightG: '留样克重',
  tempC: '验收温度',
  rating: '评分',
  notes: '说明'
};

const FIELD_TOKEN_MAP: Record<string, string> = {
  template: '模板',
  code: '编码',
  name: '名称',
  title: '标题',
  label: '标签',
  delivery: '分娩',
  mode: '方式',
  postpartum: '产后',
  stage: '阶段',
  meal: '餐次',
  slot: '时段',
  room: '房号',
  no: '编号',
  num: '编号',
  number: '数量',
  mother: '产妇',
  baby: '宝宝',
  dish: '菜品',
  recipe: '食谱',
  menu: '菜单',
  supplier: '供应商',
  vendor: '供应商',
  customer: '客户',
  effective: '生效',
  from: '起始',
  to: '截止',
  start: '开始',
  end: '结束',
  due: '到期',
  date: '日期',
  time: '时间',
  at: '时间',
  yield: '出成',
  rate: '率',
  allergen: '过敏原',
  tag: '标签',
  tags: '标签',
  taste: '口味',
  modifier: '要求',
  modifiers: '要求',
  weight: '克重',
  g: '克',
  temp: '温度',
  c: '度',
  rating: '评分',
  score: '分数',
  remark: '备注',
  reason: '原因',
  note: '备注',
  notes: '说明',
  desc: '说明',
  description: '说明',
  status: '状态',
  state: '状态',
  type: '类型',
  category: '分类',
  owner: '负责人',
  applicant: '申请人',
  assignee: '处理人',
  approver: '审批人',
  requester: '申请',
  user: '用户',
  staff: '员工',
  role: '角色',
  id: '编号',
  count: '数量',
  qty: '数量',
  quantity: '数量',
  amount: '金额',
  total: '合计',
  price: '单价',
  cost: '成本',
  budget: '预算',
  unit: '单位',
  spec: '规格',
  batch: '批次',
  lot: '批号',
  order: '单据',
  bill: '账单',
  doc: '单据',
  plan: '方案',
  rule: '规则',
  config: '配置',
  setting: '设置',
  priority: '优先级',
  level: '等级',
  phone: '电话',
  email: '邮箱',
  address: '地址',
  addr: '地址',
  location: '位置',
  dept: '部门',
  department: '部门',
  org: '组织',
  parent: '上级',
  item: '明细',
  items: '明细',
  detail: '详情',
  details: '详情',
  group: '分组',
  version: '版本',
  active: '启用',
  enabled: '启用',
  required: '必填',
  approved: '已审批',
  rejected: '已驳回',
  submitted: '已提交',
  created: '创建',
  updated: '更新',
  archived: '归档',
  min: '最小',
  max: '最大',
  avg: '平均',
  target: '目标',
  actual: '实际',
  ratio: '比例',
  percent: '占比',
  days: '天数',
  hours: '小时',
  minutes: '分钟',
  duration: '时长',
  period: '周期',
  cycle: '周期',
  channel: '渠道',
  source: '来源',
  method: '方式',
  result: '结果',
  summary: '汇总',
  comment: '意见',
  feedback: '反馈',
  sample: '留样',
  storage: '存储',
  warehouse: '仓库',
  inventory: '库存',
  stock: '库存',
  purchase: '采购',
  receive: '验收',
  dispatch: '配送',
  cutoff: '截单',
  shift: '班次',
  schedule: '排班',
  task: '任务',
  event: '事件',
  log: '日志',
  record: '记录',
  report: '报表',
  portion: '份量',
  size: '规格',
  floor: '楼层',
  area: '区域',
  bed: '床位',
  package: '套餐',
  tier: '档位',
  contract: '合同',
  valid: '有效',
  window: '窗口',
  service: '服务',
  action: '操作',
  approval: '审批',
  decision: '决策',
  profile: '档案',
  check: '检查',
  audit: '稽核',
  verify: '核验',
  confirm: '确认',
  flag: '标记',
  key: '键',
  value: '值',
  sort: '排序',
  seq: '序号'
};

const sharedStoreCache = new Map<string, BlueprintRuntimeStore>();

const CODE_FIELD_CANDIDATES = ['docNo', 'orderNo', 'billNo', 'code', 'recordNo', 'serialNo'];
const CODE_FIELD_SET = new Set<string>(['id', ...CODE_FIELD_CANDIDATES]);

const OVERVIEW_CHART_PALETTE = [
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#6366f1',
  '#ec4899',
  '#14b8a6'
];

type ListArchetype = 'tree' | 'kanban' | 'card-grid' | 'calendar' | 'table';
type FormArchetype = 'wizard' | 'settings' | 'modal' | 'drawer' | 'standard';

interface AuditLogRow {
  id: string;
  timestamp: string;
  action: string;
  summary: string;
  role: string;
}

function splitNumericUnitLabel(rawLabel: string): { label: string; unit: string | null } {
  const s = String(rawLabel || '').trim();
  if (!s) return { label: s, unit: null };
  if (/(百分比|百分数)$/.test(s) && s.length > 3) {
    return { label: s.replace(/(百分比|百分数)$/, ''), unit: '%' };
  }
  if (/摄氏度$/.test(s) && s.length > 3) {
    return { label: s.replace(/摄氏度$/, ''), unit: '℃' };
  }
  if (/万元$/.test(s) && s.length > 2) {
    return { label: s.replace(/万元$/, ''), unit: '万元' };
  }
  const yuanMatch = s.match(/^(.*(?:金额|总额|单价|费用|成本|预算|营收|利润|收入|价格))元$/);
  if (yuanMatch && yuanMatch[1]) {
    return { label: yuanMatch[1], unit: '元' };
  }
  return { label: s, unit: null };
}

function resolveSemanticButtonLabel(raw: string, maxLen = 10): string {
  const cleaned = raw
    .replace(/[（）【】()·—]/g, '')
    .trim();
  if (cleaned.length <= maxLen) {
    return cleaned;
  }
  const compact = cleaned
    .replace(/^(?:提交|发起|流转至)/, '')
    .replace(/(?:处理|审批|流转)$/, '')
    .trim();
  if (compact.length > 0 && compact.length <= maxLen) {
    return compact;
  }
  return cleaned;
}

function clampUiLabel(raw: string, maxLen: number): string {
  const cleaned = raw
    .replace(/[（）【】()·—]/g, '')
    .trim();
  if (cleaned.length <= maxLen) {
    return cleaned;
  }
  return cleaned.slice(0, maxLen);
}

function clampUiLabelSafe(raw: string, maxLen: number): string {
  const cleaned = raw
    .replace(/[（）【】()·—]/g, '')
    .trim();
  if (cleaned.length <= maxLen) {
    return cleaned;
  }
  let cut = maxLen;
  while (
    cut > 0 &&
    /[A-Za-z0-9]/.test(cleaned[cut - 1]) &&
    /[A-Za-z0-9]/.test(cleaned[cut])
  ) {
    cut -= 1;
  }
  return cleaned.slice(0, cut || maxLen);
}

function resolveCreateButtonLabel(
  routeEntry: BlueprintPcRouteEntry | undefined,
  surfaceEntry: BlueprintSurfaceManifestEntry | undefined,
  entityLabel: string
): string {
  const explicit = routeEntry?.createButtonLabel || surfaceEntry?.createButtonLabel;
  if (typeof explicit === 'string' && explicit.trim().length > 0) {
    return clampUiLabelSafe(explicit, 8);
  }
  const rawEntity = entityLabel.replace(/[（）【】()·—]/g, '').trim();
  const stripped = rawEntity
    .replace(/(?:申请单|工作台|管理|列表|台账|档案|中心|明细|记录|看板|单据|模板)+$/g, '')
    .trim();
  const base = stripped || rawEntity || '记录';
  const combined = base.startsWith('新增') ? base : `新增${base}`;
  if (combined === '新增') {
    return '新增记录';
  }
  if (combined.length <= 8) {
    return combined;
  }
  if (rawEntity.endsWith('模板')) {
    const acronymMatch = rawEntity.match(/[A-Z]{2,}/);
    if (acronymMatch) {
      const candidate = `新增${acronymMatch[0]}模板`;
      if (candidate.length <= 8) {
        return candidate;
      }
    }
  }
  const safe = clampUiLabelSafe(combined, 8);
  return safe === '新增' || safe.length < 3 ? '新增记录' : safe;
}

function resolveListArchetype(
  routeEntry: BlueprintPcRouteEntry | undefined,
  surfaceEntry: BlueprintSurfaceManifestEntry | undefined,
  entityKey: string,
  stateMachine: BlueprintStateMachine | undefined
): ListArchetype {
  const dispatched = lookupPcArchetypeDispatch(routeEntry?.archetypeId);
  if (dispatched && (dispatched.kind === 'tree' || dispatched.kind === 'kanban' || dispatched.kind === 'card-grid' || dispatched.kind === 'calendar')) {
    return dispatched.kind;
  }
  const cap = `${routeEntry?.templateCapability ?? ''} ${routeEntry?.archetypeId ?? ''}`.toLowerCase();
  const lowerKey = entityKey.toLowerCase();
  if (surfaceEntry?.topology === 'tree' || cap.includes('tree')) {
    return 'tree';
  }
  if (
    cap.includes('calendar') ||
    cap.includes('timetable') ||
    cap.includes('schedule') ||
    lowerKey.includes('schedule') ||
    lowerKey.includes('hearing') ||
    lowerKey.includes('timetable') ||
    lowerKey.includes('appointment')
  ) {
    return 'calendar';
  }
  if (cap.includes('kanban') || cap.includes('board')) {
    return 'kanban';
  }
  if (
    cap.includes('card') ||
    cap.includes('catalog') ||
    lowerKey.includes('recipe') ||
    lowerKey.includes('dish') ||
    lowerKey.includes('catalog') ||
    lowerKey.includes('item')
  ) {
    return 'card-grid';
  }
  return 'table';
}

function resolveFormArchetype(
  routeEntry: BlueprintPcRouteEntry | undefined,
  surfaceEntry: BlueprintSurfaceManifestEntry | undefined,
  entityKey: string,
  fieldCount: number
): FormArchetype {
  const dispatched = lookupPcArchetypeDispatch(routeEntry?.archetypeId);
  if (dispatched && (dispatched.kind === 'wizard' || dispatched.kind === 'settings' || dispatched.kind === 'modal' || dispatched.kind === 'drawer')) {
    return dispatched.kind;
  }
  const cap = `${routeEntry?.templateCapability ?? ''} ${routeEntry?.archetypeId ?? ''}`.toLowerCase();
  const lowerKey = entityKey.toLowerCase();
  if (
    fieldCount >= 10 ||
    surfaceEntry?.topology === '1:N:M' ||
    cap.includes('wizard') ||
    cap.includes('step')
  ) {
    return 'wizard';
  }
  if (
    cap.includes('settings') ||
    cap.includes('config') ||
    cap.includes('tab') ||
    lowerKey.includes('config') ||
    lowerKey.includes('rule') ||
    lowerKey.includes('template') ||
    lowerKey.includes('setting')
  ) {
    return 'settings';
  }
  const hasSubTable = Boolean(surfaceEntry?.topology === '1:N' || surfaceEntry?.topology === '1:N:M');
  if (!hasSubTable && fieldCount > 0 && fieldCount <= 4) {
    return 'modal';
  }
  if (!hasSubTable && fieldCount >= 5 && fieldCount <= 6) {
    return 'drawer';
  }
  return 'standard';
}

function buildWorkflowSteps(
  stateMachine: BlueprintStateMachine | undefined,
  statusOptions: Array<{ value: string; label: string }>,
  currentStatus: string
): DetailWorkflowStep[] {
  const rawSteps =
    Array.isArray(stateMachine?.states) && stateMachine.states.length >= 2
      ? stateMachine.states.map((st) => ({
          id: st.id,
          label: st.label || st.id,
          category: st.category || ''
        }))
      : statusOptions.length >= 2
        ? statusOptions.map((st) => ({ id: st.value, label: st.label, category: '' }))
        : [];
  if (rawSteps.length < 2) {
    return [];
  }
  const activeIdx = rawSteps.findIndex((st) => st.id === currentStatus);
  const isErrorState = /(?:reject|fail|cancel|驳回|退回|作废)/i.test(currentStatus);
  return rawSteps.slice(0, 6).map((st, idx) => {
    let status: DetailWorkflowStep['status'] = 'wait';
    if (activeIdx === -1) {
      status = idx === 0 ? 'process' : 'wait';
    } else if (idx < activeIdx) {
      status = 'finish';
    } else if (idx === activeIdx) {
      status = isErrorState ? 'error' : 'process';
    } else {
      status = 'wait';
    }
    return {
      key: st.id,
      title: clampUiLabel(st.label, 8),
      status
    };
  });
}

function findPrimaryCodeKey(fieldKeys: string[]): string | null {
  for (const candidate of CODE_FIELD_CANDIDATES) {
    if (fieldKeys.includes(candidate)) {
      return candidate;
    }
  }
  return null;
}

function normalizeRecordList(
  raw: readonly BlueprintRecord[] | undefined
): BlueprintRecord[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((item) => ({ ...item }));
}

function toAttachmentSchemas(
  raw: readonly Record<string, unknown>[] | undefined
): BlueprintAttachmentSchema[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((entry, idx) => {
    const id = String(entry.id ?? entry.key ?? `att_${idx + 1}`);
    const label = String(entry.label ?? entry.name ?? id);
    const minCount = typeof entry.minCount === 'number' ? entry.minCount : undefined;
    const required = Boolean(entry.required);
    const when = (entry.when ?? undefined) as ConditionExpr | undefined;
    const acceptedTypes = Array.isArray(entry.acceptedTypes)
      ? entry.acceptedTypes.map((item: unknown) => String(item))
      : undefined;
    return { id, name: label, label, required, minCount, when, acceptedTypes };
  });
}

function toSubTableSchemas(
  raw: readonly Record<string, unknown>[] | undefined
): BlueprintSubTableSchema[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.map((entry, idx) => {
    const id = String(entry.id ?? entry.key ?? `items_${idx + 1}`);
    const label = String(entry.label ?? entry.name ?? id);
    const rawFields = Array.isArray(entry.fields)
      ? entry.fields
      : Array.isArray(entry.columns)
        ? entry.columns
        : [];
    const fields: Array<string | BlueprintFieldSchema> = rawFields.map((f: unknown) => {
      if (typeof f === 'string') {
        return f;
      }
      if (f && typeof f === 'object') {
        const obj = f as Record<string, unknown>;
        const name = String(obj.name ?? obj.key ?? obj.id ?? '');
        const fieldLabel = String(obj.label ?? obj.title ?? name);
        const type = typeof obj.type === 'string' ? obj.type : undefined;
        const required = Boolean(obj.required);
        const options = Array.isArray(obj.options)
          ? (obj.options as Array<string | { label: string; value: string }>)
          : undefined;
        return { name, label: fieldLabel, type, required, options };
      }
      return String(f);
    });
    return { id, name: label, label, fields };
  });
}

function buildBundleInput(bundle: ActiveBlueprintBundle): BlueprintBundleInput {
  const manifestMap = new Map<string, BlueprintSurfaceManifestEntry>();
  for (const entry of bundle.surfaceManifest) {
    if (entry.surface === 'pc' && entry.entityId && !manifestMap.has(entry.entityId)) {
      manifestMap.set(entry.entityId, entry);
    }
  }
  for (const entry of bundle.surfaceManifest) {
    if (entry.entityId && !manifestMap.has(entry.entityId)) {
      manifestMap.set(entry.entityId, entry);
    }
  }

  const seedMap: Record<string, BlueprintRecord[]> = {};
  for (const [key, rows] of Object.entries(bundle.initialSeed)) {
    seedMap[key] = normalizeRecordList(rows);
  }

  const entityKeys = new Set<string>([
    ...Object.keys(seedMap),
    ...Object.keys(bundle.entityLabels),
    ...Array.from(manifestMap.keys())
  ]);

  const providedEntityMap = new Map<string, BlueprintEntitySchema>();
  if (Array.isArray(bundle.entities)) {
    for (const ent of bundle.entities) {
      const key = String(ent.key ?? ent.id ?? '').trim();
      if (key) {
        providedEntityMap.set(key, ent);
      }
    }
  }

  const entities: BlueprintEntitySchema[] = [];
  for (const key of entityKeys) {
    if (!key) {
      continue;
    }
    const existing = providedEntityMap.get(key);
    if (existing) {
      entities.push(existing);
      continue;
    }
    const surface = manifestMap.get(key);
    const statuses = bundle.statusEnums[key];
    const initialStatus =
      Array.isArray(statuses) && statuses.length > 0 ? String(statuses[0].id) : 'draft';
    entities.push({
      key,
      id: key,
      label: bundle.entityLabels[key] || key,
      topology: surface?.topology || '1:1',
      temporalMode: surface?.temporalMode || 'none',
      initialStatus,
      attachments: toAttachmentSchemas(surface?.attachments),
      subTables: toSubTableSchemas(surface?.subTables),
      when: (surface?.when ?? null) as ConditionExpr | null
    });
  }

  return {
    slug: bundle.blueprintId,
    id: bundle.blueprintId,
    name: bundle.manifest.name || bundle.manifest.title || bundle.blueprintId,
    entities,
    seed: seedMap,
    stateMachines: Array.isArray(bundle.stateMachines) ? [...bundle.stateMachines] : [],
    roles: bundle.roles
  };
}

export function getSharedBlueprintStore(
  bundle: ActiveBlueprintBundle | null = ACTIVE_BLUEPRINT_BUNDLE
): BlueprintRuntimeStore | null {
  if (!bundle) {
    return null;
  }
  const cacheKey = bundle.blueprintId;
  const existing = sharedStoreCache.get(cacheKey);
  if (existing) {
    return existing;
  }
  const created = createBlueprintRuntimeStore(buildBundleInput(bundle));
  sharedStoreCache.set(cacheKey, created);
  return created;
}

function translateCamelCaseToChinese(fieldKey: string): string {
  const spaced = fieldKey
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ');
  const tokens = spaced
    .split(/\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const mapped: string[] = [];
  for (const token of tokens) {
    const zh = FIELD_TOKEN_MAP[token];
    if (zh && mapped[mapped.length - 1] !== zh) {
      mapped.push(zh);
    }
  }
  if (mapped.length > 0) {
    return mapped.join('');
  }
  return '业务字段';
}

function resolveFieldLabel(
  fieldKey: string,
  fieldMeta?: { label?: string } | null,
  entityFieldLabels?: Readonly<Record<string, string>>
): string {
  const mappedLabel = entityFieldLabels?.[fieldKey];
  if (typeof mappedLabel === 'string' && mappedLabel.trim() && /[\u4e00-\u9fff]/.test(mappedLabel)) {
    return splitNumericUnitLabel(mappedLabel).label;
  }
  const metaLabel = typeof fieldMeta?.label === 'string' ? fieldMeta.label.trim() : '';
  if (metaLabel && metaLabel !== fieldKey && /[\u4e00-\u9fff]/.test(metaLabel)) {
    return splitNumericUnitLabel(metaLabel).label;
  }
  if (FIELD_LABEL_MAP[fieldKey]) {
    return FIELD_LABEL_MAP[fieldKey];
  }
  if (/[\u4e00-\u9fff]/.test(fieldKey)) {
    return fieldKey;
  }
  return translateCamelCaseToChinese(fieldKey);
}

function getFieldLabel(
  key: string,
  entityFieldLabels?: Readonly<Record<string, string>>
): string {
  return resolveFieldLabel(key, undefined, entityFieldLabels);
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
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

function formatBytes(size: number): string {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

const STATUS_LABEL_MAP: Record<string, string> = {
  active: '生效中',
  credit_hold: '授信冻结',
  pending_audit: '待审核',
  discontinued: '已停产',
  inactive: '已停用',
  draft: '草稿',
  planning: '规划中',
  archived: '已归档',
  paused: '已暂停',
  in_progress: '进行中',
  delayed: '已延期',
  closed: '已关闭',
  settled: '已结算',
  pending: '待处理',
  pending_approval: '待审批',
  pending_cost_audit: '待造价审核',
  pending_finance_approval: '待财务审批',
  pending_review: '待复核',
  pending_director: '待总监审批',
  pending_verify: '待核验',
  submitted: '已提交',
  approved: '已批准',
  rejected: '已驳回',
  verified: '已核验',
  disputed: '存在争议',
  paid: '已付款',
  completed: '已完成',
  cancelled: '已取消',
  voided: '已作废',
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

const KANBAN_SUBTITLE_SKIP_KEYS = new Set<string>([
  'id',
  'code',
  'status',
  'createdAt',
  'updatedAt',
  'subTables',
  'version',
  'versionNo',
  'versionHistory',
  'attachments',
  'archivedAt',
  ...CODE_FIELD_CANDIDATES
]);

function normalizeRoutePath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLead = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLead.replace(/\/+$/, '') || '/';
}

function isOverviewRoute(route: BlueprintPcRouteEntry): boolean {
  const normalized = normalizeRoutePath(route.route).toLowerCase();
  const title = route.title || '';
  return (
    normalized === '/' ||
    normalized === '/dashboard' ||
    normalized === '/workbench' ||
    normalized === '/overview' ||
    normalized.includes('dashboard') ||
    normalized.includes('overview') ||
    title.includes('总览')
  );
}

function findRouteEntry(
  pcRoutes: readonly BlueprintPcRouteEntry[],
  entityId: string,
  currentRoute?: string
): BlueprintPcRouteEntry | undefined {
  if (currentRoute) {
    const target = normalizeRoutePath(currentRoute);
    const exactMatch = pcRoutes.find((r) => normalizeRoutePath(r.route) === target);
    if (exactMatch) {
      return exactMatch;
    }
  }
  const nonOverviewMatch = pcRoutes.find(
    (r) => !isOverviewRoute(r) && r.entities?.includes(entityId)
  );
  if (nonOverviewMatch) {
    return nonOverviewMatch;
  }
  return pcRoutes.find((r) => r.entities?.includes(entityId));
}

function resolveStatusLabel(
  entityKey: string,
  status: string,
  bundle: ActiveBlueprintBundle
): string {
  const enums = bundle.statusEnums[entityKey];
  if (Array.isArray(enums)) {
    const matched = enums.find((item) => item.id === status);
    if (matched && matched.label) {
      return matched.label;
    }
  }
  const normalized = status.trim().toLowerCase();
  if (STATUS_LABEL_MAP[normalized]) {
    return STATUS_LABEL_MAP[normalized];
  }
  return status || '-';
}

function inferRecordTitle(record: BlueprintRecord): string {
  const candidates = [
    'title',
    'name',
    'subject',
    'label',
    'hospitalName',
    'dealerName',
    'customerName',
    'supplierName',
    'accountName',
    'productName',
    'projectName',
    'contractName'
  ];
  for (const key of candidates) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  for (const [key, val] of Object.entries(record)) {
    if (/name$|title$/i.test(key) && typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  const codeVal = record.code;
  if (typeof codeVal === 'string' && codeVal.trim().length > 0) {
    return codeVal.trim();
  }
  return record.id;
}

function inferRecordOwner(record: BlueprintRecord): string {
  const candidates = [
    'owner',
    'assignee',
    'applicant',
    'creator',
    'manager',
    'salesRep',
    'repName',
    'director',
    'officer',
    'accountant',
    'contactName',
    'department'
  ];
  for (const key of candidates) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '-';
}

function inferKanbanSubtitle(record: BlueprintRecord, titleText: string): string {
  const owner = inferRecordOwner(record);
  if (owner !== '-' && owner !== titleText) {
    return owner;
  }
  let fallback = '';
  for (const [key, val] of Object.entries(record)) {
    if (KANBAN_SUBTITLE_SKIP_KEYS.has(key)) {
      continue;
    }
    if (typeof val !== 'string' && typeof val !== 'number') {
      continue;
    }
    const text = typeof val === 'number' ? String(val) : val.trim();
    if (!text || text === titleText) {
      continue;
    }
    if (/[\u4e00-\u9fff]/.test(text)) {
      return text;
    }
    if (!fallback) {
      fallback = text;
    }
  }
  return fallback || '-';
}

function inferFieldType(key: string, sample: unknown): UniversalFieldType {
  if (typeof sample === 'boolean') {
    return 'boolean';
  }
  if (typeof sample === 'number') {
    return 'number';
  }
  if (key.toLowerCase().includes('date') || key.toLowerCase().includes('time')) {
    return 'date';
  }
  if (
    key.toLowerCase().includes('remark') ||
    key.toLowerCase().includes('desc') ||
    key.toLowerCase().includes('reason') ||
    key.toLowerCase().includes('note')
  ) {
    return 'textarea';
  }
  return 'text';
}

function normalizeSubTableKey(sub: Record<string, unknown>, idx: number): string {
  return String(sub.key ?? sub.id ?? `items_${idx + 1}`);
}

function normalizeSubTableLabel(sub: Record<string, unknown>, fallback: string): string {
  return String(sub.label ?? sub.name ?? fallback);
}

function normalizeSubTableColumns(
  sub: Record<string, unknown>,
  sampleRows: Record<string, unknown>[],
  entityFieldLabels?: Readonly<Record<string, string>>
): UniversalSubTableColumnSchema[] {
  const rawCols = Array.isArray(sub.columns)
    ? sub.columns
    : Array.isArray(sub.fields)
      ? sub.fields
      : [];
  if (rawCols.length > 0) {
    return rawCols.map((col) => {
      if (typeof col === 'string') {
        return { key: col, label: getFieldLabel(col, entityFieldLabels), type: 'text' };
      }
      const obj = (col ?? {}) as Record<string, unknown>;
      const key = String(obj.key ?? obj.name ?? obj.id ?? '');
      const label = String(obj.label ?? obj.title ?? getFieldLabel(key, entityFieldLabels));
      const rawType = String(obj.type ?? 'text');
      const type: 'text' | 'number' | 'select' =
        rawType === 'number' ? 'number' : rawType === 'select' ? 'select' : 'text';
      const options = Array.isArray(obj.options)
        ? obj.options.map((opt) =>
            typeof opt === 'string' ? opt : String((opt as { value?: unknown }).value ?? '')
          )
        : undefined;
      return { key, label, type, options };
    });
  }
  const first = sampleRows[0];
  if (first && typeof first === 'object') {
    return Object.keys(first)
      .filter((k) => k !== 'id')
      .slice(0, 5)
      .map((k) => ({
        key: k,
        label: getFieldLabel(k, entityFieldLabels),
        type: typeof first[k] === 'number' ? 'number' : 'text'
      }));
  }
  return [
    { key: 'name', label: '名称', type: 'text' },
    { key: 'quantity', label: '数量', type: 'number' },
    { key: 'remark', label: '备注', type: 'text' }
  ];
}

function countChildItems(record: BlueprintRecord, subKeys: string[]): number {
  let total = 0;
  for (const key of subKeys) {
    const val = record[key];
    if (Array.isArray(val)) {
      total += val.length;
    }
  }
  if (total === 0 && Array.isArray(record.items)) {
    total += record.items.length;
  }
  return total;
}

function buildInitialValues(
  fields: UniversalFieldSchema[],
  seed?: Record<string, unknown>
): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const field of fields) {
    if (seed && field.key in seed) {
      next[field.key] = seed[field.key];
    } else if (field.defaultValue !== undefined) {
      next[field.key] = field.defaultValue;
    } else if (field.type === 'boolean') {
      next[field.key] = false;
    } else if (field.type === 'number') {
      next[field.key] = 0;
    } else {
      next[field.key] = '';
    }
  }
  if (seed) {
    for (const [k, v] of Object.entries(seed)) {
      if (!(k in next)) {
        next[k] = v;
      }
    }
  }
  return next;
}

function createEmptySubRow(
  subTable: UniversalSubTableSchema,
  index: number
): UniversalSubTableRow {
  const row: UniversalSubTableRow = { id: `${subTable.key}-${Date.now()}-${index}` };
  for (const col of subTable.columns) {
    if (col.type === 'number') {
      row[col.key] = 0;
    } else if (col.type === 'select' && col.options && col.options.length > 0) {
      row[col.key] = col.options[0];
    } else {
      row[col.key] = '';
    }
  }
  return row;
}

function buildInitialSubTables(
  subTables: UniversalSubTableSchema[] | undefined,
  seed?: Record<string, UniversalSubTableRow[]>
): Record<string, UniversalSubTableRow[]> {
  const result: Record<string, UniversalSubTableRow[]> = {};
  if (!subTables) {
    return result;
  }
  for (const sub of subTables) {
    const existing = seed?.[sub.key];
    if (existing && existing.length > 0) {
      result[sub.key] = existing;
    } else {
      const min = Math.max(0, sub.minRows ?? 1);
      result[sub.key] = Array.from({ length: min }, (_, idx) => createEmptySubRow(sub, idx));
    }
  }
  return result;
}

function resolveTreeNodeLabel(records: BlueprintRecord[], nodeId: string): string {
  if (nodeId === '未分类') {
    return nodeId;
  }
  const matched = records.find(
    (r) => String(r.id ?? '').trim() === nodeId || String(r.code ?? '').trim() === nodeId
  );
  if (!matched) {
    return nodeId;
  }
  const nameKeys = ['assetName', 'regionName', 'orgName', 'nodeName', 'siteName', 'stationName', 'name', 'title', 'label'];
  for (const key of nameKeys) {
    const val = matched[key];
    if (typeof val === 'string' && val.trim().length > 0 && val.trim() !== nodeId) {
      return val.trim();
    }
  }
  return nodeId;
}

function buildTreeNodesFromRecords(
  records: BlueprintRecord[],
  groupField: string
): TreeNodeItem[] {
  const counts = new Map<string, number>();
  for (const row of records) {
    const val = String(row[groupField] ?? '未分类').trim() || '未分类';
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  return [
    {
      id: '__all__',
      label: '全部节点',
      badge: records.length,
      children: Array.from(counts.entries()).map(([nodeId, badge]) => ({
        id: nodeId,
        label: resolveTreeNodeLabel(records, nodeId),
        badge
      }))
    }
  ];
}

function resolveGroupField(records: BlueprintRecord[]): string {
  const candidates = ['category', 'department', 'orgName', 'parentId', 'type', 'group'];
  for (const key of candidates) {
    if (records.some((r) => typeof r[key] === 'string' && String(r[key]).trim().length > 0)) {
      return key;
    }
  }
  return 'category';
}

function normalizeAttachmentsFromRecord(
  record: BlueprintRecord,
  slots: UniversalAttachmentSchema[]
): Record<string, UniversalAttachmentRecord[]> {
  const out: Record<string, UniversalAttachmentRecord[]> = {};
  const rawAttachments = record.attachments;
  for (const slot of slots) {
    const direct = record[slot.key];
    if (Array.isArray(direct)) {
      out[slot.key] = direct.map((item, idx) => {
        if (item && typeof item === 'object') {
          const obj = item as Record<string, unknown>;
          return {
            id: String(obj.id ?? `${slot.key}-${idx + 1}`),
            name: String(obj.name ?? obj.filename ?? `附件-${idx + 1}`),
            size: typeof obj.size === 'number' ? obj.size : 0,
            type: String(obj.type ?? 'application/octet-stream')
          };
        }
        return {
          id: `${slot.key}-${idx + 1}`,
          name: String(item),
          size: 0,
          type: 'application/octet-stream'
        };
      });
      continue;
    }
    if (rawAttachments && typeof rawAttachments === 'object' && !Array.isArray(rawAttachments)) {
      const bucket = (rawAttachments as Record<string, unknown>)[slot.key];
      if (Array.isArray(bucket)) {
        out[slot.key] = bucket.map((item, idx) => {
          const obj = (item ?? {}) as Record<string, unknown>;
          return {
            id: String(obj.id ?? `${slot.key}-${idx + 1}`),
            name: String(obj.name ?? `附件-${idx + 1}`),
            size: typeof obj.size === 'number' ? obj.size : 0,
            type: String(obj.type ?? 'application/octet-stream')
          };
        });
        continue;
      }
    }
    out[slot.key] = [];
  }
  return out;
}

export function UniversalSurfaceEngine({
  schema,
  initialValues,
  initialSubTableRows,
  initialAttachments,
  initialRows,
  readOnly = false,
  className = '',
  onSubmit,
  onTransition,
  onSaveDraft
}: UniversalSurfaceEngineProps) {
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    buildInitialValues(schema.fields, initialValues)
  );
  const [subTablesData, setSubTablesData] = useState<Record<string, UniversalSubTableRow[]>>(() =>
    buildInitialSubTables(schema.subTables, initialSubTableRows)
  );
  const [attachmentsData, setAttachmentsData] = useState<
    Record<string, UniversalAttachmentRecord[]>
  >(() => initialAttachments ?? {});
  const [activeSubTab, setActiveSubTab] = useState<string>(schema.subTables?.[0]?.key ?? '');
  const [errorMessage, setErrorMessage] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [selectedTreeId, setSelectedTreeId] = useState<string>(
    schema.treeNodes?.[0]?.id ?? 'all'
  );
  const [treeSearch, setTreeSearch] = useState('');
  const [selectedVersionIdx, setSelectedVersionIdx] = useState(0);

  const effectiveValues = useMemo(() => {
    if (schema.temporalMode === 'effective-dated' && schema.versions && schema.versions.length > 0) {
      const activeVersion = schema.versions[selectedVersionIdx] ?? schema.versions[0];
      return { ...values, ...activeVersion.values };
    }
    return values;
  }, [schema.temporalMode, schema.versions, selectedVersionIdx, values]);

  const payload: UniversalSubmitPayload = {
    values: effectiveValues,
    subTables: subTablesData,
    attachments: attachmentsData
  };

  const visibleFields = useMemo(
    () => schema.fields.filter((f) => evaluateCondition(f.visibleWhen, effectiveValues)),
    [schema.fields, effectiveValues]
  );

  const isFieldRequired = (field: UniversalFieldSchema): boolean => {
    if (field.required) {
      return true;
    }
    if (field.requiredWhen) {
      return evaluateCondition(field.requiredWhen, effectiveValues);
    }
    return false;
  };

  const isFieldReadOnly = (field: UniversalFieldSchema): boolean => {
    if (readOnly) {
      return true;
    }
    if (field.readOnlyWhen) {
      return evaluateCondition(field.readOnlyWhen, effectiveValues);
    }
    return false;
  };

  const updateField = (key: string, nextValue: unknown) => {
    setValues((prev) => ({ ...prev, [key]: nextValue }));
    setErrorMessage('');
  };

  const updateSubCell = (subKey: string, rowId: string, colKey: string, nextValue: string | number) => {
    setSubTablesData((prev) => {
      const rows = prev[subKey] ?? [];
      return {
        ...prev,
        [subKey]: rows.map((row) => (row.id === rowId ? { ...row, [colKey]: nextValue } : row))
      };
    });
  };

  const handleAddSubRow = (sub: UniversalSubTableSchema) => {
    setSubTablesData((prev) => {
      const current = prev[sub.key] ?? [];
      if (typeof sub.maxRows === 'number' && current.length >= sub.maxRows) {
        return prev;
      }
      return {
        ...prev,
        [sub.key]: [...current, createEmptySubRow(sub, current.length)]
      };
    });
  };

  const handleRemoveSubRow = (sub: UniversalSubTableSchema, rowId: string) => {
    setSubTablesData((prev) => {
      const current = prev[sub.key] ?? [];
      const min = Math.max(0, sub.minRows ?? 1);
      if (current.length <= min) {
        return prev;
      }
      return {
        ...prev,
        [sub.key]: current.filter((row) => row.id !== rowId)
      };
    });
  };

  const handleUploadAttachments = (slot: UniversalAttachmentSchema, files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    const maxCount = slot.maxCount ?? 10;
    setAttachmentsData((prev) => {
      const current = prev[slot.key] ?? [];
      const added: UniversalAttachmentRecord[] = Array.from(files).map((file, idx) => ({
        id: `${slot.key}-${Date.now()}-${idx}`,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream'
      }));
      return {
        ...prev,
        [slot.key]: [...current, ...added].slice(0, maxCount)
      };
    });
    setErrorMessage('');
  };

  const handleRemoveAttachment = (slotKey: string, attId: string) => {
    setAttachmentsData((prev) => ({
      ...prev,
      [slotKey]: (prev[slotKey] ?? []).filter((item) => item.id !== attId)
    }));
  };

  const validateAndSubmit = () => {
    for (const field of visibleFields) {
      if (!isFieldRequired(field)) {
        continue;
      }
      const val = effectiveValues[field.key];
      const missing =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '');
      if (missing) {
        setErrorMessage(`请填写${resolveFieldLabel(field.key, field)}`);
        return;
      }
    }
    if (schema.attachments) {
      for (const att of schema.attachments) {
        if (att.required && (attachmentsData[att.key] ?? []).length === 0) {
          setErrorMessage(`请上传${att.label}`);
          return;
        }
      }
    }
    setErrorMessage('');
    setNoticeMessage('已保存');
    onSubmit?.(payload);
  };

  const renderFieldInput = (field: UniversalFieldSchema) => {
    const disabled = isFieldReadOnly(field);
    const value = effectiveValues[field.key];
    const resolvedLabel = resolveFieldLabel(field.key, field);
    if (field.type === 'select') {
      return (
        <Select
          value={String(value ?? '')}
          disabled={disabled}
          onChange={(e) => updateField(field.key, e.target.value)}
        >
          <option value="">请选择</option>
          {(field.options ?? []).map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </Select>
      );
    }
    if (field.type === 'boolean') {
      return (
        <Select
          value={value ? 'true' : 'false'}
          disabled={disabled}
          onChange={(e) => updateField(field.key, e.target.value === 'true')}
        >
          <option value="true">是</option>
          <option value="false">否</option>
        </Select>
      );
    }
    if (field.type === 'number') {
      return (
        <Input
          type="number"
          value={value === undefined || value === null ? '' : String(value)}
          disabled={disabled}
          placeholder={field.placeholder || `请输入${resolvedLabel}`}
          onChange={(e) => updateField(field.key, e.target.value === '' ? '' : Number(e.target.value))}
        />
      );
    }
    if (field.type === 'date') {
      return (
        <Input
          type="date"
          value={String(value ?? '')}
          disabled={disabled}
          onChange={(e) => updateField(field.key, e.target.value)}
        />
      );
    }
    const textValue = value === undefined || value === null || value === 0 ? '' : String(value);
    return (
      <Input
        type="text"
        value={textValue}
        disabled={disabled}
        placeholder={field.placeholder || `请输入${resolvedLabel}`}
        onChange={(e) => updateField(field.key, e.target.value)}
      />
    );
  };

  const renderFieldsGrid = () => (
    <FormGrid columns={3}>
      {visibleFields.map((field) => (
        <FormField
          key={field.key}
          label={resolveFieldLabel(field.key, field)}
          required={isFieldRequired(field)}
        >
          {renderFieldInput(field)}
        </FormField>
      ))}
    </FormGrid>
  );

  const renderAttachmentsSection = () => {
    if (!schema.attachments || schema.attachments.length === 0) {
      return null;
    }
    return (
      <div className="space-y-4">
        {schema.attachments.map((slot) => {
          const files = attachmentsData[slot.key] ?? [];
          return (
            <div
              key={slot.key}
              className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4"
            >
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[14px] font-medium text-[var(--text-primary)]">
                  <Paperclip className="h-4 w-4 text-[var(--text-secondary)]" />
                  <span>{slot.label}</span>
                  {slot.required && <span className="text-rose-500">*</span>}
                </div>
                {!readOnly && (
                  <label className="inline-flex h-[var(--control-height)] cursor-pointer items-center gap-1.5 rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>选择文件</span>
                    <input
                      type="file"
                      className="hidden"
                      multiple={(slot.maxCount ?? 10) > 1}
                      accept={slot.accept}
                      onChange={(e) => {
                        handleUploadAttachments(slot, e.target.files);
                        e.target.value = '';
                      }}
                    />
                  </label>
                )}
              </div>
              {files.length === 0 ? (
                <div className="text-[12px] text-[var(--text-secondary)]">暂无附件</div>
              ) : (
                <div className="space-y-2">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between gap-2 rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-card)] px-3 py-2 text-[13px]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[var(--brand-primary)]" />
                        <span className="truncate text-[var(--text-primary)]">{file.name}</span>
                        <span className="shrink-0 text-[12px] text-[var(--text-secondary)] tabular-nums">
                          {formatBytes(file.size)}
                        </span>
                      </div>
                      {!readOnly && (
                        <Button
                          variant="danger-link"
                          onClick={() => handleRemoveAttachment(slot.key, file.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          移除
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const renderSubTable = (sub: UniversalSubTableSchema) => {
    const rows = subTablesData[sub.key] ?? [];
    const columns: EditableSubTableColumn<UniversalSubTableRow>[] = sub.columns.map((col) => ({
      key: col.key,
      title: resolveFieldLabel(col.key, col),
      width: col.width,
      align: col.type === 'number' ? 'right' : 'left',
      render: (row) => {
        if (col.type === 'select') {
          return (
            <Select
              value={String(row[col.key] ?? '')}
              disabled={readOnly}
              onChange={(e) => updateSubCell(sub.key, row.id, col.key, e.target.value)}
            >
              {(col.options ?? []).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>
          );
        }
        return (
          <Input
            type={col.type === 'number' ? 'number' : 'text'}
            value={String(row[col.key] ?? '')}
            disabled={readOnly}
            onChange={(e) =>
              updateSubCell(
                sub.key,
                row.id,
                col.key,
                col.type === 'number' ? Number(e.target.value || 0) : e.target.value
              )
            }
          />
        );
      }
    }));

    const summaryNode =
      sub.summaryKey && rows.length > 0 ? (
        <span className="text-[13px] font-medium text-[var(--text-primary)] tabular-nums">
          {sub.summaryLabel || '合计'}:{' '}
          {rows.reduce((acc, row) => acc + Number(row[sub.summaryKey!] || 0), 0)}
        </span>
      ) : undefined;

    return (
      <EditableSubTable
        meta={{ id: 'editable-subtable', entity: schema.key, surface: 'section' }}
        columns={columns}
        rows={rows}
        minRows={sub.minRows ?? 1}
        maxRows={sub.maxRows}
        onAddRow={() => handleAddSubRow(sub)}
        onRemoveRow={(id) => handleRemoveSubRow(sub, id)}
        summary={summaryNode}
      />
    );
  };

  if (schema.topology === '1:1' && initialRows) {
    return (
      <DomainCrudPage
        title={schema.label}
        entityLabel={schema.label}
        columns={{
          title: '名称',
          category: '分类',
          owner: '负责人',
          metric: '指标',
          status: '状态',
          updatedAt: '更新时间',
          remark: '备注'
        }}
        rows={initialRows}
        readOnly={readOnly}
      />
    );
  }

  if (schema.topology === 'tree') {
    const rows = initialRows ?? [];
    const filtered =
      selectedTreeId === 'all' || selectedTreeId === '__all__'
        ? rows
        : rows.filter((row) => row.category === selectedTreeId || row.title === selectedTreeId);
    const cols: ColumnDef<DomainCrudRow>[] = [
      {
        key: 'code',
        title: '编号',
        sortable: true,
        render: (row) => <span className="font-mono text-[12px] text-[var(--brand-primary)]">{row.code}</span>
      },
      { key: 'title', title: '名称', sortable: true, render: (row) => row.title },
      { key: 'owner', title: '负责人', sortable: true, render: (row) => row.owner },
      { key: 'status', title: '状态', sortable: true, render: (row) => <StatusBadge status={row.status} /> }
    ];
    return (
      <TreeTableShell
        meta={{ id: 'tree-table', entity: schema.key, surface: 'page' }}
        title={schema.label}
        treeNodes={schema.treeNodes ?? []}
        selectedTreeId={selectedTreeId}
        onSelectTreeNode={setSelectedTreeId}
        treeSearchValue={treeSearch}
        onTreeSearchChange={setTreeSearch}
        className={className}
      >
        <DataTable columns={cols} data={filtered} />
      </TreeTableShell>
    );
  }

  if (schema.topology === 'batch-aggregation') {
    const rows = initialRows ?? [];
    const groupMap = new Map<string, BatchGroupSummaryRow>();
    for (const row of rows) {
      const key = row.category || '未分组';
      const existing = groupMap.get(key) ?? { id: key, groupKey: key, count: 0, total: 0 };
      const numeric = Number(String(row.metric ?? '').replace(/[^\d.-]/g, '')) || 0;
      existing.count += 1;
      existing.total += numeric;
      groupMap.set(key, existing);
    }
    const summaryRows = Array.from(groupMap.values());
    const summaryCols: ColumnDef<BatchGroupSummaryRow>[] = [
      { key: 'groupKey', title: '分组', sortable: true, render: (row) => row.groupKey },
      { key: 'count', title: '记录数', sortable: true, render: (row) => <span className="tabular-nums">{row.count}</span> },
      { key: 'total', title: '汇总值', sortable: true, render: (row) => <span className="tabular-nums">{row.total}</span> }
    ];
    return (
      <div className={`flex flex-col gap-[var(--layout-gap)] ${className}`}>
        <PageHeader title={schema.label} />
        <DataTable columns={summaryCols} data={summaryRows} />
      </div>
    );
  }

  if (schema.topology === '1:N:M' && schema.subTables && schema.subTables.length > 0) {
    const headerMeta: DetailMetaItem[] = visibleFields.slice(0, 6).map((field) => ({
      label: resolveFieldLabel(field.key, field),
      value: formatCellValue(effectiveValues[field.key])
    }));
    const tabs: DetailTabItem[] = schema.subTables.map((sub) => ({
      key: sub.key,
      label: sub.label,
      badge: (subTablesData[sub.key] ?? []).length,
      content: renderSubTable(sub)
    }));
    if (schema.attachments && schema.attachments.length > 0) {
      tabs.push({
        key: '__attachments',
        label: '附件资料',
        content: renderAttachmentsSection()
      });
    }
    return (
      <AdvancedDetailShell
        meta={{ id: 'advanced-detail', entity: schema.key, surface: 'page' }}
        title={schema.label}
        backHref={schema.backHref}
        statusBadge={
          typeof effectiveValues.status === 'string' && effectiveValues.status ? (
            <StatusBadge status={effectiveValues.status} />
          ) : undefined
        }
        headerMeta={headerMeta}
        tabs={tabs}
        activeTabKey={activeSubTab || tabs[0]?.key}
        onTabChange={setActiveSubTab}
        className={className}
      />
    );
  }

  const sections: FormSectionSpec[] = [
    {
      id: 'base',
      title: '基础信息',
      content: renderFieldsGrid()
    }
  ];

  if (schema.subTables && schema.subTables.length > 0) {
    for (const sub of schema.subTables) {
      sections.push({
        id: sub.key,
        title: sub.label,
        content: renderSubTable(sub)
      });
    }
  }

  if (schema.attachments && schema.attachments.length > 0) {
    sections.push({
      id: 'attachments',
      title: '附件上传',
      content: renderAttachmentsSection()
    });
  }

  if (schema.temporalMode === 'effective-dated' && schema.versions && schema.versions.length > 0) {
    sections.push({
      id: 'versions',
      title: '生效版本',
      content: (
        <div className="flex flex-wrap gap-2">
          {schema.versions.map((ver, idx) => (
            <Button
              key={ver.version}
              variant={idx === selectedVersionIdx ? 'primary' : 'default'}
              onClick={() => setSelectedVersionIdx(idx)}
            >
              {ver.version}
            </Button>
          ))}
        </div>
      )
    });
  }

  return (
    <FormPageShell
      meta={{ id: 'form-master-detail', entity: schema.key, surface: 'page' }}
      title={schema.label}
      backHref={schema.backHref}
      statusBadge={
        typeof effectiveValues.status === 'string' && effectiveValues.status ? (
          <StatusBadge status={effectiveValues.status} />
        ) : undefined
      }
      errorBanner={
        errorMessage ? (
          <div className="rounded-[8px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] text-rose-700">
            {errorMessage}
          </div>
        ) : noticeMessage ? (
          <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-700">
            {noticeMessage}
          </div>
        ) : undefined
      }
      sections={sections}
      footerActions={
        <>
          {onSaveDraft && !readOnly && (
            <Button onClick={() => onSaveDraft(payload)}>保存草稿</Button>
          )}
          {schema.transitions?.map((tr) => {
            const allowed = evaluateCondition(tr.guardWhen, effectiveValues);
            return (
              <Button
                key={tr.key}
                variant={tr.variant ?? 'default'}
                disabled={!allowed || readOnly}
                onClick={() => onTransition?.(tr, payload)}
              >
                {tr.label}
              </Button>
            );
          })}
          {!readOnly && (
            <Button variant="primary" onClick={validateAndSubmit}>
              提交保存
            </Button>
          )}
        </>
      }
      className={className}
    />
  );
}

type EntityViewMode = 'list' | 'create' | 'edit' | 'detail';

const DASHBOARD_CAPABILITIES = new Set<string>([
  'dashboard-analytics',
  'report-analytics',
  'dashboard-workbench'
]);

function isDashboardRoute(
  routeEntry: BlueprintPcRouteEntry | undefined,
  currentRoute: string
): boolean {
  const normalized = normalizeRoutePath(currentRoute).toLowerCase();
  if (normalized === '/dashboard') {
    return true;
  }
  const cap = String(routeEntry?.templateCapability ?? '').trim().toLowerCase();
  const arch = String(routeEntry?.archetypeId ?? '').trim().toLowerCase();
  return DASHBOARD_CAPABILITIES.has(cap) || DASHBOARD_CAPABILITIES.has(arch);
}

function isApprovalsRoute(
  routeEntry: BlueprintPcRouteEntry | undefined,
  currentRoute: string
): boolean {
  const normalized = normalizeRoutePath(currentRoute).toLowerCase();
  if (normalized === '/approvals') {
    return true;
  }
  const cap = String(routeEntry?.templateCapability ?? '').trim().toLowerCase();
  return cap === 'agent-approvals';
}

export function BlueprintEntityPage({
  entityKey,
  route
}: {
  entityKey: string;
  route?: string;
}) {
  const pathname = usePathname();
  const toast = useToast();
  const bundle = ACTIVE_BLUEPRINT_BUNDLE;
  const store = useMemo(() => getSharedBlueprintStore(bundle), [bundle]);
  const currentRoute = route || pathname || '';

  if (!bundle || !store) {
    return (
      <div className="flex flex-col gap-[var(--layout-gap)]">
        <PageHeader title={entityKey} />
        <Card>
          <div className="py-8 text-center text-[14px] text-[var(--text-secondary)]">
            当前未加载蓝图实例数据
          </div>
        </Card>
      </div>
    );
  }

  const routeEntry = findRouteEntry(bundle.pcRoutes, entityKey, currentRoute);
  if (isDashboardRoute(routeEntry, currentRoute)) {
    return <BlueprintOverviewPage />;
  }
  if (isApprovalsRoute(routeEntry, currentRoute)) {
    return <BlueprintApprovalCenterPage bundle={bundle} store={store} toast={toast} />;
  }

  return (
    <BlueprintEntityPageInner
      entityKey={entityKey}
      currentRoute={currentRoute}
      bundle={bundle}
      store={store}
      toast={toast}
    />
  );
}

function BlueprintEntityPageInner({
  entityKey,
  currentRoute,
  bundle,
  store,
  toast
}: {
  entityKey: string;
  currentRoute: string;
  bundle: ActiveBlueprintBundle;
  store: BlueprintRuntimeStore;
  toast: ReturnType<typeof useToast>;
}) {
  const snapshot = useBlueprintStore(store);
  const [viewMode, setViewMode] = useState<EntityViewMode>('list');
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('__all__');
  const [selectedTreeId, setSelectedTreeId] = useState('__all__');
  const [treeSearch, setTreeSearch] = useState('');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [formValues, setFormValues] = useState<Record<string, unknown>>({});
  const [formSubTables, setFormSubTables] = useState<Record<string, UniversalSubTableRow[]>>({});
  const [formAttachments, setFormAttachments] = useState<
    Record<string, UniversalAttachmentRecord[]>
  >({});
  const [formError, setFormError] = useState('');
  const [wizardStep, setWizardStep] = useState(0);
  const [settingsTab, setSettingsTab] = useState('basic');

  const matchingPcRoute = useMemo(
    () => findRouteEntry(bundle.pcRoutes, entityKey, currentRoute),
    [bundle.pcRoutes, entityKey, currentRoute]
  );
  const entityLabel = matchingPcRoute?.title || bundle.entityLabels[entityKey] || entityKey;
  const surfaceEntry = useMemo(
    () =>
      bundle.surfaceManifest.find((item) => item.surface === 'pc' && item.entityId === entityKey) ||
      bundle.surfaceManifest.find((item) => item.entityId === entityKey),
    [bundle.surfaceManifest, entityKey]
  );
  const stateMachine = useMemo(
    () => bundle.findStateMachine(entityKey),
    [bundle, entityKey]
  );
  const listArchetype = useMemo<ListArchetype>(
    () => resolveListArchetype(matchingPcRoute, surfaceEntry, entityKey, stateMachine),
    [matchingPcRoute, surfaceEntry, entityKey, stateMachine]
  );
  const createButtonLabel = useMemo(
    () => resolveCreateButtonLabel(matchingPcRoute, surfaceEntry, entityLabel),
    [matchingPcRoute, surfaceEntry, entityLabel]
  );
  const defaultDisplayMode: 'table' | 'kanban' | 'card-grid' =
    listArchetype === 'kanban'
      ? 'kanban'
      : listArchetype === 'card-grid'
        ? 'card-grid'
        : 'table';
  const [displayMode, setDisplayMode] = useState<'table' | 'kanban' | 'card-grid'>(
    defaultDisplayMode
  );

  const rawRecords = snapshot.records[entityKey] ?? [];
  const activeRecord = useMemo(
    () => (activeRecordId ? rawRecords.find((r) => r.id === activeRecordId) ?? null : null),
    [activeRecordId, rawRecords]
  );
  const isRouteUnauthorized = Boolean(
    matchingPcRoute &&
      Array.isArray(matchingPcRoute.roles) &&
      matchingPcRoute.roles.length > 0 &&
      snapshot.activeRole &&
      !matchingPcRoute.roles.includes(snapshot.activeRole)
  );
  const canCreate = useMemo(
    () => canRolePerformEntityAction(bundle.permissions, snapshot.activeRole, entityKey, 'create'),
    [bundle.permissions, snapshot.activeRole, entityKey]
  );
  const canUpdate = useMemo(
    () => canRolePerformEntityAction(bundle.permissions, snapshot.activeRole, entityKey, 'update'),
    [bundle.permissions, snapshot.activeRole, entityKey]
  );
  const canDelete = useMemo(
    () => canRolePerformEntityAction(bundle.permissions, snapshot.activeRole, entityKey, 'delete'),
    [bundle.permissions, snapshot.activeRole, entityKey]
  );

  const statusEnumOptions = useMemo(() => {
    const defined = bundle.statusEnums[entityKey];
    if (Array.isArray(defined) && defined.length > 0) {
      return defined.map((item) => ({
        value: item.id,
        label:
          item.label && item.label !== item.id
            ? item.label
            : resolveStatusLabel(entityKey, item.id, bundle)
      }));
    }
    const unique = new Set<string>();
    for (const row of rawRecords) {
      if (typeof row.status === 'string' && row.status.trim()) {
        unique.add(row.status.trim());
      }
    }
    return Array.from(unique).map((st) => ({
      value: st,
      label: resolveStatusLabel(entityKey, st, bundle)
    }));
  }, [bundle, entityKey, rawRecords]);

  const entityFieldLabels = bundle.entityFieldLabels?.[entityKey];

  const subTableSchemas = useMemo<UniversalSubTableSchema[]>(() => {
    const rawSubs = surfaceEntry?.subTables ?? [];
    return rawSubs.map((sub, idx) => {
      const key = normalizeSubTableKey(sub, idx);
      const label = normalizeSubTableLabel(sub, key);
      const sampleRows: Record<string, unknown>[] = [];
      for (const rec of rawRecords) {
        if (Array.isArray(rec[key]) && rec[key].length > 0) {
          sampleRows.push(...(rec[key] as Record<string, unknown>[]));
          break;
        }
      }
      return {
        key,
        label,
        minRows: 0,
        columns: normalizeSubTableColumns(sub, sampleRows, entityFieldLabels)
      };
    });
  }, [surfaceEntry?.subTables, rawRecords, entityFieldLabels]);

  const subTableKeys = useMemo(
    () => subTableSchemas.map((s) => s.key),
    [subTableSchemas]
  );

  const attachmentSchemas = useMemo<UniversalAttachmentSchema[]>(() => {
    const rawAtts = surfaceEntry?.attachments ?? [];
    return rawAtts.map((att, idx) => {
      const key = String(att.id ?? att.key ?? `att_${idx + 1}`);
      const label = String(att.label ?? att.name ?? key);
      return {
        key,
        label,
        required: Boolean(att.required),
        accept: Array.isArray(att.acceptedTypes) ? att.acceptedTypes.join(',') : undefined,
        maxCount: 10
      };
    });
  }, [surfaceEntry?.attachments]);

  const entityFieldKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const row of rawRecords) {
      for (const [key, val] of Object.entries(row)) {
        if (HIDDEN_FIELD_KEYS.has(key)) {
          continue;
        }
        if (subTableKeys.includes(key)) {
          continue;
        }
        if (Array.isArray(val) && val.length > 0 && typeof val[0] === 'object') {
          continue;
        }
        if (val && typeof val === 'object' && !Array.isArray(val)) {
          continue;
        }
        keys.add(key);
      }
    }
    if (keys.size === 0) {
      ['title', 'category', 'owner', 'status', 'remark'].forEach((k) => keys.add(k));
    }
    return Array.from(keys);
  }, [rawRecords, subTableKeys]);

  const fieldSchemas = useMemo<UniversalFieldSchema[]>(() => {
    const sample = rawRecords[0] ?? {};
    return entityFieldKeys
      .filter((k) => k !== 'status')
      .map((key) => {
        const type = inferFieldType(key, sample[key]);
        return {
          key,
          label: getFieldLabel(key, entityFieldLabels),
          type,
          required: key === 'title' || key === 'name'
        };
      });
  }, [entityFieldKeys, rawRecords, entityFieldLabels]);

  const formArchetype = useMemo<FormArchetype>(
    () => resolveFormArchetype(matchingPcRoute, surfaceEntry, entityKey, fieldSchemas.length),
    [matchingPcRoute, surfaceEntry, entityKey, fieldSchemas.length]
  );

  const isTreeTopology = listArchetype === 'tree';
  const groupField = useMemo(() => resolveGroupField(rawRecords), [rawRecords]);
  const treeNodes = useMemo(
    () => (isTreeTopology ? buildTreeNodesFromRecords(rawRecords, groupField) : []),
    [isTreeTopology, rawRecords, groupField]
  );

  const filteredRecords = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const matchingTreeIds = new Set<string>();
    if (isTreeTopology && selectedTreeId !== '__all__') {
      matchingTreeIds.add(selectedTreeId);
      let expanded = true;
      while (expanded) {
        expanded = false;
        for (const candidate of rawRecords) {
          const candidateId = String(candidate.id ?? '').trim();
          if (!candidateId || matchingTreeIds.has(candidateId)) {
            continue;
          }
          const isChild = Object.entries(candidate).some(([fieldKey, fieldVal]) => {
            if (!/^parent.*id$/i.test(fieldKey) && fieldKey !== groupField) {
              return false;
            }
            const refId = String(fieldVal ?? '').trim();
            return refId.length > 0 && matchingTreeIds.has(refId);
          });
          if (isChild) {
            matchingTreeIds.add(candidateId);
            expanded = true;
          }
        }
      }
    }
    return rawRecords.filter((row) => {
      if (isTreeTopology && selectedTreeId !== '__all__') {
        const rowId = String(row.id ?? '').trim();
        const rowCode = String(row.code ?? '').trim();
        const rowGroup = String(row[groupField] ?? '未分类').trim() || '未分类';
        const matchesParentField = Object.entries(row).some(([fieldKey, fieldVal]) => {
          if (!/^parent.*id$/i.test(fieldKey)) {
            return false;
          }
          const refId = String(fieldVal ?? '').trim();
          return refId.length > 0 && matchingTreeIds.has(refId);
        });
        if (
          !matchingTreeIds.has(rowId) &&
          !(rowCode && matchingTreeIds.has(rowCode)) &&
          !matchingTreeIds.has(rowGroup) &&
          !matchesParentField
        ) {
          return false;
        }
      }
      if (statusFilter !== '__all__' && String(row.status ?? '') !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return Object.values(row).some((val) =>
        typeof val === 'string' || typeof val === 'number'
          ? String(val).toLowerCase().includes(q)
          : false
      );
    });
  }, [rawRecords, isTreeTopology, selectedTreeId, groupField, statusFilter, keyword]);

  const kpis = useMemo<KpiMetric[]>(() => {
    const statusBuckets = statusEnumOptions.slice(0, 2);
    const bucket1 = statusBuckets[0];
    const bucket2 = statusBuckets[1];
    const bucket1Count = bucket1
      ? rawRecords.filter((r) => String(r.status ?? '') === bucket1.value).length
      : rawRecords.filter((r) => isPendingApprovalStatus(String(r.status ?? ''))).length;
    const bucket2Count = bucket2
      ? rawRecords.filter((r) => String(r.status ?? '') === bucket2.value).length
      : Math.max(0, rawRecords.length - bucket1Count);
    const childTotal = rawRecords.reduce((acc, rec) => acc + countChildItems(rec, subTableKeys), 0);

    return [
      { label: '记录总数', value: rawRecords.length },
      { label: bucket1?.label || '待审批', value: bucket1Count },
      { label: bucket2?.label || '其他状态', value: bucket2Count },
      { label: '关联明细数', value: childTotal }
    ];
  }, [rawRecords, statusEnumOptions, subTableKeys]);

  const segmentedOptions = useMemo<SegmentedFilterOption[]>(() => {
    const opts: SegmentedFilterOption[] = [
      { value: '__all__', label: '全部', count: rawRecords.length }
    ];
    for (const item of statusEnumOptions.slice(0, 7)) {
      const count = rawRecords.filter((r) => String(r.status ?? '') === item.value).length;
      opts.push({ value: item.value, label: item.label, count });
    }
    return opts;
  }, [rawRecords, statusEnumOptions]);

  const openCreateView = () => {
    setActiveRecordId(null);
    setFormValues(buildInitialValues(fieldSchemas));
    setFormSubTables(buildInitialSubTables(subTableSchemas));
    const emptyAtts: Record<string, UniversalAttachmentRecord[]> = {};
    for (const slot of attachmentSchemas) {
      emptyAtts[slot.key] = [];
    }
    setFormAttachments(emptyAtts);
    setFormError('');
    setWizardStep(0);
    setSettingsTab('basic');
    setViewMode('create');
  };

  const openEditView = (record: BlueprintRecord) => {
    setActiveRecordId(record.id);
    setFormValues(buildInitialValues(fieldSchemas, record));
    const seedSubs: Record<string, UniversalSubTableRow[]> = {};
    for (const sub of subTableSchemas) {
      const raw = record[sub.key];
      if (Array.isArray(raw)) {
        seedSubs[sub.key] = raw.map((item, idx) => {
          const obj = (item ?? {}) as Record<string, unknown>;
          const mapped: UniversalSubTableRow = { id: String(obj.id ?? `${sub.key}-${idx + 1}`) };
          for (const col of sub.columns) {
            mapped[col.key] =
              col.type === 'number'
                ? Number(obj[col.key] ?? 0)
                : String(obj[col.key] ?? '');
          }
          return mapped;
        });
      }
    }
    setFormSubTables(buildInitialSubTables(subTableSchemas, seedSubs));
    setFormAttachments(normalizeAttachmentsFromRecord(record, attachmentSchemas));
    setFormError('');
    setWizardStep(0);
    setSettingsTab('basic');
    setViewMode('edit');
  };

  const openDetailView = (record: BlueprintRecord) => {
    setActiveRecordId(record.id);
    setViewMode('detail');
  };

  const backToList = () => {
    setFormError('');
    setViewMode('list');
  };

  const handleSaveForm = () => {
    const visibleFormFields = fieldSchemas.filter((f) => evaluateCondition(f.visibleWhen, formValues));
    const validationErr = validateBlueprintFormBatch(
      visibleFormFields,
      formValues,
      viewMode === 'create'
    );
    if (validationErr) {
      setFormError(validationErr);
      toast.error(validationErr);
      return;
    }

    const draft: Record<string, unknown> = { ...formValues };
    for (const sub of subTableSchemas) {
      draft[sub.key] = formSubTables[sub.key] ?? [];
    }
    const flatAttachments: Array<Record<string, unknown>> = [];
    for (const slot of attachmentSchemas) {
      const files = formAttachments[slot.key] ?? [];
      draft[slot.key] = files;
      for (const file of files) {
        flatAttachments.push({ ...file, slot: slot.key });
      }
    }
    if (flatAttachments.length > 0) {
      draft.attachments = flatAttachments;
    }

    if (viewMode === 'create') {
      const result = store.createRecord(entityKey, draft);
      if (!result.ok) {
        setFormError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setViewMode('list');
      return;
    }

    if (viewMode === 'edit' && activeRecordId) {
      const result = store.updateRecord(entityKey, activeRecordId, draft);
      if (!result.ok) {
        setFormError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setViewMode('list');
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTargetId) {
      return;
    }
    const result = store.deleteRecord(entityKey, deleteTargetId);
    setDeleteTargetId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    if (activeRecordId === deleteTargetId) {
      setActiveRecordId(null);
      setViewMode('list');
    }
  };

  const handleDecision = (id: string, decision: 'approved' | 'rejected') => {
    const result = store.decideApproval(entityKey, id, decision);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
  };

  const handleTransition = (id: string, toStatus: string) => {
    const result = store.transitionRecord(entityKey, id, toStatus);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
  };

  const handleUploadFormAttachment = (slot: UniversalAttachmentSchema, files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    setFormAttachments((prev) => {
      const current = prev[slot.key] ?? [];
      const added: UniversalAttachmentRecord[] = Array.from(files).map((file, idx) => ({
        id: `${slot.key}-${Date.now()}-${idx}`,
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream'
      }));
      return {
        ...prev,
        [slot.key]: [...current, ...added]
      };
    });
    setFormError('');
  };

  const listColumns = useMemo<ColumnDef<BlueprintRecord>[]>(() => {
    const rawPrimaryCodeKey = findPrimaryCodeKey(entityFieldKeys);
    const nonCodeCandidates = entityFieldKeys.filter(
      (k) => k !== 'status' && !CODE_FIELD_SET.has(k)
    );
    const firstCandidateKey = nonCodeCandidates[0];
    const firstCandidateLabel = firstCandidateKey
      ? clampUiLabel(getFieldLabel(firstCandidateKey, entityFieldLabels), 8)
      : '';
    const promoteFirstCodeCol =
      !rawPrimaryCodeKey &&
      Boolean(firstCandidateKey) &&
      /(?:编号|单号|编码)$/.test(firstCandidateLabel);

    const primaryCodeKey = rawPrimaryCodeKey ?? (promoteFirstCodeCol ? firstCandidateKey : null);
    const codeKey = primaryCodeKey ?? 'id';
    const codeTitle = primaryCodeKey
      ? clampUiLabel(getFieldLabel(primaryCodeKey, entityFieldLabels), 8)
      : '编号';

    const cols: ColumnDef<BlueprintRecord>[] = [
      {
        key: codeKey,
        title: codeTitle,
        sortable: true,
        render: (row) => (
          <button
            type="button"
            onClick={() => openDetailView(row)}
            className="block max-w-[140px] cursor-pointer truncate font-mono text-[12px] text-[var(--brand-primary)] hover:underline"
          >
            {formatCellValue(primaryCodeKey ? row[primaryCodeKey] || row.id : row.id)}
          </button>
        )
      }
    ];

    const reservedTailCount = subTableKeys.length > 0 ? 3 : 2;
    const maxMiddleCols = Math.max(1, 7 - 1 - reservedTailCount);

    const displayKeys = nonCodeCandidates
      .filter((k) => k !== primaryCodeKey)
      .slice(0, maxMiddleCols);

    for (const key of displayKeys) {
      const isTitleCol = key === 'title' || key === 'name';
      cols.push({
        key,
        title: clampUiLabel(getFieldLabel(key, entityFieldLabels), 8),
        sortable: true,
        sortValue: (row) => {
          const v = row[key];
          return typeof v === 'number' ? v : formatCellValue(v);
        },
        render: (row) => {
          const val = formatCellValue(row[key]);
          if (isTitleCol) {
            return <span className="block max-w-[180px] truncate font-medium text-[var(--text-primary)]">{val}</span>;
          }
          return <span className="block max-w-[130px] truncate text-[var(--text-primary)]">{val}</span>;
        }
      });
    }

    if (subTableKeys.length > 0) {
      cols.push({
        key: '__subCount',
        title: '明细数',
        sortable: true,
        sortValue: (row) => countChildItems(row, subTableKeys),
        render: (row) => (
          <span className="tabular-nums text-[var(--text-secondary)]">
            {countChildItems(row, subTableKeys)}
          </span>
        )
      });
    }

    cols.push({
      key: 'status',
      title: '状态',
      sortable: true,
      render: (row) => (
        <StatusBadge status={resolveStatusLabel(entityKey, String(row.status ?? ''), bundle)} />
      )
    });

    cols.push({
      key: 'updatedAt',
      title: '更新时间',
      sortable: true,
      render: (row) => (
        <span className="whitespace-nowrap tabular-nums text-[var(--text-secondary)]">
          {formatCellValue(row.updatedAt)}
        </span>
      )
    });

    return cols.slice(0, 7);
  }, [entityFieldKeys, subTableKeys, entityKey, bundle]);

  const kanbanColumns = useMemo(() => {
    if (statusEnumOptions.length > 0) {
      return statusEnumOptions.slice(0, 5);
    }
    const unique = new Set<string>();
    for (const row of rawRecords) {
      unique.add(String(row.status ?? '未分组') || '未分组');
    }
    return Array.from(unique).slice(0, 5).map((st) => ({ value: st, label: st }));
  }, [statusEnumOptions, rawRecords]);

  const cardGridMetaKeys = useMemo(
    () =>
      entityFieldKeys
        .filter((k) => k !== 'status' && k !== 'title' && k !== 'name' && !CODE_FIELD_SET.has(k))
        .slice(0, 3),
    [entityFieldKeys]
  );

  if (isRouteUnauthorized) {
    return (
      <div className="flex flex-col gap-[var(--layout-gap)]">
        <PageHeader title={entityLabel} />
        <Card title="访问受限">
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="text-[15px] font-medium text-[var(--text-primary)]">
              当前角色无权访问该模块
            </div>
            <div className="text-[13px] text-[var(--text-secondary)]">
              请在右上角切换至具备访问权限的角色后重试
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (viewMode === 'create' || viewMode === 'edit') {
    const visibleFormFields = fieldSchemas.filter((f) => evaluateCondition(f.visibleWhen, formValues));
    const sections: FormSectionSpec[] = [
      {
        id: 'basic',
        title: '基本信息',
        content: (
          <FormGrid columns={3}>
            {visibleFormFields.map((field) => {
              const fieldLabel = resolveFieldLabel(field.key, field);
              return (
              <FormField key={field.key} label={fieldLabel} required={Boolean(field.required)}>
                {field.type === 'boolean' ? (
                  <Select
                    value={formValues[field.key] ? 'true' : 'false'}
                    onChange={(e) => {
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value === 'true' }));
                      setFormError('');
                    }}
                  >
                    <option value="true">是</option>
                    <option value="false">否</option>
                  </Select>
                ) : (
                  <Input
                    type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                    min={field.type === 'number' && isNonNegativeNumberField(field.key) ? 0 : undefined}
                    maxLength={field.type === 'text' || field.type === 'textarea' ? 100 : undefined}
                    value={formValues[field.key] === undefined || formValues[field.key] === null ? '' : String(formValues[field.key])}
                    placeholder={`请输入${fieldLabel}`}
                    onChange={(e) => {
                      const nextVal =
                        field.type === 'number'
                          ? e.target.value === ''
                            ? ''
                            : Number(e.target.value)
                          : e.target.value;
                      setFormValues((prev) => ({ ...prev, [field.key]: nextVal }));
                      setFormError('');
                    }}
                  />
                )}
              </FormField>
              );
            })}
          </FormGrid>
        )
      }
    ];

    for (const sub of subTableSchemas) {
      const rows = formSubTables[sub.key] ?? [];
      const columns: EditableSubTableColumn<UniversalSubTableRow>[] = sub.columns.map((col) => ({
        key: col.key,
        title: resolveFieldLabel(col.key, col),
        align: col.type === 'number' ? 'right' : 'left',
        render: (row) => (
          <Input
            type={col.type === 'number' ? 'number' : 'text'}
            value={String(row[col.key] ?? '')}
            onChange={(e) => {
              const nextVal = col.type === 'number' ? Number(e.target.value || 0) : e.target.value;
              setFormSubTables((prev) => ({
                ...prev,
                [sub.key]: (prev[sub.key] ?? []).map((item) =>
                  item.id === row.id ? { ...item, [col.key]: nextVal } : item
                )
              }));
            }}
          />
        )
      }));
      sections.push({
        id: sub.key,
        title: sub.label,
        content: (
          <EditableSubTable
            meta={{ id: 'editable-subtable', entity: entityKey, surface: 'section' }}
            columns={columns}
            rows={rows}
            minRows={0}
            onAddRow={() => {
              setFormSubTables((prev) => ({
                ...prev,
                [sub.key]: [...(prev[sub.key] ?? []), createEmptySubRow(sub, (prev[sub.key] ?? []).length)]
              }));
            }}
            onRemoveRow={(id) => {
              setFormSubTables((prev) => ({
                ...prev,
                [sub.key]: (prev[sub.key] ?? []).filter((item) => item.id !== id)
              }));
            }}
          />
        )
      });
    }

    if (attachmentSchemas.length > 0) {
      sections.push({
        id: 'attachments',
        title: '附件材料',
        content: (
          <div className="space-y-3">
            {attachmentSchemas.map((slot) => {
              const files = formAttachments[slot.key] ?? [];
              return (
                <div
                  key={slot.key}
                  className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[14px] font-medium text-[var(--text-primary)]">
                      <Paperclip className="h-4 w-4 text-[var(--text-secondary)]" />
                      <span>{slot.label}</span>
                      {slot.required && <span className="text-rose-500">*</span>}
                    </div>
                    <label className="inline-flex h-[var(--control-height)] cursor-pointer items-center gap-1.5 rounded-[var(--control-radius)] border border-[var(--border-color)] bg-[var(--surface-card)] px-3 text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>上传附件</span>
                      <input
                        type="file"
                        className="hidden"
                        multiple
                        accept={slot.accept}
                        onChange={(e) => {
                          handleUploadFormAttachment(slot, e.target.files);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {files.length === 0 ? (
                    <div className="text-[12px] text-[var(--text-secondary)]">暂无已上传文件</div>
                  ) : (
                    <div className="space-y-1.5">
                      {files.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center justify-between rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-card)] px-3 py-1.5 text-[13px]"
                        >
                          <span className="truncate text-[var(--text-primary)]">{file.name}</span>
                          <Button
                            variant="danger-link"
                            onClick={() =>
                              setFormAttachments((prev) => ({
                                ...prev,
                                [slot.key]: (prev[slot.key] ?? []).filter((f) => f.id !== file.id)
                              }))
                            }
                          >
                            移除
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      });
    }

    const formTitle = viewMode === 'create' ? createButtonLabel : `编辑${clampUiLabel(entityLabel, 6)}`;
    const errorBannerNode = formError ? (
      <div className="rounded-[8px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] text-rose-700">
        {formError}
      </div>
    ) : undefined;

    if (formArchetype === 'wizard' && viewMode === 'create') {
      const splitPoint = Math.ceil(visibleFormFields.length / 2);
      const firstBatch = visibleFormFields.slice(0, splitPoint);
      const secondBatch = visibleFormFields.slice(splitPoint);
      const wizardSteps: WizardStepItem[] = [
        { key: 'basic', title: '基础信息' },
        { key: 'details', title: '明细与规则' },
        { key: 'confirm', title: '确认提交' }
      ];
      const safeStep = Math.min(Math.max(wizardStep, 0), wizardSteps.length - 1);

      const renderBatchGrid = (batch: UniversalFieldSchema[]) => (
        <FormGrid columns={2}>
          {batch.map((field) => {
            const fieldLabel = resolveFieldLabel(field.key, field);
            return (
              <FormField key={field.key} label={fieldLabel} required={Boolean(field.required)}>
                {field.type === 'boolean' ? (
                  <Select
                    value={formValues[field.key] ? 'true' : 'false'}
                    onChange={(e) => {
                      setFormValues((prev) => ({ ...prev, [field.key]: e.target.value === 'true' }));
                      setFormError('');
                    }}
                  >
                    <option value="true">是</option>
                    <option value="false">否</option>
                  </Select>
                ) : (
                  <Input
                    type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
                    min={field.type === 'number' && isNonNegativeNumberField(field.key) ? 0 : undefined}
                    maxLength={field.type === 'text' || field.type === 'textarea' ? 100 : undefined}
                    value={
                      formValues[field.key] === undefined || formValues[field.key] === null
                        ? ''
                        : String(formValues[field.key])
                    }
                    placeholder={`请输入${fieldLabel}`}
                    onChange={(e) => {
                      const nextVal =
                        field.type === 'number'
                          ? e.target.value === ''
                            ? ''
                            : Number(e.target.value)
                          : e.target.value;
                      setFormValues((prev) => ({ ...prev, [field.key]: nextVal }));
                      setFormError('');
                    }}
                  />
                )}
              </FormField>
            );
          })}
        </FormGrid>
      );

      const handleAdvanceWizard = (targetStep: number) => {
        if (targetStep <= safeStep) {
          setFormError('');
          setWizardStep(targetStep);
          return;
        }
        if (targetStep > safeStep + 1) {
          const err = '请按步骤依次完成当前阶段';
          setFormError(err);
          toast.error(err);
          return;
        }
        const batchToCheck = safeStep === 0 ? firstBatch : secondBatch;
        const requirePrimary = safeStep === 0 && viewMode === 'create';
        const stepErr = validateBlueprintFormBatch(batchToCheck, formValues, requirePrimary);
        if (stepErr) {
          setFormError(stepErr);
          toast.error(stepErr);
          return;
        }
        setFormError('');
        setWizardStep(targetStep);
      };

      return (
        <StepWizardShell
          meta={{ id: 'step-wizard', entity: entityKey, surface: 'page' }}
          title={formTitle}
          steps={wizardSteps}
          currentIndex={safeStep}
          onStepClick={(idx) => handleAdvanceWizard(idx)}
          headerExtra={
            <Button onClick={backToList}>
              <ArrowLeft className="h-3.5 w-3.5" />
              返回列表
            </Button>
          }
          errorBanner={undefined}
          footerLeft={<Button onClick={backToList}>取消</Button>}
          footerActions={
            <>
              {safeStep > 0 && (
                <Button onClick={() => setWizardStep(safeStep - 1)}>上一步</Button>
              )}
              {safeStep < wizardSteps.length - 1 ? (
                <Button variant="primary" onClick={() => handleAdvanceWizard(safeStep + 1)}>
                  下一步
                </Button>
              ) : (
                <Button variant="primary" onClick={handleSaveForm}>
                  提交保存
                </Button>
              )}
            </>
          }
        >
          {safeStep === 0 && renderBatchGrid(firstBatch)}
          {safeStep === 1 && (
            <div className="space-y-6">
              {secondBatch.length > 0 && renderBatchGrid(secondBatch)}
              {sections.slice(1).map((sec) => (
                <div key={sec.id} className="space-y-3">
                  <div className="text-[14px] font-semibold text-[var(--text-primary)]">{sec.title}</div>
                  {sec.content}
                </div>
              ))}
            </div>
          )}
          {safeStep === 2 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {visibleFormFields.map((field) => (
                <div
                  key={field.key}
                  className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-2.5"
                >
                  <div className="text-[12px] text-[var(--text-secondary)]">
                    {resolveFieldLabel(field.key, field)}
                  </div>
                  <div className="mt-1 truncate text-[14px] text-[var(--text-primary)]">
                    {formatCellValue(formValues[field.key])}
                  </div>
                </div>
              ))}
            </div>
          )}
        </StepWizardShell>
      );
    }

    if (formArchetype === 'settings' && sections.length >= 1) {
      const activeSection = sections.find((sec) => sec.id === settingsTab) ?? sections[0];
      const settingsSections: FormSectionSpec[] = [
        {
          id: 'settings-tabs',
          title: '分组配置',
          content: (
            <div className="space-y-4">
              {sections.length > 1 && (
                <div className="flex flex-wrap gap-2 border-b border-[var(--border-split)] pb-3">
                  {sections.map((sec) => {
                    const active = sec.id === activeSection.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSettingsTab(sec.id)}
                        className={`rounded-[6px] px-3 py-1.5 text-[13px] transition-colors ${
                          active
                            ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {sec.title}
                      </button>
                    );
                  })}
                </div>
              )}
              <div>{activeSection.content}</div>
            </div>
          )
        }
      ];
      return (
        <FormPageShell
          meta={{ id: 'form-master-detail', entity: entityKey, surface: 'page' }}
          title={formTitle}
          headerActions={
            <Button onClick={backToList}>
              <ArrowLeft className="h-3.5 w-3.5" />
              返回列表
            </Button>
          }
          errorBanner={errorBannerNode}
          sections={settingsSections}
          footerActions={
            <>
              <Button onClick={backToList}>取消</Button>
              <Button variant="primary" onClick={handleSaveForm}>
                保存配置
              </Button>
            </>
          }
        />
      );
    }

    return (
      <FormPageShell
        meta={{ id: 'form-master-detail', entity: entityKey, surface: 'page' }}
        title={formTitle}
        headerActions={
          <Button onClick={backToList}>
            <ArrowLeft className="h-3.5 w-3.5" />
            返回列表
          </Button>
        }
        errorBanner={errorBannerNode}
        sections={sections}
        footerActions={
          <>
            <Button onClick={backToList}>取消</Button>
            <Button variant="primary" onClick={handleSaveForm}>
              提交保存
            </Button>
          </>
        }
      />
    );
  }

  if (viewMode === 'detail' && activeRecord) {
    const isPending = isPendingApprovalStatus(String(activeRecord.status ?? ''));
    const isEditable = isEditableWorkflowStatus(String(activeRecord.status ?? ''), stateMachine);
    const headerMeta: DetailMetaItem[] = entityFieldKeys
      .filter((k) => k !== 'status')
      .map((key) => ({
        label: getFieldLabel(key, entityFieldLabels),
        value: formatCellValue(activeRecord[key])
      }));

    if (activeRecord.updatedAt) {
      headerMeta.push({
        label: '更新时间',
        value: formatCellValue(activeRecord.updatedAt)
      });
    }

    const tabs: DetailTabItem[] = [];
    for (const sub of subTableSchemas) {
      const rawRows = Array.isArray(activeRecord[sub.key])
        ? (activeRecord[sub.key] as Array<Record<string, unknown>>)
        : [];
      const childRows: BlueprintRecord[] = rawRows.map((item, idx) => ({
        ...item,
        id: String(item.id ?? `${sub.key}-${idx + 1}`)
      }));
      const childCols: ColumnDef<BlueprintRecord>[] = sub.columns.map((col) => ({
        key: col.key,
        title: col.label.slice(0, 8),
        sortable: true,
        render: (row) => <span>{formatCellValue(row[col.key])}</span>
      }));
      tabs.push({
        key: sub.key,
        label: sub.label,
        badge: childRows.length,
        content: <DataTable columns={childCols} data={childRows} emptyText="暂无明细记录" />
      });
    }

    if (Array.isArray(activeRecord.versionHistory)) {
      const historyRows: VersionRowItem[] = activeRecord.versionHistory.map((item, idx) => ({
        id: `ver-${idx + 1}`,
        version: `v${String(item.version ?? item.versionNo ?? idx + 1)}`,
        effectiveFrom: formatCellValue(item.effectiveFrom),
        effectiveTo: formatCellValue(item.effectiveTo),
        status: formatCellValue(item.status),
        archivedAt: formatCellValue(item.archivedAt)
      }));
      const historyCols: ColumnDef<VersionRowItem>[] = [
        { key: 'version', title: '版本号', sortable: true, render: (r) => <span className="font-mono text-[12px]">{r.version}</span> },
        { key: 'status', title: '状态', render: (r) => <StatusBadge status={r.status} /> },
        { key: 'effectiveFrom', title: '生效日期', render: (r) => r.effectiveFrom },
        { key: 'effectiveTo', title: '失效日期', render: (r) => r.effectiveTo },
        { key: 'archivedAt', title: '归档时间', render: (r) => r.archivedAt }
      ];
      tabs.push({
        key: '__versions',
        label: '历史版本',
        badge: historyRows.length,
        content: (
          <DataTable
            columns={historyCols}
            data={historyRows}
            emptyText="暂无历史版本"
          />
        )
      });
    }

    const auditRows: AuditLogRow[] = snapshot.auditLogs
      .filter((log) => log.entityKey === entityKey && log.recordId === activeRecord.id)
      .map((log) => ({
        id: log.id,
        timestamp: log.timestamp,
        action: log.action,
        summary: log.summary,
        role: log.role || '-'
      }));
    const auditCols: ColumnDef<AuditLogRow>[] = [
      { key: 'timestamp', title: '操作时间', render: (r) => <span className="whitespace-nowrap tabular-nums text-[var(--text-secondary)]">{r.timestamp}</span> },
      { key: 'action', title: '动作', render: (r) => <span className="whitespace-nowrap">{r.action}</span> },
      { key: 'summary', title: '变更摘要', render: (r) => r.summary },
      { key: 'role', title: '操作角色', render: (r) => <span className="whitespace-nowrap">{r.role}</span> }
    ];

    if (attachmentSchemas.length > 0) {
      const normalizedSeedAtts = normalizeAttachmentsFromRecord(activeRecord, attachmentSchemas);
      const totalAttCount = attachmentSchemas.reduce((acc, slot) => {
        const files = normalizedSeedAtts[slot.key] ?? [];
        return acc + files.length;
      }, 0);
      tabs.push({
        key: '__attachments',
        label: '取证附件',
        badge: totalAttCount,
        content: (
          <div className="space-y-3">
            {attachmentSchemas.map((slot) => {
              const files = normalizedSeedAtts[slot.key] ?? [];
              const inputId = `detail-att-${activeRecord.id}-${slot.key}`;
              return (
                <div
                  key={slot.key}
                  className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                      <Paperclip className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                      <span>{slot.label}</span>
                      {slot.required && (
                        <span className="rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-bg)] px-1.5 py-0.5 text-[11px] font-normal text-[var(--danger-text)]">
                          必填
                        </span>
                      )}
                    </div>
                    {isEditable && canUpdate && (
                      <label htmlFor={inputId} className="cursor-pointer">
                        <input
                          id={inputId}
                          type="file"
                          multiple
                          accept={slot.accept}
                          className="hidden"
                          onChange={(e) => {
                            const selected = Array.from(e.target.files ?? []);
                            if (selected.length === 0) {
                              return;
                            }
                            const added: UniversalAttachmentRecord[] = selected.map((file, idx) => ({
                              id: `${slot.key}-${Date.now()}-${idx}`,
                              name: file.name,
                              size: file.size,
                              type: file.type || 'application/octet-stream'
                            }));
                            const existingFiles = normalizedSeedAtts[slot.key] ?? [];
                            const updatedFiles = [...existingFiles, ...added];
                            const persistRes = store.updateRecord(entityKey, activeRecord.id, {
                              [slot.key]: updatedFiles
                            });
                            if (!persistRes.ok) {
                              toast.error(persistRes.error);
                            } else {
                              toast.success(`已添加 ${added.length} 个附件`);
                            }
                            e.target.value = '';
                          }}
                        />
                        <span className="inline-flex h-[28px] items-center gap-1 rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] px-2.5 text-[12px] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]">
                          <Upload className="h-3.5 w-3.5" />
                          上传附件
                        </span>
                      </label>
                    )}
                  </div>
                  {files.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {files.map((file) => (
                        <span
                          key={file.id}
                          className="inline-flex items-center gap-1.5 rounded-[4px] border border-[var(--border-split)] bg-[var(--surface-card)] px-2 py-1 text-[12px] text-[var(--text-primary)]"
                        >
                          <FileText className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                          <span className="max-w-[220px] truncate">{file.name}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 text-[12px] text-[var(--text-secondary)]">暂无已上传附件</div>
                  )}
                </div>
              );
            })}
          </div>
        )
      });
    }

    if (subTableSchemas.length > 0 || surfaceEntry?.temporalMode === 'effective-dated' || Array.isArray(activeRecord.versionHistory) || attachmentSchemas.length > 0) {
      tabs.unshift({
        key: '__basic_detail',
        label: '基础详情',
        content: (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {headerMeta.map((item) => (
              <div
                key={item.label}
                className="rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-subtle)] px-3 py-2.5"
              >
                <div className="text-[12px] text-[var(--text-secondary)]">{item.label}</div>
                <div className="mt-1 break-words text-[14px] text-[var(--text-primary)]">{item.value}</div>
              </div>
            ))}
          </div>
        )
      });
      tabs.push({
        key: '__audit_logs',
        label: '状态与流转记录',
        badge: auditRows.length,
        content: (
          <DataTable
            columns={auditCols}
            data={auditRows}
            emptyText="暂无流转记录"
          />
        )
      });
    }

    const currentStatus = String(activeRecord.status ?? '');
    const workflowSteps = buildWorkflowSteps(stateMachine, statusEnumOptions, currentStatus);
    const availableTransitions = (stateMachine?.transitions ?? [])
      .filter((tr) => tr.from === currentStatus)
      .slice(0, 2);

    const canApprove = isPending && store.canRoleDecideApproval(entityKey, activeRecord.id, 'approved');
    const canReject = isPending && store.canRoleDecideApproval(entityKey, activeRecord.id, 'rejected');
    const permittedTransitions = availableTransitions.filter(
      (tr) => !Array.isArray(tr.allowedRoles) || tr.allowedRoles.length === 0 || tr.allowedRoles.includes(snapshot.activeRole)
    );

    return (
      <>
        <AdvancedDetailShell
          meta={{ id: 'advanced-detail', entity: entityKey, surface: 'page' }}
          title={inferRecordTitle(activeRecord)}
          code={activeRecord.id}
          statusBadge={
            <StatusBadge
              status={resolveStatusLabel(entityKey, currentStatus, bundle)}
            />
          }
          headerActions={
            <>
              <Button onClick={backToList}>
                <ArrowLeft className="h-3.5 w-3.5" />
                返回列表
              </Button>
              {canUpdate && isEditable && (
                <Button onClick={() => openEditView(activeRecord)}>编辑</Button>
              )}
              {isPending ? (
                <a
                  href="/approvals"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--brand-primary)] px-3 text-[12px] font-medium text-white hover:opacity-90"
                >
                  去审批中心处理
                </a>
              ) : (
                permittedTransitions.map((tr) => (
                  <Button
                    key={`${tr.from}-${tr.to}`}
                    variant="primary"
                    onClick={() => handleTransition(activeRecord.id, tr.to)}
                  >
                    {resolveSemanticButtonLabel(tr.label || resolveStatusLabel(entityKey, tr.to, bundle), 10)}
                  </Button>
                ))
              )}
            </>
          }
          headerMeta={headerMeta}
          statusSteps={workflowSteps.length >= 2 ? workflowSteps : undefined}
          tabs={tabs.length <= 1 ? [] : tabs}
        />
        {tabs.length === 1 && (
          <Card title={tabs[0].label}>{tabs[0].content}</Card>
        )}
        <ConfirmDialog
          open={deleteTargetId !== null}
          title="确认删除"
          message="删除后该记录将从当前演示数据中移除"
          confirmText="确认删除"
          cancelText="取消"
          danger
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTargetId(null)}
        />
      </>
    );
  }

  const filterToolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-56">
        <Input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder={`搜索${entityLabel}`}
        />
      </div>
      <SegmentedFilter
        options={segmentedOptions}
        value={statusFilter}
        onChange={setStatusFilter}
        ariaLabel="状态筛选"
      />
    </div>
  );

  const tableNode = (
    <DataTable
      columns={listColumns}
      data={filteredRecords}
      selectable
      filterToolbar={filterToolbar}
      exportFilename={entityLabel}
      rowActions={(row) => {
        const statusStr = String(row.status ?? '');
        const isPending = isPendingApprovalStatus(statusStr);
        const isEditable = isEditableWorkflowStatus(statusStr, stateMachine);
        const canApprove = isPending && store.canRoleDecideApproval(entityKey, row.id, 'approved');
        const canReject = isPending && store.canRoleDecideApproval(entityKey, row.id, 'rejected');
        return (
          <>
            <Button variant="link" onClick={() => openDetailView(row)}>
              查看
            </Button>
            {canUpdate && isEditable && (
              <Button variant="link" onClick={() => openEditView(row)}>
                编辑
              </Button>
            )}
            {canApprove && (
              <Button variant="link" onClick={() => handleDecision(row.id, 'approved')}>
                同意
              </Button>
            )}
            {canReject && (
              <Button variant="danger-link" onClick={() => handleDecision(row.id, 'rejected')}>
                驳回
              </Button>
            )}
            {canDelete && isEditable && (
              <Button variant="danger-link" onClick={() => setDeleteTargetId(row.id)}>
                删除
              </Button>
            )}
          </>
        );
      }}
    />
  );

  const headerActions = (
    <>
      {listArchetype === 'calendar' && (
        <CalendarMonthDayView
          meta={{ id: `calendar-${entityKey}`, entity: entityKey, surface: 'calendar' }}
          events={filteredRecords.map((rec, idx) => {
            const rawDate = String(
              rec.date || rec.scheduledDate || rec.hearingDate || rec.startDate || rec.createdAt || '2026-12-26'
            ).slice(0, 10);
            const rawSlot = String(rec.slot || rec.timeSlot || rec.period || '09:00');
            return {
              id: String(rec.id || `${entityKey}-${idx + 1}`),
              date: /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '2026-12-26',
              slot: rawSlot,
              title: inferRecordTitle(rec),
              owner: inferRecordOwner(rec),
              orgName: String(rec.room || rec.court || rec.location || entityLabel)
            };
          })}
        />
      )}

      {listArchetype === 'kanban' && (
        <div className="inline-flex items-center rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] p-0.5">
          <button
            type="button"
            onClick={() => setDisplayMode('kanban')}
            className={`inline-flex h-[26px] items-center gap-1 rounded-[4px] px-2.5 text-[12px] transition-colors ${
              displayMode === 'kanban'
                ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            看板视图
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('table')}
            className={`inline-flex h-[26px] items-center gap-1 rounded-[4px] px-2.5 text-[12px] transition-colors ${
              displayMode === 'table'
                ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            列表视图
          </button>
        </div>
      )}
      {listArchetype === 'card-grid' && (
        <div className="inline-flex items-center rounded-[6px] border border-[var(--border-color)] bg-[var(--surface-card)] p-0.5">
          <button
            type="button"
            onClick={() => setDisplayMode('card-grid')}
            className={`inline-flex h-[26px] items-center gap-1 rounded-[4px] px-2.5 text-[12px] transition-colors ${
              displayMode === 'card-grid'
                ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            卡片视图
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('table')}
            className={`inline-flex h-[26px] items-center gap-1 rounded-[4px] px-2.5 text-[12px] transition-colors ${
              displayMode === 'table'
                ? 'bg-[var(--brand-primary-soft)] font-medium text-[var(--brand-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            列表视图
          </button>
        </div>
      )}
      <Button onClick={() => toast.success('列表已刷新')}>
        <RefreshCw className="h-3.5 w-3.5" />
        刷新列表
      </Button>
      {canCreate && (
        <Button variant="primary" onClick={openCreateView}>
          <Plus className="h-3.5 w-3.5" />
          {createButtonLabel}
        </Button>
      )}
    </>
  );

  const kanbanNode = (
    <div className="flex flex-col gap-3">
      <div className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3">
        {filterToolbar}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {kanbanColumns.map((col) => {
          const colRecords = filteredRecords.filter(
            (r) => String(r.status ?? '') === col.value
          );
          return (
            <div
              key={col.value}
              className="flex min-h-[240px] flex-col gap-2.5 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-subtle)] p-3"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {col.label}
                </span>
                <span className="rounded-full bg-[var(--surface-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {colRecords.length}
                </span>
              </div>
              {colRecords.length === 0 ? (
                <div className="rounded-[6px] border border-dashed border-[var(--border-color)] bg-[var(--surface-card)] px-3 py-6 text-center text-[12px] text-[var(--text-secondary)]">
                  暂无记录
                </div>
              ) : (
                colRecords.map((rec) => {
                  const cardTitle = inferRecordTitle(rec);
                  const statusStr = String(rec.status ?? '');
                  const isPending = isPendingApprovalStatus(statusStr);
                  const canApprove = isPending && store.canRoleDecideApproval(entityKey, rec.id, 'approved');
                  const nextTr = (stateMachine?.transitions ?? []).find(
                    (tr) =>
                      tr.from === statusStr &&
                      (!Array.isArray(tr.allowedRoles) ||
                        tr.allowedRoles.length === 0 ||
                        tr.allowedRoles.includes(snapshot.activeRole))
                  );
                  return (
                    <div
                      key={rec.id}
                      className="flex flex-col gap-2 rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-card)] p-3 transition-colors hover:border-[var(--brand-primary)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 text-[13px] font-medium text-[var(--text-primary)]">
                          {cardTitle}
                        </span>
                        <StatusBadge
                          status={resolveStatusLabel(entityKey, statusStr, bundle)}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                        <span className="truncate">{inferKanbanSubtitle(rec, cardTitle)}</span>
                        <span className="shrink-0 font-mono text-[12px]">{rec.id}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-split)] pt-2">
                        <Button variant="link" onClick={() => openDetailView(rec)}>
                          查看详情
                        </Button>
                        {isPending ? (
                          canApprove && (
                            <Button variant="link" onClick={() => handleDecision(rec.id, 'approved')}>
                              同意
                            </Button>
                          )
                        ) : (
                          nextTr && (
                            <Button
                              variant="link"
                              onClick={() => handleTransition(rec.id, nextTr.to)}
                            >
                              {resolveSemanticButtonLabel(
                                nextTr.label || resolveStatusLabel(entityKey, nextTr.to, bundle),
                                10
                              )}
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const cardGridNode = (
    <div className="flex flex-col gap-3">
      <div className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3">
        {filterToolbar}
      </div>
      {filteredRecords.length === 0 ? (
        <div className="rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] py-10 text-center text-[14px] text-[var(--text-secondary)]">
          暂无匹配记录
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filteredRecords.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col justify-between gap-3 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-4 transition-colors hover:border-[var(--brand-primary)]"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                      {inferRecordTitle(rec)}
                    </div>
                    <div className="mt-0.5 font-mono text-[12px] text-[var(--text-secondary)]">
                      {rec.id}
                    </div>
                  </div>
                  <StatusBadge
                    status={resolveStatusLabel(entityKey, String(rec.status ?? ''), bundle)}
                  />
                </div>
                <div className="space-y-1.5 border-t border-[var(--border-split)] pt-2.5">
                  {cardGridMetaKeys.map((key) => (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 text-[12px]"
                    >
                      <span className="shrink-0 text-[var(--text-secondary)]">
                        {clampUiLabel(getFieldLabel(key, entityFieldLabels), 8)}
                      </span>
                      <span className="truncate text-[var(--text-primary)]">
                        {formatCellValue(rec[key])}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-[var(--border-split)] pt-2">
                {canUpdate && isEditableWorkflowStatus(String(rec.status ?? ''), stateMachine) && (
                  <Button variant="link" onClick={() => openEditView(rec)}>
                    编辑
                  </Button>
                )}
                <Button variant="link" onClick={() => openDetailView(rec)}>
                  查看详情
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      {isTreeTopology ? (
        <TreeTableShell
          meta={{ id: 'tree-table', entity: entityKey, surface: 'page' }}
          title={entityLabel}
          treeTitle="分类层级"
          treeNodes={treeNodes}
          selectedTreeId={selectedTreeId}
          onSelectTreeNode={setSelectedTreeId}
          treeSearchValue={treeSearch}
          onTreeSearchChange={setTreeSearch}
          actions={headerActions}
          kpis={kpis}
        >
          {tableNode}
        </TreeTableShell>
      ) : (
        <div className="flex flex-col gap-[var(--layout-gap)]">
          <PageHeader title={entityLabel} actions={headerActions} />
          <KpiRow items={kpis} variant="strip" />
          {displayMode === 'kanban'
            ? kanbanNode
            : displayMode === 'card-grid'
              ? cardGridNode
              : tableNode}
        </div>
      )}

      <ConfirmDialog
        open={deleteTargetId !== null}
        title="确认删除"
        message="删除后该记录将从当前演示数据中移除"
        confirmText="确认删除"
        cancelText="取消"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTargetId(null)}
      />
    </>
  );
}

export function BlueprintOverviewPage() {
  const toast = useToast();
  const bundle = ACTIVE_BLUEPRINT_BUNDLE;
  const store = useMemo(() => getSharedBlueprintStore(bundle), [bundle]);

  if (!bundle || !store) {
    return (
      <div className="flex flex-col gap-[var(--layout-gap)]">
        <PageHeader title="总览" />
        <Card>
          <div className="py-8 text-center text-[14px] text-[var(--text-secondary)]">
            当前未加载蓝图实例
          </div>
        </Card>
      </div>
    );
  }

  return <BlueprintOverviewPageInner bundle={bundle} store={store} toast={toast} />;
}

function BlueprintOverviewPageInner({
  bundle,
  store,
  toast
}: {
  bundle: ActiveBlueprintBundle;
  store: BlueprintRuntimeStore;
  toast: ReturnType<typeof useToast>;
}) {
  const snapshot = useBlueprintStore(store);

  const accessibleRoutes = useMemo(() => {
    return bundle.pcRoutes.filter((route) => {
      if (!Array.isArray(route.roles) || route.roles.length === 0) {
        return true;
      }
      if (!snapshot.activeRole) {
        return true;
      }
      return route.roles.includes(snapshot.activeRole);
    });
  }, [bundle.pcRoutes, snapshot.activeRole]);

  const hasApprovalsAccess = useMemo(() => {
    const approvalsRoute = bundle.pcRoutes.find(
      (route) =>
        route.route.trim() === '/approvals' ||
        route.templateCapability === 'agent-approvals' ||
        route.archetypeId === 'agent-approvals'
    );
    if (!approvalsRoute || !Array.isArray(approvalsRoute.roles) || approvalsRoute.roles.length === 0) {
      return true;
    }
    if (!snapshot.activeRole) {
      return true;
    }
    return approvalsRoute.roles.includes(snapshot.activeRole);
  }, [bundle.pcRoutes, snapshot.activeRole]);

  const visibleRecordEntries = useMemo(() => {
    return Object.entries(snapshot.records).filter(([entityKey]) =>
      canRoleViewEntity(bundle.permissions, snapshot.activeRole, entityKey)
    );
  }, [snapshot.records, bundle.permissions, snapshot.activeRole]);

  const pendingItems = useMemo<PendingApprovalRow[]>(() => {
    if (!hasApprovalsAccess) {
      return [];
    }
    return store
      .listPendingApprovals()
      .filter((item) =>
        canRoleViewEntity(bundle.permissions, snapshot.activeRole, item.entityKey)
      )
      .map((item) => ({
        id: `${item.entityKey}:${item.record.id}`,
        entityKey: item.entityKey,
        entityLabel: item.entityLabel,
        recordId: item.record.id,
        title: item.title || inferRecordTitle(item.record),
        owner: item.owner || inferRecordOwner(item.record),
        status: resolveStatusLabel(item.entityKey, String(item.record.status ?? ''), bundle),
        updatedAt: item.updatedAt || formatCellValue(item.record.updatedAt) || '-'
      }));
  }, [store, snapshot.revision, snapshot.activeRole, bundle, hasApprovalsAccess]);

  const totalRecords = useMemo(() => {
    return visibleRecordEntries.reduce(
      (acc, [, rows]) => acc + (Array.isArray(rows) ? rows.length : 0),
      0
    );
  }, [visibleRecordEntries]);

  const kpis: KpiMetric[] = [
    { label: '记录总数', value: totalRecords },
    { label: '待审批事项', value: pendingItems.length },
    { label: '业务模块数', value: accessibleRoutes.length },
    { label: '操作日志数', value: snapshot.auditLogs.length }
  ];

  const handleDecision = (
    entityKey: string,
    recordId: string,
    decision: 'approved' | 'rejected'
  ) => {
    const result = store.decideApproval(entityKey, recordId, decision);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
  };

  const pendingColumns: ColumnDef<PendingApprovalRow>[] = [
    {
      key: 'recordId',
      title: '编号',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-[12px] text-[var(--brand-primary)]">{row.recordId}</span>
      )
    },
    { key: 'entityLabel', title: '业务模块', sortable: true, render: (row) => row.entityLabel },
    {
      key: 'title',
      title: '标题',
      sortable: true,
      render: (row) => <span className="font-medium text-[var(--text-primary)]">{row.title}</span>
    },
    { key: 'owner', title: '负责人', sortable: true, render: (row) => row.owner },
    { key: 'status', title: '状态', render: (row) => <StatusBadge status={row.status} /> },
    {
      key: 'updatedAt',
      title: '更新时间',
      sortable: true,
      render: (row) => <span className="tabular-nums text-[var(--text-secondary)]">{row.updatedAt}</span>
    }
  ];

  const quickLaunchRoutes = useMemo(() => {
    const operational = accessibleRoutes.filter((route) => {
      const normalized = route.route.trim();
      return normalized !== '/' && normalized !== '/dashboard' && normalized !== '/workbench';
    });
    return (operational.length > 0 ? operational : accessibleRoutes).slice(0, 6);
  }, [accessibleRoutes]);

  const entityVolumeData = useMemo(() => {
    return visibleRecordEntries
      .map(([key, rows]) => ({
        label: clampUiLabel(bundle.entityLabels[key] || key, 8),
        value: Array.isArray(rows) ? rows.length : 0
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [visibleRecordEntries, bundle.entityLabels]);

  const statusDistributionData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const [entityKey, rows] of visibleRecordEntries) {
      if (!Array.isArray(rows)) {
        continue;
      }
      for (const row of rows) {
        const rawStatus = String(row.status ?? '').trim();
        const label = rawStatus
          ? clampUiLabel(resolveStatusLabel(entityKey, rawStatus, bundle), 8)
          : '未标注';
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [visibleRecordEntries, bundle]);

  const volumeChartType = useMemo<'bar' | 'horizontalBar'>(() => {
    return entityVolumeData.length >= 5 ? 'horizontalBar' : 'bar';
  }, [entityVolumeData.length]);

  const statusChartType = useMemo<'donut' | 'funnel'>(() => {
    const hasWorkflow = Object.keys(bundle.stateMachines || {}).length > 0;
    return hasWorkflow && statusDistributionData.length >= 3 ? 'funnel' : 'donut';
  }, [bundle.stateMachines, statusDistributionData.length]);

  const volumeChartSpec = useMemo<ChartSpec>(
    () => ({
      type: volumeChartType,
      height: 260,
      unit: '条',
      showLabel: true,
      data: entityVolumeData
    }),
    [entityVolumeData, volumeChartType]
  );

  const statusChartSpec = useMemo<ChartSpec>(
    () => ({
      type: statusChartType,
      height: 260,
      unit: '条',
      showLegend: true,
      data: statusDistributionData
    }),
    [statusDistributionData, statusChartType]
  );

  const title = bundle.manifest.name || bundle.manifest.title || '工作台总览';

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]">
      <PageHeader title={title} />
      <KpiRow items={kpis} variant="strip" />

      <Card title="高频工作台快捷入口">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {quickLaunchRoutes.map((route) => {
            const href = route.route.startsWith('/') ? route.route : `/${route.route}`;
            const primaryEntity = route.entities?.[0];
            const isApprovalRoute =
              href === '/approvals' ||
              route.templateCapability === 'agent-approvals' ||
              route.archetypeId === 'agent-approvals';
            const count = isApprovalRoute
              ? pendingItems.length
              : primaryEntity
                ? (snapshot.records[primaryEntity]?.length ?? 0)
                : 0;
            return (
              <Link
                key={route.id || href}
                href={href}
                className="group flex items-center justify-between rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] px-4 py-3.5 transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-soft)]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-medium text-[var(--text-primary)] group-hover:text-[var(--brand-primary)]">
                    {clampUiLabel(route.title, 12)}
                  </div>
                  <div className="mt-0.5 text-[12px] text-[var(--text-secondary)] tabular-nums">
                    {count} 条记录
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-secondary)] group-hover:text-[var(--brand-primary)]" />
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-[var(--layout-gap)] lg:grid-cols-2">
        <Card title="业务单据体量分布">
          <ResponsiveChartBox defaultWidth={520}>
            {() =>
              entityVolumeData.length > 0 ? (
                <SpecChart
                  spec={volumeChartSpec}
                  advancedOption={{ color: OVERVIEW_CHART_PALETTE }}
                />
              ) : (
                <div className="flex h-[260px] items-center justify-center text-[13px] text-[var(--text-secondary)]">
                  暂无统计数据
                </div>
              )
            }
          </ResponsiveChartBox>
        </Card>

        <Card title="记录状态占比">
          <ResponsiveChartBox defaultWidth={520}>
            {() =>
              statusDistributionData.length > 0 ? (
                <SpecChart
                  spec={statusChartSpec}
                  advancedOption={{ color: OVERVIEW_CHART_PALETTE }}
                />
              ) : (
                <div className="flex h-[260px] items-center justify-center text-[13px] text-[var(--text-secondary)]">
                  暂无状态数据
                </div>
              )
            }
          </ResponsiveChartBox>
        </Card>
      </div>

      <Card title="待我审批">
        <DataTable
          columns={pendingColumns}
          data={pendingItems}
          emptyText="暂无待审批记录"
          rowActions={(row) => {
            const canApprove = store.canRoleDecideApproval(row.entityKey, row.recordId, 'approved');
            const canReject = store.canRoleDecideApproval(row.entityKey, row.recordId, 'rejected');
            if (!canApprove && !canReject) {
              return <span className="text-[12px] text-[var(--text-secondary)]">仅可查看</span>;
            }
            return (
              <>
                {canApprove && (
                  <Button
                    variant="link"
                    onClick={() => handleDecision(row.entityKey, row.recordId, 'approved')}
                  >
                    同意
                  </Button>
                )}
                {canReject && (
                  <Button
                    variant="danger-link"
                    onClick={() => handleDecision(row.entityKey, row.recordId, 'rejected')}
                  >
                    驳回
                  </Button>
                )}
              </>
            );
          }}
        />
      </Card>
    </div>
  );
}

function BlueprintApprovalCenterPage({
  bundle,
  store,
  toast
}: {
  bundle: ActiveBlueprintBundle;
  store: BlueprintRuntimeStore;
  toast: ReturnType<typeof useToast>;
}) {
  const snapshot = useBlueprintStore(store);
  const [activeTab, setActiveTab] = useState<'pending' | 'mine' | 'done' | 'cc'>('pending');
  const [selectedId, setSelectedId] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [autoNext, setAutoNext] = useState<boolean>(true);

  const approvalsRoute = useMemo(() => {
    return bundle.pcRoutes.find((route) => {
      const normalized = route.route.startsWith('/') ? route.route : `/${route.route}`;
      return (
        normalized === '/approvals' ||
        route.templateCapability === 'agent-approvals' ||
        route.archetypeId === 'agent-approvals'
      );
    });
  }, [bundle.pcRoutes]);

  const isRoleUnauthorized = Boolean(
    approvalsRoute &&
      Array.isArray(approvalsRoute.roles) &&
      approvalsRoute.roles.length > 0 &&
      snapshot.activeRole &&
      !approvalsRoute.roles.includes(snapshot.activeRole)
  );

  const pendingItems = useMemo<PendingApprovalRow[]>(() => {
    void snapshot.revision;
    return store.listPendingApprovals().map((item) => ({
      id: `${item.entityKey}:${item.record.id}`,
      entityKey: item.entityKey,
      entityLabel: bundle.entityLabels[item.entityKey] || item.entityLabel || item.entityKey,
      recordId: item.record.id,
      title: item.title || inferRecordTitle(item.record),
      owner: item.owner || inferRecordOwner(item.record),
      status: resolveStatusLabel(item.entityKey, String(item.record.status ?? ''), bundle),
      updatedAt: item.updatedAt || formatCellValue(item.record.updatedAt) || '-'
    }));
  }, [store, snapshot.revision, bundle]);

  const doneItems = useMemo<PendingApprovalRow[]>(() => {
    void snapshot.revision;
    return snapshot.auditLogs
      .filter((log) => /同意|驳回|approve|reject/i.test(String(log.action || '')))
      .slice(0, 20)
      .map((log, idx) => ({
        id: `done:${log.id || idx}`,
        entityKey: String(log.entityKey || ''),
        entityLabel: bundle.entityLabels[String(log.entityKey || '')] || String(log.entityKey || '审批单据'),
        recordId: String(log.recordId || '-'),
        title: String(log.note || log.action || '已办理审批'),
        owner: String(log.role || snapshot.activeRole || '当前角色'),
        status: String(log.action || '已办理'),
        updatedAt: String(log.timestamp || '-')
      }));
  }, [snapshot.auditLogs, snapshot.revision, snapshot.activeRole, bundle]);

  const activeList = activeTab === 'pending' ? pendingItems : activeTab === 'done' ? doneItems : [];
  const selectedRow = useMemo(
    () => activeList.find((r) => r.id === selectedId) ?? activeList[0] ?? null,
    [activeList, selectedId]
  );

  if (isRoleUnauthorized) {
    return (
      <div className="flex flex-col gap-[var(--layout-gap)]">
        <PageHeader title="审批中心" />
        <ResultStatusShell
          meta={{ id: 'result-403', entity: 'approvals', surface: 'result' }}
          mode="exception"
          tone="403"
          title="无权访问审批中心"
          subtitle="请在右上角切换至具备审批权限的角色后重试"
          actions={
            <Link href="/">
              <Button variant="primary">返回总览</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const badgeCount = pendingItems.length > 99 ? '99+' : String(pendingItems.length);
  const tabDefs: Array<{ id: 'pending' | 'mine' | 'done' | 'cc'; label: string }> = [
    { id: 'pending', label: `待我审批 ${badgeCount}` },
    { id: 'mine', label: '我发起的' },
    { id: 'done', label: '已办理' },
    { id: 'cc', label: '抄送我的' }
  ];

  const handleDecision = (decision: 'approved' | 'rejected') => {
    if (!selectedRow || activeTab !== 'pending') return;
    const currentIdx = pendingItems.findIndex((r) => r.id === selectedRow.id);
    const result = store.decideApproval(selectedRow.entityKey, selectedRow.recordId, decision, comment.trim() || undefined);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(result.message);
    setComment('');
    if (autoNext) {
      const remaining = pendingItems.filter((r) => r.id !== selectedRow.id);
      const next = remaining[currentIdx] ?? remaining[0] ?? null;
      setSelectedId(next ? next.id : '');
    }
  };

  return (
    <div className="flex flex-col gap-[var(--layout-gap)]" data-testid="approval-split-workbench">
      <PageHeader
        title="审批中心"
        actions={
          <Button onClick={() => toast.success('审批队列已刷新')}>
            <RefreshCw className="h-3.5 w-3.5" />
            刷新队列
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-split)] pb-2">
        {tabDefs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setSelectedId('');
            }}
            className={`rounded-[6px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-[var(--brand-primary)] text-white'
                : 'bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={autoNext}
            onChange={(e) => setAutoNext(e.target.checked)}
            className="h-3.5 w-3.5"
          />
          提交后自动进入下一单
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-2 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-3 lg:col-span-4">
          {activeList.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[var(--text-secondary)]">
              当前页签暂无记录
            </div>
          ) : (
            activeList.map((row) => {
              const isSelected = selectedRow?.id === row.id;
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  className={`flex flex-col gap-1 rounded-[6px] border p-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[var(--brand-primary)] bg-[var(--surface-subtle)]'
                      : 'border-[var(--border-split)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                      {row.title}
                    </span>
                    <StatusBadge status={row.status} />
                  </div>
                  <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                    <span className="font-mono text-[12px] tabular-nums text-[var(--brand-primary)]">
                      {row.recordId}
                    </span>
                    <span>{row.owner}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-col gap-4 rounded-[8px] border border-[var(--border-split)] bg-[var(--surface-card)] p-4 lg:col-span-8">
          {!selectedRow ? (
            <div className="py-16 text-center text-[13px] text-[var(--text-secondary)]">
              请从左侧队列选择一条审批单据查看详情
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-split)] pb-3">
                <div className="space-y-1">
                  <div className="text-[16px] font-semibold text-[var(--text-primary)]">
                    {selectedRow.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-secondary)]">
                    <span className="font-mono text-[12px] tabular-nums text-[var(--brand-primary)]">
                      {selectedRow.recordId}
                    </span>
                    <span>{selectedRow.entityLabel}</span>
                    <span>申请人 {selectedRow.owner}</span>
                    <span className="tabular-nums">{selectedRow.updatedAt}</span>
                  </div>
                </div>
                <StatusBadge status={selectedRow.status} />
              </div>

              {activeTab === 'pending' && (
                <div className="space-y-3">
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="请输入审批意见"
                    rows={3}
                    className="w-full rounded-[6px] border border-[var(--border-split)] bg-[var(--surface-card)] px-3 py-2 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--brand-primary)]"
                  />
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button onClick={() => toast.success('已发起加签协同')}>加签</Button>
                    <Button onClick={() => toast.success('已转发给相关负责人')}>转发</Button>
                    <Button variant="danger" onClick={() => handleDecision('rejected')}>
                      <X className="h-3.5 w-3.5" />
                      驳回
                    </Button>
                    <Button variant="primary" onClick={() => handleDecision('approved')}>
                      <Check className="h-3.5 w-3.5" />
                      同意
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export { PC_ARCHETYPE_DISPATCH, lookupPcArchetypeDispatch };
