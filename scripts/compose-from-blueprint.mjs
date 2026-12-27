import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadRegistries, validateBlueprint } from './verify-domain-blueprints.mjs';

export const GENERATOR_VERSION = '2.0.0';

export function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function toWords(raw) {
  return String(raw || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
}

function toPascalCase(raw) {
  const words = toWords(raw);
  if (words.length === 0) {
    return 'Entity';
  }
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
}

function mapFieldTypeToTs(field) {
  const rawType = String(field && field.type ? field.type : 'string').trim().toLowerCase();
  if (rawType === 'enum') {
    const vals = Array.isArray(field.values) ? field.values.filter((v) => typeof v === 'string') : [];
    if (vals.length > 0) {
      return vals.map((v) => JSON.stringify(v)).join(' | ');
    }
    return 'string';
  }
  if (rawType === 'number' || rawType === 'integer' || rawType === 'float' || rawType === 'decimal') {
    return 'number';
  }
  if (rawType === 'boolean' || rawType === 'bool') {
    return 'boolean';
  }
  if (rawType === 'array<string>' || rawType === 'string[]') {
    return 'string[]';
  }
  if (rawType === 'array<number>' || rawType === 'number[]') {
    return 'number[]';
  }
  if (rawType.startsWith('array<') || rawType === 'array') {
    return 'Record<string, unknown>[]';
  }
  if (rawType === 'object' || rawType === 'json') {
    return 'Record<string, unknown>';
  }
  return 'string';
}

function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function getEntityId(entity) {
  return typeof entity === 'string' ? entity.trim() : String(entity.id || entity.name || '').trim();
}

function hasCjk(value) {
  return /[\u4e00-\u9fff]/.test(String(value || ''));
}

const CHINESE_FIELD_LABELS = {
  id: '主键ID',
  docNo: '单据编号',
  code: '编码',
  name: '名称',
  title: '标题',
  status: '状态',
  remark: '备注',
  note: '说明',
  notes: '备注',
  roomId: '房号',
  motherProfileId: '产妇档案',
  planId: '餐单方案',
  targetServiceDate: '用餐日期',
  submittedAt: '提交时间',
  cutoffTimeSnapshot: '截单时刻',
  submittedAfterCutoff: '是否超点',
  approvalRequired: '需要审批',
  requesterRole: '申请角色',
  requesterId: '申请人',
  approverId: '审批人',
  decisionNote: '审批意见',
  serviceDate: '服务日期',
  mealSlotCode: '餐次',
  mealSlotName: '餐次名称',
  actionType: '操作类型',
  originalDishId: '原菜品',
  targetDishId: '目标菜品',
  tasteModifierIds: '口味偏好',
  reasonText: '原因说明',
  createdAt: '创建时间',
  updatedAt: '更新时间',
  updatedBy: '更新人',
  versionNo: '版本号',
  effectiveFrom: '生效起日',
  effectiveTo: '生效止日',
  revision: '修订号',
  qty: '数量',
  totalQty: '总数量',
  amount: '金额',
  totalAmount: '总金额',
  unitPrice: '单价',
  lineAmount: '行金额',
  unitConversionRate: '换算系数',
  yieldRate: '出成率',
  purchaseUnit: '采购单位',
  netUnit: '净料单位',
  baseUnit: '基础单位',
  supplierId: '供应商',
  supplierCode: '供应商编码',
  supplierName: '供应商名称',
  ingredientId: '食材',
  ingredientCode: '食材编码',
  ingredientName: '食材名称',
  dishId: '菜品',
  dishCode: '菜品编码',
  dishName: '菜品名称',
  dishCategory: '菜品分类',
  skuId: '商品',
  skuCode: '商品编码',
  skuName: '商品名称',
  warehouseId: '仓库',
  warehouseCode: '仓库编码',
  warehouseName: '仓库名称',
  deptId: '部门',
  deptCode: '部门编码',
  deptName: '部门名称',
  buyerId: '采购员',
  plannerId: '计划员',
  keeperId: '仓管员',
  inspectorId: '质检员',
  operatorId: '操作人',
  postingDate: '过账日期',
  periodCode: '会计期间',
  contactName: '联系人',
  phone: '联系电话',
  address: '地址',
  deliveryMode: '分娩方式',
  currentStage: '当前阶段',
  stageName: '阶段名称',
  dayOffset: '天次偏移',
  templateCode: '模板编码',
  templateName: '模板名称',
  profileNo: '档案编号',
  motherName: '产妇姓名',
  checkInDate: '入住日期',
  checkOutDate: '退住日期',
  packageCode: '套餐编码',
  allergenTags: '过敏原标签',
  flavorTags: '风味标签',
  storageTempZone: '存储温区',
  shelfLifeHours: '保质小时数',
  defaultSupplierId: '默认供应商',
  termCode: '词条编码',
  termName: '词条名称',
  termType: '词条类型',
  severityLevel: '严重等级',
  configCode: '配置编码',
  dailyCutoffTime: '每日截单时间',
  nutritionistId: '营养师',
  assessorId: '评估人',
  assessedAt: '评估时间',
  lockedAt: '锁单时间',
  lockSnapshotId: '锁单快照',
  purchaseOrderId: '采购单',
  arrivedAt: '到货时间',
  qcCompletedAt: '质检完成时间',
  overallResult: '整体验收结果',
  bucketCode: '分桶编码',
  bucketLabel: '分桶标签',
  plateCount: '餐盘数量',
  plateQrCode: '餐盘二维码',
  roomQrCode: '房间二维码',
  policyNo: '保单号',
  policyId: '保单',
  holderName: '投保人',
  holderPhone: '投保人电话',
  productId: '险种',
  productCode: '险种编码',
  productName: '险种名称',
  claimType: '理赔类型',
  premiumAmount: '保费金额',
  totalSumInsured: '总保额',
  networkId: '定点网络',
  networkCode: '网络编码',
  networkName: '网络名称',
  incidentDate: '出险日期',
  reportedAt: '报案时间',
  reporterName: '报案人',
  reporterPhone: '报案人电话',
  hospitalName: '就诊医院',
  diagnosisCode: '诊断编码',
  plateNo: '车牌号',
  claimAmount: '索赔金额',
  fnolReportId: '报案单',
  lossAssessmentId: '定损单',
  adjudicationId: '核赔单',
  adjusterId: '查勘员',
  reviewerId: '核赔员',
  liabilityRate: '责任比例',
  totalClaimedAmount: '申报总金额',
  totalAssessedAmount: '定损总金额',
  approvedPayoutTotal: '核定赔付总额',
  escalationThresholdAmount: '升级阈值金额',
  escalationRequired: '需升级审批',
  payoutAmount: '赔付金额',
  payeeName: '收款人',
  payeeAccountMasked: '收款账号',
  issuedAt: '签发时间',
  settledAt: '结案时间',
  notificationChannel: '通知渠道',
  batchNo: '批次号',
  binCode: '库位编码',
  category: '分类',
  spec: '规格',
  estimatedAmount: '预估金额',
  orderedQty: '已下单量',
  receivedQty: '已收货量',
  inspectedQty: '已质检量',
  qualifiedQty: '合格数量',
  rejectedQty: '拒收数量',
  stockedQty: '已入库量',
  returnedQty: '已退货量',
  invoicedQty: '已开票量',
  paidAmount: '已付金额',
  defectReason: '不良原因',
  returnReason: '退货原因',
  invoiceNo: '发票号',
  taxExclusiveAmount: '不含税金额',
  taxAmount: '税额',
  paymentMethod: '付款方式',
  bankRefNo: '银行流水号',
  onHandQty: '在手数量',
  reservedQty: '预占数量',
  availableQty: '可用数量',
  movingAvgCost: '移动平均成本',
  totalValue: '库存货值',
  entryId: '流水号',
  postingTimestamp: '过账时间',
  effectType: '影响类型',
  qtyDelta: '数量变动',
  amountDelta: '金额变动',
  balanceAfter: '变动后结存',
  unitCost: '单位成本',
  sourceDocType: '来源单据类型',
  sourceDocNo: '来源单据号',
  purpose: '用途说明',
  parentCategoryId: '上级分类',
  categoryPath: '分类路径',
  categoryLevel: '分类层级',
  nodeCode: '节点编码',
  nodeName: '节点名称',
  parentFloorId: '所属楼层',
  routePath: '路径',
  nodeLevel: '层级',
  deliveryZone: '配送分区',
  deliverySequence: '配送顺序',
  cartLineCode: '餐车线路',
  occupancyStatus: '入住状态',
  isDefault: '是否默认',
  isOptional: '是否可选',
  isActive: '是否生效',
  isReplaceable: '是否可替换',
  sourceType: '来源类型',
  slotId: '槽位ID',
  plannedServingTime: '计划供餐时间',
  plannedDeliveryTime: '计划配送时间',
  slotStatus: '餐次状态',
  portionQty: '份数',
  changeSource: '变更来源',
  excludedIngredientIds: '排除食材',
  allergenFlags: '过敏提示',
  planVersionNo: '方案版本',
  netRequiredQty: '净料需求量',
  yieldRateSnapshot: '出成率快照',
  grossPurchaseQty: '毛料采购量',
  sourceDishCount: '关联菜品数',
  orderedGrossQty: '订购毛量',
  arrivedQty: '到货数量',
  measuredTempCelsius: '实测温度',
  freshnessGrade: '新鲜度等级',
  defectNote: '缺陷说明',
  insuredId: '被保人ID',
  insuredName: '被保人姓名',
  idCardNo: '证件号码',
  relationType: '与投保人关系',
  age: '年龄',
  coverageShareRate: '受益比例',
  riderName: '附加险名称',
  insuredAmount: '保险金额',
  deductibleAmount: '免赔额',
  copayRate: '自付比例',
  itemCode: '项目编码',
  itemName: '项目名称',
  lossDescription: '损失描述',
  partOrItemName: '定损项目',
  claimedAmount: '申报金额',
  assessedAmount: '核定金额',
  salvageDeduction: '残值扣减',
  adjusterNote: '查勘备注',
  coverageName: '责任名称',
  approvedPayoutAmount: '核定赔付',
  rejectReason: '拒赔原因',
  questionCode: '题号',
  questionCategory: '题目分类',
  answerValue: '作答内容',
  mappedTermIds: '映射词条',
  riskLevel: '风险等级',
  nutritionistNote: '营养师备注',
  adjustedGainQty: '盘盈调整量',
  adjustedLossQty: '盘亏调整量',
  allergenCheckPassed: '过敏校验通过',
  allergenConflictCount: '过敏冲突数',
  allergenSummaryCount: '过敏项汇总',
  allocatedPrepaymentAmount: '预付核销金额',
  allowDirectEditBeforeCutoff: '截单前可直改',
  applicableStages: '适用阶段',
  assembledAt: '装配时间',
  autoApproveMaxAmount: '自动核赔上限',
  autoDeductibleDefault: '车险默认免赔',
  autoWritebackTasteOnFeedback: '反馈自动回写',
  bankAccount: '银行账号',
  batchManaged: '批次管理',
  bucketCount: '分桶数量',
  caloriesKcal: '热量(千卡)',
  cashierId: '出纳员',
  chefId: '主厨',
  cityCode: '城市编码',
  clonedPlanId: '克隆来源方案',
  closedAt: '关账时间',
  closedBy: '关账人',
  coldChainCapable: '支持冷链',
  collectedAt: '收盘时间',
  collectedById: '收盘员',
  commentText: '评价内容',
  contactPhone: '联系电话',
  contractDate: '合同日期',
  contractId: '采购合同',
  cookStatus: '炒制状态',
  cookedAt: '出锅时间',
  cookingBatchId: '炒制批次',
  cookingStation: '灶台工位',
  costCenterCode: '成本中心',
  countDate: '盘点日期',
  countId: '盘点单',
  dailyMealCount: '每日餐数',
  defaultBinCode: '默认库位',
  defaultDeductible: '默认免赔额',
  defaultPortionCount: '默认份数',
  defaultPortionGrams: '默认克重',
  deliveredAt: '送达时间',
  deliveryId: '配送单',
  deliveryWindowEnd: '配送截止',
  deliveryWindowStart: '配送开始',
  directBillingEnabled: '支持直付',
  disposedAt: '销毁时间',
  empCode: '员工编码',
  empName: '员工姓名',
  endDate: '结束日期',
  endorsementNote: '批改备注',
  entreeCount: '热菜数量',
  evidencePhotoUrls: '举证照片',
  expectedDeliveryTime: '预计送达',
  expiresAt: '过期时间',
  expiryDate: '有效期至',
  expiryManaged: '效期管理',
  feedingPreference: '喂养偏好',
  financeId: '财务经办',
  fiscalYear: '会计年度',
  fridgeCode: '留样柜号',
  fromBinCode: '调出库位',
  fromWarehouseId: '调出仓库',
  gainDate: '盘盈日期',
  generatedPoCount: '生成采购单数',
  hasWritebackTaste: '已回写口味',
  inspectionDate: '质检日期',
  inspectionId: '质检单',
  intakeRatePct: '进食率(%)',
  invoiceDate: '开票日期',
  invoiceId: '发票单',
  isAllergenSensitive: '过敏敏感',
  isBatchSplitKey: '分桶拆单键',
  isBatchSplittable: '支持拆单',
  issueDate: '领用日期',
  issueId: '领用单',
  kitchenLabelShort: '后厨简称',
  lastPostingDate: '末次过账日',
  licenseExpiryDate: '证照到期日',
  lineOfBusiness: '业务线',
  location: '所在位置',
  lossDate: '盘亏日期',
  lowRatingPhotoThreshold: '低分拍照阈值',
  managerId: '负责人',
  matchStatus: '三单匹配状态',
  maxCoverageAmount: '最高保额',
  maxMeasuredTempCelsius: '最高实测温度',
  mealPlanRowId: '方案明细行',
  medicalDeductibleDefault: '医疗默认免赔',
  minEntreeCount: '最少热菜数',
  minEntreePerTray: '每盘最少热菜',
  minOrderQty: '起订数量',
  minSoupCount: '最少汤品数',
  minSoupPerTray: '每盘最少汤品',
  mutualExclusionGroup: '互斥分组',
  netQtyPerServing: '每份净重',
  networkType: '网络类型',
  nutritionGoal: '营养目标',
  orderedGrossQty: '订购毛量',
  overallIntakeRatePct: '整体进食率',
  overallRating: '综合评分',
  parentProductId: '上级险种',
  payableStage: '应付阶段',
  paymentDate: '付款日期',
  pendingAfterCutoffCount: '超点待审数',
  periodMonth: '会计月份',
  periodStatus: '期间状态',
  planDate: '计划日期',
  previousPlanId: '上一版方案',
  priceCode: '价目编码',
  proteinGrams: '蛋白质(克)',
  qualificationStatus: '验收结果',
  reasonType: '原因类型',
  receiptDate: '收货日期',
  receiptId: '收货单',
  receivedLineCount: '已收行数',
  receivingQcStartTime: '验收开始时间',
  receivingTempMaxCelsius: '收货温度上限',
  recommendedSopId: '推荐SOP',
  referencePrice: '参考单价',
  rejectedLineCount: '拒收行数',
  requireApprovalAfterCutoff: '超点需审批',
  requireMedicalInvoiceMinCount: '最少医疗票据',
  requireScenePhotoMinCount: '最少现场照片',
  retainedAt: '留样时间',
  retainedById: '留样人',
  returnDate: '退货日期',
  roleId: '角色编码',
  runnerId: '配送员',
  safetyStockQty: '安全库存',
  sampleMinWeightGrams: '留样最低克重',
  sampleRetentionHours: '留样保存小时',
  sampleWeightGrams: '留样克重',
  scannedAt: '扫码时间',
  settlementTerm: '结算账期',
  settlementTier: '理赔层级',
  slaHoursFastTrack: '快赔时效(h)',
  sortOrder: '排序号',
  soupCount: '汤品数量',
  sourcePlanId: '来源计划单',
  sourceQuestionnaireId: '来源问卷单',
  sourceSopId: '来源SOP',
  startDate: '开始日期',
  stockInDate: '入库日期',
  stockInId: '入库单',
  stockStatus: '库存状态',
  storageTempCelsius: '存储温度',
  substitutableGroup: '可替换分组',
  tasteFeedbackTermIds: '口味反馈词',
  tasteLabel: '口味标签',
  tasteModifierKey: '口味键',
  tasteSummaryLabel: '口味摘要',
  taxIncludedPrice: '含税单价',
  taxRate: '税率',
  termId: '词条ID',
  toBinCode: '调入库位',
  toWarehouseId: '调入仓库',
  totalArrivedQty: '到货总数',
  totalBookQty: '账面总数',
  totalBucketPlates: '分桶总盘数',
  totalCountedQty: '实盘总数',
  totalDays: '总天数',
  totalDishPortionCount: '总菜品份数',
  totalGrossQty: '总毛料量',
  totalInspectedQty: '已检总数',
  totalLineCount: '总明细行数',
  totalLockedPlates: '锁单总盘数',
  totalLossAmount: '盘亏总金额',
  totalMealTrayCount: '总餐盘数',
  totalRoomCount: '总房间数',
  totalServiceDays: '总服务天数',
  totalVarianceQty: '差异总数',
  transferDate: '调拨日期',
  waitingPeriodDays: '等待期(天)',
  wasteNote: '剩餐备注',
  wokStation: '炒锅工位',
  writebackApplied: '已应用回写',
  writeoffDate: '报损日期'
};

const FIELD_TOKEN_ZH_MAP = {
  id: 'ID',
  no: '编号',
  code: '编码',
  name: '名称',
  title: '标题',
  label: '标签',
  status: '状态',
  type: '类型',
  category: '分类',
  group: '分组',
  level: '等级',
  stage: '阶段',
  tier: '层级',
  date: '日期',
  time: '时间',
  at: '时间',
  timestamp: '时间戳',
  from: '起始',
  to: '截止',
  start: '开始',
  end: '结束',
  day: '天',
  days: '天数',
  month: '月',
  year: '年',
  hours: '小时',
  qty: '数量',
  count: '数量',
  amount: '金额',
  price: '单价',
  cost: '成本',
  value: '货值',
  rate: '比率',
  pct: '比例',
  percent: '百分比',
  ratio: '比例',
  weight: '重量',
  grams: '克重',
  kcal: '热量',
  temp: '温度',
  celsius: '摄氏度',
  size: '大小',
  min: '最小',
  max: '最大',
  total: '总',
  overall: '整体',
  default: '默认',
  current: '当前',
  source: '来源',
  target: '目标',
  original: '原',
  previous: '上一',
  parent: '上级',
  next: '下一',
  is: '是否',
  has: '是否',
  allow: '允许',
  require: '需要',
  required: '必需',
  auto: '自动',
  active: '生效',
  check: '校验',
  passed: '通过',
  note: '备注',
  notes: '备注',
  remark: '备注',
  reason: '原因',
  comment: '意见',
  description: '描述',
  text: '文本',
  url: '链接',
  urls: '链接',
  qr: '二维码',
  phone: '电话',
  address: '地址',
  city: '城市',
  location: '位置',
  room: '房间',
  floor: '楼层',
  zone: '区域',
  bin: '库位',
  warehouse: '仓库',
  supplier: '供应商',
  dept: '部门',
  emp: '员工',
  owner: '负责人',
  manager: '经理',
  buyer: '采购员',
  planner: '计划员',
  keeper: '仓管员',
  inspector: '质检员',
  adjuster: '查勘员',
  reviewer: '核赔员',
  approver: '审批人',
  requester: '申请人',
  operator: '操作人',
  nutritionist: '营养师',
  chef: '主厨',
  runner: '配送员',
  mother: '产妇',
  profile: '画像',
  patient: '患者',
  customer: '客户',
  holder: '投保人',
  insured: '被保人',
  reporter: '报案人',
  payee: '收款人',
  dish: '菜品',
  meal: '餐次',
  menu: '菜单',
  plan: '方案',
  template: '模板',
  sop: '规范',
  ingredient: '食材',
  allergen: '过敏原',
  taste: '口味',
  flavor: '风味',
  dietary: '膳食',
  portion: '份量',
  plate: '餐盘',
  tray: '餐盘',
  bucket: '分桶',
  sample: '留样',
  fridge: '留样柜',
  kitchen: '后厨',
  cooking: '炒制',
  wok: '灶台',
  station: '工位',
  batch: '批次',
  cutoff: '截单',
  lock: '锁单',
  locked: '锁定',
  order: '单据',
  purchase: '采购',
  contract: '合同',
  policy: '保单',
  claim: '理赔',
  loss: '定损',
  payout: '赔付',
  deductible: '免赔额',
  copay: '自付',
  coverage: '责任',
  liability: '责任',
  salvage: '残值',
  hospital: '医院',
  network: '网络',
  diagnosis: '诊断',
  invoice: '发票',
  tax: '税',
  payment: '付款',
  bank: '银行',
  stock: '库存',
  inventory: '库存',
  transfer: '调拨',
  return: '退货',
  receipt: '收货',
  issue: '领用',
  writeoff: '报损',
  variance: '差异',
  gain: '盘盈',
  book: '账面',
  counted: '实盘',
  period: '期间',
  fiscal: '会计',
  unit: '单位',
  spec: '规格',
  sku: '商品',
  item: '项目',
  product: '产品',
  doc: '单据',
  line: '行',
  row: '行',
  entry: '流水',
  balance: '结存',
  delta: '变动',
  after: '后',
  before: '前',
  version: '版本',
  revision: '修订',
  effective: '生效',
  expiry: '效期',
  expires: '过期',
  license: '证照',
  safety: '安全',
  risk: '风险',
  severity: '严重度',
  conflict: '冲突',
  defect: '缺陷',
  reject: '拒收',
  rejected: '拒收',
  qualified: '合格',
  qualification: '合格',
  inspected: '已检',
  received: '已收',
  ordered: '已订',
  arrived: '到货',
  delivered: '送达',
  collected: '回收',
  retained: '留样',
  disposed: '销毁',
  assembled: '装配',
  cooked: '出锅',
  scanned: '扫码',
  submitted: '提交',
  approved: '核准',
  assessed: '核定',
  settled: '结案',
  closed: '关账',
  updated: '更新',
  created: '创建',
  by: '人',
  feedback: '反馈',
  intake: '进食',
  waste: '剩餐',
  rating: '评分',
  score: '得分',
  sort: '排序',
  sequence: '顺序',
  route: '路线',
  path: '路径',
  channel: '渠道',
  mode: '模式',
  slot: '槽位',
  window: '窗口',
  term: '词条',
  tags: '标签',
  flags: '标记',
  ids: '列表',
  key: '键',
  short: '简称',
  modifier: '修饰'
};

function tokenizeAndTranslateFieldKey(fieldKey) {
  const words = toWords(fieldKey).map((w) => w.toLowerCase());
  if (words.length === 0) {
    return '字段';
  }
  const translated = [];
  for (const word of words) {
    const zh = FIELD_TOKEN_ZH_MAP[word];
    if (zh && translated[translated.length - 1] !== zh) {
      translated.push(zh);
    }
  }
  if (translated.length === 0) {
    return '业务字段';
  }
  const joined = translated.join('');
  return joined.length > 8 ? joined.slice(0, 8) : joined;
}

function splitNumericUnitLabel(rawLabel) {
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

function resolveFieldLabel(field, fieldKey) {
  if (field && typeof field === 'object') {
    if (typeof field.label === 'string' && hasCjk(field.label)) {
      return splitNumericUnitLabel(field.label).label;
    }
    if (typeof field.title === 'string' && hasCjk(field.title)) {
      return splitNumericUnitLabel(field.title).label;
    }
    if (typeof field.displayName === 'string' && hasCjk(field.displayName)) {
      return splitNumericUnitLabel(field.displayName).label;
    }
    if (typeof field.name === 'string' && hasCjk(field.name)) {
      return splitNumericUnitLabel(field.name).label;
    }
  }
  if (fieldKey && Object.prototype.hasOwnProperty.call(CHINESE_FIELD_LABELS, fieldKey)) {
    return CHINESE_FIELD_LABELS[fieldKey];
  }
  if (fieldKey) {
    return tokenizeAndTranslateFieldKey(fieldKey);
  }
  return '业务字段';
}

function normalizeSurfaceField(field) {
  const norm = normalizeFieldDef(field);
  const key = norm.name;
  const label = resolveFieldLabel(field, key);
  const type = String(norm.type || inferFieldTypeFromName(key) || 'string').trim();
  const entry = {
    name: key,
    key,
    label,
    type
  };
  if (typeof norm.required === 'boolean') {
    entry.required = norm.required;
  }
  return entry;
}

function normalizeSurfaceSubTables(subTables) {
  if (!Array.isArray(subTables)) {
    return [];
  }
  return subTables.map((st) => {
    if (!st || typeof st !== 'object') {
      const subId = String(st || '').trim();
      return { id: subId, name: subId, label: subId, fields: [], columns: [] };
    }
    const subId = String(st.id || st.name || '').trim();
    const rawLabel = (typeof st.label === 'string' && st.label.trim())
      || (typeof st.name === 'string' && st.name.trim())
      || (typeof st.title === 'string' && st.title.trim())
      || subId;
    const rawCols = Array.isArray(st.columns) && st.columns.length > 0
      ? st.columns
      : (Array.isArray(st.fields) ? st.fields : []);
    const normalizedCols = rawCols.map((col) => normalizeSurfaceField(col));
    return {
      ...st,
      id: subId,
      label: rawLabel,
      fields: normalizedCols,
      columns: normalizedCols
    };
  });
}

function getEntityLabel(entity, pcBindings = []) {
  if (entity && typeof entity === 'object') {
    if (typeof entity.label === 'string' && entity.label.trim().length > 0) {
      return entity.label.trim();
    }
    if (typeof entity.name === 'string' && entity.name.trim().length > 0) {
      return entity.name.trim();
    }
    if (typeof entity.title === 'string' && entity.title.trim().length > 0) {
      return entity.title.trim();
    }
  }
  const entityId = getEntityId(entity);
  if (Array.isArray(pcBindings) && entityId) {
    const matching = pcBindings.find(
      (b) => b && (b.primaryEntity === entityId || (Array.isArray(b.entities) && b.entities[0] === entityId))
    );
    if (matching) {
      const bLabel = matching.label || matching.moduleName || matching.title;
      if (typeof bLabel === 'string' && bLabel.trim().length > 0) {
        return bLabel.trim();
      }
    }
  }
  return entityId;
}

function getRoleId(role) {
  return typeof role === 'string' ? role.trim() : String(role.id || role.role || role.name || '').trim();
}

function getRoleName(role) {
  if (role && typeof role === 'object') {
    const name = role.name || role.label || role.id;
    if (typeof name === 'string' && name.trim().length > 0) {
      return name.trim();
    }
  }
  return getRoleId(role);
}

function getStateId(state) {
  return typeof state === 'string' ? state.trim() : String(state.id || state.name || '').trim();
}

function getStateLabel(state) {
  if (state && typeof state === 'object' && typeof state.label === 'string' && state.label.trim().length > 0) {
    return state.label.trim();
  }
  return getStateId(state);
}

function getStateCategory(state) {
  if (state && typeof state === 'object' && typeof state.category === 'string' && state.category.trim().length > 0) {
    return state.category.trim();
  }
  return 'active';
}

function generateTypesTs(blueprint) {
  const roles = (blueprint.domain && Array.isArray(blueprint.domain.roles) ? blueprint.domain.roles : [])
    .map(getRoleId)
    .filter(Boolean);
  const roleUnion = roles.length > 0 ? roles.map((r) => JSON.stringify(r)).join(' | ') : 'never';

  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  const smStatusMap = new Map();
  const actionSet = new Set();

  for (const sm of stateMachines) {
    const entityId = String(sm.entity || '').trim();
    const stateIds = (Array.isArray(sm.states) ? sm.states : []).map(getStateId).filter(Boolean);
    const typeName = `${toPascalCase(entityId)}Status`;
    smStatusMap.set(entityId, { typeName, stateIds });
    for (const tr of Array.isArray(sm.transitions) ? sm.transitions : []) {
      if (tr && typeof tr.action === 'string' && tr.action.trim().length > 0) {
        actionSet.add(tr.action.trim());
      }
    }
  }

  const lines = [];
  lines.push(`export type RoleId = ${roleUnion};`);
  lines.push('');

  for (const [, info] of smStatusMap.entries()) {
    const union = info.stateIds.length > 0 ? info.stateIds.map((s) => JSON.stringify(s)).join(' | ') : 'never';
    lines.push(`export type ${info.typeName} = ${union};`);
  }
  if (smStatusMap.size > 0) {
    lines.push('');
  }

  const sortedActions = Array.from(actionSet).sort();
  const actionUnion = sortedActions.length > 0 ? sortedActions.map((a) => JSON.stringify(a)).join(' | ') : 'never';
  lines.push(`export type TransitionAction = ${actionUnion};`);
  lines.push('');

  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  const entityTypeEntries = [];

  for (const entity of entities) {
    const entityId = getEntityId(entity);
    const ifaceName = toPascalCase(entityId);
    entityTypeEntries.push({ entityId, ifaceName });
    lines.push(`export interface ${ifaceName} {`);
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    const emittedKeys = new Set();
    const hasIdField = fields.some((f) => String(f && f.name ? f.name : '').trim() === 'id');
    if (!hasIdField) {
      lines.push('  id: string;');
      emittedKeys.add('id');
    }
    const topology = entity && typeof entity.topology === 'string' ? entity.topology.trim() : '';
    const temporalMode = entity && typeof entity.temporalMode === 'string' ? entity.temporalMode.trim() : '';
    const isTree = topology === 'tree';
    const isEffectiveDated = topology === 'effective-dated' || temporalMode === 'effective-dated' || temporalMode === 'versioned';
    const treeParentField = (entity && entity.treeConfig && typeof entity.treeConfig.parentField === 'string')
      ? entity.treeConfig.parentField.trim()
      : '';
    for (const field of fields) {
      const fName = String(field.name || '').trim();
      if (!fName) {
        continue;
      }
      emittedKeys.add(fName);
      const isNullable = field.nullable === true
        || /^parent.*Id$/i.test(fName)
        || (isTree && (fName === 'parentId' || fName === treeParentField));
      const optional = (field.required === false || isNullable) ? '?' : '';
      let tsType = mapFieldTypeToTs(field);
      if (fName === 'status' && smStatusMap.has(entityId)) {
        tsType = smStatusMap.get(entityId).typeName;
      }
      if (isNullable && !tsType.includes('null')) {
        tsType = `${tsType} | null`;
      }
      lines.push(`  ${fName}${optional}: ${tsType};`);
    }
    if (!emittedKeys.has('updatedAt')) {
      lines.push('  updatedAt?: string;');
      emittedKeys.add('updatedAt');
    }
    if (isTree) {
      if (!emittedKeys.has('parentId')) {
        lines.push('  parentId?: string | null;');
        emittedKeys.add('parentId');
      }
      if (!emittedKeys.has('level')) {
        lines.push('  level?: number;');
        emittedKeys.add('level');
      }
      if (!emittedKeys.has('path')) {
        lines.push('  path?: string;');
        emittedKeys.add('path');
      }
    }
    if (isEffectiveDated) {
      if (!emittedKeys.has('versionNo')) {
        lines.push('  versionNo?: number;');
        emittedKeys.add('versionNo');
      }
      if (!emittedKeys.has('effectiveFrom')) {
        lines.push('  effectiveFrom?: string;');
        emittedKeys.add('effectiveFrom');
      }
      if (!emittedKeys.has('effectiveTo')) {
        lines.push('  effectiveTo?: string;');
        emittedKeys.add('effectiveTo');
      }
      if (!emittedKeys.has('versionHistory')) {
        lines.push('  versionHistory?: Record<string, unknown>[];');
        emittedKeys.add('versionHistory');
      }
    }
    const subTables = entity && Array.isArray(entity.subTables) ? entity.subTables : [];
    for (const subTable of subTables) {
      const subKey = typeof subTable === 'string'
        ? subTable.trim()
        : String((subTable && (subTable.id || subTable.name)) || '').trim();
      if (subKey && !emittedKeys.has(subKey)) {
        lines.push(`  ${subKey}?: Record<string, unknown>[];`);
        emittedKeys.add(subKey);
      }
    }
    const attachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
    for (const att of attachments) {
      const attKey = typeof att === 'string'
        ? att.trim()
        : String((att && (att.id || att.name)) || '').trim();
      if (attKey && !emittedKeys.has(attKey)) {
        lines.push(`  ${attKey}?: Record<string, unknown>[];`);
        emittedKeys.add(attKey);
      }
    }
    lines.push('}');
    lines.push('');
  }

  const entityIdUnion = entityTypeEntries.length > 0
    ? entityTypeEntries.map((e) => JSON.stringify(e.entityId)).join(' | ')
    : 'never';
  lines.push(`export type EntityId = ${entityIdUnion};`);
  lines.push('');

  lines.push('export interface BlueprintSeedState {');
  for (const entry of entityTypeEntries) {
    lines.push(`  ${entry.entityId}: ${entry.ifaceName}[];`);
  }
  lines.push('}');
  lines.push('');

  return `${lines.join('\n')}`;
}

const MASTER_STATUS_LABELS = {
  active: '生效中',
  inactive: '已停用',
  draft: '草稿',
  credit_hold: '授信冻结',
  pending_audit: '待审核',
  discontinued: '已停产',
  planning: '规划中',
  archived: '已归档',
  paused: '已暂停',
  in_progress: '进行中',
  delayed: '已延期',
  closed: '已关闭',
  settled: '已结算',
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

function generateEnumsTs(blueprint) {
  const roles = (blueprint.domain && Array.isArray(blueprint.domain.roles) ? blueprint.domain.roles : [])
    .map((role) => ({
      id: getRoleId(role),
      name: getRoleName(role),
      surfaces: role && Array.isArray(role.surfaces) ? role.surfaces : []
    }));

  const statusEnums = {};
  for (const sm of Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : []) {
    const entityId = String(sm.entity || '').trim();
    statusEnums[entityId] = (Array.isArray(sm.states) ? sm.states : []).map((s) => ({
      id: getStateId(s),
      label: getStateLabel(s),
      category: getStateCategory(s)
    }));
  }

  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    if (!entityId || statusEnums[entityId]) {
      continue;
    }
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    const statusField = fields.find((f) => {
      const norm = normalizeFieldDef(f);
      return norm.name === 'status';
    });
    if (statusField && typeof statusField === 'object' && Array.isArray(statusField.values) && statusField.values.length > 0) {
      statusEnums[entityId] = statusField.values
        .filter((v) => typeof v === 'string' && v.trim())
        .map((v) => {
          const val = v.trim();
          return {
            id: val,
            label: MASTER_STATUS_LABELS[val] || val,
            category: val === 'active' ? 'active' : 'normal'
          };
        });
    }
  }

  const entityLabels = {};
  const entityFieldLabels = {};
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    entityLabels[entityId] = getEntityLabel(entity, pcBindings);

    const fieldMap = {};
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    for (const field of fields) {
      const norm = normalizeFieldDef(field);
      const key = norm.name;
      if (key) {
        fieldMap[key] = resolveFieldLabel(field, key);
      }
    }
    const subTables = entity && Array.isArray(entity.subTables) ? entity.subTables : [];
    for (const subTable of subTables) {
      const subKey = typeof subTable === 'string'
        ? subTable.trim()
        : String((subTable && (subTable.id || subTable.name)) || '').trim();
      if (subKey) {
        fieldMap[subKey] = resolveFieldLabel(subTable, subKey);
      }
      const subFields = subTable && Array.isArray(subTable.fields) ? subTable.fields : [];
      for (const sf of subFields) {
        const snorm = normalizeFieldDef(sf);
        if (snorm.name) {
          fieldMap[snorm.name] = resolveFieldLabel(sf, snorm.name);
        }
      }
    }
    const attachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
    for (const att of attachments) {
      const attKey = typeof att === 'string'
        ? att.trim()
        : String((att && (att.id || att.name)) || '').trim();
      if (attKey) {
        fieldMap[attKey] = resolveFieldLabel(att, attKey);
      }
    }
    entityFieldLabels[entityId] = fieldMap;
  }

  const lines = [
    `export const ROLE_ENUM = ${JSON.stringify(roles, null, 2)} as const;`,
    '',
    `export const STATUS_ENUMS = ${JSON.stringify(statusEnums, null, 2)} as const;`,
    '',
    `export const ENTITY_LABELS = ${JSON.stringify(entityLabels, null, 2)} as const;`,
    '',
    `export const ENTITY_FIELD_LABELS = ${JSON.stringify(entityFieldLabels, null, 2)} as const;`,
    ''
  ];

  return lines.join('\n');
}

function deterministicHash(input) {
  const str = String(input || '');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function inferFieldTypeFromName(name) {
  const lower = String(name || '').toLowerCase();
  if (lower.startsWith('is') || lower.startsWith('has') || lower.startsWith('allow') || lower.startsWith('require') || lower.startsWith('auto') || lower.includes('capable') || lower.includes('managed') || lower.includes('splittable') || lower.includes('replaceable') || lower.includes('optional') || lower.includes('aftercutoff') || lower.includes('required') || lower.includes('sensitive') || lower.includes('conflict') && lower.startsWith('has')) {
    return 'boolean';
  }
  if (lower.endsWith('at') || lower.includes('timestamp')) {
    return 'datetime';
  }
  if (lower.endsWith('date') || lower === 'effectivefrom' || lower === 'effectiveto') {
    return 'date';
  }
  if (lower.includes('qty') || lower.includes('count') || lower.includes('amount') || lower.includes('price') || lower.includes('rate') || lower.includes('hours') || lower.includes('grams') || lower.includes('weight') || lower.includes('kcal') || lower.includes('rating') || lower.includes('versionno') || lower.includes('level') || lower.includes('order') || lower.includes('days') || lower.includes('temp') || lower.includes('offset') || lower.includes('deductible') || lower.includes('threshold') || lower.includes('percent') || lower.includes('score') || lower.includes('sizekb') || lower.includes('age')) {
    return 'number';
  }
  if (lower.endsWith('ids') || lower.endsWith('tags') || lower.endsWith('stages') || lower.endsWith('flags')) {
    return 'array<string>';
  }
  return 'string';
}

function normalizeFieldDef(field) {
  if (typeof field === 'string') {
    const name = field.trim();
    return { name, type: inferFieldTypeFromName(name) };
  }
  if (field && typeof field === 'object') {
    const name = String(field.name || field.id || field.key || '').trim();
    return { ...field, name };
  }
  return { name: '', type: 'string' };
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function deterministicDate(seedKey, rowIndex, monthOffset = 0) {
  const h = deterministicHash(`${seedKey}:${rowIndex}`);
  const month = ((monthOffset + (h % 6)) % 12) + 1;
  const day = (h % 26) + 1;
  return `2026-${pad2(month)}-${pad2(day)}`;
}

function deterministicDateTime(seedKey, rowIndex) {
  const datePart = deterministicDate(seedKey, rowIndex);
  const h = deterministicHash(`dt:${seedKey}:${rowIndex}`);
  const hour = 8 + (h % 10);
  const minute = (h % 4) * 15;
  return `${datePart}T${pad2(hour)}:${pad2(minute)}:00Z`;
}

const ENTITY_SHORT_PREFIX_MAP = {
  ingredient: 'ING',
  supplier: 'SUP',
  dish_recipe: 'DSH',
  allergen_taste_dict: 'DIC',
  dietary_sop_template: 'SOP',
  room_master: 'RM',
  mother_stay_profile: 'MOM',
  dietary_rule_config: 'CFG',
  intake_questionnaire: 'QNR',
  personalized_dietary_plan: 'PLN',
  meal_adjustment_request: 'ADJ',
  daily_lock_snapshot: 'LCK',
  supplier_purchase_order: 'PO',
  ingredient_receiving_qc: 'QC',
  cooking_batch: 'CK',
  food_sample_retention: 'SMP',
  portioning_tray_delivery: 'DLV',
  tray_collection_feedback: 'FB',
  sku: 'SKU',
  supplier_price_list: 'PRL',
  warehouse: 'WH',
  department: 'DPT',
  employee: 'EMP',
  accounting_period: 'PRD',
  purchase_plan: 'PP',
  purchase_contract: 'PCT',
  goods_receipt: 'GR',
  incoming_inspection: 'IQC',
  stock_in: 'SI',
  purchase_return: 'PR',
  purchase_invoice: 'INV',
  payment_order: 'PAY',
  material_issue: 'MI',
  material_return: 'MR',
  stock_transfer: 'TR',
  stock_count: 'CNT',
  inventory_gain_in: 'GIN',
  inventory_loss_out: 'LOS',
  stock_writeoff: 'WO',
  stock_balance: 'BAL',
  stock_ledger_entry: 'LED',
  payable_ledger_entry: 'AP',
  insurance_product: 'PRD',
  policy_contract: 'POL',
  hospital_repair_network: 'NET',
  claim_rule_config: 'CFG',
  fnol_report: 'FNL',
  loss_assessment: 'LA',
  claim_adjudication: 'ADJ',
  claim_payout_notice: 'CLM'
};

function shortEntityPrefix(entityId) {
  const raw = String(entityId || '').trim();
  const lower = raw.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(ENTITY_SHORT_PREFIX_MAP, lower)) {
    return ENTITY_SHORT_PREFIX_MAP[lower];
  }
  const base = lower.split('_').slice(0, 3);
  if (base.length >= 2) {
    return base.map((w) => w.charAt(0)).join('').toUpperCase().slice(0, 3);
  }
  const clean = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return clean.slice(0, 3) || 'DOC';
}

function buildUniqueEntityPrefixMap(entities) {
  const prefixMap = new Map();
  const used = new Set();
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    if (!entityId) continue;
    const explicit = entity && typeof (entity.idPrefix || entity.prefix) === 'string'
      ? String(entity.idPrefix || entity.prefix).trim().toUpperCase()
      : '';
    const base = explicit || shortEntityPrefix(entityId);
    let candidate = base;
    if (used.has(candidate)) {
      const words = String(entityId).toLowerCase().split('_').filter(Boolean);
      const tail = words[words.length - 1] || '';
      const stem = words.length >= 2 ? words.slice(0, -1).map((w) => w.charAt(0)).join('').toUpperCase() : '';
      const extras = [];
      for (let len = 2; len <= Math.min(tail.length, 4); len += 1) {
        extras.push(`${stem}${tail.slice(0, len)}`.toUpperCase().slice(0, 4));
      }
      extras.push(String(entityId).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4));
      const found = extras.find((item) => item && !used.has(item));
      if (found) {
        candidate = found;
      } else {
        let seq = 2;
        while (used.has(`${base}${seq}`)) {
          seq += 1;
        }
        candidate = `${base}${seq}`;
      }
    }
    used.add(candidate);
    prefixMap.set(entityId, candidate);
  }
  return prefixMap;
}

