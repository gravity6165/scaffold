import type { BlueprintRecord, BlueprintRoleEntry } from './blueprintRuntimeStore';

export const TRANSITION_ACTION_LABEL_MAP: Record<string, string> = {
  submit_po: '提交审批',
  approve_po: '审批通过',
  reject_po: '驳回',
  confirm_receipt: '确认入库',
  submit_writeoff: '提交审批',
  approve_writeoff: '审批通过',
  reject_writeoff: '驳回',
  complete_writeoff: '确认核销',
  submit_shift: '提交复核',
  reconcile_shift: '确认日结',
  flag_discrepancy: '标记差异',
  start_count: '开始盘点',
  submit_count: '提交盘点',
  approve_variance: '批准调账',
  reject_variance: '退回重盘',
  publish_bid: '发布招标',
  submit_bid: '提交投标',
  open_bid: '开标',
  evaluate_bid: '评标',
  award_bid: '定标',
  close_bid: '关闭招标',
  cancel_bid: '取消招标'
};

const AUDIT_ACTION_LABEL_MAP: Record<string, string> = {
  create: '新建',
  created: '新建',
  add: '新增',
  update: '编辑',
  updated: '编辑',
  edit: '编辑',
  edited: '编辑',
  submit: '提交',
  submitted: '提交',
  approve: '同意',
  approved: '同意',
  reject: '驳回',
  rejected: '驳回',
  delete: '删除',
  deleted: '删除',
  remove: '删除',
  removed: '删除',
  transition: '状态变更',
  status_change: '状态变更',
  publish: '发布',
  published: '发布',
  cancel: '作废',
  cancelled: '作废',
  void: '作废',
  voided: '作废',
  close: '关闭',
  closed: '关闭',
  complete: '完成',
  completed: '完成',
  confirm: '确认',
  confirmed: '确认',
  return: '退回',
  returned: '退回',
  archive: '归档',
  archived: '归档',
  review: '复核',
  audit: '审核',
  verify: '核验',
  assign: '指派',
  dispatch: '派发',
  withdraw: '撤回'
};

const FALLBACK_ROLE_LABEL_MAP: Record<string, string> = {
  admin: '系统管理员',
  super: '超级管理员',
  super_admin: '超级管理员',
  system_admin: '系统管理员',
  hq_admin: '总部管理员',
  owner: '负责人',
  supply_director: '供应总监',
  supply_manager: '供应经理',
  procurement_director: '采购总监',
  procurement_manager: '采购经理',
  purchasing_manager: '采购经理',
  buyer: '采购专员',
  finance_director: '财务总监',
  finance_manager: '财务经理',
  finance_officer: '财务专员',
  accountant: '会计',
  cost_engineer: '造价工程师',
  cost_manager: '造价经理',
  project_manager: '项目经理',
  project_director: '项目总监',
  site_supervisor: '现场主管',
  site_engineer: '现场工程师',
  warehouse_manager: '仓库管理员',
  inventory_manager: '库存管理员',
  quality_inspector: '质检员',
  qa_manager: '质量经理',
  ops_manager: '运营经理',
  ops_director: '运营总监',
  sales_manager: '销售经理',
  sales_rep: '销售专员',
  hr_manager: '人事经理',
  general_manager: '总经理',
  legal_counsel: '法务专员',
  legal_manager: '法务经理',
  reviewer: '审核人',
  approver: '审批人',
  operator: '操作员',
  staff: '经办人',
  supplier: '供应商',
  vendor: '供应商',
  contractor: '承包商',
  customer: '客户'
};

const ACTION_VERB_PREFIX_RULES: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /^publish(?:_|$)/, label: '发布' },
  { pattern: /^submit(?:_|$)/, label: '提交' },
  { pattern: /^approve(?:_|$)/, label: '审批通过' },
  { pattern: /^reject(?:_|$)/, label: '驳回' },
  { pattern: /^confirm(?:_|$)/, label: '确认执行' },
  { pattern: /^complete(?:_|$)/, label: '确认完成' },
  { pattern: /^reconcile(?:_|$)/, label: '确认核对' },
  { pattern: /^start(?:_|$)/, label: '开始执行' },
  { pattern: /^close(?:_|$)/, label: '关闭单据' },
  { pattern: /^cancel(?:_|$)/, label: '取消' },
  { pattern: /^flag(?:_|$)/, label: '标记异常' },
  { pattern: /^verify(?:_|$)/, label: '核验' },
  { pattern: /^audit(?:_|$)/, label: '审核' },
  { pattern: /^review(?:_|$)/, label: '复核' },
  { pattern: /^award(?:_|$)/, label: '定标' },
  { pattern: /^open(?:_|$)/, label: '开启' },
  { pattern: /^evaluate(?:_|$)/, label: '评估' },
  { pattern: /^archive(?:_|$)/, label: '归档' },
  { pattern: /^dispatch(?:_|$)/, label: '派发' },
  { pattern: /^assign(?:_|$)/, label: '指派' },
  { pattern: /^issue(?:_|$)/, label: '签发' },
  { pattern: /^receive(?:_|$)/, label: '接收' },
  { pattern: /^deliver(?:_|$)/, label: '交付' },
  { pattern: /^settle(?:_|$)/, label: '结算' },
  { pattern: /^pay(?:_|$)/, label: '支付' },
  { pattern: /^refund(?:_|$)/, label: '退款' },
  { pattern: /^send(?:_|$)/, label: '发送' },
  { pattern: /^pause(?:_|$)/, label: '暂停' },
  { pattern: /^resume(?:_|$)/, label: '恢复' },
  { pattern: /^release(?:_|$)/, label: '放行' },
  { pattern: /^withdraw(?:_|$)/, label: '撤回' },
  { pattern: /^return(?:_|$)/, label: '退回' }
];

