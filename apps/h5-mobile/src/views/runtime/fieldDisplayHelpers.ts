import type { BlueprintEntitySchema, BlueprintFieldSchema } from './blueprintRuntimeStore';

const CJK_RE = /[\u4e00-\u9fff]/;
const FAKE_ENUM_VALUE_RE = /^([a-z][a-zA-Z0-9]*)-0?(\d{1,3})$/;
const STATUS_OR_STATE_KEY_RE = /(?:status|state)$/i;

export const COMMON_FIELD_LABEL_MAP: Readonly<Record<string, string>> = {
  id: '单据编号',
  code: '编码',
  title: '标题',
  name: '名称',
  subject: '主题',
  status: '状态',
  state: '状态',
  applicant: '申请人',
  requester: '发起人',
  owner: '负责人',
  manager: '经理',
  department: '部门',
  deptId: '所属部门',
  deptName: '所属部门',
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
  summary: '摘要',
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
  progress: '进度',
  dailyCapacityMinutes: '日可用产能(分钟)',
  equipmentState: '设备状态',
  equipmentCode: '设备编码',
  equipmentName: '设备名称',
  workCenter: '工作中心',
  workCenterCode: '工作中心编码',
  workCenterName: '工作中心名称',
  lineCode: '产线编码',
  lineName: '产线名称',
  shiftCode: '班次编码',
  shiftName: '班次名称',
  cycleTimeSec: '节拍时长(秒)',
  efficiencyRate: '设备效率',
  utilizationRate: '产能利用率',
  oeeRate: '综合效率',
  defectRate: '不良率',
  leadTimeDays: '提前期(天)',
  safetyStock: '安全库存',
  availableQty: '可用数量',
  plannedQty: '计划数量',
  completedQty: '完工数量',
  qualifiedQty: '合格数量',
  scrapQty: '报废数量',
  policyNo: '保单号',
  claimAmount: '理赔金额',
  ticketNo: '工单号',
  severity: '严重程度',
  channel: '来源渠道',
  region: '区域',
  warehouse: '仓库',
  warehouseName: '仓库名称',
  batchNo: '批次号',
  lotNo: '批号',
  spec: '规格型号',
  model: '型号',
  unit: '单位',
  quantity: '数量',
  qty: '数量',
  unitPrice: '单价',
  phone: '联系电话',
  email: '邮箱',
  address: '地址'
};

const FIELD_TOKEN_MAP: Readonly<Record<string, string>> = {
  id: '编号',
  no: '号',
  code: '编码',
  name: '名称',
  title: '标题',
  label: '名称',
  type: '类型',
  category: '分类',
  status: '状态',
  state: '状态',
  stage: '阶段',
  phase: '阶段',
  mode: '模式',
  level: '等级',
  grade: '等级',
  priority: '优先级',
  severity: '严重度',
  daily: '日',
  weekly: '周',
  monthly: '月',
  annual: '年',
  capacity: '产能',
  minutes: '分钟',
  minute: '分钟',
  hours: '小时',
  hour: '小时',
  days: '天',
  day: '天',
  seconds: '秒',
  sec: '秒',
  equipment: '设备',
  device: '设备',
  machine: '机台',
  line: '产线',
  work: '工作',
  center: '中心',
  shift: '班次',
  order: '订单',
  plan: '计划',
  schedule: '排程',
  batch: '批次',
  lot: '批号',
  material: '物料',
  part: '零件',
  sku: '货品',
  product: '产品',
  item: '明细',
  qty: '数量',
  quantity: '数量',
  count: '数量',
  total: '总',
  available: '可用',
  planned: '计划',
  actual: '实际',
  completed: '完工',
  qualified: '合格',
  scrap: '报废',
  defect: '不良',
  rate: '率',
  ratio: '比例',
  score: '评分',
  amount: '金额',
  price: '价格',
  cost: '成本',
  fee: '费用',
  budget: '预算',
  tax: '税',
  discount: '折扣',
  currency: '币种',
  unit: '单位',
  weight: '重量',
  volume: '体积',
  temp: '温度',
  temperature: '温度',
  date: '日期',
  time: '时间',
  start: '开始',
  end: '结束',
  due: '截止',
  effective: '生效',
  expiry: '到期',
  created: '创建',
  updated: '更新',
  submitted: '提交',
  approved: '审批',
  at: '时间',
  by: '人',
  owner: '负责人',
  manager: '经理',
  applicant: '申请人',
  requester: '发起人',
  approver: '审批人',
  operator: '操作员',
  assignee: '处理人',
  handler: '经办人',
  customer: '客户',
  client: '客户',
  supplier: '供应商',
  vendor: '供应商',
  dept: '部门',
  department: '部门',
  org: '组织',
  team: '团队',
  warehouse: '仓库',
  location: '位置',
  site: '站点',
  region: '区域',
  area: '区域',
  room: '房间',
  zone: '区域',
  bin: '库位',
  channel: '渠道',
  source: '来源',
  target: '目标',
  policy: '保单',
  claim: '理赔',
  ticket: '工单',
  case: '案件',
  contract: '合同',
  invoice: '发票',
  payment: '付款',
  settlement: '结算',
  refund: '退款',
  remark: '备注',
  remarks: '备注',
  note: '说明',
  notes: '说明',
  reason: '原因',
  description: '描述',
  summary: '摘要',
  detail: '详情',
  phone: '电话',
  mobile: '手机',
  email: '邮箱',
  address: '地址',
  spec: '规格',
  model: '型号',
  version: '版本',
  is: '是否',
  has: '含',
  need: '需要',
  require: '需',
  required: '必填',
  urgent: '加急',
  risk: '风险',
  audit: '审计',
  check: '检查',
  inspect: '质检',
  inspection: '质检',
  quality: '质量',
  safety: '安全',
  stock: '库存',
  inventory: '库存',
  lead: '提前',
  cycle: '周期',
  efficiency: '效率',
  utilization: '利用率',
  progress: '进度',
  parent: '上级',
  ref: '关联',
  doc: '单据',
  file: '文件',
  photo: '照片',
  image: '图片',
  attachment: '附件'
};