function formatBusinessCode(prefix, rowIndex, withDate = true) {
  const seq = String(rowIndex + 1).padStart(2, '0');
  return withDate ? `${prefix}-20261225-${seq}` : `${prefix}-${String(rowIndex + 1).padStart(3, '0')}`;
}

const DEFAULT_SEED_POOLS = {
  persons: ['林晚晴', '苏婉清', '陈语嫣', '许知夏', '沈嘉禾', '顾清欢', '陆书瑶', '温以安', '宋知意', '唐若曦', '叶明月', '程念慈'],
  staff: ['周静怡', '吴佳宁', '郑欣然', '王雅婷', '赵思涵', '孙雨桐', '李沐晴', '何书敏', '黄安妮', '杨可欣', '张晓萱', '马诗语'],
  rooms: ['301房', '302房', '303房', '305房', '306房', '501房', '502房', '503房', '506房', '601房', '602房', '608房'],
  floors: ['3层静养区', '5层尊享区', '6层套房区'],
  zones: ['东区恒温配送线', '西区母婴专用线', '南区套房直达线'],
  cartLines: ['A线餐车', 'B线餐车', 'C线餐车'],
  departments: ['营养膳食部', '产后护理部', '后勤保障部', '品质管理部', '采购供应部', '财务结算部', '中心仓库', '生产制造部', '设备运维部', '理赔调查部', '核赔审批部', '客户服务部'],
  dietaryDishes: ['地三鲜', '黑椒牛柳', '清蒸鲈鱼', '通草鲫鱼汤', '红枣乌鸡汤', '蒜蓉西兰花', '小米南瓜粥', '生化汤', '红糖核桃糕', '当归黄芪炖鸡', '南瓜煨牛腩', '清炒双椒土豆'],
  dietaryIngredients: ['有机鲈鱼', '黑脚乌鸡', '鲜牛肉里脊', '西兰花', '红枣', '当归片', '黄芪', '鲜鲫鱼', '小米', '贝贝南瓜', '嫩土豆', '新鲜猪蹄'],
  dietaryPlans: ['产后第1周排露调理方案', '产后第2周温和补气方案', '产后第3周催乳营养方案', '产后第4周滋补固本方案', '顺产基础调养6餐模板', '剖宫产清淡过渡6餐模板', '低糖控卡月子膳食方案', '双胎高蛋白强化方案'],
  dietaryStages: ['排露期(1-7天)', '调理期(8-14天)', '滋补期(15-21天)', '固本期(22-28天)'],
  dietaryPackages: ['28天尊享套系', '42天全周期套系', '28天经典套系', 'VIP定制套系'],
  dietaryCategories: ['热菜荤菜', '热菜素菜', '滋补汤品', '月子主食', '药膳茶饮', '加餐甜品'],
  erpSkus: ['不锈钢深沟球轴承', '工业级润滑脂', '无尘洁净手套', '热敏打印标签纸', '食品级硅胶密封圈', '镀锌六角螺栓', '耐高温缓冲垫', '气动快速接头', '防静电周转箱', '全自动封箱胶带', '激光测距传感器', '精密滤波滤芯'],
  erpCategories: ['机械标准件', '润滑养护品', '劳保防护', '包材耗材', '密封配件', '气动元件'],
  erpPlans: ['年度重点业务推进方案', '季度运营效能提升计划', '专项协同治理实施方案', '核心目标阶段达成计划', '重点资源配置统筹方案', '年度经营保障框架协议'],
  erpSpecs: ['500g/瓶', '100双/盒', '25mm×50m', 'DN25标准型', 'M8×30mm', '600×400×280mm'],
  insuranceProducts: ['住院医疗保险', '重大疾病附加险', '机动车第三者责任险', '车辆损失险', '门诊特病医疗', '意外伤害身故险', '母婴安心住院医疗', '高端特需医疗险', '附加涉水险', '玻璃单独破碎险', '住院津贴附加险', '第三者医疗附加险'],
  insuranceItems: ['前保险杠总成', '右侧LED大灯组', '风挡玻璃组件', '右前门钣金喷漆', '医疗器械耗材费', '住院床位护理费', '化验检查检验费', '处方西药费用', '手术麻醉费用', '后视镜总成更换', '轮毂修复整形', 'CT影像检查费'],
  insurancePolicies: ['尊享百万医疗险保单', '全额车险综合保障单', '团体补充医疗险合约', '母婴安心住院医疗单', '家庭综合意外保障单', '商旅出行医疗保险单'],
  insuranceCoverages: ['一般医疗费用', '恶性肿瘤特药', '第三者财产损失', '车损主险责任', '重症监护津贴', '门急诊特病报销'],
  suppliersDietary: ['绿野生态有机农场', '鲜源优品肉禽供应链', '江南鲜活水产直供', '康禾药膳干货基地', '穗丰五谷杂粮直采', '云岭生态山珍合作社', '东方冷链生鲜配送', '益康乳品直营中心'],
  suppliersErp: ['恒达精密工业供应', '华兴机电备件中心', '中联耗材供应链', '博瑞包装材料厂', '精工紧固件直供商', '蓝天工业流体科技', '新锐自动化设备商', '盛源电子元器件厂'],
  suppliersInsurance: ['安诚旗舰维修中心', '驰达授权钣喷站', '途顺精修服务站', '联保直赔定点厂'],
  warehouses: ['华东中心仓', '华南冷链仓', '华北备件仓', '西南总仓', '原料常温仓', '成品冷藏仓', '半成品分拣仓', '包材辅助仓', '质检待定区', '退货隔离仓', '总部应急仓', '门店前置仓'],
  hospitals: ['协和医院国际部', '仁济医院特需中心', '瑞金医院住院部', '市第一人民医院', '华山医院东院', '中山医院本部', '省妇幼保健院', '和睦家康复医院', '安诚旗舰维修中心', '驰达授权钣喷站', '途顺精修服务站', '联保直赔定点厂'],
  modifiers: ['少盐', '少油', '不要茄子', '标准', '免辣', '去葱姜', '温热去冰', '软烂易消化'],
  allergens: ['海鲜过敏', '花生过敏', '乳糖不耐受', '无过敏史', '麸质敏感', '坚果忌口', '蛋清敏感', '芒果忌口'],
  flavors: ['清淡鲜香', '温和醇厚', '酸甜开胃', '微甜软糯', '本味清蒸', '浓香温补'],
  mealSlots: ['早餐', '早加餐', '午餐', '午加餐', '晚餐', '晚加餐'],
  mealSlotCodes: ['B', 'BM', 'L', 'PM', 'D', 'DN'],
  actionTypes: ['换菜', '加菜', '减量', '改口味', '暂缓配送', '提前配送'],
  rolesZh: ['营养师', '产后管家', '后厨主厨', '采购专员', '质检员', '仓管员', '理赔查勘员', '核赔主管'],
  reasons: ['产妇反馈偏咸需减盐', '今日产妇胃口不佳改清淡粥品', '因食材到货延迟临时换菜', '家属要求增加一份滋补汤品', '产妇体温略高需调整为清淡饮食', '根据复诊评估结果优化蛋白配比'],
  notes: ['已与产妇及家属确认无误', '后厨按分桶标签独立制作', '冷链温控全程达标已签收', '经主管复核同意按新方案执行', '现场拍照留存已归档备查', '系统自动同步至下游执行单据'],
  tempZones: ['冷藏0-4℃', '冷冻-18℃', '阴凉15-20℃', '常温通风'],
  freshnessGrades: ['特级鲜品', '一级合格', '二级待复核'],
  units: ['千克', '克', '袋', '箱', '份', '件', '瓶', '盒'],
  settlementTerms: ['月结30天', '月结60天', '货到付款', '预付30%尾款月结'],
  paymentMethods: ['对公银行转账', '承兑汇票', '银企直连', '企业网银'],
  notificationChannels: ['短信通知', '微信服务号', '电话回访', '站内消息'],
  addresses: ['上海市静安区南京西路1266号', '北京市朝阳区建国路88号', '深圳市南山区科技园南区12号', '杭州市西湖区文三路259号', '苏州市工业园区苏州大道东388号', '广州市天河区珠江新城华夏路16号'],
  diagnosisCodes: ['J18.9 肺炎', 'K35.8 急性阑尾炎', 'O82.0 剖宫产术', 'S06.0 轻微脑震荡', 'M51.2 腰椎间盘突出', 'I10 原发性高血压'],
  questionCategories: ['过敏与忌口', '口味偏好', '分娩与恢复', '喂养计划', '作息与加餐'],
  answerValues: ['无明确食物过敏', '偏好清淡少油少盐', '顺产产后第3天', '纯母乳喂养需催乳汤', '晚间需要温热加餐'],
  dietaryDefectReasons: ['外包装轻微破损', '实测温度略高', '批次效期不足三分之二', '外观色泽不符合一级标准', '数量短缺待补发'],
  defectReasons: ['性能指标偏离标准阈值', '结构装配公差超标', '功能稳定性测试未通过', '关键参数校验异常', '可靠性老化测试不达标', '接口兼容性异常'],
  returnReasons: ['质量抽检不合格退回', '送货规格与订单不符', '保质期临近按约拒收', '多发数量原路退回'],
  rejectReasons: ['属免责条款范围不予赔付', '未过等待期暂不符合理赔条件', '票据资料不全请补充后重提', '超出年度保额上限'],
  stations: ['1号药膳灶', '2号小炒灶', '3号清蒸柜', '4号炖汤炉'],
  fridges: ['LY-01留样柜', 'LY-02留样柜', 'LY-03留样柜'],
  relations: ['本人', '配偶', '子女', '父母'],
  sourceTypes: ['业务单据', '定时汇总', '人工补录', '系统生成'],
  effectTypes: ['入库增加', '出库扣减', '调拨移库', '盘点调整'],
  changeSources: ['营养师调整', '产妇自助提交', '问卷自动回写', '收盘反馈回写'],
  neutralPackages: ['标准工业封装', '高可靠性规格', '企业级标准版', '通用标准规格'],
  neutralSites: ['华南研发中心', '华东中试基地', '苏州制造中心', '上海测试实验室'],
  neutralTitles: ['重点业务专项督办事项', '季度经营协同推进任务', '核心流程优化核查单', '跨部门联合复盘议题'],
  neutralSystems: ['核心财务核算系统', '集团ERP业务中台', '全渠道收银运营平台', '主数据治理中心', '供应链WMS仓储系统', '会员CRM运营平台', '数据仓库ETL调度平台', '资金司库管理系统'],
  neutralZones: ['东区标准线', '西区专用线', '南区直达线'],
  neutralCartLines: ['A线通道', 'B线通道', 'C线通道'],
  neutralDepartments: ['生产制造部', '品质管理部', '采购供应部', '设备运维部', '仓储物流部', '财务结算部', '客户服务部', '综合管理部'],
  neutralPlans: ['标准作业方案', '常规执行计划', '季度保障方案', '精益改善方案', '年度框架计划', '重点专项方案'],
  neutralSuppliers: ['华兴供应链中心', '恒达精密工业供应', '中联综合服务商', '博瑞材料科技', '精工标准件直供', '新锐设备服务商'],
  neutralRolesZh: ['业务专员', '班组主管', '质检员', '采购专员', '仓管员', '运营经理', '审核主管', '系统管理员'],
  neutralReasons: ['业务计划调整', '现场核查优化', '客户需求变更', '质量复核调整', '设备例行维护', '物料供应变更'],
  neutralNotes: ['已完成信息核验', '经主管复核确认', '相关资料已归档备查', '系统自动同步记录', '已按标准流程核销', '已纳入周期跟踪台账'],
  neutralStations: ['一号作业工位', '二号作业工位', '三号作业工位', '四号作业工位'],
  neutralChangeSources: ['人工调整', '系统自动回写', '业务申请变更', '复核确认更新'],
  categories: ['核心业务', '标准分类', '专项管理', '常规类别'],
  binCodes: ['A01-01-02', 'A01-02-04', 'B02-01-01', 'B02-03-03', 'C01-01-05', 'C03-02-01'],
  plateQrs: ['PL-301-B', 'PL-302-L', 'PL-303-D', 'PL-501-L', 'PL-502-D', 'PL-601-B'],
  roomQrs: ['RM-301', 'RM-302', 'RM-303', 'RM-305', 'RM-501', 'RM-502']
};

