import type { TreeNodeItem } from '@/components/archetypes';
import type { ActiveBlueprintBundle, BlueprintPcRouteEntry } from './blueprintBundle';
import type { BlueprintRecord } from './blueprintRuntimeStore';
import type {
  UniversalAttachmentRecord,
  UniversalAttachmentSchema,
  UniversalFieldSchema,
  UniversalFieldType,
  UniversalSubTableColumnSchema,
  UniversalSubTableRow,
  UniversalSubTableSchema
} from './UniversalSurfaceEngine';

export const FIELD_LABEL_MAP: Record<string, string> = {
  id: '编号',
  docNo: '单据编号',
  poNo: '采购单号',
  writeoffNo: '报损单号',
  billNo: '账单编号',
  planNo: '计划单号',
  ticketNo: '工单编号',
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
  mealSlot: '餐次',
  roomNo: '房号',
  dishName: '菜品名称',
  supplierName: '供应商',
  yieldRate: '出成率',
  allergenTags: '过敏原标签',
  tasteModifiers: '口味要求',
  weightG: '留样克重',
  tempC: '验收温度',
  rating: '评分',
  notes: '说明',
  insertNo: '插单编号',
  urgentOrderId: '急单编号',
  targetWorkCenterId: '目标工位中心',
  requestedStartAt: '申请开始时间',
  requestedEndAt: '申请结束时间',
  insertedQty: '插单数量',
  bumpedCount: '顶单笔数',
  maxDelayMinutes: '最大延期(分钟)',
  rollbackSnapshotId: '回滚快照编号',
  approvedBy: '审批人',
  receiptNo: '签收单号',
  callOrderNo: '叫料单号',
  waveNo: '波次号',
  stationCode: '工位编码',
  lotNo: '批次号',
  expectedQty: '应到数量',
  receivedQty: '实收数量',
  shortageQty: '短缺数量',
  duplicateScanCount: '重复扫码次数',
  receiverName: '签收人',
  receiptTime: '签收时间',
  requestedQty: '申请数量',
  deliveredQty: '实发数量',
  orderNo: '订单编号',
  visitNo: '拜访单号',
  disburseNo: '核销单号',
  caseNo: '稽核单号',
  workOrderNo: '派工单号',
  orderCurrency: '订单币种',
  settlementCurrency: '结算币种',
  baseCurrency: '本位币种',
  quoteCurrency: '报价币种',
  refundCurrency: '退款币种',
  fxSnapshotId: '汇率快照编号',
  lockedFxRate: '锁定汇率',
  grossAmountOrderCcy: '订单总额',
  paidAmountOrderCcy: '实付金额(原币)',
  paidAmountBaseCcy: '实付金额(本位币)',
  refundedAmountOrderCcy: '已退金额(原币)',
  refundAmountOrderCcy: '退款金额(原币)',
  refundAmountBaseCcy: '退款金额(本位币)',
  maxRefundableOrderCcy: '可退上限(原币)',
  freightCostOrderCcy: '运费金额(原币)',
  debitAmountOrderCcy: '借方金额(原币)',
  creditAmountOrderCcy: '贷方金额(原币)',
  fxDiffAmountBaseCcy: '汇兑差额(本位币)',
  isSplitShipment: '是否拆单发货',
  paymentTimeoutAt: '支付超时时间',
  targetEntity: '变更对象',
  targetRecordId: '目标记录号',
  fieldChanged: '变更字段',
  beforeValue: '变更前值',
  afterValue: '变更后值',
  operatorRole: '操作角色',
  changedAt: '变更时间',
  auditId: '审计编号'
};

export const FIELD_TOKEN_MAP: Record<string, string> = {
  template: '模板',
  code: '编码',
  name: '名称',
  title: '标题',
  label: '标签',
  delivery: '交付',
  mode: '方式',
  stage: '阶段',
  meal: '餐次',
  slot: '时段',
  room: '房号',
  no: '编号',
  num: '编号',
  number: '数量',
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
  seq: '序号',
  field: '字段',
  changed: '变更',
  entity: '对象',
  currency: '币种',
  ccy: '币种',
  fx: '汇率',
  settlement: '结算',
  gross: '总额',
  paid: '实付',
  refund: '退款',
  refunded: '已退',
  refundable: '可退',
  freight: '运费',
  debit: '借方',
  credit: '贷方',
  diff: '差额',
  base: '本位',
  quote: '报价',
  snapshot: '快照',
  inserted: '插单',
  insert: '插单',
  bumped: '顶单',
  urgent: '急单',
  rollback: '回滚',
  expected: '应到',
  received: '实收',
  shortage: '短缺',
  duplicate: '重复',
  scan: '扫码',
  wave: '波次',
  visit: '拜访',
  disburse: '核销',
  split: '拆单',
  shipment: '发货',
  timeout: '超时'
};

const MATERNITY_DOMAIN_LABEL_MAP: Record<string, string> = {
  motherProfileId: '产妇档案',
  deliveryMode: '分娩方式',
  postpartumStage: '产后阶段',
  motherName: '产妇姓名'
};

const MATERNITY_DOMAIN_TOKEN_MAP: Record<string, string> = {
  delivery: '分娩',
  postpartum: '产后',
  mother: '产妇',
  baby: '宝宝'
};

function isMaternityDomainContext(
  fieldKey: string,
  entityFieldLabels?: Readonly<Record<string, string>>
): boolean {
  const haystack = [
    fieldKey,
    ...(entityFieldLabels ? Object.keys(entityFieldLabels) : []),
    ...(entityFieldLabels ? Object.values(entityFieldLabels) : [])
  ]
    .join(' ')
    .toLowerCase();
  return /postpartum|maternity|mother|baby|lactation|产妇|产后|月子|母婴/.test(haystack);
}

