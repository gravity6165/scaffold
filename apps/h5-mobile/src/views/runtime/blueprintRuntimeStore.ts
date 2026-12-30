import { useEffect, useState, useSyncExternalStore } from 'react';
import { evaluateCondition } from './evaluateCondition';
import type { ConditionExpr } from './evaluateCondition';

export type BlueprintRecord = Record<string, unknown> & {
  id: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
  version?: number;
  versionHistory?: Array<Record<string, unknown>>;
};

export interface BlueprintFieldSchema {
  name: string;
  label?: string;
  type?: string;
  required?: boolean;
  when?: ConditionExpr;
  defaultValue?: unknown;
  options?: Array<string | { label: string; value: string }>;
}

export interface BlueprintAttachmentSchema {
  id: string;
  name?: string;
  label?: string;
  required?: boolean;
  minCount?: number;
  when?: ConditionExpr;
  acceptedTypes?: string[];
}

export interface BlueprintSubTableSchema {
  id: string;
  name?: string;
  label?: string;
  fields?: Array<string | BlueprintFieldSchema>;
}

export interface BlueprintEntitySchema {
  key?: string;
  id?: string;
  label?: string;
  codePrefix?: string;
  topology?: string;
  temporalMode?: string;
  allowDelete?: boolean;
  initialStatus?: string;
  fields?: Array<string | BlueprintFieldSchema>;
  attachments?: BlueprintAttachmentSchema[];
  subTables?: BlueprintSubTableSchema[];
  when?: ConditionExpr | null;
  hasConditionalBranch?: boolean;
  formArchetype?: string;
  templateId?: string;
}

export interface BlueprintDepartmentEntry {
  id: string;
  name?: string;
  label?: string;
}

export interface BlueprintTransitionRule {
  entity?: string;
  entityKey?: string;
  from: string;
  to: string;
  action?: string;
  label?: string;
  allowedRoles?: string[];
  allowedDepts?: string[];
  guard?: string;
  guardCondition?: ConditionExpr;
  requireAttachments?: string[];
  isException?: boolean;
}

export interface BlueprintStateMachine {
  entity: string;
  initialState?: string;
  states?: Array<{ id: string; label?: string; category?: string }>;
  transitions: Array<{
    from: string;
    to: string;
    action?: string;
    label?: string;
    allowedRoles?: string[];
    allowedDepts?: string[];
    guard?: string;
    guardCondition?: ConditionExpr;
    requireAttachments?: string[];
    isException?: boolean;
  }>;
}

export interface BlueprintRule {
  id?: string;
  entity?: string;
  entityKey?: string;
  type?: string;
  message?: string;
  when?: ConditionExpr;
  requiredFields?: string[];
  requiredAttachments?: string[];
}

export interface BlueprintRoleEntry {
  id: string;
  name?: string;
  label?: string;
  surfaces?: readonly string[];
}

export interface BlueprintAuditLog {
  id: string;
  timestamp: string;
  entityKey: string;
  recordId: string;
  action: string;
  summary: string;
  role?: string;
  dept?: string;
  note?: string;
}

export interface BlueprintBundleInput {
  slug?: string;
  id?: string;
  name?: string;
  entities: BlueprintEntitySchema[];
  seed: Record<string, BlueprintRecord[]>;
  transitions?: BlueprintTransitionRule[];
  stateMachines?: BlueprintStateMachine[];
  rules?: BlueprintRule[];
  navigation?: unknown[];
  mobileTiles?: unknown[];
  roles?: readonly BlueprintRoleEntry[] | string[];
  departments?: readonly BlueprintDepartmentEntry[] | string[];
  org?: {
    departments?: readonly BlueprintDepartmentEntry[] | string[];
  };
  initialRole?: string;
  initialDept?: string;
  initialClock?: string;
  storageKey?: string;
}

export type MutationResult<T = BlueprintRecord> =
  | { ok: true; data: T; message: string }
  | { ok: false; error: string; blockedBy?: string };

export interface PendingApprovalItem {
  entityKey: string;
  entityLabel: string;
  record: BlueprintRecord;
  title?: string;
  owner?: string;
  updatedAt?: string;
  allowedRoles?: string[];
  allowedDepts?: string[];
  approveAllowedRoles?: string[];
  rejectAllowedRoles?: string[];
}

export interface BlueprintRuntimeSnapshot {
  revision: number;
  records: Record<string, BlueprintRecord[]>;
  activeRole: string;
  activeDept: string;
  simulatedClock: string;
  auditLogs: BlueprintAuditLog[];
}

export interface BlueprintRuntimeStore {
  readonly slug: string;
  readonly storageKey: string;
  readonly bundle: BlueprintBundleInput;
  readonly activeRole: string;
  readonly activeDept: string;
  readonly simulatedClock: string;
  readonly auditLogs: BlueprintAuditLog[];
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => BlueprintRuntimeSnapshot;
  getServerSnapshot: () => BlueprintRuntimeSnapshot;
  hydrateFromStorage: () => void;
  listRecords: (entityKey: string) => BlueprintRecord[];
  getRecord: (entityKey: string, id: string) => BlueprintRecord | undefined;
  createRecord: (entityKey: string, draft: Record<string, unknown>) => MutationResult;
  updateRecord: (entityKey: string, id: string, patch: Record<string, unknown>) => MutationResult;
  deleteRecord: (entityKey: string, id: string) => MutationResult;
  transitionRecord: (
    entityKey: string,
    id: string,
    toStatus: string,
    note?: string
  ) => MutationResult;
  listPendingApprovals: () => PendingApprovalItem[];
  canRoleDecideApproval: (
    entityKey: string,
    recordId: string,
    decision?: 'approved' | 'rejected' | 'approve' | 'reject'
  ) => boolean;
  decideApproval: (
    entityKey: string,
    id: string,
    decision: 'approved' | 'rejected' | 'approve' | 'reject',
    note?: string
  ) => MutationResult;
  canAccessWithScope: (
    role: string,
    dept: string,
    allowedRoles?: readonly string[],
    allowedDepts?: readonly string[]
  ) => boolean;
  filterRecordsByDept: <T extends BlueprintRecord>(
    records: readonly T[],
    dept?: string
  ) => T[];
  setActiveRole: (role: string) => void;
  setActiveDept: (deptId: string) => void;
  setSimulatedClock: (clock: string) => void;
  resetAll: () => void;
  resetData: () => void;
}

export const RUNTIME_SYNC_CHANNEL = 'demo-factory-runtime-sync';