function detectDomainKind(blueprint) {
  const probe = [
    blueprint && blueprint.slug,
    blueprint && blueprint.id,
    blueprint && blueprint.name,
    blueprint && blueprint.domain
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  if (/(?:postpartum|dietary|diet|meal|maternal|月子|膳食)/i.test(probe)) {
    return 'dietary';
  }
  if (/(?:insur|claim|policy)/i.test(probe)) {
    return 'insurance';
  }
  if (/(?:erp|inventory|warehouse|supply)/i.test(probe)) {
    return 'erp';
  }
  return 'general';
}

function pickFromPool(pool, index, fallback) {
  if (Array.isArray(pool) && pool.length > 0) {
    return pool[index % pool.length];
  }
  return fallback;
}

function resolveOverridePool(seedContext, key) {
  const dict = seedContext && seedContext.seedDictionary;
  if (!dict || typeof dict !== 'object' || !key) {
    return null;
  }
  const hasItems = (val) => Array.isArray(val) && val.length > 0;
  if (hasItems(dict[key])) {
    return dict[key];
  }
  const entries = Object.entries(dict).filter(([, val]) => hasItems(val));
  if (entries.length === 0) {
    return null;
  }
  const rawLower = String(key).trim().toLowerCase();
  const singularize = (s) => {
    if (s.endsWith('ies') && s.length > 4) return `${s.slice(0, -3)}y`;
    if (s.endsWith('es') && s.length > 3) return s.slice(0, -2);
    if (s.endsWith('s') && s.length > 2) return s.slice(0, -1);
    return s;
  };
  const candidates = new Set([rawLower, `${rawLower}s`, `${rawLower}es`, singularize(rawLower)]);
  const stripped = rawLower.replace(/(name|names|code|codes|label|labels|title|titles|id|ids|text|desc|description)$/i, '');
  if (stripped && stripped.length >= 3) {
    candidates.add(stripped);
    candidates.add(`${stripped}s`);
    candidates.add(`${stripped}es`);
    candidates.add(singularize(stripped));
  }
  for (const [dk, dv] of entries) {
    const dkLower = dk.toLowerCase();
    const dkSing = singularize(dkLower);
    if (candidates.has(dkLower) || candidates.has(dkSing)) {
      return dv;
    }
  }
  if (/(code|no)$/i.test(rawLower)) {
    return null;
  }
  let bestMatch = null;
  let bestLen = 0;
  const fieldStem = stripped && stripped.length >= 4 ? stripped : rawLower;
  for (const [dk, dv] of entries) {
    const dkLower = dk.toLowerCase();
    const dkStem = singularize(dkLower);
    if (dkStem.length >= 4 && (rawLower.includes(dkStem) || fieldStem.includes(dkStem))) {
      if (dkStem.length > bestLen) {
        bestLen = dkStem.length;
        bestMatch = dv;
      }
    }
  }
  return bestMatch;
}

function resolveAnyOverridePool(seedContext, keys) {
  if (!Array.isArray(keys)) return null;
  for (const key of keys) {
    const pool = resolveOverridePool(seedContext, key);
    if (pool && pool.length > 0) return pool;
  }
  return null;
}

function defaultValueForField(field, entityId, rowIndex, smStates, seedContext = null) {
  const norm = normalizeFieldDef(field);
  const name = norm.name;
  const lower = name.toLowerCase();
  const type = String(norm.type || 'string').trim().toLowerCase();
  const idx = rowIndex + 1;
  const h = deterministicHash(`${entityId}:${name}:${rowIndex}`);
  const domainKind = (seedContext && seedContext.domainKind) || 'general';
  const isDietaryDomain = domainKind === 'dietary';
  const prefix = (seedContext && seedContext.entityPrefixMap && seedContext.entityPrefixMap.get(entityId)) || shortEntityPrefix(entityId);

  if (name === 'id' || norm.primaryKey) {
    return formatBusinessCode(prefix, rowIndex, true);
  }
  if (name === 'revision') {
    return type === 'string' ? '1' : 1;
  }
  if (name === 'versionNo' || name === 'planVersionNo') {
    const ver = (rowIndex % 2) + 1;
    return type === 'string' ? `V${ver}.0` : ver;
  }
  if (name === 'effectiveFrom' || name === 'startDate') {
    return rowIndex % 2 === 0 ? '2026-01-01' : '2026-07-01';
  }
  if (name === 'effectiveTo' || name === 'endDate') {
    return rowIndex % 2 === 0 ? '2026-06-30' : '2026-12-31';
  }
  if (name === 'status' && smStates && smStates.length > 0) {
    return smStates[rowIndex % smStates.length];
  }
  if (name === 'status') {
    const statusEnumVals = Array.isArray(norm.enum) && norm.enum.length > 0
      ? norm.enum
      : (Array.isArray(norm.values) && norm.values.length > 0
        ? norm.values
        : (Array.isArray(norm.options) && norm.options.length > 0 ? norm.options : []));
    if (statusEnumVals.length > 0) {
      return statusEnumVals[rowIndex % statusEnumVals.length];
    }
    return 'active';
  }
  if (type === 'enum') {
    const vals = Array.isArray(norm.values) ? norm.values : [];
    return vals.length > 0 ? vals[rowIndex % vals.length] : '标准';
  }
  if (norm && norm.seedHint !== undefined) {
    if (Array.isArray(norm.seedHint)) {
      return norm.seedHint.length > 0 ? norm.seedHint[rowIndex % norm.seedHint.length] : '';
    }
    if (typeof norm.seedHint === 'string') {
      if (norm.seedHint === 'counter' || norm.seedHint === 'sequence') {
        return idx;
      }
      if (norm.seedHint === 'currency' || norm.seedHint === 'amount') {
        return 100 + rowIndex * 50;
      }
      if (norm.seedHint === 'percent' || norm.seedHint === 'ratio') {
        return Math.min(100, (rowIndex + 1) * 10);
      }
      if (norm.seedHint === 'zero') {
        return 0;
      }
    } else if (typeof norm.seedHint === 'number' || typeof norm.seedHint === 'boolean') {
      return norm.seedHint;
    }
  }
  if (type === 'number' || type === 'integer' || type === 'float' || type === 'decimal') {
    if (lower.includes('rating')) {
      return 3 + (h % 3);
    }
    if (lower.includes('pct') || lower.includes('intakerate')) {
      return 70 + (h % 31);
    }
    if (lower.includes('fiscalyear')) {
      return 2026;
    }
    if (lower.includes('periodmonth')) {
      return (rowIndex % 12) + 1;
    }
    if (lower.includes('age')) {
      return 24 + (h % 28);
    }
    if (lower.includes('kcal') || lower.includes('calories')) {
      return 280 + (h % 14) * 35;
    }
    if (lower.includes('protein')) {
      return 12 + (h % 18);
    }
    if (lower.includes('price') || lower.includes('amount') || lower.includes('deductible') || lower.includes('threshold') || lower.includes('cost') || lower.includes('value') || lower.includes('suminsured')) {
      return 500 + ((h % 20) + 1) * 250;
    }
    if (lower.includes('taxrate')) {
      return rowIndex % 2 === 0 ? 0.13 : 0.06;
    }
    if (lower.includes('rate')) {
      return Number((0.6 + (h % 40) * 0.01).toFixed(2));
    }
    if (lower.includes('hours')) {
      return 4 + (h % 12) * 4;
    }
    if (lower.includes('temp')) {
      return Number((2 + (h % 6) * 0.5).toFixed(1));
    }
    if (lower.includes('weight') || lower.includes('grams')) {
      return 125 + (h % 8) * 25;
    }
    if (lower.includes('days')) {
      return 7 + (h % 4) * 7;
    }
    if (lower.includes('level')) {
      return (rowIndex % 3) + 1;
    }
    if (lower.includes('qty') || lower.includes('count') || lower.includes('sequence') || lower.includes('sortorder') || lower.includes('offset')) {
      return 1 + (h % 12);
    }
    return type === 'integer' ? idx : idx * 10;
  }
  if (type === 'boolean' || type === 'bool') {
    return (h % 2) === 0;
  }
  if (type === 'date') {
    return deterministicDate(`${entityId}:${name}`, rowIndex);
  }
  if (type === 'datetime') {
    return deterministicDateTime(`${entityId}:${name}`, rowIndex).replace('T', ' ').replace(':00Z', '');
  }
  if (type === 'array<string>' || type === 'string[]') {
    if (lower.includes('allergen')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.allergens, rowIndex, '海鲜过敏'), pickFromPool(DEFAULT_SEED_POOLS.allergens, rowIndex + 2, '无过敏史')];
    }
    if (lower.includes('flavor')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.flavors, rowIndex, '清淡鲜香'), pickFromPool(DEFAULT_SEED_POOLS.flavors, rowIndex + 1, '温和醇厚')];
    }
    if (lower.includes('taste') || lower.includes('modifier') || lower.includes('term')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐'), pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex + 1, '少油')];
    }
    if (lower.includes('stage')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.dietaryStages, rowIndex, '排露期(1-7天)'), pickFromPool(DEFAULT_SEED_POOLS.dietaryStages, rowIndex + 1, '调理期(8-14天)')];
    }
    if (lower.includes('ingredient')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.dietaryIngredients, rowIndex, '西兰花'), pickFromPool(DEFAULT_SEED_POOLS.dietaryIngredients, rowIndex + 3, '红枣')];
    }
    if (lower.includes('photo') || lower.includes('url')) {
      return [`现场凭证_${formatBusinessCode(prefix, rowIndex, false)}.jpg`];
    }
    return [pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '标准'), pickFromPool(DEFAULT_SEED_POOLS.flavors, rowIndex, '清淡鲜香')];
  }
  if (type === 'array<number>' || type === 'number[]') {
    return [idx, idx + 1];
  }
  if (type.startsWith('array<') || type === 'array') {
    return [];
  }
  if (type === 'object' || type === 'json') {
    return {};
  }

  const override = resolveOverridePool(seedContext, name);
  if (override) {
    return pickFromPool(override, rowIndex, '');
  }

  if (/(?:time)/i.test(lower) || /[a-z0-9]At$/.test(name)) {
    return deterministicDateTime(`${entityId}:${name}`, rowIndex).replace('T', ' ').replace(':00Z', '');
  }
  if (/(?:date|deadline|effective|expir|validfrom|validto|validuntil|starton|endon)/i.test(lower)) {
    if (/(?:expir|validto|validuntil|effectiveto|enddate|endon|deadline)/i.test(lower)) {
      return rowIndex % 2 === 0 ? '2027-06-30' : '2027-12-31';
    }
    return deterministicDate(`${entityId}:${name}`, rowIndex);
  }
  if (lower.includes('phone')) {
    return `138${String(10000000 + (h % 89999999)).padStart(8, '0')}`;
  }
  if (lower.includes('idcard')) {
    return `310104199${h % 10}0${(h % 9) + 1}1${(h % 8) + 1}****`;
  }
  if (lower.includes('bankaccount')) {
    return `6222 **** **** ${String(1000 + (h % 8999))}`;
  }
  if (lower.includes('payeeaccount')) {
    return `6217 **** **** ${String(1000 + (h % 8999))}`;
  }
  if (lower.includes('bankref')) {
    return `BNK-20261225-${String(1000 + idx)}`;
  }
  if (lower.includes('claimtype')) {
    return rowIndex % 2 === 0 ? '医疗险' : '车险';
  }
  if (lower.includes('plateno') || (lower.includes('plate') && !lower.includes('qr'))) {
    const provinces = ['京', '沪', '粤', '浙', '苏'];
    return `${provinces[h % provinces.length]}A${String(10000 + (h % 89999)).padStart(5, '0')}`;
  }
  if (lower.includes('plateqr')) {
    return pickFromPool(DEFAULT_SEED_POOLS.plateQrs, rowIndex, `PL-${301 + rowIndex}-L`);
  }
  if (lower.includes('roomqr')) {
    return pickFromPool(DEFAULT_SEED_POOLS.roomQrs, rowIndex, `RM-${301 + rowIndex}`);
  }
  if (lower.includes('room') || lower.includes('bed')) {
    return pickFromPool(resolveOverridePool(seedContext, 'rooms') || DEFAULT_SEED_POOLS.rooms, rowIndex, '301房');
  }
  if (lower.includes('floor')) {
    return pickFromPool(DEFAULT_SEED_POOLS.floors, rowIndex, '3层静养区');
  }
  if (lower.includes('deliveryzone')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.zones : DEFAULT_SEED_POOLS.neutralZones, rowIndex, isDietaryDomain ? '东区恒温配送线' : '东区标准线');
  }
  if (lower.includes('cartline')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.cartLines : DEFAULT_SEED_POOLS.neutralCartLines, rowIndex, isDietaryDomain ? 'A线餐车' : 'A线通道');
  }
  if (lower.includes('dept')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.departments : DEFAULT_SEED_POOLS.neutralDepartments, rowIndex, isDietaryDomain ? '营养膳食部' : '生产制造部');
  }
  if (lower.includes('mother') || lower.includes('patient') || lower.includes('customer') || lower.includes('claimant') || lower.includes('holdername') || lower.includes('insuredname') || lower.includes('reportername') || lower.includes('payeename')) {
    return pickFromPool(resolveOverridePool(seedContext, 'persons') || DEFAULT_SEED_POOLS.persons, rowIndex, '林晚晴');
  }
  if (
    !/(?:code|no|num|number|serial|seq)$/i.test(name) &&
    /(?:auditor|picker|supervisor|operator|manager|owner|inspector|driver|handler|creator|approver|assignee|coordinator|specialist|officer|director|lead|staff|person|user|buyer|seller|keeper|reporter|nutritionist|assessor|chef|runner|collectedby|retainedby|cashier|finance|adjuster|reviewer|contactname|empname|updatedby|closedby|requesterid|planner|employee|applicant|appraisee|candidate|member|associate|clerk|worker)/i.test(name)
  ) {
    return pickFromPool(resolveOverridePool(seedContext, 'staff') || DEFAULT_SEED_POOLS.staff, rowIndex, '周静怡');
  }
  if (lower.includes('requesterrole') || lower === 'roleid') {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.rolesZh : DEFAULT_SEED_POOLS.neutralRolesZh, rowIndex, isDietaryDomain ? '营养师' : '业务专员');
  }
  if (lower.includes('hospital') || lower.includes('networkname')) {
    return pickFromPool(resolveOverridePool(seedContext, 'hospitals') || DEFAULT_SEED_POOLS.hospitals, rowIndex, '协和医院国际部');
  }
  if (lower.includes('warehouse')) {
    return pickFromPool(resolveOverridePool(seedContext, 'warehouses') || DEFAULT_SEED_POOLS.warehouses, rowIndex, '华东中心仓');
  }
  if (lower.includes('supplier') || lower.includes('vendor')) {
    const supPool = domainKind === 'erp'
      ? DEFAULT_SEED_POOLS.suppliersErp
      : (domainKind === 'insurance'
        ? DEFAULT_SEED_POOLS.suppliersInsurance
        : (isDietaryDomain ? DEFAULT_SEED_POOLS.suppliersDietary : DEFAULT_SEED_POOLS.neutralSuppliers));
    return pickFromPool(resolveOverridePool(seedContext, 'suppliers') || supPool, rowIndex, isDietaryDomain ? '绿野生态有机农场' : '华兴供应链中心');
  }
  if (lower.includes('dishcategory')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietaryCategories, rowIndex, '热菜荤菜');
  }
  if (lower.includes('dishcode') || lower.includes('ingredientcode') || lower.includes('skucode') || lower.includes('suppliercode') || lower.includes('warehousecode') || lower.includes('deptcode') || lower.includes('empcode') || lower.includes('productcode') || lower.includes('networkcode') || lower.includes('templatecode') || lower.includes('termcode') || lower.includes('configcode') || lower.includes('pricecode') || lower.includes('itemcode') || lower.includes('nodecode') || lower.includes('docno') || lower.includes('policyno') || lower.includes('profileno') || lower.includes('invoiceno') || lower.includes('batchno') || lower.includes('costcentercode') || lower.includes('citycode') || lower.includes('diagnosiscode')) {
    return formatBusinessCode(prefix, rowIndex, true);
  }
  if (lower.includes('dish') || lower.includes('recipe') || lower.includes('kitchenlabel')) {
    const offset = lower.includes('target') ? 1 : 0;
    return pickFromPool(resolveOverridePool(seedContext, 'dishes') || DEFAULT_SEED_POOLS.dietaryDishes, rowIndex + offset, '清蒸鲈鱼');
  }
  if (lower.includes('ingredient')) {
    return pickFromPool(resolveOverridePool(seedContext, 'ingredients') || DEFAULT_SEED_POOLS.dietaryIngredients, rowIndex, '有机鲈鱼');
  }
  if (lower.includes('sku')) {
    return pickFromPool(resolveOverridePool(seedContext, 'skus') || DEFAULT_SEED_POOLS.erpSkus, rowIndex, '不锈钢深沟球轴承');
  }
  if (lower.includes('product') || lower.includes('ridername')) {
    const pPool = domainKind === 'insurance' ? DEFAULT_SEED_POOLS.insuranceProducts : DEFAULT_SEED_POOLS.erpSkus;
    return pickFromPool(pPool, rowIndex, '住院医疗保险');
  }
  if (lower.includes('coverage')) {
    return pickFromPool(DEFAULT_SEED_POOLS.insuranceCoverages, rowIndex, '一般医疗费用');
  }
  if (lower.includes('itemname') || lower.includes('partoritem')) {
    const iPool = domainKind === 'insurance' ? DEFAULT_SEED_POOLS.insuranceItems : DEFAULT_SEED_POOLS.erpSkus;
    return pickFromPool(iPool, rowIndex, '医疗器械耗材费');
  }
  if (lower.includes('month')) {
    return '2026-12';
  }
  if (lower.includes('quarter')) {
    return '2026-Q4';
  }
  if (lower.includes('year') && !lower.includes('salary')) {
    return '2026';
  }
  if (lower.includes('plan') || lower.includes('template') || lower.includes('sop') || lower.includes('policy') || lower.includes('contract')) {
    if (lower.includes('date') || lower.includes('time')) {
      return deterministicDate(`${entityId}:${name}`, rowIndex);
    }
    if (lower.includes('no') || lower.includes('code') || lower.includes('id')) {
      return formatBusinessCode(prefix, rowIndex, true);
    }
    const plPool = domainKind === 'insurance'
      ? DEFAULT_SEED_POOLS.insurancePolicies
      : (domainKind === 'erp'
        ? DEFAULT_SEED_POOLS.erpPlans
        : (isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryPlans : DEFAULT_SEED_POOLS.neutralPlans));
    const seedPlanPool = resolveAnyOverridePool(seedContext, ['plans', 'rectificationPlans', 'actionPlans', 'projects', 'programs', 'themes']);
    return pickFromPool(seedPlanPool || plPool, rowIndex, isDietaryDomain ? '产后第1周排露调理方案' : '标准作业方案');
  }
  if (lower.includes('stage')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietaryStages, rowIndex, '排露期(1-7天)');
  }
  if (lower.includes('package')) {
    const pkgPool = isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryPackages : DEFAULT_SEED_POOLS.neutralPackages;
    return pickFromPool(resolveOverridePool(seedContext, 'packages') || pkgPool, rowIndex, isDietaryDomain ? '28天尊享套系' : '标准工业封装');
  }
  if (lower.includes('mealslotcode')) {
    return pickFromPool(DEFAULT_SEED_POOLS.mealSlotCodes, rowIndex, 'L');
  }
  if (lower.includes('mealslot') || lower.includes('slot')) {
    return pickFromPool(DEFAULT_SEED_POOLS.mealSlots, rowIndex, '午餐');
  }
  if (lower.includes('actiontype')) {
    return pickFromPool(DEFAULT_SEED_POOLS.actionTypes, rowIndex, '换菜');
  }
  if (lower.includes('modifier') || lower.includes('taste') || lower.includes('flavor')) {
    return pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐');
  }
  if (lower.includes('allergen')) {
    return pickFromPool(DEFAULT_SEED_POOLS.allergens, rowIndex, '海鲜过敏');
  }
  if (lower.includes('tempzone')) {
    return pickFromPool(DEFAULT_SEED_POOLS.tempZones, rowIndex, '冷藏0-4℃');
  }
  if (lower.includes('freshness')) {
    return pickFromPool(DEFAULT_SEED_POOLS.freshnessGrades, rowIndex, '特级鲜品');
  }
  if (/^(?:unit|uom|measureunit|baseunit|packunit|stockunit|salesunit|purchaseunit|qtyunit)$/i.test(lower)) {
    return pickFromPool(DEFAULT_SEED_POOLS.units, rowIndex, '千克');
  }
  if (lower.includes('settlementterm')) {
    return pickFromPool(DEFAULT_SEED_POOLS.settlementTerms, rowIndex, '月结30天');
  }
  if (lower.includes('paymentmethod')) {
    return pickFromPool(DEFAULT_SEED_POOLS.paymentMethods, rowIndex, '对公银行转账');
  }
  if (lower.includes('notificationchannel')) {
    return pickFromPool(DEFAULT_SEED_POOLS.notificationChannels, rowIndex, '微信服务号');
  }
  if (lower.includes('address')) {
    return pickFromPool(DEFAULT_SEED_POOLS.addresses, rowIndex, '上海市静安区南京西路1266号');
  }
  if (/(?:site|factory|base|center|lab|plant|campus|location)/i.test(lower)) {
    const sitePool = resolveOverridePool(seedContext, 'sites') || resolveOverridePool(seedContext, 'locations') || DEFAULT_SEED_POOLS.neutralSites;
    return pickFromPool(sitePool, rowIndex, '华南研发中心');
  }
  if (lower.includes('diagnosis')) {
    return pickFromPool(DEFAULT_SEED_POOLS.diagnosisCodes, rowIndex, 'O82.0 剖宫产术');
  }
  if (lower.includes('questioncategory')) {
    return pickFromPool(DEFAULT_SEED_POOLS.questionCategories, rowIndex, '口味偏好');
  }
  if (lower.includes('answervalue')) {
    return pickFromPool(DEFAULT_SEED_POOLS.answerValues, rowIndex, '偏好清淡少油少盐');
  }
  if (lower.includes('defect')) {
    const defectPool = resolveOverridePool(seedContext, 'defectSymptoms') || (isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryDefectReasons : DEFAULT_SEED_POOLS.defectReasons);
    return pickFromPool(defectPool, rowIndex, isDietaryDomain ? '外包装轻微破损' : '性能指标偏离标准阈值');
  }
  if (lower.includes('returnreason')) {
    return pickFromPool(DEFAULT_SEED_POOLS.returnReasons, rowIndex, '质量抽检不合格退回');
  }
  if (lower.includes('rejectreason')) {
    return pickFromPool(DEFAULT_SEED_POOLS.rejectReasons, rowIndex, '票据资料不全请补充后重提');
  }
  if (lower.includes('station')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.stations : DEFAULT_SEED_POOLS.neutralStations, rowIndex, isDietaryDomain ? '1号药膳灶' : '一号作业工位');
  }
  if (lower.includes('fridge')) {
    return pickFromPool(DEFAULT_SEED_POOLS.fridges, rowIndex, 'LY-01留样柜');
  }
  if (lower.includes('relationtype')) {
    return pickFromPool(DEFAULT_SEED_POOLS.relations, rowIndex, '本人');
  }
  if (lower.includes('spec')) {
    return pickFromPool(DEFAULT_SEED_POOLS.erpSpecs, rowIndex, '500g/瓶');
  }
  if (lower.includes('bin')) {
    return pickFromPool(DEFAULT_SEED_POOLS.binCodes, rowIndex, 'A01-01-02');
  }
  if (lower.includes('periodcode')) {
    return `2026-${pad2((rowIndex % 12) + 1)}`;
  }
  if (lower.includes('cutofftime') || lower.includes('qcstarttime') || lower.includes('servingtime') || lower.includes('deliverytime') || lower.includes('windowstart') || lower.includes('windowend')) {
    const times = ['07:00', '08:00', '11:30', '14:30', '17:00', '18:00'];
    return pickFromPool(times, rowIndex, '17:00');
  }
  if (lower.includes('reason') || lower.includes('purpose') || lower.includes('lossdescription')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.reasons : DEFAULT_SEED_POOLS.neutralReasons, rowIndex, isDietaryDomain ? '产妇反馈偏咸需减盐' : '业务计划调整');
  }
  if (/(?:title|subject|topic|summary)/i.test(lower)) {
    const titlePool = resolveAnyOverridePool(seedContext, ['titles', 'subjects', 'alertEvents', 'alerts', 'tickets', 'incidents', 'issues', 'topics', 'projects', 'plans', 'themes', 'kpiMetrics', 'metrics']) || DEFAULT_SEED_POOLS.neutralTitles;
    return pickFromPool(titlePool, rowIndex, '重点业务专项督办事项');
  }
  if (lower.includes('note') || lower.includes('remark') || lower.includes('comment')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.notes : DEFAULT_SEED_POOLS.neutralNotes, rowIndex, isDietaryDomain ? '已与产妇及家属确认无误' : '已完成信息核验');
  }
  if (lower.includes('changesource')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.changeSources : DEFAULT_SEED_POOLS.neutralChangeSources, rowIndex, isDietaryDomain ? '营养师调整' : '人工调整');
  }
  if (lower.includes('sourcetype')) {
    return pickFromPool(DEFAULT_SEED_POOLS.sourceTypes, rowIndex, '业务单据');
  }
  const labelForSystem = resolveFieldLabel(norm, name);
  if (/(?:system|source|platform|upstream|downstream|channel|database|interface|service)/i.test(lower) || /(?:系统|数据源|平台|渠道|接口)/.test(labelForSystem)) {
    const sysPool = resolveAnyOverridePool(seedContext, ['dataSources', 'sources', 'systems', 'upstreamSystems', 'platforms', 'channels', 'services']) || DEFAULT_SEED_POOLS.neutralSystems;
    return pickFromPool(sysPool, rowIndex, '核心财务核算系统');
  }
  if (lower.includes('effecttype')) {
    return pickFromPool(DEFAULT_SEED_POOLS.effectTypes, rowIndex, '入库增加');
  }
  if (lower.includes('category')) {
    const cPool = domainKind === 'erp' ? DEFAULT_SEED_POOLS.erpCategories : (isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryCategories : DEFAULT_SEED_POOLS.categories);
    return pickFromPool(cPool, rowIndex, '常规类别');
  }
  if (lower.includes('termtype')) {
    return rowIndex % 2 === 0 ? '过敏原' : '口味偏好';
  }
  if (lower.includes('termname') || lower.includes('termid')) {
    return pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐');
  }
  if (lower.includes('bucketlabel')) {
    return `${pickFromPool(DEFAULT_SEED_POOLS.dietaryDishes, rowIndex, '清蒸鲈鱼')}·${pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐')}`;
  }
  if (lower.includes('overallresult') || lower.includes('qualificationstatus')) {
    return rowIndex % 5 === 4 ? '让步接收' : '合格';
  }
  if (lower.includes('risklevel') || lower.includes('severitylevel')) {
    return rowIndex % 3 === 0 ? '低风险' : (rowIndex % 3 === 1 ? '中风险' : '高风险');
  }
  if (lower.includes('deliver')) {
    return rowIndex % 2 === 0 ? '顺产' : '剖宫产';
  }
  if (lower.includes('feeding')) {
    return rowIndex % 2 === 0 ? '纯母乳' : '混合喂养';
  }
  if (lower.includes('occupancy')) {
    return rowIndex % 3 === 0 ? '已入住' : (rowIndex % 3 === 1 ? '待清洁' : '空闲');
  }
  if (lower.includes('periodstatus')) {
    return rowIndex < 10 ? '已关账' : '开放中';
  }
  if (lower.includes('matchstatus')) {
    return rowIndex % 3 === 0 ? '已匹配' : '待匹配';
  }
  if (lower.includes('stockstatus')) {
    return rowIndex % 4 === 3 ? '预警' : '正常';
  }
  if (lower.includes('cookstatus')) {
    return rowIndex % 2 === 0 ? '已出锅' : '炒制中';
  }
  if (lower.includes('nutritiongoal')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietaryStages, rowIndex, '排露期(1-7天)');
  }
  if (lower.includes('code') || lower.includes('serial') || lower.includes('docno') || lower.endsWith('no') || lower.endsWith('id') || lower.includes('batch')) {
    return formatBusinessCode(prefix, rowIndex, true);
  }
  if (lower.includes('qr') || lower.includes('payload')) {
    return `QR-${prefix}-${String(idx).padStart(3, '0')}`;
  }
  if (lower.includes('path')) {
    return `/${formatBusinessCode(prefix, rowIndex, false)}`;
  }
  if (lower.includes('name')) {
    const humanNames = ['林知远', '陈嘉宁', '周明辉', '徐若兰', '赵思源', '吴承泽', '黄悦然', '郑子轩', '孙雨彤', '何景行'];
    const orgNames = ['华东协同中心', '星辰科技服务', '恒泰实业集团', '云帆数据科技', '明德咨询事务所', '瑞康综合机构', '智联运营中心', '博远供应链'];
    const qualifiers = ['华东', '华北', '华南', '西南', '总部', '一期', '二期', '重点', '常规', '加急'];
    if (/client|customer|contact|owner|author|teacher|doctor|vet|lawyer|judge|patient|student|resident|guest|manager|applicant|operator|person/.test(lower)) {
      return humanNames[rowIndex % humanNames.length];
    }
    if (/company|org|vendor|supplier|contractor|corp|agency|dept|department|school|hospital|hotel|firm|court/.test(lower)) {
      return orgNames[rowIndex % orgNames.length];
    }
    const labelZh = resolveFieldLabel(norm, name).replace(/名称$/g, '').trim() || '业务事项';
    return `${qualifiers[rowIndex % qualifiers.length]}${labelZh}（#${String(idx).padStart(2, '0')}）`;
  }
  return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.notes : DEFAULT_SEED_POOLS.neutralNotes, rowIndex, '已完成信息核验');
}