export const CODE_FIELD_CANDIDATES = [
  'docNo',
  'orderNo',
  'visitNo',
  'insertNo',
  'receiptNo',
  'callOrderNo',
  'workOrderNo',
  'disburseNo',
  'caseNo',
  'refundNo',
  'rmaNo',
  'shipmentNo',
  'reservationNo',
  'poNo',
  'writeoffNo',
  'billNo',
  'planNo',
  'ticketNo',
  'batchNo',
  'code',
  'recordNo',
  'serialNo'
];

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


export function translateCamelCaseToChinese(
  fieldKey: string,
  entityFieldLabels?: Readonly<Record<string, string>>
): string {
  const spaced = fieldKey
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ');
  const tokens = spaced
    .split(/\s+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const allowMaternity = isMaternityDomainContext(fieldKey, entityFieldLabels);
  const mapped: string[] = [];
  for (const token of tokens) {
    const zh = (allowMaternity ? MATERNITY_DOMAIN_TOKEN_MAP[token] : undefined) ?? FIELD_TOKEN_MAP[token];
    if (zh && mapped[mapped.length - 1] !== zh) {
      mapped.push(zh);
    }
  }
  if (mapped.length > 0) {
    return mapped.join('');
  }
  return '业务字段';
}

export function resolveFieldLabel(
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
  if (isMaternityDomainContext(fieldKey, entityFieldLabels) && MATERNITY_DOMAIN_LABEL_MAP[fieldKey]) {
    return MATERNITY_DOMAIN_LABEL_MAP[fieldKey];
  }
  if (FIELD_LABEL_MAP[fieldKey]) {
    return FIELD_LABEL_MAP[fieldKey];
  }
  if (/[\u4e00-\u9fff]/.test(fieldKey)) {
    return fieldKey;
  }
  return translateCamelCaseToChinese(fieldKey, entityFieldLabels);
}

export function getFieldLabel(
  key: string,
  entityFieldLabels?: Readonly<Record<string, string>>
): string {
  return resolveFieldLabel(key, undefined, entityFieldLabels);
}

export function formatCellValue(value: unknown, valueLabels?: Readonly<Record<string, string>>): string {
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
  const str = String(value);
  const mapped = valueLabels?.[str.trim()];
  return mapped || str;
}

export function formatBytes(size: number): string {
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

export function normalizeRoutePath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLead = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLead.replace(/\/+$/, '') || '/';
}

export function isOverviewRoute(route: BlueprintPcRouteEntry): boolean {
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

export function findRouteEntry(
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

export function resolveStatusLabel(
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

export function inferRecordCode(record: BlueprintRecord): string {
  for (const key of CODE_FIELD_CANDIDATES) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return String(record.id ?? '').trim();
}

export function inferRecordTitle(record: BlueprintRecord, entityLabel?: string): string {
  const candidates = [
    'title',
    'name',
    'subject',
    'label',
    'skuName',
    'productName',
    'dishName',
    'itemName',
    'materialName',
    'goodsName',
    'mealName',
    'planName',
    'batchName',
    'orderTitle',
    'templateName',
    'projectName',
    'contractName',
    'motherName',
    'customerName',
    'accountName',
    'hospitalName',
    'dealerName'
  ];
  for (const key of candidates) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  const partyKeys = new Set([
    'supplierName',
    'vendorName',
    'partnerName',
    'manufacturerName',
    'ownerName',
    'assigneeName',
    'creatorName',
    'approverName'
  ]);
  for (const [key, val] of Object.entries(record)) {
    if (partyKeys.has(key)) continue;
    if (/name$|title$/i.test(key) && typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  const docCode = inferRecordCode(record);
  const cleanLabel = typeof entityLabel === 'string' ? entityLabel.trim() : '';
  if (cleanLabel && docCode) {
    return docCode.includes(cleanLabel) ? docCode : `${cleanLabel} ${docCode}`;
  }
  if (docCode) {
    return docCode;
  }
  return cleanLabel || record.id;
}

export function inferRecordOwner(record: BlueprintRecord): string {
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

export function inferKanbanSubtitle(record: BlueprintRecord, titleText: string): string {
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

export function inferFieldType(key: string, sample: unknown): UniversalFieldType {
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

export function normalizeSubTableKey(sub: Record<string, unknown>, idx: number): string {
  return String(sub.key ?? sub.id ?? `items_${idx + 1}`);
}

export function normalizeSubTableLabel(sub: Record<string, unknown>, fallback: string): string {
  return String(sub.label ?? sub.name ?? fallback);
}

export function normalizeSubTableColumns(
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

export function countChildItems(record: BlueprintRecord, subKeys: string[]): number {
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

export function buildInitialValues(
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

export function createEmptySubRow(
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

export function buildInitialSubTables(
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

export function resolveTreeNodeLabel(records: BlueprintRecord[], nodeId: string): string {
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

export function buildTreeNodesFromRecords(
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

export function resolveGroupField(records: BlueprintRecord[]): string {
  const candidates = ['category', 'department', 'orgName', 'parentId', 'type', 'group'];
  for (const key of candidates) {
    if (records.some((r) => typeof r[key] === 'string' && String(r[key]).trim().length > 0)) {
      return key;
    }
  }
  return 'category';
}

export function normalizeAttachmentsFromRecord(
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