export function canAccessWithScope(
  role: string,
  dept: string,
  allowedRoles?: readonly string[],
  allowedDepts?: readonly string[]
): boolean {
  const normalizedRole = typeof role === 'string' ? role.trim() : '';
  const normalizedDept = typeof dept === 'string' ? dept.trim() : '';
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!normalizedRole || !allowedRoles.includes(normalizedRole)) {
      return false;
    }
  }
  if (Array.isArray(allowedDepts) && allowedDepts.length > 0) {
    if (!normalizedDept || !allowedDepts.includes(normalizedDept)) {
      return false;
    }
  }
  return true;
}

export function filterRecordsByDept<T extends BlueprintRecord>(
  records: readonly T[],
  activeDept: string
): T[] {
  const normalizedDept = typeof activeDept === 'string' ? activeDept.trim() : '';
  if (!normalizedDept || normalizedDept === 'all') {
    return records.slice();
  }
  return records.filter((record) => {
    const deptVal =
      typeof record.deptId === 'string' && record.deptId.trim().length > 0
        ? record.deptId.trim()
        : typeof record.assignedDeptId === 'string' && record.assignedDeptId.trim().length > 0
          ? record.assignedDeptId.trim()
          : typeof record.departmentId === 'string' && record.departmentId.trim().length > 0
            ? record.departmentId.trim()
            : '';
    if (!deptVal) {
      return true;
    }
    return deptVal === normalizedDept;
  });
}