function defaultAttachmentType(acceptedTypes, attIdx) {
  if (Array.isArray(acceptedTypes) && acceptedTypes.length > 0) {
    const first = String(acceptedTypes[attIdx % acceptedTypes.length] || '').trim();
    if (first === 'image/*') return 'image/jpeg';
    if (first) return first;
  }
  return attIdx % 2 === 0 ? 'application/pdf' : 'image/jpeg';
}

function defaultAttachmentExt(mimeType) {
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'image/png') return 'png';
  if (mimeType.startsWith('image/')) return 'jpg';
  return 'bin';
}

function generateSubTableRows(entityId, parentRowId, subTable, subIndex, parentSubRowsMap, seedContext) {
  const subKey = typeof subTable === 'string'
    ? subTable.trim()
    : String((subTable && (subTable.id || subTable.name)) || '').trim();
  if (!subKey) {
    return null;
  }
  const fields = subTable && typeof subTable === 'object' && Array.isArray(subTable.fields)
    ? subTable.fields
    : [];
  const parentSubKey = subTable && typeof subTable === 'object' && typeof subTable.parentSubTable === 'string'
    ? subTable.parentSubTable.trim()
    : '';
  const parentSubRows = parentSubKey ? parentSubRowsMap.get(parentSubKey) || [] : [];
  const childCount = 3;
  const children = [];
  const subPrefix = shortEntityPrefix(subKey);
  for (let j = 0; j < childCount; j += 1) {
    const childId = `${parentRowId}-${subPrefix}${String(j + 1).padStart(2, '0')}`;
    const child = { id: childId };
    const parentLink = parentSubRows.length > 0 ? parentSubRows[j % parentSubRows.length] : null;
    if (parentLink) {
      child.parentItemId = parentLink.id;
    }
    if (fields.length > 0) {
      for (const field of fields) {
        const norm = normalizeFieldDef(field);
        if (!norm.name || norm.name === 'id') continue;
        if (parentLink && Object.prototype.hasOwnProperty.call(parentLink, norm.name)) {
          child[norm.name] = parentLink[norm.name];
        } else {
          child[norm.name] = defaultValueForField(norm, subKey, subIndex * childCount + j, null, seedContext);
        }
      }
    } else {
      child.label = `明细项${j + 1}`;
      child.qty = j + 1;
      child.amount = 100 * (j + 1);
    }
    children.push(child);
  }
  return { subKey, children };
}