export function translateCamelCaseToChinese(fieldKey: string): string {
  const spaced = String(fieldKey || '')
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
  return mapped.length > 0 ? mapped.join('') : '业务字段';
}

function findChineseLabelInFields(
  key: string,
  fields?: readonly (string | BlueprintFieldSchema)[]
): string | null {
  if (!Array.isArray(fields)) {
    return null;
  }
  for (const field of fields) {
    if (typeof field !== 'string' && field.name === key && typeof field.label === 'string') {
      const trimmed = field.label.trim();
      if (trimmed && trimmed !== key && CJK_RE.test(trimmed)) {
        return trimmed;
      }
    }
  }
  return null;
}

export function resolveH5FieldLabel(
  key: string,
  entity: BlueprintEntitySchema,
  entityFieldLabels?: Readonly<Record<string, string>>,
  extraFields?: readonly (string | BlueprintFieldSchema)[]
): string {
  const mapped = entityFieldLabels?.[key];
  if (typeof mapped === 'string' && mapped.trim() && CJK_RE.test(mapped)) {
    return mapped.trim();
  }
  const extraMatched = findChineseLabelInFields(key, extraFields);
  if (extraMatched) {
    return extraMatched;
  }
  const entityMatched = findChineseLabelInFields(key, entity.fields);
  if (entityMatched) {
    return entityMatched;
  }
  if (COMMON_FIELD_LABEL_MAP[key]) {
    return COMMON_FIELD_LABEL_MAP[key];
  }
  if (CJK_RE.test(key)) {
    return key;
  }
  return translateCamelCaseToChinese(key);
}

export function sanitizeFakeEnumValue(raw: string, fieldKey?: string): string {
  const match = raw.match(FAKE_ENUM_VALUE_RE);
  if (!match) {
    return raw;
  }
  const idx = Math.max(0, Number.parseInt(match[2], 10) - 1);
  const context = `${fieldKey || ''} ${match[1]}`.toLowerCase();
  if (/(equipment|device|machine|line|asset|workcenter)/.test(context)) {
    return ['运行中', '待机', '维保中'][idx % 3];
  }
  if (/(status|state|stage|phase|approval)/.test(context)) {
    return ['待处理', '处理中', '已完成'][idx % 3];
  }
  return ['标准项', '常规项', '优先项'][idx % 3];
}

export function formatH5FieldValue(
  value: unknown,
  fieldKey?: string,
  resolveStatus?: (status: string) => string,
  entityFieldValueLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>
): string {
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
  const raw = String(value).trim();
  if (!raw) {
    return '-';
  }
  if (fieldKey && entityFieldValueLabels?.[fieldKey]?.[raw]) {
    return entityFieldValueLabels[fieldKey][raw];
  }
  if (fieldKey && STATUS_OR_STATE_KEY_RE.test(fieldKey) && resolveStatus) {
    const resolved = resolveStatus(raw);
    if (resolved && resolved !== raw && CJK_RE.test(resolved)) {
      return resolved;
    }
  }
  return sanitizeFakeEnumValue(raw, fieldKey);
}