const APPROVAL_ACTION_RE = /(?:^|[_:\-\s])(?:approve|approved|reject|rejected)(?:$|[_:\-\s])|(?:同意|驳回|审批通过|批准|拒绝)/i;

const ACTION_OBJECT_LABEL_MAP: Record<string, string> = {
  bid: '招标',
  tender: '招标',
  po: '采购单',
  order: '单据',
  quote: '报价',
  contract: '合同',
  invoice: '发票',
  payment: '付款',
  receipt: '入库',
  shipment: '发货',
  delivery: '交付',
  variance: '差异',
  count: '盘点',
  shift: '班次',
  writeoff: '核销',
  plan: '计划',
  budget: '预算',
  task: '任务',
  report: '报告',
  ticket: '工单',
  claim: '申诉',
  request: '申请',
  record: '记录',
  item: '条目'
};

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

export function splitNumericUnitLabel(rawLabel: string): { label: string; unit: string | null } {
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

export function isSuperAdminRoleId(roleId: string): boolean {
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

export function isApprovalActionKey(raw: string): boolean {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (APPROVAL_ACTION_RE.test(s)) return true;
  if (s === '审批') return true;
  return false;
}

export function isApprovalTransition(tr: {
  action?: string;
  label?: string;
  to?: string;
}): boolean {
  const action = String(tr.action || '').trim();
  const label = String(tr.label || '').trim();
  const to = String(tr.to || '').trim();
  if (isApprovalActionKey(action) || isApprovalActionKey(label)) return true;
  if (/^(?:approved|rejected)$/i.test(to)) return true;
  return false;
}

export function resolveSemanticButtonLabel(raw: string, maxLen = 10): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '执行';
  const key = trimmed.toLowerCase();
  if (TRANSITION_ACTION_LABEL_MAP[key]) {
    return TRANSITION_ACTION_LABEL_MAP[key];
  }
  if (AUDIT_ACTION_LABEL_MAP[key]) {
    return AUDIT_ACTION_LABEL_MAP[key];
  }
  for (const rule of ACTION_VERB_PREFIX_RULES) {
    if (rule.pattern.test(key)) {
      const rest = key.replace(rule.pattern, '').trim();
      const objLabel = rest ? ACTION_OBJECT_LABEL_MAP[rest] : undefined;
      if (objLabel && `${rule.label}${objLabel}`.length <= maxLen && !/^(?:审批通过|确认执行|确认完成|确认核对|开始执行|关闭单据|标记异常)$/.test(rule.label)) {
        return `${rule.label}${objLabel}`;
      }
      return rule.label;
    }
  }
  if (/^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/i.test(trimmed)) {
    const parts = key.split('_').filter(Boolean);
    const verb = parts[0] ? AUDIT_ACTION_LABEL_MAP[parts[0]] : undefined;
    const obj = parts[parts.length - 1] ? ACTION_OBJECT_LABEL_MAP[parts[parts.length - 1]] : undefined;
    if (verb && obj) {
      return `${verb}${obj}`.slice(0, maxLen);
    }
    if (verb) return verb;
    return '推进状态';
  }
  const cleaned = trimmed.replace(/[（）【】()·—]/g, '').trim();
  if (cleaned.length <= maxLen) {
    return cleaned;
  }
  const compact = cleaned
    .replace(/(提交给|提交至|提交|确认|执行|进行|完成|审批|办理|审核)/g, '')
    .trim();
  return (compact.length >= 2 && compact.length <= maxLen ? compact : cleaned).slice(0, maxLen);
}

export function formatAuditTimestamp(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s || s === '-') return '-';
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/.test(s)) {
    return s;
  }
  const isoPlain = s.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?$/);
  if (isoPlain) {
    return `${isoPlain[1]} ${isoPlain[2]}`;
  }
  const parsed = Date.parse(s);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return `${d.getFullYear()}-${padTwo(d.getMonth() + 1)}-${padTwo(d.getDate())} ${padTwo(d.getHours())}:${padTwo(d.getMinutes())}`;
  }
  return s;
}