function generateAttachmentsForRow(entityId, rowId, rowIndex, attachments) {
  const result = {};
  for (const att of attachments) {
    const attKey = typeof att === 'string'
      ? att.trim()
      : String((att && (att.id || att.name)) || '').trim();
    if (!attKey) continue;
    const minCount = att && typeof att === 'object' && typeof att.minCount === 'number' ? att.minCount : 1;
    const count = Math.max(1, minCount);
    const acceptedTypes = att && typeof att === 'object' ? att.acceptedTypes : [];
    const attLabel = (att && typeof att === 'object' && typeof att.label === 'string' && hasCjk(att.label))
      ? att.label.trim()
      : '业务凭证';
    const files = [];
    for (let j = 0; j < count; j += 1) {
      const mimeType = defaultAttachmentType(acceptedTypes, rowIndex + j);
      const ext = defaultAttachmentExt(mimeType);
      const h = deterministicHash(`att:${entityId}:${rowId}:${attKey}:${j}`);
      files.push({
        name: `${attLabel}_${String(rowIndex + 1).padStart(2, '0')}_${String(j + 1).padStart(2, '0')}.${ext}`,
        type: mimeType,
        uploadedAt: deterministicDateTime(`att:${entityId}:${attKey}`, rowIndex + j).replace('T', ' ').replace(':00Z', ''),
        sizeKb: 128 + (h % 1800)
      });
    }
    result[attKey] = files;
  }
  return result;
}

function reconcileSeedRecordInvariants(record, fields, rowIdx) {
  if (!record || typeof record !== 'object') return;
  const numericEntries = Object.entries(record).filter(
    ([, val]) => typeof val === 'number' && Number.isFinite(val)
  );
  const fieldKeys = Array.isArray(fields)
    ? fields.map((f) => normalizeFieldDef(f).name).filter(Boolean)
    : [];
  const keysToCheck = numericEntries.map(([k]) => k);

  const plannedKey = keysToCheck.find((k) => /(?:planned|target|total|batch|order)(?:Qty|Quantity|Count|Num)$/i.test(k));
  const goodKey = keysToCheck.find((k) => /(?:good|qualified|pass|ok|actual|completed)(?:Qty|Quantity|Count|Num)$/i.test(k));
  if (plannedKey && goodKey) {
    let planned = Number(record[plannedKey]);
    if (!Number.isFinite(planned) || planned < 50) {
      planned = 100 + ((rowIdx % 8) * 25);
      record[plannedKey] = planned;
    }
    const ratio = 0.88 + ((rowIdx % 11) * 0.01);
    const good = Math.min(planned, Math.max(1, Math.round(planned * ratio)));
    record[goodKey] = good;

    const rateKey = keysToCheck.find((k) => /(?:yield|pass|qualified|ok|completion)(?:Rate(?:Pct|Percent)?|Ratio|Pct|Percent)$/i.test(k))
      || fieldKeys.find((k) => /(?:yield|pass|qualified|ok|completion)(?:Rate(?:Pct|Percent)?|Ratio|Pct|Percent)$/i.test(k) && typeof record[k] === 'number');
    if (rateKey) {
      record[rateKey] = Number(((good / planned) * 100).toFixed(1));
    }
  }

  const lowerKeyMap = new Map(keysToCheck.map((k) => [k.toLowerCase(), k]));
  for (const key of keysToCheck) {
    let maxKey = null;
    const minMatch = /^min(.+)$/i.exec(key);
    const lowerMatch = /^lower(.+)$/i.exec(key);
    if (minMatch) {
      maxKey = lowerKeyMap.get(`max${minMatch[1].toLowerCase()}`) || null;
    } else if (lowerMatch) {
      maxKey = lowerKeyMap.get(`upper${lowerMatch[1].toLowerCase()}`) || null;
    }
    if (!maxKey || maxKey === key) continue;
    const minVal = Number(record[key]);
    const maxVal = Number(record[maxKey]);
    if (Number.isFinite(minVal) && Number.isFinite(maxVal) && minVal >= maxVal) {
      const isTemp = /temp/i.test(key) || /temp/i.test(maxKey);
      const delta = isTemp
        ? (rowIdx % 2 === 0 ? 4 : 6)
        : Math.max(2, Math.round(Math.abs(minVal) * 0.25 * 10) / 10);
      record[maxKey] = Number((minVal + delta).toFixed(1));
    }
  }

  const budgetKey = keysToCheck.find((k) => /(?:budget|planned|target)(?:Amount|Value|Cost|Revenue|Sales)(?:Yuan|Cny|Usd|Wan)?$/i.test(k));
  const actualKey = keysToCheck.find((k) => /(?:actual|achieved|realized)(?:Amount|Value|Cost|Revenue|Sales)(?:Yuan|Cny|Usd|Wan)?$/i.test(k));
  if (budgetKey && actualKey && budgetKey !== actualKey) {
    let budgetVal = Number(record[budgetKey]);
    if (!Number.isFinite(budgetVal) || budgetVal <= 0) {
      budgetVal = 100 + ((rowIdx % 8) * 25);
      record[budgetKey] = budgetVal;
    }
    const varianceFactor = 0.85 + ((rowIdx % 7) * 0.05);
    const actualVal = Number((budgetVal * varianceFactor).toFixed(2));
    record[actualKey] = actualVal;
    const varAmountKey = keysToCheck.find((k) => /(?:variance|diff|deviation)(?:Amount|Value)(?:Yuan|Cny|Usd|Wan)?$/i.test(k));
    if (varAmountKey) {
      record[varAmountKey] = Number((actualVal - budgetVal).toFixed(2));
    }
    const varPctKey = keysToCheck.find((k) => /(?:variance|diff|deviation)(?:Pct|Percent|Rate|Ratio)$/i.test(k));
    if (varPctKey) {
      record[varPctKey] = Number((((actualVal - budgetVal) / budgetVal) * 100).toFixed(1));
    }
  }

  const qtyKey = keysToCheck.find((k) => /(?:^qty$|^quantity$|^orderQty$|^lineQty$|^itemQty$|^purchaseQty$|^shipQty$|^count$)/i.test(k));
  const priceKey = keysToCheck.find((k) => /(?:unitPrice|price|unitCost)$/i.test(k));
  const lineAmtKey = keysToCheck.find((k) => /(?:lineTotal|subtotal|lineAmount|totalPrice|orderAmount|amount)$/i.test(k));
  if (qtyKey && priceKey && lineAmtKey && qtyKey !== priceKey && priceKey !== lineAmtKey && qtyKey !== lineAmtKey) {
    const q = Math.max(1, Math.round(Number(record[qtyKey]) || (10 + rowIdx * 5)));
    const p = Math.max(1, Number(record[priceKey]) || 50);
    record[qtyKey] = q;
    record[priceKey] = Number(p.toFixed(2));
    record[lineAmtKey] = Number((q * p).toFixed(2));
  }

  const fxKey = keysToCheck.find((k) => /(?:fxRate|exchangeRate)$/i.test(k));
  const foreignAmtKey = keysToCheck.find((k) => /(?:usdAmount|foreignAmount|originalAmount|origAmount)$/i.test(k));
  const baseAmtKey = keysToCheck.find((k) => /(?:cnyAmount|localAmount|baseAmount|convertedAmount|rmbAmount)$/i.test(k));
  if (fxKey && foreignAmtKey && baseAmtKey && fxKey !== foreignAmtKey && foreignAmtKey !== baseAmtKey) {
    const fx = Number(record[fxKey]) > 0 ? Number(record[fxKey]) : 7.18;
    const foreignVal = Number(record[foreignAmtKey]) > 0 ? Number(record[foreignAmtKey]) : 1000;
    record[fxKey] = Number(fx.toFixed(4));
    record[foreignAmtKey] = Number(foreignVal.toFixed(2));
    record[baseAmtKey] = Number((foreignVal * fx).toFixed(2));
  }
}

function fieldLabelByName(fieldList, key) {
  if (!Array.isArray(fieldList)) return '';
  const hit = fieldList.find((f) => f && f.name === key);
  return hit && hit.label ? String(hit.label) : '';
}

function unitScaleFactor(parentLabel, subLabel) {
  const pWan = /万元/.test(parentLabel);
  const sWan = /万元/.test(subLabel);
  const sYuan = /元/.test(subLabel) && !sWan;
  if (pWan && sYuan) return 0.0001;
  const pYuan = /元/.test(parentLabel) && !pWan;
  if (pYuan && sWan) return 10000;
  return 1;
}