const STORE_STATUS_LABEL_MAP: Record<string, string> = {
  draft: '草稿',
  planning: '规划中',
  archived: '已归档',
  paused: '已暂停',
  in_progress: '进行中',
  delayed: '已延期',
  closed: '已关闭',
  settled: '已结算',
  submitted: '已提交',
  pending: '待处理',
  pending_approval: '待审批',
  pending_cost_audit: '待造价审核',
  pending_finance_approval: '待财务审批',
  pending_review: '待复核',
  pending_director: '待总监审批',
  pending_verify: '待核验',
  approved: '已批准',
  rejected: '已驳回',
  verified: '已核验',
  disputed: '存在争议',
  paid: '已付款',
  active: '生效中',
  credit_hold: '授信冻结',
  pending_audit: '待审核',
  discontinued: '已停产',
  inactive: '已停用',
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

const PENDING_APPROVAL_STATUS_RE = /(?:pending|submitted|review|audit|verify|待审批|待审核|待复核|待核验|待造价|待财务|待总监)/i;
const APPROVAL_TO_RE = /(?:(?<!pending_)approv|verif|pass|agree|accept|clear|lock|confirm|resolve|assign|dispatch|handle|pending_finance|pending_director)/i;
const APPROVAL_LABEL_RE = /(?:同意|批准|通过|核实|复核|审定|放行|锁库|确认)/i;
const APPROVE_DECISION_RE = /(?:(?<!pending_)approv|verif|pass|agree|accept|clear|lock|confirm|resolve|assign|dispatch|handle|active|effective|published|pending_finance|pending_director|同意|批准|通过|核实|复核|审定|放行|锁库|确认)/i;
const REJECT_DECISION_RE = /(?:reject|rejected|disput|returned|cancelled|draft|驳回|退回|争议)/i;

const DEFAULT_CLOCK = '2026-07-01T09:00:00Z';

function cloneDeep<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function formatTimestamp(value: string): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) {
    return '';
  }
  const isoMatch = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]} ${isoMatch[2]}`;
  }
  return trimmed.slice(0, 16);
}

function getEntityKey(entity: BlueprintEntitySchema): string {
  return String(entity.key ?? entity.id ?? '').trim();
}

function getEntityLabel(entity: BlueprintEntitySchema | undefined, fallback: string): string {
  if (entity && typeof entity.label === 'string' && entity.label.trim().length > 0) {
    return entity.label.trim();
  }
  return fallback;
}

function normalizeField(field: string | BlueprintFieldSchema): BlueprintFieldSchema {
  if (typeof field === 'string') {
    return { name: field.trim(), label: field.trim() };
  }
  return field;
}

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim().length === 0;
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return false;
}

function isEffectiveDatedEntity(entity: BlueprintEntitySchema | undefined): boolean {
  if (!entity) {
    return false;
  }
  return (
    entity.temporalMode === 'effective-dated' ||
    entity.temporalMode === 'versioned' ||
    entity.topology === 'effective-dated'
  );
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function isSuperAdminRoleId(roleId: string): boolean {
  const normalized = roleId.trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized === 'admin' ||
    normalized === 'super' ||
    normalized === 'role-super' ||
    normalized === 'super_admin' ||
    normalized === 'system_admin' ||
    normalized === 'hq_admin' ||
    normalized === 'owner'
  );
}

function isRoleAllowedForRule(allowedRoles: readonly string[] | undefined, activeRole: string): boolean {
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
    return true;
  }
  if (!activeRole || !activeRole.trim()) {
    return false;
  }
  if (isSuperAdminRoleId(activeRole)) {
    return true;
  }
  return allowedRoles.includes(activeRole);
}

function hasActionablePendingApprovalForRole(
  roleId: string,
  seed: Record<string, BlueprintRecord[]>,
  allTransitions: BlueprintTransitionRule[]
): boolean {
  if (!roleId || !roleId.trim()) {
    return false;
  }
  for (const [entityKey, rows] of Object.entries(seed)) {
    if (!Array.isArray(rows) || rows.length === 0) {
      continue;
    }
    const entityTransitions = allTransitions.filter((tr) => getTransitionEntity(tr) === entityKey);
    if (entityTransitions.length === 0) {
      continue;
    }
    for (const row of rows) {
      const status = typeof row.status === 'string' ? row.status : '';
      if (!isPendingApprovalStatus(status)) {
        continue;
      }
      if (!hasOutgoingApprovalTransition(entityTransitions, status)) {
        continue;
      }
      const outgoing = entityTransitions.filter((tr) => tr.from === status);
      const approveTr =
        outgoing.find((tr) => tr.to === 'approved') ??
        outgoing.find((tr) => matchesDecisionTransition(tr, 'approved'));
      const rejectTr =
        outgoing.find((tr) => tr.to === 'rejected') ??
        outgoing.find((tr) => matchesDecisionTransition(tr, 'rejected'));
      const canApprove = approveTr ? isRoleAllowedForRule(approveTr.allowedRoles, roleId) : false;
      const canReject = rejectTr ? isRoleAllowedForRule(rejectTr.allowedRoles, roleId) : false;
      if (canApprove || canReject) {
        return true;
      }
    }
  }
  return false;
}

function resolveInitialRole(
  bundle: BlueprintBundleInput,
  allTransitions?: BlueprintTransitionRule[],
  seed?: Record<string, BlueprintRecord[]>
): string {
  if (typeof bundle.initialRole === 'string' && bundle.initialRole.trim().length > 0) {
    return bundle.initialRole.trim();
  }
  const roles = bundle.roles;
  if (!Array.isArray(roles) || roles.length === 0) {
    return 'admin';
  }
  const firstRaw = roles[0] as BlueprintRoleEntry | string;
  const fallbackRole =
    typeof firstRaw === 'string'
      ? firstRaw
      : firstRaw && typeof firstRaw.id === 'string'
        ? firstRaw.id
        : 'admin';
  if (roles.length === 1 || !allTransitions || !seed) {
    return fallbackRole;
  }
  if (hasActionablePendingApprovalForRole(fallbackRole, seed, allTransitions)) {
    return fallbackRole;
  }
  for (const raw of roles) {
    const item = raw as BlueprintRoleEntry | string;
    const roleId = typeof item === 'string' ? item : item && typeof item.id === 'string' ? item.id : '';
    if (roleId && hasActionablePendingApprovalForRole(roleId, seed, allTransitions)) {
      return roleId;
    }
  }
  return fallbackRole;
}

function buildInitialAuditLogs(
  bundle: BlueprintBundleInput,
  entityMap: Map<string, BlueprintEntitySchema>,
  records: Record<string, BlueprintRecord[]>,
  initialRole: string,
  initialDept: string,
  initialClock: string
): BlueprintAuditLog[] {
  const candidates: Array<{
    entityKey: string;
    entityLabel: string;
    record: BlueprintRecord;
    isPending: boolean;
  }> = [];
  for (const [entityKey, rows] of Object.entries(records)) {
    if (!Array.isArray(rows) || rows.length === 0) {
      continue;
    }
    const entityLabel = getEntityLabel(entityMap.get(entityKey), entityKey);
    for (const record of rows) {
      const status = typeof record.status === 'string' ? record.status : '';
      candidates.push({
        entityKey,
        entityLabel,
        record,
        isPending: isPendingApprovalStatus(status)
      });
    }
  }
  if (candidates.length === 0) {
    return [];
  }
  const ordered = [
    ...candidates.filter((item) => item.isPending),
    ...candidates.filter((item) => !item.isPending)
  ].slice(0, 5);

  const validRoles = Array.isArray(bundle.roles)
    ? bundle.roles
        .map((raw) => {
          const item = raw as BlueprintRoleEntry | string;
          return typeof item === 'string' ? item.trim() : item && typeof item.id === 'string' ? item.id.trim() : '';
        })
        .filter((id) => id.length > 0)
    : [];
  const auditRole = validRoles.includes(initialRole)
    ? initialRole
    : validRoles[0] || initialRole;

  const fallbackTimestamp = formatTimestamp(initialClock);
  return ordered.map((item, idx) => {
    const rec = item.record;
    const rawLabel =
      (typeof rec.code === 'string' && rec.code.trim()) ||
      (typeof rec.title === 'string' && rec.title.trim()) ||
      (typeof rec.name === 'string' && rec.name.trim()) ||
      (typeof rec.subject === 'string' && rec.subject.trim()) ||
      rec.id;
    const rawTime =
      (typeof rec.updatedAt === 'string' && rec.updatedAt.trim()) ||
      (typeof rec.createdAt === 'string' && rec.createdAt.trim()) ||
      '';
    const timestamp = rawTime ? formatTimestamp(rawTime) : fallbackTimestamp;
    const action = item.isPending ? '提交审批' : '登记建档';
    return {
      id: `audit-init-${String(idx + 1).padStart(3, '0')}`,
      timestamp,
      entityKey: item.entityKey,
      recordId: rec.id,
      action,
      summary: `「${item.entityLabel}」${rawLabel} ${action}`,
      role: auditRole,
      dept: initialDept
    };
  });
}

function resolveInitialDept(bundle: BlueprintBundleInput): string {
  if (typeof bundle.initialDept === 'string' && bundle.initialDept.trim().length > 0) {
    return bundle.initialDept.trim();
  }
  const depts = bundle.departments ?? bundle.org?.departments;
  if (Array.isArray(depts) && depts.length > 0) {
    const first = depts[0] as BlueprintDepartmentEntry | string;
    if (typeof first === 'string' && first.trim().length > 0) {
      return first.trim();
    }
    if (first && typeof first === 'object' && typeof first.id === 'string' && first.id.trim().length > 0) {
      return first.id.trim();
    }
  }
  return 'all';
}

function resolveRoleLabel(bundle: BlueprintBundleInput, roleId: string): string {
  const roles = bundle.roles;
  if (Array.isArray(roles)) {
    for (const raw of roles) {
      const item = raw as BlueprintRoleEntry | string;
      if (typeof item === 'string') {
        if (item === roleId) {
          return item;
        }
      } else if (item && item.id === roleId) {
        const label =
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim()
            : typeof item.label === 'string' && item.label.trim()
              ? item.label.trim()
              : '';
        if (label) {
          return label;
        }
      }
    }
  }
  return roleId;
}

function normalizeSeedRecords(seed: Record<string, BlueprintRecord[]>): Record<string, BlueprintRecord[]> {
  const cloned = cloneDeep(seed);
  const result: Record<string, BlueprintRecord[]> = {};
  for (const [key, list] of Object.entries(cloned)) {
    result[key] = Array.isArray(list)
      ? list.map((item, idx) => ({
          ...item,
          id: typeof item.id === 'string' && item.id.trim().length > 0 ? item.id : `${key}-${String(idx + 1).padStart(3, '0')}`
        }))
      : [];
  }
  return result;
}

function collectTransitions(bundle: BlueprintBundleInput): BlueprintTransitionRule[] {
  const list: BlueprintTransitionRule[] = [];
  if (Array.isArray(bundle.transitions)) {
    for (const tr of bundle.transitions) {
      list.push(tr);
    }
  }
  if (Array.isArray(bundle.stateMachines)) {
    for (const sm of bundle.stateMachines) {
      for (const tr of sm.transitions) {
        list.push({
          entity: sm.entity,
          entityKey: sm.entity,
          from: tr.from,
          to: tr.to,
          action: tr.action,
          label: tr.label,
          allowedRoles: tr.allowedRoles,
          allowedDepts: tr.allowedDepts,
          guard: tr.guard,
          guardCondition: tr.guardCondition,
          requireAttachments: tr.requireAttachments,
          isException: tr.isException
        });
      }
    }
  }
  return list;
}

function getTransitionEntity(tr: BlueprintTransitionRule): string {
  return String(tr.entityKey ?? tr.entity ?? '').trim();
}

function resolveStoreStatusLabel(
  bundle: BlueprintBundleInput,
  entityKey: string,
  status: string
): string {
  const trimmed = String(status ?? '').trim();
  if (!trimmed) {
    return '未知状态';
  }
  if (Array.isArray(bundle.stateMachines)) {
    const sm = bundle.stateMachines.find((item) => item.entity === entityKey);
    if (sm && Array.isArray(sm.states)) {
      const st = sm.states.find((item) => item.id === trimmed);
      if (st && typeof st.label === 'string' && st.label.trim().length > 0) {
        return st.label.trim();
      }
    }
  }
  const lower = trimmed.toLowerCase();
  if (STORE_STATUS_LABEL_MAP[lower]) {
    return STORE_STATUS_LABEL_MAP[lower];
  }
  return trimmed;
}

function isPendingApprovalStatus(status: string): boolean {
  const trimmed = status.trim();
  if (!trimmed) {
    return false;
  }
  if (/^draft$/i.test(trimmed) || trimmed === '草稿' || trimmed.includes('草稿')) {
    return false;
  }
  return PENDING_APPROVAL_STATUS_RE.test(trimmed);
}

function normalizeDecision(
  decision: 'approved' | 'rejected' | 'approve' | 'reject'
): 'approved' | 'rejected' {
  return decision === 'approve' || decision === 'approved' ? 'approved' : 'rejected';
}

function isApprovalEdge(tr: BlueprintTransitionRule): boolean {
  const action = String(tr.action ?? '');
  const to = String(tr.to ?? '');
  const label = String(tr.label ?? '');
  return (
    APPROVAL_TO_RE.test(to) ||
    APPROVAL_TO_RE.test(action) ||
    APPROVAL_LABEL_RE.test(action) ||
    APPROVAL_LABEL_RE.test(label)
  );
}

function hasOutgoingApprovalTransition(
  entityTransitions: BlueprintTransitionRule[],
  fromStatus: string
): boolean {
  return entityTransitions.some((tr) => tr.from === fromStatus && isApprovalEdge(tr));
}

function matchesDecisionTransition(
  tr: BlueprintTransitionRule,
  decision: 'approved' | 'rejected'
): boolean {
  const pattern = decision === 'approved' ? APPROVE_DECISION_RE : REJECT_DECISION_RE;
  const action = String(tr.action ?? '');
  const to = String(tr.to ?? '');
  const label = String(tr.label ?? '');
  return pattern.test(action) || pattern.test(to) || pattern.test(label);
}

function getRuleEntity(rule: BlueprintRule): string {
  return String(rule.entityKey ?? rule.entity ?? '').trim();
}

function readAttachmentList(record: Record<string, unknown>, attId: string): unknown[] {
  const direct = record[attId];
  if (Array.isArray(direct)) {
    return direct;
  }
  const nested = record.attachments;
  if (Array.isArray(nested)) {
    return nested.filter((item) => {
      if (item && typeof item === 'object' && 'slot' in item) {
        return (item as Record<string, unknown>).slot === attId;
      }
      return true;
    });
  }
  if (nested && typeof nested === 'object') {
    const bucket = (nested as Record<string, unknown>)[attId];
    if (Array.isArray(bucket)) {
      return bucket;
    }
  }
  return [];
}

function generateRecordId(
  entityKey: string,
  entity: BlueprintEntitySchema | undefined,
  existing: BlueprintRecord[]
): string {
  const prefix =
    entity && typeof entity.codePrefix === 'string' && entity.codePrefix.trim().length > 0
      ? entity.codePrefix.trim()
      : entityKey;
  let seq = existing.length + 1;
  const used = new Set(existing.map((row) => String(row.id)));
  let candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  while (used.has(candidate)) {
    seq += 1;
    candidate = `${prefix}-${String(seq).padStart(3, '0')}`;
  }
  return candidate;
}

function generateAuditId(logs: BlueprintAuditLog[]): string {
  return `audit-${String(logs.length + 1).padStart(5, '0')}`;
}

export function createBlueprintRuntimeStore(bundle: BlueprintBundleInput): BlueprintRuntimeStore {
  const slug = String(bundle.slug ?? bundle.id ?? 'default').trim() || 'default';
  const storageKey = bundle.storageKey || `blueprint:${slug}:runtime:v1`;
  const allTransitions = collectTransitions(bundle);
  const frozenSeed = cloneDeep(bundle.seed);
  const initialRole = resolveInitialRole(bundle, allTransitions, frozenSeed);
  const initialDept = resolveInitialDept(bundle);
  const initialClock = bundle.initialClock || DEFAULT_CLOCK;

  const entityMap = new Map<string, BlueprintEntitySchema>();
  for (const entity of bundle.entities) {
    const key = getEntityKey(entity);
    if (key) {
      entityMap.set(key, entity);
    }
  }

  const smInitialMap = new Map<string, string>();
  if (Array.isArray(bundle.stateMachines)) {
    for (const sm of bundle.stateMachines) {
      if (sm.entity && sm.initialState) {
        smInitialMap.set(sm.entity, sm.initialState);
      }
    }
  }

  function buildFreshSnapshot(): BlueprintRuntimeSnapshot {
    const records = normalizeSeedRecords(frozenSeed);
    return {
      revision: 1,
      records,
      activeRole: initialRole,
      activeDept: initialDept,
      simulatedClock: initialClock,
      auditLogs: buildInitialAuditLogs(
        bundle,
        entityMap,
        records,
        initialRole,
        initialDept,
        initialClock
      )
    };
  }

  function loadInitialSnapshot(): BlueprintRuntimeSnapshot {
    const storage = getStorage();
    if (!storage) {
      return buildFreshSnapshot();
    }
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) {
        return buildFreshSnapshot();
      }
      const parsed = JSON.parse(raw) as Partial<BlueprintRuntimeSnapshot>;
      if (!parsed || typeof parsed !== 'object' || !parsed.records || typeof parsed.records !== 'object') {
        return buildFreshSnapshot();
      }
      return {
        revision: typeof parsed.revision === 'number' ? parsed.revision : 1,
        records: normalizeSeedRecords(parsed.records),
        activeRole: typeof parsed.activeRole === 'string' && parsed.activeRole.trim().length > 0 ? parsed.activeRole : initialRole,
        activeDept: typeof parsed.activeDept === 'string' && parsed.activeDept.trim().length > 0 ? parsed.activeDept : initialDept,
        simulatedClock: typeof parsed.simulatedClock === 'string' && parsed.simulatedClock.trim().length > 0 ? parsed.simulatedClock : initialClock,
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : []
      };
    } catch {
      return buildFreshSnapshot();
    }
  }

  const serverSnapshot: BlueprintRuntimeSnapshot = buildFreshSnapshot();
  let snapshot: BlueprintRuntimeSnapshot = serverSnapshot;
  let hydrated = false;
  let syncBound = false;
  const listeners = new Set<() => void>();

  function isSnapshotDifferent(a: BlueprintRuntimeSnapshot, b: BlueprintRuntimeSnapshot): boolean {
    return (
      a.revision !== b.revision ||
      a.activeRole !== b.activeRole ||
      a.activeDept !== b.activeDept ||
      a.simulatedClock !== b.simulatedClock ||
      a.auditLogs.length !== b.auditLogs.length ||
      JSON.stringify(a.records) !== JSON.stringify(b.records)
    );
  }

  function syncFromStorage(): void {
    const loaded = loadInitialSnapshot();
    if (isSnapshotDifferent(loaded, snapshot)) {
      snapshot = loaded;
      listeners.forEach((listener) => listener());
    }
  }

  function postSyncMessage(type: 'SYNC' | 'RESET', revision?: number): void {
    if (typeof BroadcastChannel === 'undefined') {
      return;
    }
    try {
      const channel = new BroadcastChannel(RUNTIME_SYNC_CHANNEL);
      channel.postMessage({ type, storageKey, revision: revision ?? snapshot.revision });
      channel.close();
    } catch {
      return;
    }
  }

  function bindCrossContextSync(): void {
    if (syncBound || typeof window === 'undefined') {
      return;
    }
    syncBound = true;
    window.addEventListener('storage', (event) => {
      if (event.key !== storageKey && event.key !== null) {
        return;
      }
      if (event.newValue === null) {
        snapshot = buildFreshSnapshot();
        listeners.forEach((listener) => listener());
        return;
      }
      syncFromStorage();
    });
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        const channel = new BroadcastChannel(RUNTIME_SYNC_CHANNEL);
        channel.onmessage = (event: MessageEvent) => {
          const data = event.data as { type?: string; storageKey?: string } | null;
          if (!data || (data.storageKey && data.storageKey !== storageKey)) {
            return;
          }
          if (data.type === 'RESET') {
            snapshot = buildFreshSnapshot();
            listeners.forEach((listener) => listener());
            return;
          }
          syncFromStorage();
        };
      } catch {
        undefined;
      }
    }
    window.addEventListener('message', (event: MessageEvent) => {
      if (event.origin && event.origin !== window.location.origin) {
        return;
      }
      const data = event.data as {
        type?: string;
        role?: string;
        dept?: string;
        route?: string;
      } | null;
      if (!data || data.type !== 'DEMO_TOUR_SYNC') {
        return;
      }
      const nextRole = typeof data.role === 'string' && data.role.trim().length > 0 ? data.role.trim() : snapshot.activeRole;
      const nextDept = typeof data.dept === 'string' && data.dept.trim().length > 0 ? data.dept.trim() : snapshot.activeDept;
      if (nextRole !== snapshot.activeRole || nextDept !== snapshot.activeDept) {
        commit({
          ...snapshot,
          revision: snapshot.revision + 1,
          activeRole: nextRole,
          activeDept: nextDept
        });
      }
      if (typeof data.route === 'string' && data.route.trim().length > 0) {
        window.dispatchEvent(new CustomEvent('demo-tour-route', { detail: { route: data.route.trim() } }));
      }
    });
  }

  function hydrateFromStorage(): void {
    if (hydrated) {
      return;
    }
    hydrated = true;
    bindCrossContextSync();
    const storage = getStorage();
    if (!storage) {
      return;
    }
    let loaded = loadInitialSnapshot();
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        const queryRole = params.get('role')?.trim();
        const queryDept = params.get('dept')?.trim();
        if (queryRole || queryDept) {
          loaded = {
            ...loaded,
            activeRole: queryRole || loaded.activeRole,
            activeDept: queryDept || loaded.activeDept
          };
          persistSnapshot(loaded);
        }
      } catch {
        undefined;
      }
    }
    if (isSnapshotDifferent(loaded, snapshot)) {
      snapshot = loaded;
      listeners.forEach((listener) => listener());
    }
  }

  function persistSnapshot(next: BlueprintRuntimeSnapshot): void {
    const storage = getStorage();
    if (!storage) {
      return;
    }
    try {
      storage.setItem(storageKey, JSON.stringify(next));
    } catch {
      return;
    }
  }

  function commit(next: BlueprintRuntimeSnapshot): void {
    snapshot = next;
    persistSnapshot(next);
    postSyncMessage('SYNC', next.revision);
    listeners.forEach((listener) => listener());
  }

  function appendAudit(
    logs: BlueprintAuditLog[],
    entityKey: string,
    recordId: string,
    action: string,
    summary: string,
    note?: string
  ): BlueprintAuditLog[] {
    const entry: BlueprintAuditLog = {
      id: generateAuditId(logs),
      timestamp: snapshot.simulatedClock,
      entityKey,
      recordId,
      action,
      summary,
      role: snapshot.activeRole,
      dept: snapshot.activeDept
    };
    if (note && note.trim().length > 0) {
      entry.note = note.trim();
    }
    return [entry, ...logs];
  }

  function validatePayload(
    entityKey: string,
    payload: Record<string, unknown>,
    options: { requireMandatoryAttachments: boolean }
  ): MutationResult<null> {
    const entity = entityMap.get(entityKey);
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    for (const rawField of fields) {
      const field = normalizeField(rawField);
      if (!field.name || !field.required) {
        continue;
      }
      if (!evaluateCondition(field.when, payload)) {
        continue;
      }
      if (isEmptyValue(payload[field.name])) {
        const label = field.label || field.name;
        return {
          ok: false,
          error: `请填写必填字段：${label}`,
          blockedBy: `required_field:${field.name}`
        };
      }
    }

    if (options.requireMandatoryAttachments) {
      const attachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
      for (const att of attachments) {
        if (!att.required) {
          continue;
        }
        if (!evaluateCondition(att.when, payload)) {
          continue;
        }
        const minCount = typeof att.minCount === 'number' && att.minCount > 0 ? att.minCount : 1;
        const files = readAttachmentList(payload, att.id);
        if (files.length < minCount) {
          const attLabel = att.name || att.label || att.id;
          return {
            ok: false,
            error: `请上传必填附件：${attLabel}（至少需要 ${minCount} 份）`,
            blockedBy: `required_attachment:${att.id}`
          };
        }
      }
    }

    const rules = Array.isArray(bundle.rules) ? bundle.rules : [];
    for (const rule of rules) {
      const target = getRuleEntity(rule);
      if (target && target !== '*' && target !== entityKey) {
        continue;
      }
      if (!evaluateCondition(rule.when, payload)) {
        continue;
      }
      if (Array.isArray(rule.requiredFields)) {
        for (const fName of rule.requiredFields) {
          if (isEmptyValue(payload[fName])) {
            return {
              ok: false,
              error: rule.message || `规则校验未通过：缺少必填字段 ${fName}`,
              blockedBy: rule.id || `rule_field:${fName}`
            };
          }
        }
      }
      if (options.requireMandatoryAttachments && Array.isArray(rule.requiredAttachments)) {
        for (const attId of rule.requiredAttachments) {
          const files = readAttachmentList(payload, attId);
          if (files.length === 0) {
            return {
              ok: false,
              error: rule.message || `规则校验未通过：缺少必填附件 ${attId}`,
              blockedBy: rule.id || `rule_attachment:${attId}`
            };
          }
        }
      }
    }

    return { ok: true, data: null, message: 'ok' };
  }

  function listRecords(entityKey: string): BlueprintRecord[] {
    const rows = snapshot.records[entityKey];
    return Array.isArray(rows) ? [...rows] : [];
  }

  function getRecord(entityKey: string, id: string): BlueprintRecord | undefined {
    return listRecords(entityKey).find((row) => String(row.id) === String(id));
  }

  function createRecord(entityKey: string, draft: Record<string, unknown>): MutationResult {
    const entity = entityMap.get(entityKey);
    const existing = listRecords(entityKey);
    const validation = validatePayload(entityKey, draft, { requireMandatoryAttachments: true });
    if (!validation.ok) {
      return validation;
    }

    const id =
      typeof draft.id === 'string' && draft.id.trim().length > 0
        ? draft.id.trim()
        : generateRecordId(entityKey, entity, existing);
    if (existing.some((row) => String(row.id) === id)) {
      return { ok: false, error: '记录编号已存在', blockedBy: 'duplicate_id' };
    }
    const initialStatus =
      typeof draft.status === 'string' && draft.status.trim().length > 0
        ? draft.status.trim()
        : entity?.initialStatus || smInitialMap.get(entityKey) || 'draft';

    const record: BlueprintRecord = {
      ...cloneDeep(draft),
      id,
      status: initialStatus,
      createdAt: formatTimestamp(snapshot.simulatedClock),
      updatedAt: formatTimestamp(snapshot.simulatedClock)
    };

    if (isEffectiveDatedEntity(entity)) {
      const currentVersion = typeof record.version === 'number' ? record.version : 1;
      record.version = currentVersion;
      if (!Array.isArray(record.versionHistory)) {
        record.versionHistory = [];
      }
    }

    const nextRows = [record, ...existing];
    const entityLabel = getEntityLabel(entity, entityKey);
    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      records: {
        ...snapshot.records,
        [entityKey]: nextRows
      },
      auditLogs: appendAudit(
        snapshot.auditLogs,
        entityKey,
        id,
        'create',
        `新增「${entityLabel}」记录 ${id}`
      )
    });

    return {
      ok: true,
      data: cloneDeep(record),
      message: `已新增「${entityLabel}」记录 ${id}`
    };
  }

  function updateRecord(
    entityKey: string,
    id: string,
    patch: Record<string, unknown>
  ): MutationResult {
    const entity = entityMap.get(entityKey);
    const existing = listRecords(entityKey);
    const idx = existing.findIndex((row) => String(row.id) === String(id));
    if (idx < 0) {
      return {
        ok: false,
        error: `未找到记录：${entityKey}/${id}`,
        blockedBy: 'not_found'
      };
    }

    const previous = existing[idx];
    const merged: BlueprintRecord = {
      ...cloneDeep(previous),
      ...cloneDeep(patch),
      id: previous.id,
      updatedAt: formatTimestamp(snapshot.simulatedClock)
    };

    const validation = validatePayload(entityKey, merged, { requireMandatoryAttachments: false });
    if (!validation.ok) {
      return validation;
    }

    if (isEffectiveDatedEntity(entity)) {
      const prevVersion = typeof previous.version === 'number' ? previous.version : 1;
      const prevHistory = Array.isArray(previous.versionHistory) ? cloneDeep(previous.versionHistory) : [];
      const archivedSnapshot: Record<string, unknown> = cloneDeep(previous);
      delete archivedSnapshot.versionHistory;
      archivedSnapshot.archivedAt = formatTimestamp(snapshot.simulatedClock);
      archivedSnapshot.version = prevVersion;
      if (typeof archivedSnapshot.versionNo !== 'number') {
        archivedSnapshot.versionNo = prevVersion;
      }
      merged.version = prevVersion + 1;
      if (typeof previous.versionNo === 'number') {
        merged.versionNo = previous.versionNo + 1;
      }
      merged.versionHistory = [...prevHistory, archivedSnapshot];
    }

    const nextRows = existing.slice();
    nextRows[idx] = merged;
    const entityLabel = getEntityLabel(entity, entityKey);
    const actionLabel = isEffectiveDatedEntity(entity) ? `升版至 v${merged.version ?? 2}` : '更新';

    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      records: {
        ...snapshot.records,
        [entityKey]: nextRows
      },
      auditLogs: appendAudit(
        snapshot.auditLogs,
        entityKey,
        id,
        'update',
        `${actionLabel}「${entityLabel}」记录 ${id}`
      )
    });

    return {
      ok: true,
      data: cloneDeep(merged),
      message: `已${actionLabel}「${entityLabel}」记录 ${id}`
    };
  }

  function deleteRecord(entityKey: string, id: string): MutationResult {
    const entity = entityMap.get(entityKey);
    if (entity && entity.allowDelete === false) {
      return {
        ok: false,
        error: `「${getEntityLabel(entity, entityKey)}」禁止删除记录`,
        blockedBy: 'delete_forbidden'
      };
    }

    const existing = listRecords(entityKey);
    const idx = existing.findIndex((row) => String(row.id) === String(id));
    if (idx < 0) {
      return {
        ok: false,
        error: `未找到记录：${entityKey}/${id}`,
        blockedBy: 'not_found'
      };
    }

    const removed = existing[idx];
    const nextRows = existing.filter((row) => String(row.id) !== String(id));
    const entityLabel = getEntityLabel(entity, entityKey);

    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      records: {
        ...snapshot.records,
        [entityKey]: nextRows
      },
      auditLogs: appendAudit(
        snapshot.auditLogs,
        entityKey,
        id,
        'delete',
        `删除「${entityLabel}」记录 ${id}`
      )
    });

    return {
      ok: true,
      data: cloneDeep(removed),
      message: `已删除「${entityLabel}」记录 ${id}`
    };
  }

  function transitionRecord(
    entityKey: string,
    id: string,
    toStatus: string,
    note?: string
  ): MutationResult {
    const entity = entityMap.get(entityKey);
    const existing = listRecords(entityKey);
    const idx = existing.findIndex((row) => String(row.id) === String(id));
    if (idx < 0) {
      return {
        ok: false,
        error: `未找到记录：${entityKey}/${id}`,
        blockedBy: 'not_found'
      };
    }

    const current = existing[idx];
    const fromStatus = String(current.status ?? '');
    const entityTransitions = allTransitions.filter((tr) => getTransitionEntity(tr) === entityKey);
    let resolvedToStatus = toStatus;
    let matchedRule: BlueprintTransitionRule | undefined;

    if (entityTransitions.length > 0) {
      matchedRule = entityTransitions.find((tr) => tr.from === fromStatus && tr.to === toStatus);
      if (!matchedRule) {
        matchedRule = entityTransitions.find((tr) => tr.from === fromStatus && tr.action === toStatus);
        if (matchedRule) {
          resolvedToStatus = matchedRule.to;
        }
      }
      if (!matchedRule) {
        const fromLabel = resolveStoreStatusLabel(bundle, entityKey, fromStatus);
        const toLabel = resolveStoreStatusLabel(bundle, entityKey, toStatus);
        return {
          ok: false,
          error: `不允许从状态「${fromLabel}」流转至「${toLabel}」`,
          blockedBy: 'invalid_transition'
        };
      }
      if (!isRoleAllowedForRule(matchedRule.allowedRoles, snapshot.activeRole)) {
        const roleLabel = resolveRoleLabel(bundle, snapshot.activeRole);
        return {
          ok: false,
          error: `当前角色「${roleLabel}」无权执行该状态流转`,
          blockedBy: 'role_forbidden'
        };
      }
      if (!canAccessWithScope(snapshot.activeRole, snapshot.activeDept, undefined, matchedRule.allowedDepts)) {
        return {
          ok: false,
          error: `当前部门无权执行该状态流转`,
          blockedBy: 'dept_forbidden'
        };
      }
      if (matchedRule.guardCondition && !evaluateCondition(matchedRule.guardCondition, current)) {
        return {
          ok: false,
          error: `状态流转条件未满足：${matchedRule.guard || `${resolveStoreStatusLabel(bundle, entityKey, fromStatus)} 至 ${resolveStoreStatusLabel(bundle, entityKey, resolvedToStatus)}`}`,
          blockedBy: 'guard_failed'
        };
      }
      if (Array.isArray(matchedRule.requireAttachments)) {
        for (const attId of matchedRule.requireAttachments) {
          if (readAttachmentList(current, attId).length === 0) {
            return {
              ok: false,
              error: `状态流转前请先上传必填附件：${attId}`,
              blockedBy: `required_attachment:${attId}`
            };
          }
        }
      }
    }

    const leavingDraft = fromStatus === 'draft' && resolvedToStatus !== 'cancelled';
    if (leavingDraft) {
      const entityAttachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
      for (const att of entityAttachments) {
        if (!att.required || !evaluateCondition(att.when, current)) {
          continue;
        }
        const minCount = typeof att.minCount === 'number' && att.minCount > 0 ? att.minCount : 1;
        if (readAttachmentList(current, att.id).length < minCount) {
          const attLabel = att.name || att.label || att.id;
          return {
            ok: false,
            error: `请上传必填附件：${attLabel}，至少需要 ${minCount} 份`,
            blockedBy: `required_attachment:${att.id}`
          };
        }
      }
    }

    const updated: BlueprintRecord = {
      ...cloneDeep(current),
      status: resolvedToStatus,
      updatedAt: formatTimestamp(snapshot.simulatedClock)
    };
    const nextRows = existing.slice();
    nextRows[idx] = updated;
    const entityLabel = getEntityLabel(entity, entityKey);
    const fromLabel = resolveStoreStatusLabel(bundle, entityKey, fromStatus);
    const toLabel = resolveStoreStatusLabel(bundle, entityKey, resolvedToStatus);

    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      records: {
        ...snapshot.records,
        [entityKey]: nextRows
      },
      auditLogs: appendAudit(
        snapshot.auditLogs,
        entityKey,
        id,
        `transition:${resolvedToStatus}`,
        `「${entityLabel}」${id} 状态流转：${fromLabel} 至 ${toLabel}`,
        note
      )
    });

    return {
      ok: true,
      data: cloneDeep(updated),
      message: `状态已更新为「${toLabel}」`
    };
  }

  function listPendingApprovals(): PendingApprovalItem[] {
    const items: PendingApprovalItem[] = [];
    for (const [entityKey, rows] of Object.entries(snapshot.records)) {
      const entity = entityMap.get(entityKey);
      const entityLabel = getEntityLabel(entity, entityKey);
      const entityTransitions = allTransitions.filter((tr) => getTransitionEntity(tr) === entityKey);
      if (entityTransitions.length === 0) {
        continue;
      }
      for (const row of rows) {
        if (typeof row.status !== 'string' || !isPendingApprovalStatus(row.status)) {
          continue;
        }
        if (hasOutgoingApprovalTransition(entityTransitions, row.status)) {
          const outgoing = entityTransitions.filter((tr) => tr.from === row.status);
          const approveTr =
            outgoing.find((tr) => tr.to === 'approved') ??
            outgoing.find((tr) => matchesDecisionTransition(tr, 'approved'));
          const rejectTr =
            outgoing.find((tr) => tr.to === 'rejected') ??
            outgoing.find((tr) => matchesDecisionTransition(tr, 'rejected'));
          const approveAllowedRoles = Array.isArray(approveTr?.allowedRoles) ? approveTr.allowedRoles : [];
          const rejectAllowedRoles = Array.isArray(rejectTr?.allowedRoles) ? rejectTr.allowedRoles : [];
          const allowedRoles = approveAllowedRoles.length > 0 ? approveAllowedRoles : rejectAllowedRoles;
          const titleCandidates = [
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
          let resolvedTitle = '';
          for (const key of titleCandidates) {
            const val = row[key];
            if (typeof val === 'string' && val.trim().length > 0) {
              resolvedTitle = val.trim();
              break;
            }
          }
          if (!resolvedTitle) {
            for (const [key, val] of Object.entries(row)) {
              if (/name$|title$/i.test(key) && typeof val === 'string' && val.trim().length > 0) {
                resolvedTitle = val.trim();
                break;
              }
            }
          }
          if (!resolvedTitle) {
            const codeVal = row.code;
            resolvedTitle =
              typeof codeVal === 'string' && codeVal.trim().length > 0
                ? codeVal.trim()
                : row.id;
          }

          const ownerCandidates = [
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
          let resolvedOwner = '';
          for (const key of ownerCandidates) {
            const val = row[key];
            if (typeof val === 'string' && val.trim().length > 0) {
              resolvedOwner = val.trim();
              break;
            }
          }
          if (!resolvedOwner) {
            const fallbackRoleId =
              allowedRoles[0] || snapshot.activeRole || initialRole;
            resolvedOwner = resolveRoleLabel(bundle, fallbackRoleId);
          }

          const rawUpdated =
            typeof row.updatedAt === 'string' && row.updatedAt.trim().length > 0
              ? row.updatedAt.trim()
              : typeof row.createdAt === 'string' && row.createdAt.trim().length > 0
                ? row.createdAt.trim()
                : '';
          const resolvedUpdatedAt = rawUpdated
            ? formatTimestamp(rawUpdated)
            : new Date().toISOString().slice(0, 16).replace('T', ' ');

          items.push({
            entityKey,
            entityLabel,
            record: row,
            title: resolvedTitle,
            owner: resolvedOwner,
            updatedAt: resolvedUpdatedAt,
            allowedRoles,
            approveAllowedRoles,
            rejectAllowedRoles
          });
        }
      }
    }
    return items;
  }

  function canRoleDecideApproval(
    entityKey: string,
    recordId: string,
    decision?: 'approved' | 'rejected' | 'approve' | 'reject'
  ): boolean {
    const current = getRecord(entityKey, recordId);
    if (!current) {
      return false;
    }
    const fromStatus = String(current.status ?? '');
    if (!isPendingApprovalStatus(fromStatus)) {
      return false;
    }
    const entityTransitions = allTransitions.filter((tr) => getTransitionEntity(tr) === entityKey);
    const outgoing = entityTransitions.filter((tr) => tr.from === fromStatus);
    if (outgoing.length === 0) {
      return false;
    }
    const checkRule = (rule: BlueprintTransitionRule | undefined): boolean => {
      if (!rule) {
        return false;
      }
      return isRoleAllowedForRule(rule.allowedRoles, snapshot.activeRole);
    };
    if (decision) {
      const normalized = normalizeDecision(decision);
      const exact = outgoing.find((tr) => tr.to === normalized);
      const matched = exact ?? outgoing.find((tr) => matchesDecisionTransition(tr, normalized));
      return checkRule(matched);
    }
    const approveTr =
      outgoing.find((tr) => tr.to === 'approved') ??
      outgoing.find((tr) => matchesDecisionTransition(tr, 'approved'));
    const rejectTr =
      outgoing.find((tr) => tr.to === 'rejected') ??
      outgoing.find((tr) => matchesDecisionTransition(tr, 'rejected'));
    return checkRule(approveTr) || checkRule(rejectTr);
  }

  function decideApproval(
    entityKey: string,
    id: string,
    decision: 'approved' | 'rejected' | 'approve' | 'reject',
    note?: string
  ): MutationResult {
    const normalizedDecision = normalizeDecision(decision);
    const current = getRecord(entityKey, id);
    if (!current) {
      return {
        ok: false,
        error: `未找到待审批记录：${entityKey}/${id}`,
        blockedBy: 'not_found'
      };
    }
    const fromStatus = String(current.status ?? '');
    const fromLabel = resolveStoreStatusLabel(bundle, entityKey, fromStatus);
    const entityTransitions = allTransitions.filter((tr) => getTransitionEntity(tr) === entityKey);
    const outgoing = entityTransitions.filter((tr) => tr.from === fromStatus);
    const exact = outgoing.find((tr) => tr.to === normalizedDecision);
    const matched = exact ?? outgoing.find((tr) => matchesDecisionTransition(tr, normalizedDecision));
    if (!matched) {
      return {
        ok: false,
        error: `当前状态「${fromLabel}」无可用的${normalizedDecision === 'approved' ? '审批通过' : '审批驳回'}流转`,
        blockedBy: 'invalid_transition'
      };
    }
    const decisionNote = note && note.trim().length > 0
      ? `${normalizedDecision === 'approved' ? '审批通过' : '审批驳回'}：${note.trim()}`
      : normalizedDecision === 'approved'
        ? '审批通过'
        : '审批驳回';
    return transitionRecord(entityKey, id, matched.to, decisionNote);
  }

  function setActiveRole(role: string): void {
    const nextRole = role.trim();
    if (!nextRole || nextRole === snapshot.activeRole) {
      return;
    }
    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      activeRole: nextRole
    });
  }

  function setActiveDept(deptId: string): void {
    const nextDept = deptId.trim();
    if (!nextDept || nextDept === snapshot.activeDept) {
      return;
    }
    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      activeDept: nextDept
    });
  }

  function setSimulatedClock(clock: string): void {
    const nextClock = clock.trim();
    if (!nextClock || nextClock === snapshot.simulatedClock) {
      return;
    }
    commit({
      ...snapshot,
      revision: snapshot.revision + 1,
      simulatedClock: nextClock
    });
  }

  function resetAll(): void {
    const storage = getStorage();
    if (storage) {
      try {
        storage.removeItem(storageKey);
      } catch {
        undefined;
      }
    }
    snapshot = buildFreshSnapshot();
    postSyncMessage('RESET', snapshot.revision);
    listeners.forEach((listener) => listener());
  }

  return {
    slug,
    storageKey,
    bundle,
    get activeRole(): string {
      return snapshot.activeRole;
    },
    get activeDept(): string {
      return snapshot.activeDept;
    },
    get simulatedClock(): string {
      return snapshot.simulatedClock;
    },
    get auditLogs(): BlueprintAuditLog[] {
      return snapshot.auditLogs;
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot(): BlueprintRuntimeSnapshot {
      return snapshot;
    },
    getServerSnapshot(): BlueprintRuntimeSnapshot {
      return serverSnapshot;
    },
    hydrateFromStorage,
    listRecords,
    getRecord,
    createRecord,
    updateRecord,
    deleteRecord,
    transitionRecord,
    listPendingApprovals,
    canRoleDecideApproval,
    decideApproval,
    canAccessWithScope,
    filterRecordsByDept<T extends BlueprintRecord>(records: readonly T[], dept?: string): T[] {
      return filterRecordsByDept(records, dept ?? snapshot.activeDept);
    },
    setActiveRole,
    setActiveDept,
    setSimulatedClock,
    resetAll,
    resetData: resetAll
  };
}

export function useBlueprintStore(store: BlueprintRuntimeStore): BlueprintRuntimeSnapshot {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      store.hydrateFromStorage();
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [store]);
  const liveSnapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );
  return hydrated ? liveSnapshot : store.getServerSnapshot();
}