export function localizeAuditAction(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '操作';
  const lower = s.toLowerCase();
  if (AUDIT_ACTION_LABEL_MAP[lower]) {
    return AUDIT_ACTION_LABEL_MAP[lower];
  }
  if (TRANSITION_ACTION_LABEL_MAP[lower]) {
    return TRANSITION_ACTION_LABEL_MAP[lower];
  }
  if (/[\u4e00-\u9fa5]/.test(s)) {
    return s;
  }
  return resolveSemanticButtonLabel(s, 10);
}

export function resolveRoleLabel(
  rawRole: unknown,
  roles: readonly BlueprintRoleEntry[]
): string {
  const s = String(rawRole ?? '').trim();
  if (!s || s === '-') return '-';
  if (/[\u4e00-\u9fa5]/.test(s)) {
    return s;
  }
  const lower = s.toLowerCase();
  const exact = roles.find((r) => r.id === s) ?? roles.find((r) => r.id.toLowerCase() === lower);
  if (exact) {
    const label = String(exact.name || exact.label || '').trim();
    if (label) return label;
  }
  if (FALLBACK_ROLE_LABEL_MAP[lower]) {
    return FALLBACK_ROLE_LABEL_MAP[lower];
  }
  if (/^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/i.test(s)) {
    const parts = lower.split('_').filter(Boolean);
    const tail = parts[parts.length - 1];
    if (tail && FALLBACK_ROLE_LABEL_MAP[tail]) {
      return FALLBACK_ROLE_LABEL_MAP[tail];
    }
    return '经办角色';
  }
  return s;
}

export function isDuplicateRecordCodeField(
  key: string,
  val: string,
  detailCode: string,
  entityKey: string
): boolean {
  if (!detailCode) return false;
  if (val && val === detailCode) return true;
  const lowerKey = key.toLowerCase();
  const lowerEntity = entityKey.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (lowerKey === 'code' || lowerKey === 'recordcode' || lowerKey === 'doccode') {
    return true;
  }
  if (lowerEntity && (lowerKey === `${lowerEntity}code` || lowerKey === `${lowerEntity}no`)) {
    return true;
  }
  return false;
}

const APPROVAL_HIDDEN_KEYS = new Set<string>([
  'id',
  'status',
  'version',
  'versionNo',
  'versionHistory',
  'attachments',
  'createdAt',
  'updatedAt',
  'archivedAt'
]);

export function extractApprovalDetailFields(
  record: BlueprintRecord | undefined,
  entityFieldLabels: Readonly<Record<string, string>> | undefined,
  roles: readonly BlueprintRoleEntry[],
  resolveLabel: (key: string, labels?: Readonly<Record<string, string>>) => string,
  formatScalar: (value: unknown) => string,
  recordId?: string
): Array<{ key: string; label: string; value: string }> {
  if (!record) return [];
  const items: Array<{ key: string; label: string; value: string }> = [];
  for (const [key, rawVal] of Object.entries(record)) {
    if (APPROVAL_HIDDEN_KEYS.has(key)) continue;
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    if (Array.isArray(rawVal) || typeof rawVal === 'object') continue;
    const strVal = String(rawVal).trim();
    if (!strVal) continue;
    if (recordId && strVal === recordId && /code|no|id$/i.test(key)) continue;
    let displayVal: string;
    if (/role/i.test(key)) {
      displayVal = resolveRoleLabel(rawVal, roles);
    } else if (/^\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}/.test(strVal)) {
      displayVal = formatAuditTimestamp(strVal);
    } else {
      displayVal = formatScalar(rawVal);
    }
    if (!displayVal || displayVal === '-') continue;
    const baseLabel = resolveLabel(key, entityFieldLabels);
    items.push({
      key,
      label: baseLabel,
      value: displayVal
    });
    if (items.length >= 12) break;
  }
  const labelCounts = new Map<string, number>();
  for (const item of items) {
    labelCounts.set(item.label, (labelCounts.get(item.label) ?? 0) + 1);
  }
  const seenIndex = new Map<string, number>();
  return items.map((item) => {
    if ((labelCounts.get(item.label) ?? 0) <= 1) {
      return item;
    }
    const nextIdx = (seenIndex.get(item.label) ?? 0) + 1;
    seenIndex.set(item.label, nextIdx);
    const readableKey = item.key
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .trim();
    const shortQualifier = readableKey ? readableKey.split(/\s+/)[0] : String(nextIdx);
    return {
      ...item,
      label: `${item.label}(${shortQualifier})`
    };
  });
}