function reconcileParentSubTableTotals(parentRow, subTables, parentSubRowsMap, parentFields) {
  if (!parentRow || !Array.isArray(subTables) || subTables.length === 0) return;
  for (const subTable of subTables) {
    const subKey = String((subTable && (subTable.id || subTable.name)) || '').trim();
    const subRows = parentSubRowsMap.get(subKey) || parentSubRowsMap.get(String((subTable && subTable.name) || '').trim());
    const subFields = Array.isArray(subTable && subTable.fields) ? subTable.fields : [];
    if (!Array.isArray(subRows) || subRows.length === 0) continue;
    for (let j = 0; j < subRows.length; j += 1) {
      reconcileSeedRecordInvariants(subRows[j], subFields, j);
    }
    const sampleKeys = Object.keys(subRows[0]).filter((k) => typeof subRows[0][k] === 'number' && Number.isFinite(subRows[0][k]));
    const sumAmountKey = sampleKeys.find((k) => /(?:lineTotal|subtotal|lineAmount|amount|totalPrice)(?:Yuan|Cny|Usd|Rmb|Eur|Wan)?$/i.test(k));
    const sumActualKey = sampleKeys.find((k) => /^actual(?:Amount|Value)?(?:Yuan|Cny|Usd|Rmb|Eur|Wan)?$/i.test(k));
    const sumBudgetKey = sampleKeys.find((k) => /^budget(?:Amount|Value)?(?:Yuan|Cny|Usd|Rmb|Eur|Wan)?$/i.test(k));
    const sumVarKey = sampleKeys.find((k) => /(?:variance|diff)(?:Amount|Value)?(?:Yuan|Cny|Usd|Rmb|Eur|Wan)?$/i.test(k));
    const pctVarKey = sampleKeys.find((k) => /^(?:variance|diff)(?:Pct|Percent|Rate)$/i.test(k));

    if (sumActualKey && sumBudgetKey && pctVarKey) {
      for (const r of subRows) {
        const b = Number(r[sumBudgetKey]) || 0;
        const a = Number(r[sumActualKey]) || 0;
        if (b !== 0) {
          r[pctVarKey] = Number((((a - b) / Math.abs(b)) * 100).toFixed(2));
        }
      }
    }

    for (const pk of Object.keys(parentRow)) {
      if (typeof parentRow[pk] !== 'number') continue;
      const pLabel = fieldLabelByName(parentFields, pk);
      if (/^totalVariance/i.test(pk)) {
        if (sumVarKey) {
          const scale = unitScaleFactor(pLabel, fieldLabelByName(subFields, sumVarKey));
          parentRow[pk] = Number((subRows.reduce((acc, r) => acc + (Number(r[sumVarKey]) || 0), 0) * scale).toFixed(2));
        } else if (sumActualKey && sumBudgetKey) {
          const scale = unitScaleFactor(pLabel, fieldLabelByName(subFields, sumActualKey));
          parentRow[pk] = Number((subRows.reduce((acc, r) => acc + ((Number(r[sumActualKey]) || 0) - (Number(r[sumBudgetKey]) || 0)), 0) * scale).toFixed(2));
        }
      } else if (/^totalActual/i.test(pk) && sumActualKey) {
        const scale = unitScaleFactor(pLabel, fieldLabelByName(subFields, sumActualKey));
        parentRow[pk] = Number((subRows.reduce((acc, r) => acc + (Number(r[sumActualKey]) || 0), 0) * scale).toFixed(2));
      } else if (/^totalBudget/i.test(pk) && sumBudgetKey) {
        const scale = unitScaleFactor(pLabel, fieldLabelByName(subFields, sumBudgetKey));
        parentRow[pk] = Number((subRows.reduce((acc, r) => acc + (Number(r[sumBudgetKey]) || 0), 0) * scale).toFixed(2));
      } else if (/^(?:totalAmount|grandTotal|sumAmount|totalOrderAmount|totalCost|totalFee)/i.test(pk) && sumAmountKey) {
        const scale = unitScaleFactor(pLabel, fieldLabelByName(subFields, sumAmountKey));
        parentRow[pk] = Number((subRows.reduce((acc, r) => acc + (Number(r[sumAmountKey]) || 0), 0) * scale).toFixed(2));
      }
    }
  }
}

function generateSeedData(blueprint) {
  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  const relations = Array.isArray(blueprint.mockRelations) ? blueprint.mockRelations : [];
  const entityPrefixMap = buildUniqueEntityPrefixMap(entities);
  const seedContext = {
    domainKind: detectDomainKind(blueprint),
    seedDictionary: blueprint && typeof blueprint.seedDictionary === 'object' ? blueprint.seedDictionary : null,
    entityPrefixMap
  };

  const smStateMap = new Map();
  for (const sm of stateMachines) {
    const entityId = String(sm.entity || '').trim();
    const stateIds = (Array.isArray(sm.states) ? sm.states : []).map(getStateId).filter(Boolean);
    const initial = sm.initialState ? String(sm.initialState).trim() : stateIds[0];
    const ordered = [];
    if (initial) {
      ordered.push(initial);
    }
    for (const st of stateIds) {
      if (!ordered.includes(st)) {
        ordered.push(st);
      }
    }
    smStateMap.set(entityId, ordered);
  }

  const seed = {};
  const rowCount = 12;

  for (const entity of entities) {
    const entityId = getEntityId(entity);
    const entityPrefix = entityPrefixMap.get(entityId) || shortEntityPrefix(entityId);
    const fields = entity && Array.isArray(entity.fields) ? entity.fields : [];
    const smStates = smStateMap.get(entityId) || null;
    const topology = entity && typeof entity.topology === 'string' ? entity.topology.trim() : '';
    const temporalMode = entity && typeof entity.temporalMode === 'string' ? entity.temporalMode.trim() : '';
    const isTree = topology === 'tree';
    const isEffectiveDated = topology === 'effective-dated' || temporalMode === 'effective-dated' || temporalMode === 'versioned';
    const subTables = entity && Array.isArray(entity.subTables) ? entity.subTables : [];
    const attachments = entity && Array.isArray(entity.attachments) ? entity.attachments : [];
    const treeParentField = (entity && entity.treeConfig && typeof entity.treeConfig.parentField === 'string')
      ? entity.treeConfig.parentField.trim()
      : '';
    const treePathField = (entity && entity.treeConfig && typeof entity.treeConfig.pathField === 'string')
      ? entity.treeConfig.pathField.trim()
      : '';
    const treeLevelField = (entity && entity.treeConfig && typeof entity.treeConfig.levelField === 'string')
      ? entity.treeConfig.levelField.trim()
      : '';

    const rows = [];
    for (let i = 0; i < rowCount; i += 1) {
      const row = { id: formatBusinessCode(entityPrefix, i, true) };
      for (const field of fields) {
        const norm = normalizeFieldDef(field);
        if (!norm.name) {
          continue;
        }
        if (norm.name === 'id' || norm.primaryKey) {
          row[norm.name] = row.id;
        } else {
          row[norm.name] = defaultValueForField(norm, entityId, i, smStates, seedContext);
        }
      }
      if (!row.updatedAt) {
        row.updatedAt = '2026-12-25 14:20';
      }

      if (isTree) {
        let parentId = null;
        let level = 1;
        let nodePath = `/${row.id}`;
        if (i >= 3 && i < 9) {
          const rootIdx = i % 3;
          parentId = rows[rootIdx].id;
          level = 2;
          nodePath = `/${parentId}/${row.id}`;
        } else if (i >= 9) {
          const parentIdx = 3 + (i % 6);
          const parentRow = rows[parentIdx];
          parentId = parentRow.id;
          level = 3;
          nodePath = `${parentRow.path || `/${parentRow.parentId}/${parentId}`}/${row.id}`;
        }
        row.parentId = parentId;
        row.level = level;
        row.path = nodePath;
        if (treeParentField) row[treeParentField] = parentId;
        if (treeLevelField) row[treeLevelField] = level;
        if (treePathField) row[treePathField] = nodePath;
      }

      if (isEffectiveDated) {
        const ver = (i % 2) + 1;
        const effFrom = ver === 1 ? '2026-01-01' : '2026-07-01';
        const effTo = ver === 1 ? '2026-06-30' : '2026-12-31';
        row.versionNo = ver;
        row.effectiveFrom = effFrom;
        row.effectiveTo = effTo;
        row.versionHistory = [
          {
            versionNo: 1,
            effectiveFrom: '2026-01-01',
            effectiveTo: '2026-06-30',
            status: 'superseded',
            changeSummary: `初始版本 ${row.id}-v1`
          },
          {
            versionNo: 2,
            effectiveFrom: '2026-07-01',
            effectiveTo: '2026-12-31',
            status: 'active',
            changeSummary: `生效修订版 ${row.id}-v2`
          }
        ];
      }

      if (subTables.length > 0) {
        const parentSubRowsMap = new Map();
        for (const subTable of subTables) {
          const generated = generateSubTableRows(entityId, row.id, subTable, i, parentSubRowsMap, seedContext);
          if (generated) {
            row[generated.subKey] = generated.children;
            parentSubRowsMap.set(generated.subKey, generated.children);
          }
        }
      }

      if (attachments.length > 0) {
        const attMap = generateAttachmentsForRow(entityId, row.id, i, attachments);
        for (const [k, v] of Object.entries(attMap)) {
          row[k] = v;
        }
      }

      if (subTables.length > 0) {
        const subMap = new Map();
        for (const st of subTables) {
          const sk = String((st && (st.id || st.name)) || '').trim();
          if (sk && Array.isArray(row[sk])) {
            subMap.set(sk, row[sk]);
          }
        }
        reconcileParentSubTableTotals(row, subTables, subMap, fields);
      }
      reconcileSeedRecordInvariants(row, fields, i);

      rows.push(row);
    }
    seed[entityId] = rows;
  }

  for (const rel of relations) {
    const fromId = String(rel.from || '').trim();
    const toId = String(rel.to || '').trim();
    const fk = String(rel.foreignKey || '').trim();
    const fromRows = seed[fromId];
    const toRows = seed[toId];
    if (!fromRows || !toRows || fromRows.length === 0 || !fk) {
      continue;
    }
    if (fk.includes('.')) {
      const [parentField, childField] = fk.split('.');
      for (let i = 0; i < toRows.length; i += 1) {
        const targetId = fromRows[i % fromRows.length].id || `${fromId}-001`;
        if (Array.isArray(toRows[i][parentField]) && toRows[i][parentField].length > 0) {
          toRows[i][parentField] = toRows[i][parentField].map((item, j) => ({
            ...item,
            [childField]: fromRows[(i + j) % fromRows.length].id || targetId
          }));
        } else {
          toRows[i][parentField] = [{ [childField]: targetId, qty: 1 }];
        }
      }
    } else {
      for (let i = 0; i < toRows.length; i += 1) {
        const targetId = fromRows[i % fromRows.length].id || `${fromId}-001`;
        if (Object.prototype.hasOwnProperty.call(toRows[i], fk)) {
          toRows[i][fk] = targetId;
        }
      }
    }
  }

  return seed;
}

function generateMockSeedTs(blueprint) {
  const seed = generateSeedData(blueprint);
  const lines = [
    `import type { BlueprintSeedState } from './types.gen';`,
    '',
    `export const INITIAL_SEED: BlueprintSeedState = ${JSON.stringify(seed, null, 2)};`,
    '',
    'export function createInitialSeed(): BlueprintSeedState {',
    '  return JSON.parse(JSON.stringify(INITIAL_SEED)) as BlueprintSeedState;',
    '}',
    ''
  ];
  return lines.join('\n');
}

function normalizeStateMachines(blueprint) {
  return (Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : []).map((sm) => ({
    entity: String(sm.entity || '').trim(),
    initialState: String(sm.initialState || '').trim(),
    states: (Array.isArray(sm.states) ? sm.states : []).map((s) => ({
      id: getStateId(s),
      label: getStateLabel(s),
      category: getStateCategory(s)
    })),
    transitions: (Array.isArray(sm.transitions) ? sm.transitions : []).map((tr) => ({
      from: String(tr.from || '').trim(),
      to: String(tr.to || '').trim(),
      action: String(tr.action || '').trim(),
      allowedRoles: Array.isArray(tr.allowedRoles) ? tr.allowedRoles.map((r) => String(r).trim()) : [],
      guard: typeof tr.guard === 'string' ? tr.guard : '',
      isException: Boolean(tr.isException)
    }))
  }));
}

function generateStateMachineTs(blueprint) {
  const machines = normalizeStateMachines(blueprint);
  const lines = [
    `import type { RoleId, TransitionAction } from './types.gen';`,
    '',
    'export interface StateDefinition {',
    '  id: string;',
    '  label: string;',
    '  category: string;',
    '}',
    '',
    'export interface TransitionDefinition {',
    '  from: string;',
    '  to: string;',
    '  action: string;',
    '  allowedRoles: string[];',
    '  guard: string;',
    '  isException: boolean;',
    '}',
    '',
    'export interface StateMachineDefinition {',
    '  entity: string;',
    '  initialState: string;',
    '  states: StateDefinition[];',
    '  transitions: TransitionDefinition[];',
    '}',
    '',
    `export const STATE_MACHINES: StateMachineDefinition[] = ${JSON.stringify(machines, null, 2)};`,
    '',
    'export function findStateMachine(entity: string): StateMachineDefinition | undefined {',
    '  return STATE_MACHINES.find((sm) => sm.entity === entity);',
    '}',
    '',
    'export function canTransition(entity: string, from: string, action: TransitionAction | string, role: RoleId | string): boolean {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return false;',
    '  }',
    '  return sm.transitions.some((tr) => tr.from === from && tr.action === action && tr.allowedRoles.includes(role));',
    '}',
    '',
    'export function getAllowedActionsForRole(entity: string, from: string, role: RoleId | string): TransitionDefinition[] {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return [];',
    '  }',
    '  return sm.transitions.filter((tr) => tr.from === from && tr.allowedRoles.includes(role));',
    '}',
    '',
    'export function applyTransition(',
    '  entity: string,',
    '  from: string,',
    '  action: TransitionAction | string,',
    '  role: RoleId | string',
    '): { ok: true; nextState: string; transition: TransitionDefinition } | { ok: false; reason: string } {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return { ok: false, reason: `Unknown state machine: ${entity}` };',
    '  }',
    '  const match = sm.transitions.find((tr) => tr.from === from && tr.action === action && tr.allowedRoles.includes(role));',
    '  if (!match) {',
    '    return { ok: false, reason: `Transition denied: ${entity} ${from} --(${action})--> by ${role}` };',
    '  }',
    '  return { ok: true, nextState: match.to, transition: match };',
    '}',
    ''
  ];
  return lines.join('\n');
}

function generateStoreTs() {
  const lines = [
    `import { createInitialSeed } from './mockSeed.gen';`,
    `import { applyTransition } from './stateMachine.gen';`,
    `import type { BlueprintSeedState, EntityId, RoleId, TransitionAction } from './types.gen';`,
    '',
    'export interface StoreSnapshot {',
    '  revision: number;',
    '  entities: BlueprintSeedState;',
    '}',
    '',
    'export function createBlueprintStore(initial?: BlueprintSeedState) {',
    '  let state: StoreSnapshot = {',
    '    revision: 1,',
    '    entities: initial ? (JSON.parse(JSON.stringify(initial)) as BlueprintSeedState) : createInitialSeed()',
    '  };',
    '',
    '  function getState(): StoreSnapshot {',
    '    return JSON.parse(JSON.stringify(state)) as StoreSnapshot;',
    '  }',
    '',
    '  function listEntities(entity: EntityId): Record<string, unknown>[] {',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    return JSON.parse(JSON.stringify(rows || [])) as Record<string, unknown>[];',
    '  }',
    '',
    '  function createEntity(entity: EntityId, record: Record<string, unknown>): Record<string, unknown> {',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const nextRecord = JSON.parse(JSON.stringify(record)) as Record<string, unknown>;',
    '    rows.push(nextRecord);',
    '    state.revision += 1;',
    '    return JSON.parse(JSON.stringify(nextRecord)) as Record<string, unknown>;',
    '  }',
    '',
    '  function updateEntity(entity: EntityId, id: string, patch: Record<string, unknown>): Record<string, unknown> | null {',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const idx = rows.findIndex((row) => String(row.id) === id);',
    '    if (idx < 0) {',
    '      return null;',
    '    }',
    '    const merged = { ...rows[idx], ...patch };',
    '    rows[idx] = merged;',
    '    state.revision += 1;',
    '    return JSON.parse(JSON.stringify(merged)) as Record<string, unknown>;',
    '  }',
    '',
    '  function transitionEntity(',
    '    entity: EntityId,',
    '    id: string,',
    '    action: TransitionAction | string,',
    '    role: RoleId | string',
    '  ): { ok: true; revision: number; nextState: string; record: Record<string, unknown> } | { ok: false; reason: string } {',
    '    const rows = state.entities[entity] as unknown as Record<string, unknown>[];',
    '    const idx = rows.findIndex((row) => String(row.id) === id);',
    '    if (idx < 0) {',
    '      return { ok: false, reason: `Entity not found: ${entity}:${id}` };',
    '    }',
    '    const current = rows[idx];',
    '    const fromState = String(current.status || "");',
    '    const result = applyTransition(entity, fromState, action, role);',
    '    if (!result.ok) {',
    '      return result;',
    '    }',
    '    const nextRecord: Record<string, unknown> = { ...current, status: result.nextState };',
    '    if (typeof current.revision === "number") {',
    '      nextRecord.revision = current.revision + 1;',
    '    }',
    '    rows[idx] = nextRecord;',
    '    state.revision += 1;',
    '    return {',
    '      ok: true,',
    '      revision: state.revision,',
    '      nextState: result.nextState,',
    '      record: JSON.parse(JSON.stringify(nextRecord)) as Record<string, unknown>',
    '    };',
    '  }',
    '',
    '  function resetData(): StoreSnapshot {',
    '    state = {',
    '      revision: 1,',
    '      entities: createInitialSeed()',
    '    };',
    '    return getState();',
    '  }',
    '',
    '  return {',
    '    getState,',
    '    listEntities,',
    '    createEntity,',
    '    updateEntity,',
    '    transitionEntity,',
    '    resetData',
    '  };',
    '}',
    ''
  ];
  return lines.join('\n');
}

const VERBOSE_ENTITY_SUFFIX_RE = /(审批箱|评估单|申请单|通知单|汇总快照|登记单|质检单|批次单|配送单|反馈单|计划单|合同单|入库单|出库单|退货单|发票单|付款单|领用单|退料单|调拨单|盘点单|报损单|定损单|核赔单|采购单|工作单|预警单|整改单|评审单|异常单|督办单|工单|记录|档案|台账|主档|目录|配置|快照|食谱|字典|模板|画像|单|表)$/;

function buildCreateButtonLabel(rawLabel) {
  const original = String(rawLabel || '').trim().replace(/\s+/g, '');
  if (!original) {
    return '新增';
  }
  const suffixStripped = original.replace(VERBOSE_ENTITY_SUFFIX_RE, '') || original;
  let clean = suffixStripped;
  clean = clean.replace(/^(个性化|每日|食材|产妇|入住|超点|超额|实时|来料|采购|库存|月子|产后|48h|6餐|BOM|SOP)+/, (match) => {
    return clean.length - match.length >= 2 ? '' : match;
  });
  clean = clean.replace(/食安|防错|进食|动线|聚合|运营|规则|调整|密封/, (match) => {
    return clean.length - match.length >= 2 ? '' : match;
  });
  if (clean.length < 2) {
    clean = suffixStripped;
  }
  if (clean.length > 6) {
    clean = clean.slice(0, 6);
  }
  const result = clean ? `新增${clean}` : '新增';
  return result.length > 8 ? result.slice(0, 8) : result;
}

function generatePcRoutesTs(blueprint, archData) {
  const capIndex = archData && archData.capabilityIndex && typeof archData.capabilityIndex === 'object'
    ? archData.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const routes = bindings.map((binding) => {
    const cap = String(binding.templateCapability || '').trim();
    const resolved = capIndex[cap] || {};
    const title = String(binding.moduleName || binding.title || '').trim();
    return {
      id: String(binding.moduleId || binding.id || '').trim(),
      route: String(binding.route || '').trim(),
      title,
      createButtonLabel: buildCreateButtonLabel(title),
      templateCapability: cap,
      archetypeId: String(resolved.archetypeId || cap).trim(),
      roles: Array.isArray(binding.roles) ? binding.roles : [],
      entities: Array.isArray(binding.entities) ? binding.entities : [],
      extensionSlot: typeof binding.extensionSlot === 'string' ? binding.extensionSlot : 'none'
    };
  });

  const lines = [
    'export interface PcRouteEntry {',
    '  id: string;',
    '  route: string;',
    '  title: string;',
    '  createButtonLabel: string;',
    '  templateCapability: string;',
    '  archetypeId: string;',
    '  roles: string[];',
    '  entities: string[];',
    '  extensionSlot: string;',
    '}',
    '',
    `export const PC_ROUTES: PcRouteEntry[] = ${JSON.stringify(routes, null, 2)};`,
    ''
  ];
  return lines.join('\n');
}

function generateH5RoutesTs(blueprint, mobileData) {
  const v3Arch = mobileData && mobileData.v3Architecture && typeof mobileData.v3Architecture === 'object'
    ? mobileData.v3Architecture
    : {};
  const capIndex = v3Arch.capabilityIndex && typeof v3Arch.capabilityIndex === 'object'
    ? v3Arch.capabilityIndex
    : {};
  const bindings = Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : [];
  const routes = bindings.map((binding) => {
    const cap = String(binding.templateCapability || '').trim();
    const resolved = capIndex[cap] || {};
    return {
      id: String(binding.moduleId || binding.id || '').trim(),
      route: String(binding.route || '').trim(),
      title: String(binding.moduleName || binding.title || binding.scenario || '').trim(),
      templateCapability: cap,
      templateId: String(resolved.templateId || '').trim(),
      catalogPageId: String(resolved.catalogPageId || '').trim(),
      componentFile: String(resolved.componentFile || '').trim(),
      domainId: String(resolved.domainId || '').trim(),
      roles: Array.isArray(binding.roles) ? binding.roles : [],
      entities: Array.isArray(binding.entities) ? binding.entities : [],
      extensionSlot: typeof binding.extensionSlot === 'string' ? binding.extensionSlot : 'none'
    };
  });

  const lines = [
    'export interface H5RouteEntry {',
    '  id: string;',
    '  route: string;',
    '  title: string;',
    '  templateCapability: string;',
    '  templateId: string;',
    '  catalogPageId: string;',
    '  componentFile: string;',
    '  domainId: string;',
    '  roles: string[];',
    '  entities: string[];',
    '  extensionSlot: string;',
    '}',
    '',
    `export const H5_ROUTES: H5RouteEntry[] = ${JSON.stringify(routes, null, 2)};`,
    ''
  ];
  return lines.join('\n');
}

function normalizeBottomTabs(blueprint) {
  const tabs = Array.isArray(blueprint.mobileBottomTabs) ? blueprint.mobileBottomTabs : [];
  return tabs.map((tab) => ({
    id: String(tab && tab.id ? tab.id : '').trim(),
    label: String(tab && tab.label ? tab.label : '').trim(),
    route: String(tab && tab.route ? tab.route : '').trim()
  }));
}

function resolveConciseTileLabel(tile, entityMap, pcBindings) {
  const candidates = [tile && tile.label, tile && tile.title, tile && tile.name];
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0 && hasCjk(cand)) {
      return cand.trim();
    }
  }
  const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
  if (targetEntity) {
    const entity = entityMap.get(targetEntity);
    const resolved = getEntityLabel(entity || targetEntity, pcBindings);
    if (hasCjk(resolved)) {
      const stripped = resolved.replace(VERBOSE_ENTITY_SUFFIX_RE, '').trim() || resolved;
      return stripped.length > 6 ? stripped.replace(/^(?:集团|企业|多业态|专项|核心|智能)/, '').trim() || stripped : stripped;
    }
  }
  for (const cand of candidates) {
    if (typeof cand === 'string' && cand.trim().length > 0) {
      return cand.trim();
    }
  }
  return targetEntity;
}

function resolveTileCategory(tile, group, dutyType, label) {
  const explicit = String((tile && tile.category) || '').trim();
  if (explicit === '基础档案' || explicit === '业务流转' || explicit === '审批协同' || explicit === '质检安全') {
    return explicit;
  }
  const text = `${group} ${dutyType} ${label}`;
  if (dutyType === 'approve' || /审批|审核|核赔|复核|协同/.test(text)) {
    return '审批协同';
  }
  if (/质检|验收|留样|食安|安全|质量|检查|定损|报损|巡检|防错/.test(text)) {
    return '质检安全';
  }
  if (/建档|档案|问卷|主档|字典|模板|方案|配置|画像|查询/.test(text)) {
    return '基础档案';
  }
  return '业务流转';
}

function normalizeWorkbenchTiles(blueprint) {
  const tiles = Array.isArray(blueprint.mobileWorkbenchTiles) ? blueprint.mobileWorkbenchTiles : [];
  const entityMap = new Map();
  for (const ent of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    const entId = getEntityId(ent);
    if (entId) {
      entityMap.set(entId, ent);
    }
  }
  const pcBindings = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  return tiles.map((tile) => {
    const targetEntity = String((tile && (tile.targetEntity || tile.entity)) || '').trim();
    const label = resolveConciseTileLabel(tile, entityMap, pcBindings);
    const group = String(tile && tile.group ? tile.group : '').trim();
    const dutyType = String((tile && (tile.dutyType || tile.actionType)) || '').trim();
    return {
      tileId: String((tile && (tile.tileId || tile.id)) || '').trim(),
      label,
      group,
      category: resolveTileCategory(tile, group, dutyType, label),
      dutyType,
      targetRoute: String((tile && (tile.targetRoute || tile.route)) || '').trim(),
      targetEntity,
      roles: Array.isArray(tile && tile.roles) ? tile.roles.map((r) => String(r).trim()).filter(Boolean) : []
    };
  });
}

function generateMobileWorkbenchTilesTs(blueprint) {
  const bottomTabs = normalizeBottomTabs(blueprint);
  const workbenchTiles = normalizeWorkbenchTiles(blueprint);
  const lines = [
    'export interface MobileBottomTabEntry {',
    '  id: string;',
    '  label: string;',
    '  route: string;',
    '}',
    '',
    'export interface MobileWorkbenchTileEntry {',
    '  tileId: string;',
    '  label: string;',
    '  group: string;',
    '  category: string;',
    '  dutyType: string;',
    '  targetRoute: string;',
    '  targetEntity: string;',
    '  roles: string[];',
    '}',
    '',
    `export const MOBILE_BOTTOM_TABS: MobileBottomTabEntry[] = ${JSON.stringify(bottomTabs, null, 2)};`,
    '',
    `export const MOBILE_WORKBENCH_TILES: MobileWorkbenchTileEntry[] = ${JSON.stringify(workbenchTiles, null, 2)};`,
    '',
    'export function getWorkbenchTilesForRole(roleId: string): MobileWorkbenchTileEntry[] {',
    '  return MOBILE_WORKBENCH_TILES.filter((tile) => tile.roles.includes(roleId));',
    '}',
    ''
  ];
  return lines.join('\n');
}

function generateAcceptanceSpecMjs(blueprint) {
  const exceptionHintRe = /exception|reject|forbid|block|denied|rollback|overflow|negative|禁止|拦截|拒绝|阻断|失败|回滚|不足|异常|超过|隔离|必须|防负/i;
  const scenarios = (Array.isArray(blueprint.acceptanceScenarios) ? blueprint.acceptanceScenarios : []).map((sc) => {
    const title = String(sc.title || sc.summary || '').trim();
    const expectedText = String(sc.expected || sc.expectedState || '').trim();
    const explicitKind = typeof sc.kind === 'string' ? sc.kind.trim() : '';
    const inferredKind = exceptionHintRe.test(`${title} ${expectedText}`) ? 'exception' : 'normal';
    return {
      id: String(sc.id || '').trim(),
      kind: explicitKind || inferredKind,
      title,
      roles: Array.isArray(sc.roles) ? sc.roles : [],
      surfaces: Array.isArray(sc.surfaces) ? sc.surfaces : [],
      steps: Array.isArray(sc.steps) ? sc.steps : [],
      expectedState: String(sc.expectedState || '').trim()
    };
  });

  const machines = normalizeStateMachines(blueprint);
  const allRoles = (blueprint.domain && Array.isArray(blueprint.domain.roles) ? blueprint.domain.roles : [])
    .map(getRoleId)
    .filter(Boolean);
  const seed = generateSeedData(blueprint);

  const lines = [
    `import assert from 'node:assert/strict';`,
    '',
    `export const ACCEPTANCE_SCENARIOS = ${JSON.stringify(scenarios, null, 2)};`,
    '',
    `export const STATE_MACHINE_METADATA = ${JSON.stringify(machines, null, 2)};`,
    '',
    `const KNOWN_ROLES_LIST = ${JSON.stringify(allRoles)};`,
    '',
    `const INITIAL_SEED = ${JSON.stringify(seed, null, 2)};`,
    '',
    'function cloneValue(value) {',
    '  return JSON.parse(JSON.stringify(value));',
    '}',
    '',
    'export function findStateMachine(entity) {',
    '  return STATE_MACHINE_METADATA.find((sm) => sm.entity === entity);',
    '}',
    '',
    'export function applyTransition(entity, currentState, action, role) {',
    '  const sm = findStateMachine(entity);',
    '  if (!sm) {',
    '    return { ok: false, reason: "UNKNOWN_ENTITY", state: currentState };',
    '  }',
    '  const actionMatches = sm.transitions.filter((tr) => tr.from === currentState && tr.action === action);',
    '  if (actionMatches.length === 0) {',
    '    return { ok: false, reason: "INVALID_TRANSITION", state: currentState };',
    '  }',
    '  const allowed = actionMatches.find((tr) => tr.allowedRoles.includes(role));',
    '  if (!allowed) {',
    '    return { ok: false, reason: "ROLE_FORBIDDEN", state: currentState };',
    '  }',
    '  return { ok: true, nextState: allowed.to, state: allowed.to, transition: allowed };',
    '}',
    '',
    'export function createInMemoryStore(initial) {',
    '  let state = {',
    '    revision: 1,',
    '    entities: initial ? cloneValue(initial) : cloneValue(INITIAL_SEED)',
    '  };',
    '  function getState() {',
    '    return cloneValue(state);',
    '  }',
    '  function listEntities(entity) {',
    '    return cloneValue(state.entities[entity] || []);',
    '  }',
    '  function createEntity(entity, record) {',
    '    if (!Array.isArray(state.entities[entity])) {',
    '      state.entities[entity] = [];',
    '    }',
    '    const nextRecord = cloneValue(record);',
    '    state.entities[entity].push(nextRecord);',
    '    state.revision += 1;',
    '    return cloneValue(nextRecord);',
    '  }',
    '  function transitionEntity(entity, id, action, role) {',
    '    const rows = Array.isArray(state.entities[entity]) ? state.entities[entity] : [];',
    '    const idx = rows.findIndex((row) => String(row.id) === String(id));',
    '    if (idx < 0) {',
    '      return { ok: false, reason: "ENTITY_NOT_FOUND", state: null };',
    '    }',
    '    const current = rows[idx];',
    '    const fromState = String(current.status || "");',
    '    const result = applyTransition(entity, fromState, action, role);',
    '    if (!result.ok) {',
    '      return result;',
    '    }',
    '    const nextRecord = { ...current, status: result.nextState };',
    '    if (typeof current.revision === "number") {',
    '      nextRecord.revision = current.revision + 1;',
    '    }',
    '    rows[idx] = nextRecord;',
    '    state.revision += 1;',
    '    return { ok: true, revision: state.revision, nextState: result.nextState, record: cloneValue(nextRecord) };',
    '  }',
    '  function resetData() {',
    '    state = {',
    '      revision: 1,',
    '      entities: cloneValue(INITIAL_SEED)',
    '    };',
    '    return getState();',
    '  }',
    '  return { getState, listEntities, createEntity, transitionEntity, resetData };',
    '}',
    '',
    'export function runAcceptanceChecks() {',
    '  const knownRoles = new Set(KNOWN_ROLES_LIST);',
    '  const normalScenarios = ACCEPTANCE_SCENARIOS.filter((s) => s.kind === "normal");',
    '  const exceptionScenarios = ACCEPTANCE_SCENARIOS.filter((s) => s.kind === "exception");',
    '  assert.ok(ACCEPTANCE_SCENARIOS.length > 0, "acceptanceScenarios must not be empty");',
    '  assert.ok(normalScenarios.length > 0, "must include at least one normal acceptance scenario");',
    '  assert.ok(exceptionScenarios.length > 0, "must include at least one exception acceptance scenario");',
    '  for (const scenario of ACCEPTANCE_SCENARIOS) {',
    '    assert.ok(scenario.id.length > 0, "scenario id required");',
    '    for (const role of scenario.roles) {',
    '      assert.ok(knownRoles.has(role), `unknown role ${role} in ${scenario.id}`);',
    '    }',
    '  }',
    '  let runtimeTransitionsTested = 0;',
    '  let negativeRoleAssertions = 0;',
    '  let negativeTransitionAssertions = 0;',
    '  for (const sm of STATE_MACHINE_METADATA) {',
    '    const stateIds = new Set(sm.states.map((st) => st.id));',
    '    assert.ok(stateIds.has(sm.initialState), `missing initialState ${sm.initialState} in ${sm.entity}`);',
    '    const outgoingActionsByState = new Map();',
    '    const allowedByStateAction = new Map();',
    '    for (const tr of sm.transitions) {',
    '      assert.ok(stateIds.has(tr.from), `missing from state ${tr.from} in ${sm.entity}`);',
    '      assert.ok(stateIds.has(tr.to), `missing to state ${tr.to} in ${sm.entity}`);',
    '      for (const role of tr.allowedRoles) {',
    '        assert.ok(knownRoles.has(role), `unknown transition role ${role} in ${sm.entity}`);',
    '      }',
    '      if (!outgoingActionsByState.has(tr.from)) {',
    '        outgoingActionsByState.set(tr.from, new Set());',
    '      }',
    '      outgoingActionsByState.get(tr.from).add(tr.action);',
    '      const key = `${tr.from}::${tr.action}`;',
    '      if (!allowedByStateAction.has(key)) {',
    '        allowedByStateAction.set(key, new Set());',
    '      }',
    '      for (const role of tr.allowedRoles) {',
    '        allowedByStateAction.get(key).add(role);',
    '      }',
    '    }',
    '    for (const tr of sm.transitions) {',
    '      if (tr.allowedRoles.length > 0) {',
    '        const posResult = applyTransition(sm.entity, tr.from, tr.action, tr.allowedRoles[0]);',
    '        assert.strictEqual(posResult.ok, true, `expected transition ok for ${sm.entity} ${tr.from} --(${tr.action})--> ${tr.to}`);',
    '        assert.strictEqual(posResult.nextState, tr.to, `unexpected nextState for ${sm.entity} ${tr.from} --(${tr.action})-->`);',
    '        runtimeTransitionsTested += 1;',
    '      }',
    '      const unionAllowed = allowedByStateAction.get(`${tr.from}::${tr.action}`) || new Set();',
    '      const disallowedRole = KNOWN_ROLES_LIST.find((r) => !unionAllowed.has(r));',
    '      if (disallowedRole) {',
    '        const negRoleResult = applyTransition(sm.entity, tr.from, tr.action, disallowedRole);',
    '        assert.strictEqual(negRoleResult.ok, false, `expected role forbidden for ${sm.entity} ${tr.from} --(${tr.action})--> by ${disallowedRole}`);',
    '        assert.strictEqual(negRoleResult.reason, "ROLE_FORBIDDEN", `expected ROLE_FORBIDDEN reason for ${sm.entity} ${tr.from} --(${tr.action})-->`);',
    '        assert.strictEqual(negRoleResult.state, tr.from, `state must remain ${tr.from} when role forbidden`);',
    '        negativeRoleAssertions += 1;',
    '      }',
    '    }',
    '    const allActions = Array.from(new Set(sm.transitions.map((tr) => tr.action)));',
    '    const probeRole = KNOWN_ROLES_LIST[0] || "__unknown_role__";',
    '    for (const st of sm.states) {',
    '      const invalidResult = applyTransition(sm.entity, st.id, "__invalid_action__", probeRole);',
    '      assert.strictEqual(invalidResult.ok, false, `expected invalid transition for ${sm.entity} ${st.id}`);',
    '      assert.strictEqual(invalidResult.reason, "INVALID_TRANSITION", `expected INVALID_TRANSITION reason for ${sm.entity} ${st.id}`);',
    '      assert.strictEqual(invalidResult.state, st.id, `state must remain ${st.id} on invalid transition`);',
    '      negativeTransitionAssertions += 1;',
    '      const outgoing = outgoingActionsByState.get(st.id) || new Set();',
    '      if (st.category === "terminal" || outgoing.size === 0) {',
    '        const badAction = allActions.find((a) => !outgoing.has(a)) || "__terminal_action__";',
    '        const termResult = applyTransition(sm.entity, st.id, badAction, probeRole);',
    '        assert.strictEqual(termResult.ok, false, `expected terminal transition failure for ${sm.entity} ${st.id} --(${badAction})-->`);',
    '        assert.strictEqual(termResult.state, st.id, `terminal state must remain ${st.id}`);',
    '        negativeTransitionAssertions += 1;',
    '      }',
    '    }',
    '    const storeTr = sm.transitions.find((tr) => tr.from === sm.initialState && tr.allowedRoles.length > 0) || sm.transitions.find((tr) => tr.allowedRoles.length > 0);',
    '    if (storeTr) {',
    '      const store = createInMemoryStore();',
    '      const beforeState = store.getState();',
    '      const tempId = "__acceptance_tmp__";',
    '      store.createEntity(sm.entity, { id: tempId, status: storeTr.from, revision: 1 });',
    '      assert.strictEqual(store.getState().revision, beforeState.revision + 1, "createEntity must increment store revision");',
    '      const moved = store.transitionEntity(sm.entity, tempId, storeTr.action, storeTr.allowedRoles[0]);',
    '      assert.strictEqual(moved.ok, true, "store.transitionEntity must succeed for valid transition");',
    '      assert.strictEqual(moved.nextState, storeTr.to, "store.transitionEntity must update state");',
    '      assert.strictEqual(moved.record.revision, 2, "store.transitionEntity must increment record revision");',
    '      assert.strictEqual(moved.revision, beforeState.revision + 2, "store.transitionEntity must increment store revision");',
    '      const restored = store.resetData();',
    '      assert.strictEqual(restored.revision, 1, "resetData must restore store revision to 1");',
    '      assert.deepStrictEqual(restored.entities, beforeState.entities, "resetData must restore initial seed entities");',
    '    }',
    '  }',
    '  return {',
    '    ok: true,',
    '    total: ACCEPTANCE_SCENARIOS.length,',
    '    normal: normalScenarios.length,',
    '    exception: exceptionScenarios.length,',
    '    stateMachines: STATE_MACHINE_METADATA.length,',
    '    runtimeTransitionsTested,',
    '    negativeRoleAssertions,',
    '    negativeTransitionAssertions',
    '  };',
    '}',
    '',
    'const summary = runAcceptanceChecks();',
    'console.log(JSON.stringify(summary));',
    ''
  ];

  return lines.join('\n');
}

function generateExtensionStubTs() {
  const lines = [
    'export interface ExtensionSlotRegistry {',
    '  [slotName: string]: unknown;',
    '}',
    '',
    'export const EXTENSION_SLOTS: ExtensionSlotRegistry = {};',
    ''
  ];
  return lines.join('\n');
}

function listFilesRecursive(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(full, baseDir));
    } else if (entry.isFile()) {
      results.push(toPosix(path.relative(baseDir, full)));
    }
  }
  return results.sort();
}

export function validateEntityDepth(blueprint, label = 'blueprint') {
  const errors = [];
  for (const entity of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    const eid = getEntityId(entity) || 'unknown';
    const fields = Array.isArray(entity.fields) ? entity.fields : [];
    const meaningful = fields.filter((f) => {
      const fid = typeof f === 'string' ? f : (f && (f.name || f.id || f.key));
      return fid && fid !== 'id';
    });
    if (meaningful.length < 5) {
      errors.push(`${label}: clarify required — entity "${eid}" has ${meaningful.length} meaningful field(s) (<5 required)`);
    }
    const shortName = typeof entity.shortName === 'string' ? entity.shortName.trim() : '';
    if (!shortName) {
      errors.push(`${label}: clarify required — entity "${eid}" missing shortName (1..8 chars)`);
    } else if ([...shortName].length > 8) {
      errors.push(`${label}: clarify required — entity "${eid}" shortName "${shortName}" exceeds 8 chars`);
    }
  }
  return errors;
}

export function validateMobileTileParity(blueprint, label = 'blueprint') {
  const errors = [];
  const bindingRoutes = new Set();
  for (const b of Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : []) {
    for (const k of [b.route, b.path, b.moduleId, b.id]) {
      if (k) bindingRoutes.add(String(k).trim());
    }
  }
  for (const tile of Array.isArray(blueprint.mobileWorkbenchTiles) ? blueprint.mobileWorkbenchTiles : []) {
    const target = String(tile && (tile.targetRoute || tile.bindingId || tile.target || tile.route || tile.path) || '').trim();
    if (target && !bindingRoutes.has(target)) {
      errors.push(`${label}: H5 tile "${tile.label || tile.tileId || tile.id}" targets orphaned route "${target}"`);
    }
  }
  return errors;
}

export function compileBlueprintV2({ root, blueprintPath, outDir, checkOnly = false }) {
  const resolvedRoot = path.resolve(root);
  const resolvedBlueprintPath = path.isAbsolute(blueprintPath)
    ? blueprintPath
    : path.resolve(resolvedRoot, blueprintPath);
  const resolvedOutDir = path.isAbsolute(outDir) ? outDir : path.resolve(resolvedRoot, outDir);

  if (!fs.existsSync(resolvedBlueprintPath)) {
    throw new Error(`Blueprint file not found: ${resolvedBlueprintPath}`);
  }

  const blueprintRaw = fs.readFileSync(resolvedBlueprintPath, 'utf8');
  const blueprint = JSON.parse(blueprintRaw);

  const archPath = path.join(resolvedRoot, 'contracts', 'archetype-registry.json');
  const mobilePath = path.join(resolvedRoot, 'contracts', 'mobile-ui-registry.json');
  const archRaw = fs.readFileSync(archPath, 'utf8');
  const mobileRaw = fs.existsSync(mobilePath) ? fs.readFileSync(mobilePath, 'utf8') : '{}';
  const archData = JSON.parse(archRaw);
  const mobileData = JSON.parse(mobileRaw);

  const registries = loadRegistries(resolvedRoot);
  const violations = validateBlueprint(
    blueprint,
    path.basename(resolvedBlueprintPath),
    registries.archetypeIds,
    registries.capabilityIds,
    {
      mobileCapabilityIndex: registries.mobileCapabilityIndex,
      pcCapabilityIndex: registries.pcCapabilityIndex
    }
  );

  violations.push(...validateEntityDepth(blueprint, path.basename(resolvedBlueprintPath)));
  violations.push(...validateMobileTileParity(blueprint, path.basename(resolvedBlueprintPath)));
  if (violations.length > 0) {
    const err = new Error(`Blueprint validation failed with ${violations.length} violation(s)`);
    err.violations = violations;
    throw err;
  }

  const blueprintSha256 = sha256(blueprintRaw);
  const registrySha256 = {
    mobile: sha256(mobileRaw),
    pc: sha256(archRaw)
  };

  const pcArchetypesDir = path.join(resolvedRoot, 'apps', 'pc-admin', 'src', 'components', 'archetypes');
  const zone0Files = [];
  if (fs.existsSync(pcArchetypesDir)) {
    for (const rel of listFilesRecursive(pcArchetypesDir, resolvedRoot)) {
      const abs = path.join(resolvedRoot, rel);
      const buf = fs.readFileSync(abs);
      zone0Files.push({
        path: rel,
        surface: 'pc',
        sha256: sha256(buf),
        bytes: buf.byteLength
      });
    }
  }
  const h5Masters = Array.isArray(mobileData?.v3Architecture?.masters) ? mobileData.v3Architecture.masters : [];
  const h5CapMap = new Map();
  for (const m of h5Masters) {
    if (m && typeof m.templateCapability === 'string' && typeof m.componentFile === 'string') {
      h5CapMap.set(m.templateCapability.trim(), m.componentFile.trim());
    }
  }
  const seenH5Paths = new Set();
  for (const mb of Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : []) {
    const cap = typeof mb?.templateCapability === 'string' ? mb.templateCapability.trim() : '';
    const compFile = h5CapMap.get(cap);
    if (!compFile) {
      continue;
    }
    const rel = toPosix(path.join('apps', 'h5-mobile', 'src', 'views', compFile));
    if (seenH5Paths.has(rel)) {
      continue;
    }
    const abs = path.join(resolvedRoot, rel);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      seenH5Paths.add(rel);
      const buf = fs.readFileSync(abs);
      zone0Files.push({
        path: rel,
        surface: 'h5',
        sha256: sha256(buf),
        bytes: buf.byteLength
      });
    }
  }
  zone0Files.sort((a, b) => a.path.localeCompare(b.path));

  const entityMap = new Map();
  for (const ent of Array.isArray(blueprint.entities) ? blueprint.entities : []) {
    if (ent && ent.id) {
      entityMap.set(ent.id, ent);
    }
  }
  const resolveShellPath = (binding, surface) => {
    const cap = String(binding?.templateCapability || '');
    if (surface === 'h5') {
      const compFile = h5CapMap.get(cap);
      return compFile ? `apps/h5-mobile/src/views/${compFile}` : 'apps/h5-mobile/src/views/V3ViewRouter.tsx';
    }
    const archList = Array.isArray(archData?.archetypes) ? archData.archetypes : [];
    const matched = archList.find((a) => a && (a.templateCapability === cap || a.id === cap));
    if (matched && typeof matched.componentFile === 'string' && matched.componentFile.trim()) {
      return `apps/pc-admin/src/components/archetypes/${matched.componentFile.trim()}`;
    }
    const primary = entityMap.get(binding?.primaryEntity);
    const topo = String(primary?.topology || '');
    if (topo === 'tree') return 'apps/pc-admin/src/components/archetypes/TreeTableShell.tsx';
    if (topo === '1:N' || topo === '1:N:M' || topo === 'batch-aggregation') {
      return 'apps/pc-admin/src/components/archetypes/DomainMasterDetailPage.tsx';
    }
    return 'apps/pc-admin/src/components/archetypes/DomainCrudPage.tsx';
  };
  const pcBindingsList = Array.isArray(blueprint.pcBindings) ? blueprint.pcBindings : [];
  const surfaceManifestEntries = [];
  for (const b of pcBindingsList) {
    const entId = b?.primaryEntity || (Array.isArray(b?.entities) ? b.entities[0] : '') || '';
    const ent = entityMap.get(entId) || {};
    const entFields = Array.isArray(ent.fields) ? ent.fields.map((f) => normalizeSurfaceField(f)) : [];
    const entityLabel = getEntityLabel(ent && ent.id ? ent : String(entId), pcBindingsList);
    surfaceManifestEntries.push({
      surface: 'pc',
      route: String(b?.route || ''),
      entityId: String(entId),
      entityLabel,
      createButtonLabel: buildCreateButtonLabel(String(b?.moduleName || b?.title || entityLabel)),
      topology: ent.topology || '1:1',
      temporalMode: ent.temporalMode || 'none',
      fields: entFields,
      subTables: normalizeSurfaceSubTables(ent.subTables),
      attachments: Array.isArray(ent.attachments) ? ent.attachments : [],
      when: ent.when || null,
      lockedShellPath: resolveShellPath(b, 'pc')
    });
  }
  for (const b of Array.isArray(blueprint.mobileBindings) ? blueprint.mobileBindings : []) {
    const entId = b?.primaryEntity || (Array.isArray(b?.entities) ? b.entities[0] : '') || '';
    const ent = entityMap.get(entId) || {};
    const entFields = Array.isArray(ent.fields) ? ent.fields.map((f) => normalizeSurfaceField(f)) : [];
    surfaceManifestEntries.push({
      surface: 'h5',
      route: String(b?.route || b?.targetRoute || ''),
      entityId: String(entId),
      entityLabel: getEntityLabel(ent && ent.id ? ent : String(entId), pcBindingsList),
      topology: ent.topology || '1:1',
      temporalMode: ent.temporalMode || 'none',
      fields: entFields,
      subTables: normalizeSurfaceSubTables(ent.subTables),
      attachments: Array.isArray(ent.attachments) ? ent.attachments : [],
      when: ent.when || null,
      lockedShellPath: resolveShellPath(b, 'h5')
    });
  }
  const surfaceManifestContent = [
    `export const SURFACE_MANIFEST = ${JSON.stringify(surfaceManifestEntries, null, 2)} as const;`,
    '',
    'export type SurfaceManifestEntry = (typeof SURFACE_MANIFEST)[number];',
    ''
  ].join('\n');

  const generatedEntries = [
    { relPath: 'src/generated/types.gen.ts', zone: 'zone1', content: generateTypesTs(blueprint) },
    { relPath: 'src/generated/enums.gen.ts', zone: 'zone1', content: generateEnumsTs(blueprint) },
    { relPath: 'src/generated/mockSeed.gen.ts', zone: 'zone1', content: generateMockSeedTs(blueprint) },
    { relPath: 'src/generated/stateMachine.gen.ts', zone: 'zone1', content: generateStateMachineTs(blueprint) },
    { relPath: 'src/generated/store.gen.ts', zone: 'zone1', content: generateStoreTs() },
    { relPath: 'src/generated/pcRoutes.gen.ts', zone: 'zone1', content: generatePcRoutesTs(blueprint, archData) },
    { relPath: 'src/generated/h5Routes.gen.ts', zone: 'zone1', content: generateH5RoutesTs(blueprint, mobileData) },
    { relPath: 'src/generated/mobileWorkbenchTiles.gen.ts', zone: 'zone1', content: generateMobileWorkbenchTilesTs(blueprint) },
    { relPath: 'src/generated/surfaceManifest.gen.ts', zone: 'zone1', content: surfaceManifestContent },
    { relPath: 'src/generated/acceptance.gen.spec.mjs', zone: 'zone1', content: generateAcceptanceSpecMjs(blueprint) },
    { relPath: 'src/generated/permissions.config.gen.json', zone: 'zone2', content: stableJson(blueprint.rolesPermissions || []) },
    { relPath: 'src/generated/state-machines.config.gen.json', zone: 'zone2', content: stableJson(normalizeStateMachines(blueprint)) },
    { relPath: 'src/generated/demo-scripts.config.gen.json', zone: 'zone2', content: stableJson(blueprint.demoScripts || []) }
  ];

  const manifestFiles = generatedEntries
    .map((entry) => ({
      path: entry.relPath,
      sha256: sha256(entry.content),
      bytes: Buffer.byteLength(entry.content, 'utf8'),
      zone: entry.zone
    }))
    .sort((a, b) => a.path.localeCompare(b.path));

  const manifest = {
    generatorVersion: GENERATOR_VERSION,
    blueprintId: String(blueprint.id || ''),
    blueprintSchemaVersion: String(blueprint.schemaVersion || ''),
    blueprintSha256,
    registrySha256,
    zone0Files,
    files: manifestFiles
  };

  const allPlanned = [
    ...generatedEntries,
    {
      relPath: 'src/generated/manifest.gen.json',
      zone: 'zone2',
      content: stableJson(manifest)
    }
  ];

  const expectedGenRelPaths = new Set(allPlanned.map((e) => e.relPath));
  const genDir = path.join(resolvedOutDir, 'src', 'generated');
  const extDir = path.join(resolvedOutDir, 'src', 'extensions');

  const drift = [];
  const writtenFiles = [];
  const unchangedFiles = [];

  if (checkOnly) {
    for (const entry of allPlanned) {
      const fullPath = path.join(resolvedOutDir, entry.relPath);
      if (!fs.existsSync(fullPath)) {
        drift.push({ kind: 'missing', path: entry.relPath, expectedSha256: sha256(entry.content) });
        continue;
      }
      const actualContent = fs.readFileSync(fullPath, 'utf8');
      const actualHash = sha256(actualContent);
      const expectedHash = sha256(entry.content);
      if (actualHash !== expectedHash) {
        drift.push({ kind: 'modified', path: entry.relPath, expectedSha256: expectedHash, actualSha256: actualHash });
      } else {
        unchangedFiles.push(entry.relPath);
      }
    }

    const existingGenFiles = listFilesRecursive(genDir, resolvedOutDir);
    for (const relPath of existingGenFiles) {
      if (!expectedGenRelPaths.has(relPath)) {
        drift.push({ kind: 'orphaned', path: relPath });
      }
    }

    const preservedExtensions = listFilesRecursive(extDir, resolvedOutDir);
    return {
      ok: drift.length === 0,
      generatorVersion: GENERATOR_VERSION,
      blueprintId: manifest.blueprintId,
      blueprintSha256,
      registrySha256,
      outDir: resolvedOutDir,
      checkOnly: true,
      drift,
      writtenFiles,
      unchangedFiles,
      preservedExtensions,
      manifest
    };
  }

  fs.mkdirSync(genDir, { recursive: true });
  for (const entry of allPlanned) {
    const fullPath = path.join(resolvedOutDir, entry.relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    if (fs.existsSync(fullPath)) {
      const existing = fs.readFileSync(fullPath, 'utf8');
      if (sha256(existing) === sha256(entry.content)) {
        unchangedFiles.push(entry.relPath);
        continue;
      }
    }
    fs.writeFileSync(fullPath, entry.content, 'utf8');
    writtenFiles.push(entry.relPath);
  }

  const existingExtensionsBefore = listFilesRecursive(extDir, resolvedOutDir);
  const preservedExtensions = [];
  if (existingExtensionsBefore.length > 0) {
    preservedExtensions.push(...existingExtensionsBefore);
  } else {
    const extIndexPath = path.join(extDir, 'index.ts');
    fs.mkdirSync(extDir, { recursive: true });
    if (!fs.existsSync(extIndexPath)) {
      fs.writeFileSync(extIndexPath, generateExtensionStubTs(), 'utf8');
      writtenFiles.push('src/extensions/index.ts');
    } else {
      preservedExtensions.push('src/extensions/index.ts');
    }
  }

  return {
    ok: true,
    generatorVersion: GENERATOR_VERSION,
    blueprintId: manifest.blueprintId,
    blueprintSha256,
    registrySha256,
    outDir: resolvedOutDir,
    checkOnly: false,
    drift,
    writtenFiles,
    unchangedFiles,
    preservedExtensions,
    manifest
  };
}

function runLegacyV1Summary(root, blueprint) {
  const archRegistry = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'archetype-registry.json'), 'utf8'));
  const dualContract = JSON.parse(fs.readFileSync(path.join(root, 'contracts', 'dual-end-contract.json'), 'utf8'));
  const sharedPath = path.join(root, 'blueprints', 'shared-capabilities.json');
  const sharedRegistry = fs.existsSync(sharedPath) ? JSON.parse(fs.readFileSync(sharedPath, 'utf8')) : { capabilities: [] };

  const archetypeIds = new Set(
    (Array.isArray(archRegistry.archetypes) ? archRegistry.archetypes : [])
      .map((item) => item && item.id)
      .filter(Boolean)
  );
  const capabilityIds = new Set(
    (Array.isArray(dualContract.capabilities) ? dualContract.capabilities : [])
      .map((item) => (typeof item === 'string' ? item : item && item.id))
      .filter(Boolean)
  );

  const pcBindings = Array.isArray(blueprint.pcArchetypeBindings) ? blueprint.pcArchetypeBindings : [];
  const pcMatched = pcBindings.filter((b) => archetypeIds.has(b.archetypeId));
  const mobileBindings = Array.isArray(blueprint.mobileCapabilityBindings) ? blueprint.mobileCapabilityBindings : [];
  const mobileMatched = mobileBindings.filter((b) => capabilityIds.has(b.capabilityId));

  const usedCapIds = new Set(mobileMatched.map((b) => b.capabilityId));
  const usedArchIds = new Set(pcMatched.map((b) => b.archetypeId));
  const sharedCaps = Array.isArray(sharedRegistry.capabilities) ? sharedRegistry.capabilities : [];
  const sharedMatched = sharedCaps.filter((sc) => {
    const capHit = (sc.mappedScaffoldCapabilities || []).some((id) => usedCapIds.has(id));
    const archHit = (sc.mappedPcArchetypes || []).some((id) => usedArchIds.has(id));
    return capHit || archHit;
  });

  const pct = (num, den) => (den === 0 ? '0.0%' : `${((num / den) * 100).toFixed(1)}%`);

  return {
    blueprintId: blueprint.id,
    name: blueprint.name,
    version: blueprint.version,
    sourceProject: blueprint.sourceProject,
    entities: (blueprint.entities || []).length,
    relations: (blueprint.relations || []).length,
    commands: (blueprint.commands || []).length,
    stateMachines: (blueprint.stateMachines || []).length,
    businessRules: (blueprint.businessRules || []).length,
    forbiddenTerms: (blueprint.forbiddenTerms || []).length,
    pcArchetypeReuse: {
      matched: pcMatched.length,
      total: pcBindings.length,
      coverage: pct(pcMatched.length, pcBindings.length),
      distinctArchetypesUsed: usedArchIds.size
    },
    mobileCapabilityReuse: {
      matched: mobileMatched.length,
      total: mobileBindings.length,
      coverage: pct(mobileMatched.length, mobileBindings.length),
      distinctCapabilitiesUsed: usedCapIds.size
    },
    sharedCapabilityCoverage: {
      matched: sharedMatched.length,
      total: sharedCaps.length,
      coverage: pct(sharedMatched.length, sharedCaps.length),
      ids: sharedMatched.map((sc) => sc.id)
    },
    acceptanceScenarios: (blueprint.acceptanceScenarios || []).length
  };
}

function parseCliArgs(argv) {
  const args = argv.slice(2);
  let blueprintArg = null;
  let outDir = null;
  let checkOnly = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--check') {
      checkOnly = true;
    } else if (arg === '--out') {
      outDir = args[i + 1] || null;
      i += 1;
    } else if (arg.startsWith('--out=')) {
      outDir = arg.slice('--out='.length);
    } else if (!arg.startsWith('--') && !blueprintArg) {
      blueprintArg = arg;
    }
  }
  return { blueprintArg, outDir, checkOnly };
}

const isMainModule =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const { blueprintArg, outDir, checkOnly } = parseCliArgs(process.argv);
  if (!blueprintArg) {
    console.error('Usage: node scripts/compose-from-blueprint.mjs <path-to-blueprint.json> [--out <dir>] [--check]');
    process.exit(1);
  }

  const root = process.cwd();
  const blueprintPath = path.isAbsolute(blueprintArg) ? blueprintArg : path.resolve(root, blueprintArg);
  if (!fs.existsSync(blueprintPath)) {
    console.error(`Blueprint file not found: ${blueprintPath}`);
    process.exit(1);
  }

  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
  if (blueprint.schemaVersion === '2.0.0' || blueprint.schemaVersion === '2.1.0') {
    if (!outDir) {
      console.error('Usage for Blueprint v2: node scripts/compose-from-blueprint.mjs <blueprint.json> --out <dir> [--check]');
      process.exit(1);
    }
    try {
      const result = compileBlueprintV2({ root, blueprintPath, outDir, checkOnly });
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.ok ? 0 : 1);
    } catch (err) {
      const payload = {
        ok: false,
        error: err && err.message ? err.message : String(err),
        violations: err && Array.isArray(err.violations) ? err.violations : undefined
      };
      console.error(JSON.stringify(payload, null, 2));
      process.exit(1);
    }
  }

  const summary = runLegacyV1Summary(root, blueprint);
  console.log(JSON.stringify(summary, null, 2));
}
