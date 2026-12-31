import { CHINESE_FIELD_LABELS, getEntityId, getStateId, hasCjk, resolveFieldLabel } from './compose-field-labels.mjs';

export const EXTRA_CHINESE_FIELD_LABELS = {
  mismatchFlag: '不一致标记',
  duplicateFlag: '重复标记',
  lockVersion: '乐观锁版本',
  orderCurrency: '订单币种',
  baseCurrency: '本位币种',
  paidAmountOrderCcy: '订单币种实付金额',
  refundAmountOrderCcy: '订单币种退款金额',
  fxDiffAmountBaseCcy: '本位币汇兑差额',
  lockedFxRate: '锁定汇率',
  taktTimeSec: '节拍时间(秒)',
  dailyCapacityMinutes: '日产能(分钟)',
  capacityDeltaPct: '容量偏差(%)',
  shortageQty: '短缺数量',
  expectedLotNo: '应扫批次号',
  scannedLotNo: '实扫批次号',
  totalQuotaQty: '总配额数量',
  disbursedQty: '已发放数量',
  callerName: '呼叫人',
  receiverName: '接收人'
};

export function resolveSeedFieldLabel(field, fieldKey) {
  const rawLabel = field && typeof field === 'object' ? String(field.label || field.title || field.name || '').trim() : '';
  if (rawLabel && hasCjk(rawLabel)) return rawLabel;
  if (Object.prototype.hasOwnProperty.call(EXTRA_CHINESE_FIELD_LABELS, fieldKey)) {
    return EXTRA_CHINESE_FIELD_LABELS[fieldKey];
  }
  return resolveFieldLabel(field, fieldKey);
}

export function deterministicHash(input) {
  const str = String(input || '');
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function inferFieldTypeFromName(name) {
  const raw = String(name || '');
  const lower = raw.toLowerCase();
  if (lower.endsWith('ids') || lower.endsWith('tags') || lower.endsWith('stages') || lower.endsWith('flags')) {
    return 'array<string>';
  }
  if (/(?:^|_)(?:versionno|planversionno)$/i.test(raw) || /(?:VersionNo|PlanVersionNo)$/.test(raw)) {
    return 'number';
  }
  if (lower === 'id' || lower.endsWith('id') || lower.endsWith('code') || lower.endsWith('no') || lower.endsWith('name')) {
    return 'string';
  }
  if ((lower.endsWith('currency') || lower.endsWith('ccy')) && !/(?:amount|amt|cost|price|diff|refundable|fee|tax|balance|debit|credit)/.test(lower)) {
    return 'string';
  }
  if (/(?:^|_)(?:qty|quantity|count|sec|secs|second|seconds|minutes|minute|amount|amt|rate|pct|percent|cost|price|hours|grams|weight|kcal|rating|version|versionno|lockversion|level|days|temp|offset|deductible|threshold|score|sizekb|age|capacity|capacityah|volumecbm|voltagev|sqm|m2|km|mg|kg|visits)$/i.test(raw) || /(?:Qty|Quantity|Count|Sec|Secs|Second|Seconds|Minutes|Minute|Amount|Amt|Rate|Pct|Percent|Cost|Price|Hours|Grams|Weight|Kcal|Rating|Version|VersionNo|LockVersion|Level|Days|Temp|Offset|Deductible|Threshold|Score|SizeKb|Age|Capacity|CapacityAh|VolumeCbm|VoltageV|Sqm|M2|Km|Mg|Kg|Visits)$/.test(raw) || /(?:amount|amt|cost|price|diff|refundable|fee|debit|credit)(?:order|base|quote|settlement)?ccy$/i.test(raw)) {
    return 'number';
  }
  if (/total[a-z0-9_]*(?:sec|secs|second|seconds|minutes|minute)$/i.test(raw)) {
    return 'number';
  }
  if (/^is(?:[A-Z_]|$)/.test(raw) || lower.endsWith('flag') || lower.endsWith('confirmed') || lower.endsWith('reconciled') || lower.startsWith('has') || lower.startsWith('allow') || lower.startsWith('require') || lower.startsWith('auto') || lower.includes('capable') || lower.includes('managed') || lower.includes('splittable') || lower.includes('replaceable') || lower.includes('optional') || lower.includes('aftercutoff') || lower.includes('required') || lower.includes('sensitive') || (lower.includes('conflict') && lower.startsWith('has'))) {
    return 'boolean';
  }
  if (lower.endsWith('at') || lower.includes('timestamp') || lower.endsWith('time')) {
    return 'datetime';
  }
  if (lower.endsWith('date') || lower === 'effectivefrom' || lower === 'effectiveto') {
    return 'date';
  }
  if (lower.includes('qty') || lower.includes('count') || lower.includes('amount') || lower.includes('price') || lower.includes('rate') || lower.includes('hours') || lower.includes('grams') || lower.includes('weight') || lower.includes('kcal') || lower.includes('rating') || lower.includes('version') || lower.includes('level') || lower.includes('days') || lower.includes('temp') || lower.includes('offset') || lower.includes('deductible') || lower.includes('threshold') || lower.includes('percent') || lower.includes('pct') || lower.includes('cost') || lower.includes('score') || lower.includes('sizekb')) {
    return 'number';
  }
  return 'string';
}

export function normalizeFieldDef(field) {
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

function spreadDayInMonth(seedKey, rowIndex, maxDay = 28) {
  const baseOffset = deterministicHash(seedKey) % maxDay;
  return ((baseOffset + rowIndex * 2) % maxDay) + 1;
}

function deterministicDate(seedKey, rowIndex, monthOffset = 0) {
  const h = deterministicHash(`${seedKey}:${rowIndex}`);
  const month = monthOffset > 0 ? ((monthOffset + (h % 6)) % 12) + 1 : 12;
  const day = spreadDayInMonth(seedKey, rowIndex, 28);
  return `2026-${pad2(month)}-${pad2(day)}`;
}

function deterministicDateTime(seedKey, rowIndex) {
  const datePart = deterministicDate(seedKey, rowIndex);
  const h = deterministicHash(`dt:${seedKey}:${rowIndex}`);
  const hour = 8 + ((h + rowIndex * 3) % 11);
  const minute = ((h + rowIndex * 7) % 12) * 5;
  return `${datePart}T${pad2(hour)}:${pad2(minute)}:00Z`;
}

function addDaysIso(dateStr, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
  if (!m) return '2027-06-30';
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  dt.setUTCDate(dt.getUTCDate() + days);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

function fieldDerivedPrefix(fieldName, fallbackPrefix) {
  const lower = String(fieldName || '').toLowerCase();
  if (lower.includes('sku')) return 'SKU';
  if (lower.includes('batch')) return 'LOT';
  if (lower.includes('contract')) return 'CON';
  if (lower.includes('sourceorder') || lower.includes('origorder')) return 'SRC';
  if (lower.includes('customer') || lower.includes('client')) return 'CUS';
  if (lower.includes('member')) return 'MBR';
  if (lower.includes('order')) return 'ORD';
  if (lower.includes('invoice')) return 'INV';
  if (lower.includes('policy')) return 'POL';
  if (lower.includes('supplier') || lower.includes('vendor')) return 'SUP';
  if (lower.includes('warehouse')) return 'WH';
  if (lower.includes('dept')) return 'DPT';
  if (lower.includes('emp')) return 'EMP';
  if (lower.includes('item')) return 'ITM';
  const clean = String(fieldName || '').replace(/(code|no|num|number|serial|seq|id)$/i, '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const cand = clean.slice(0, 3) || 'REF';
  return cand === fallbackPrefix ? `${cand.slice(0, 2)}X` : cand;
}

function formatDistinctCode(fieldName, entityPrefix, rowIndex, hashVal) {
  const lower = String(fieldName || '').toLowerCase();
  const day = spreadDayInMonth(`${entityPrefix}:${fieldName}`, rowIndex, 28);
  const dateCompact = `202612${pad2(day)}`;
  if (lower.includes('barcode')) {
    const body = String(10000 + ((hashVal + rowIndex * 7919) % 89999)).padStart(5, '0');
    return `69012345${body}`;
  }
  if (lower.includes('batch')) {
    return `LOT-${dateCompact}-${String((hashVal % 90) + 10)}`;
  }
  if (lower.includes('sku')) {
    return `SKU-${String(1000 + ((rowIndex * 137 + (hashVal % 79)) % 8999))}`;
  }
  if (lower.includes('contract')) {
    return `CON-202612-${String(rowIndex + 1).padStart(3, '0')}`;
  }
  if (lower.includes('sourceorder') || lower.includes('origorder')) {
    return `SRC-${dateCompact}-${String(100 + rowIndex)}`;
  }
  const fPrefix = fieldDerivedPrefix(fieldName, entityPrefix);
  return `${fPrefix}-${dateCompact}-${String(rowIndex + 1).padStart(2, '0')}`;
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

function normalizeForbiddenPrefixes(forbiddenTerms) {
  if (!Array.isArray(forbiddenTerms)) return [];
  return forbiddenTerms
    .map((t) => String(t || '').trim().toUpperCase())
    .filter((t) => t.length >= 2 && /^[A-Z0-9_-]+$/.test(t));
}

function isForbiddenPrefix(candidate, forbiddenList) {
  const upper = String(candidate || '').trim().toUpperCase();
  if (!upper || forbiddenList.length === 0) return false;
  return forbiddenList.some((term) => upper === term || upper.includes(term));
}

export function shortEntityPrefix(entityId, forbiddenTerms = []) {
  const raw = String(entityId || '').trim();
  const lower = raw.toLowerCase();
  const forbiddenList = normalizeForbiddenPrefixes(forbiddenTerms);
  const words = lower.split('_').filter(Boolean);
  const clean = raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const candidates = [];
  if (Object.prototype.hasOwnProperty.call(ENTITY_SHORT_PREFIX_MAP, lower)) {
    candidates.push(ENTITY_SHORT_PREFIX_MAP[lower]);
  }
  if (words.length >= 2) {
    candidates.push(words.slice(0, 3).map((w) => w.charAt(0)).join('').toUpperCase().slice(0, 3));
    candidates.push(words.map((w) => w.charAt(0)).join('').toUpperCase().slice(0, 4));
    candidates.push(`${words[0].slice(0, 2)}${words[words.length - 1].slice(0, 2)}`.toUpperCase());
    candidates.push(`${words[0].slice(0, 3)}${words[1].slice(0, 1)}`.toUpperCase());
    if (words.length >= 3) {
      candidates.push(`${words[0].slice(0, 2)}${words[1].charAt(0)}${words[2].charAt(0)}`.toUpperCase());
    }
  }
  if (clean) {
    candidates.push(clean.slice(0, 3));
    candidates.push(clean.slice(0, 4));
  }
  candidates.push('DOC', 'REC', 'TXN', 'ENT', 'REF');
  const safe = candidates.find((c) => c && !isForbiddenPrefix(c, forbiddenList));
  return safe || 'ENT';
}

export function buildUniqueEntityPrefixMap(entities, forbiddenTerms = []) {
  const prefixMap = new Map();
  const used = new Set();
  const forbiddenList = normalizeForbiddenPrefixes(forbiddenTerms);
  for (const entity of entities) {
    const entityId = getEntityId(entity);
    if (!entityId) continue;
    const explicit = entity && typeof (entity.idPrefix || entity.prefix) === 'string'
      ? String(entity.idPrefix || entity.prefix).trim().toUpperCase()
      : '';
    const base = (explicit && !isForbiddenPrefix(explicit, forbiddenList))
      ? explicit
      : shortEntityPrefix(entityId, forbiddenTerms);
    let candidate = base;
    if (used.has(candidate) || isForbiddenPrefix(candidate, forbiddenList)) {
      const words = String(entityId).toLowerCase().split('_').filter(Boolean);
      const tail = words[words.length - 1] || '';
      const stem = words.length >= 2 ? words.slice(0, -1).map((w) => w.charAt(0)).join('').toUpperCase() : '';
      const extras = [];
      for (let len = 2; len <= Math.min(tail.length, 4); len += 1) {
        extras.push(`${stem}${tail.slice(0, len)}`.toUpperCase().slice(0, 4));
      }
      if (words.length >= 2) {
        extras.push(`${words[0].slice(0, 2)}${tail.slice(0, 2)}`.toUpperCase());
      }
      extras.push(String(entityId).replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4));
      extras.push('REC', 'TXN', 'ENT', 'DOC');
      const found = extras.find((item) => item && !used.has(item) && !isForbiddenPrefix(item, forbiddenList));
      if (found) {
        candidate = found;
      } else {
        const safeStem = isForbiddenPrefix(base, forbiddenList) ? 'REC' : base;
        let seq = 2;
        while (used.has(`${safeStem}${seq}`) || isForbiddenPrefix(`${safeStem}${seq}`, forbiddenList)) {
          seq += 1;
        }
        candidate = `${safeStem}${seq}`;
      }
    }
    used.add(candidate);
    prefixMap.set(entityId, candidate);
  }
  return prefixMap;
}

export function formatBusinessCode(prefix, rowIndex, withDate = true) {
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
  departments: ['运营管理部', '采购供应部', '品质管理部', '仓储物流部', '财务结算部', '客户服务部', '综合管理部'],
  dietaryDepartments: ['营养膳食部', '产后护理部', '后勤保障部', '品质管理部', '采购供应部', '财务结算部'],
  retailDepartments: ['商品采购部', '门店运营部', '生鲜管理部', '会员营销部', '仓储配送部', '财务结算部', '客服中心'],
  retailSkus: ['有机纯牛奶 1L', '五常稻花香大米 5kg', '特级初榨橄榄油 500ml', '低温原味酸奶 4连杯', '精选红富士苹果 2kg', '原生竹浆抽纸 12包', '天然饮用水 24瓶', '全麦切片吐司', '鲜鸡蛋礼盒 30枚', '浓缩洗衣凝珠 50颗', '即食燕麦片 800g', '特级酿造生抽 500ml'],
  retailCategories: ['乳品烘焙', '粮油调味', '生鲜果蔬', '休闲零食', '日用百货', '饮品冲调'],
  retailSources: ['门店收银POS', '线上小程序', '自助收银机', '团购订单端', '合作外送平台', '后台人工录入'],
  neutralSkus: ['标准服务单元', '基础配置包', '通用模块组件', '常规物料项', '综合配套包', '标准业务产品'],
  neutralSlots: ['A01-01', 'A01-02', 'A02-01', 'B01-01', 'B02-02', 'C01-03'],
  neutralStages: ['待启动', '执行中', '复核中', '已归档'],
  neutralActionTypes: ['新增登记', '变更调整', '核验确认', '调拨移库', '审批流转', '归档关闭'],
  neutralModifiers: ['标准', '加急', '优先', '常规', '精简', '扩展'],
  neutralTempZones: ['标准温区', '恒温区', '阴凉干燥区', '常温通风区'],
  neutralFreshnessGrades: ['一级合格', '二级合格', '标准合格'],
  neutralSources: ['业务前台', '人工登记', '批量导入', '内部审批流', '合作渠道', '定时同步'],
  deliveryMethods: ['同城配送', '门店自提', '冷链专送', '快递发货', '定时达配送', '到店自取'],
  promoTypes: ['满减活动', '限时折扣', '买赠促销', '会员特惠', '第二件半价', '组合套餐'],
  defaultStatuses: ['待处理', '进行中', '已完成', '已驳回'],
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
  agriSkus: ['高纯度尿素复合肥 40kg', '杂交水稻良种 5kg', '有机水溶肥料 10L', '生物防虫微乳剂 500ml', '节水滴灌带 100m', '棚室土壤温湿度传感器', '黄腐酸钾菌肥 25kg', '蔬菜育苗基质 50L', '农用地膜 1.2m', '设施大棚保温被', '氨基酸叶面肥 1L', '高产玉米包衣种 10kg'],
  agriCategories: ['复合肥料', '优质良种', '水溶菌肥', '生物植保', '灌溉器材', '设施农具'],
  agriPlans: ['春季春耕农资保供计划', '秋季复合肥直采方案', '产地溯源批次抽检计划', '绿色植保推广实施方案', '设施农业水肥升级方案', '高标准农田物资统筹单'],
  agriSpecs: ['40kg/袋', '5kg/袋', '10L/桶', '500ml/瓶', '100m/卷', '1台/套', '25kg/袋', '50L/袋', '1.2m/卷', '1床/套', '1L/瓶', '10kg/袋'],
  suppliersAgri: ['丰源现代农资集团', '绿禾种业科技有限公司', '金土地有机肥业基地', '新农生物植保合作社', '沃野滴灌设备直供', '恒丰粮食收储中心'],
  agriSources: ['产地直采溯源平台', '农资监管联网系统', '基地物联网监测端', '仓储批次扫码终端'],
  insuranceProducts: ['住院医疗保险', '重大疾病附加险', '机动车第三者责任险', '车辆损失险', '门诊特病医疗', '意外伤害身故险', '母婴安心住院医疗', '高端特需医疗险', '附加涉水险', '玻璃单独破碎险', '住院津贴附加险', '第三者医疗附加险'],
  insuranceItems: ['前保险杠总成', '右侧LED大灯组', '风挡玻璃组件', '右前门钣金喷漆', '医疗器械耗材费', '住院床位护理费', '化验检查检验费', '处方西药费用', '手术麻醉费用', '后视镜总成更换', '轮毂修复整形', 'CT影像检查费'],
  insurancePolicies: ['尊享百万医疗险保单', '全额车险综合保障单', '团体补充医疗险合约', '母婴安心住院医疗单', '家庭综合意外保障单', '商旅出行医疗保险单'],
  insuranceCoverages: ['一般医疗费用', '恶性肿瘤特药', '第三者财产损失', '车损主险责任', '重症监护津贴', '门急诊特病报销'],
  suppliersDietary: ['绿野生态有机农场', '鲜源优品肉禽供应链', '江南鲜活水产直供', '康禾药膳干货基地', '穗丰五谷杂粮直采', '云岭生态山珍合作社', '东方冷链生鲜配送', '益康乳品直营中心'],
  suppliersErp: ['恒达精密工业供应', '华兴机电备件中心', '中联耗材供应链', '博瑞包装材料厂', '精工紧固件直供商', '蓝天工业流体科技', '新锐自动化设备商', '盛源电子元器件厂'],
  suppliersRetail: ['伊利乳业直供中心', '中粮粮油供应链', '益海嘉里华东分拨', '绿鲜源果蔬基地', '维达日化经销部', '农夫山泉直营站', '蒙牛低温配送中心', '双汇冷链肉品供应'],
  suppliersInsurance: ['安诚旗舰维修中心', '驰达授权钣喷站', '途顺精修服务站', '联保直赔定点厂'],
  eslSyncStatuses: ['已同步', '待同步', '同步中', '同步异常'],
  mealTiers: ['基础套餐', '经典套餐', '尊享套餐', 'VIP定制套餐'],
  dietarySwapTypes: ['换菜', '替料', '忌口调整', '加餐调整', '临时停餐', '餐次顺延'],
  dietaryOrderItems: ['家属营养套餐×1', '红枣乌鸡汤+小米粥', '黑椒牛柳套餐', '清蒸鲈鱼套餐', '产后催乳加餐包', '时令果蔬拼盘'],
  countTypes: ['全盘', '动销抽盘', '盲盘', '周期循环盘点', '异常复盘', '临期专项盘点'],
  scrapReasons: ['临期报损', '外包装破损', '生鲜腐损', '冷链失温', '陈列损耗', '质检不合格'],
  varianceReasons: ['收银未扫码', '称重误差', '陈列自然损耗', '错码录入', '盘点漏数', '退货未入账'],
  allergenSeverities: ['轻度忌口', '中度敏感', '高危过敏', '无风险'],
  religiousRestrictions: ['无特殊要求', '清真饮食', '素食偏好', '不食猪肉'],
  isolationFlags: ['常规分区', '严格隔离', '专锅专具', '无过敏隔离'],
  conflictFlags: ['无冲突', '忌口冲突待替', '过敏原高危预警', '口味冲突'],
  tripleCheckResults: ['三核通过', '待复核', '核验异常', '已重核通过'],
  dietitianConfirmations: ['已确认', '待营养师签批', '退回重调'],
  mealFeedbacks: ['口味适中，产妇满意', '略咸需减盐', '汤品温热适口', '份量偏多建议减半', '清淡好消化', '希望增加蔬菜比例'],
  stopChangeLogs: ['正常供餐，无停餐记录', '午加餐临时顺延30分钟', '晚餐改送501房', '家属餐新增1份汤品', '明日起暂停早加餐'],
  roomTransferNotes: ['已由原房转至新房，餐线同步更新', '产妇转房完成，床头标签已换', '套房升级变更，送餐顺序已调整', '无转房记录'],
  calendarSlots: ['08:30', '09:00', '10:00', '10:30', '11:30', '13:30', '14:00', '15:00', '15:30', '16:30', '17:00', '18:30'],
  warehouses: ['华东中心仓', '华南冷链仓', '华北备件仓', '西南总仓', '原料常温仓', '成品冷藏仓', '半成品分拣仓', '包材辅助仓', '质检待定区', '退货隔离仓', '总部应急仓', '门店前置仓'],
  hospitals: ['协和医院国际部', '仁济医院特需中心', '瑞金医院住院部', '市第一人民医院', '华山医院东院', '中山医院本部', '省妇幼保健院', '和睦家康复医院', '安诚旗舰维修中心', '驰达授权钣喷站', '途顺精修服务站', '联保直赔定点厂'],
  modifiers: ['少盐', '少油', '不要茄子', '标准', '免辣', '去葱姜', '温热去冰', '软烂易消化'],
  allergens: ['海鲜过敏', '花生过敏', '乳糖不耐受', '无过敏史', '麸质敏感', '坚果忌口', '蛋清敏感', '芒果忌口'],
  flavors: ['清淡鲜香', '温和醇厚', '酸甜开胃', '微甜软糯', '本味清蒸', '浓香温补'],
  mealSlots: ['早餐', '早加餐', '午餐', '午加餐', '晚餐', '晚加餐'],
  mealSlotCodes: ['B', 'BM', 'L', 'PM', 'D', 'DN'],
  actionTypes: ['换菜', '加菜', '减量', '改口味', '暂缓配送', '提前配送'],
  rolesZh: ['营养师', '产后管家', '后厨主厨', '采购专员', '质检员', '仓管员', '配餐员', '营养助理'],
  reasons: ['产妇反馈偏咸需减盐', '今日产妇胃口不佳改清淡粥品', '因食材到货延迟临时换菜', '家属要求增加一份滋补汤品', '产妇体温略高需调整为清淡饮食', '根据复诊评估结果优化蛋白配比'],
  notes: ['已与产妇及家属确认无误', '后厨按分桶标签独立制作', '冷链温控全程达标已签收', '经主管复核同意按新方案执行', '现场拍照留存已归档备查', '系统自动同步至下游执行单据'],
  substitutionNotes: ['替换为同价位低敏当季蔬菜', '改用清蒸鱼片替代海鲜汤品', '已调整为少油少盐替代菜品', '以菌菇清汤替换高嘌呤浓汤', '更换为软烂易消化主食搭配', '按产妇口味替换为温和滋补菜'],
  dietitianSignoffNotes: ['营养师核验热量达标，准予执行', '已复核蛋白与碳水配比，同意替菜', '确认无过敏原交叉风险，签批通过', '符合当前产后阶段调养标准，放行', '经膳食评估满足泌乳期营养需求', '复核忌口清单无冲突，已签批归档'],
  tempZones: ['冷藏0-4℃', '冷冻-18℃', '阴凉15-20℃', '常温通风'],
  freshnessGrades: ['特级鲜品', '一级合格', '二级待复核'],
  units: ['千克', '克', '袋', '箱', '份', '件', '瓶', '盒'],
  settlementTerms: ['月结30天', '月结60天', '货到付款', '预付30%尾款月结'],
  paymentMethods: ['对公银行转账', '承兑汇票', '银企直连', '企业网银'],
  notificationChannels: ['短信通知', '微信服务号', '电话回访', '站内消息'],
  addresses: ['上海市静安区南京西路1266号', '北京市朝阳区建国路88号', '深圳市南山区科技园南区12号', '杭州市西湖区文三路259号', '苏州市工业园区苏州大道东388号', '广州市天河区珠江新城华夏路16号'],
  diagnosisCodes: ['J18.9 肺炎', 'K35.8 急性阑尾炎', 'J06.9 急性上呼吸道感染', 'S06.0 轻微脑震荡', 'M51.2 腰椎间盘突出', 'I10 原发性高血压'],
  questionCategories: ['过敏与忌口', '口味偏好', '分娩与恢复', '喂养计划', '作息与加餐'],
  answerValues: ['无明确食物过敏', '偏好清淡少油少盐', '顺产产后第3天', '纯母乳喂养需催乳汤', '晚间需要温热加餐'],
  dietaryDefectReasons: ['外包装轻微破损', '实测温度略高', '批次效期不足三分之二', '外观色泽不符合一级标准', '数量短缺待补发'],
  defectReasons: ['性能指标偏离标准阈值', '结构装配公差超标', '功能稳定性测试未通过', '关键参数校验异常', '可靠性老化测试不达标', '接口兼容性异常'],
  returnReasons: ['质量抽检不合格退回', '送货规格与订单不符', '保质期临近按约拒收', '多发数量原路退回'],
  insuranceRejectReasons: ['属免责条款范围不予赔付', '未过等待期暂不符合理赔条件', '票据资料不全请补充后重提', '超出年度保额上限'],
  rejectReasons: ['支撑材料不完整请补充后重提', '申报金额与核验口径不一致', '关键参数校验未通过需修正', '审批意见要求重新核实明细'],
  stations: ['1号药膳灶', '2号小炒灶', '3号清蒸柜', '4号炖汤炉'],
  fridges: ['LY-01留样柜', 'LY-02留样柜', 'LY-03留样柜'],
  relations: ['本人', '配偶', '子女', '父母'],
  sourceTypes: ['业务单据', '定时汇总', '人工补录', '系统生成'],
  effectTypes: ['入库增加', '出库扣减', '调拨移库', '盘点调整'],
  changeSources: ['营养师调整', '产妇自助提交', '问卷自动回写', '收盘反馈回写'],
  neutralPackages: ['标准工业封装', '高可靠性规格', '企业级标准版', '通用标准规格'],
  neutralSites: ['华南研发中心', '华东中试基地', '苏州制造中心', '上海测试实验室'],
  neutralTitles: ['重点业务专项督办事项', '季度经营协同推进任务', '核心流程优化核查单', '跨部门联合复盘议题'],
  neutralSummaries: [
    '各项关键指标核验合格，准予进入下一流转环节。',
    '已完成资料复核与口径对齐，符合规范要求。',
    '核心参数达标且留痕完整，建议按计划推进执行。',
    '复核记录无异常偏差，相关凭证已归档备查。'
  ],
  erpSystems: ['核心财务核算系统', '集团ERP业务中台', '供应链WMS仓储系统', '主数据治理中心', '数据仓库ETL调度平台', '资金司库管理系统'],
  neutralSystems: ['业务前台', '人工登记', '批量导入', '内部审批流', '合作渠道', '定时同步'],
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
  const domainObj = blueprint && typeof blueprint.domain === 'object' && blueprint.domain ? blueprint.domain : null;
  const probe = [
    blueprint && blueprint.slug,
    blueprint && blueprint.id,
    blueprint && blueprint.name,
    typeof (blueprint && blueprint.domain) === 'string' ? blueprint.domain : '',
    domainObj && domainObj.id,
    domainObj && domainObj.key,
    domainObj && domainObj.name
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
  if (/(?:retail|supermarket|grocery|store|pos|mart|shop|超市|零售|门店|便利店|商超)/i.test(probe) && !/(?:auto.?service|car.?repair|auto.?repair|pet.?clinic|vet|boarding|home.?care|housekeep|汽修|汽车快修|美容养护|宠物医院|寄养|家政|保洁|居家照护)/i.test(probe)) {
    return 'retail';
  }
  if (/(?:agri|agricultur|farm|crop|seed|fertiliz|pesticide|农资|农业|种植|产地|粮油|果蔬)/i.test(probe)) {
    return 'agri';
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
  const isRetailDomain = domainKind === 'retail';
  const isErpDomain = domainKind === 'erp';
  const isAgriDomain = domainKind === 'agri';
  const fieldLabel = resolveSeedFieldLabel(norm, name);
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
  if (lower === 'status' || norm.isStatus) {
    const fieldEnums = Array.isArray(norm.enum) && norm.enum.length > 0
      ? norm.enum
      : (Array.isArray(norm.values) && norm.values.length > 0
        ? norm.values
        : (Array.isArray(norm.options) && norm.options.length > 0 ? norm.options : []));
    const entityEnums = (seedContext && seedContext.entityStatusEnumsMap && seedContext.entityStatusEnumsMap.get(entityId)) || [];
    const statusEnumVals = fieldEnums.length > 0 ? fieldEnums : (entityEnums.length > 0 ? entityEnums : DEFAULT_SEED_POOLS.defaultStatuses);
    return statusEnumVals[rowIndex % statusEnumVals.length];
  }
  if (type === 'enum') {
    const rawVals = Array.isArray(norm.values) && norm.values.length > 0
      ? norm.values
      : (Array.isArray(norm.options) && norm.options.length > 0
        ? norm.options
        : (Array.isArray(norm.enum) && norm.enum.length > 0 ? norm.enum : []));
    const vals = rawVals
      .map((v) => (typeof v === 'string' ? v : (v && typeof v === 'object' ? (v.value ?? v.label ?? '') : '')))
      .filter((v) => v !== '');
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
    if (lower.includes('capacitydelta') && lower.includes('pct')) {
      return Number((0.5 + (h % 45) * 0.1).toFixed(1));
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
    if (/(?:daily|hourly|nightly|monthly|unit|room|cage|bed|service|labor)rate/i.test(lower)) {
      return 80 + (h % 20) * 15;
    }
    if (lower.includes('rate')) {
      return Number((0.6 + (h % 40) * 0.01).toFixed(2));
    }
    if (lower.includes('hours')) {
      return 4 + (h % 12) * 4;
    }
    if (lower.includes('dailycapacity') && lower.includes('minutes')) {
      return 240 + (h % 5) * 60;
    }
    if (lower.includes('minutes') || lower.endsWith('minute')) {
      return 5 + (h % 55);
    }
    if (lower.endsWith('sec') || lower.endsWith('secs') || lower.endsWith('second') || lower.endsWith('seconds')) {
      return 30 + (h % 24) * 15;
    }
    if (lower.includes('lockversion') || lower.endsWith('version')) {
      return rowIndex + 1;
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
    if (isDietaryDomain && lower.includes('allergen')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.allergens, rowIndex, '海鲜过敏'), pickFromPool(DEFAULT_SEED_POOLS.allergens, rowIndex + 2, '无过敏史')];
    }
    if (isDietaryDomain && lower.includes('flavor')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.flavors, rowIndex, '清淡鲜香'), pickFromPool(DEFAULT_SEED_POOLS.flavors, rowIndex + 1, '温和醇厚')];
    }
    if (isDietaryDomain && (lower.includes('taste') || lower.includes('modifier') || lower.includes('term'))) {
      return [pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐'), pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex + 1, '少油')];
    }
    if (lower.includes('stage')) {
      const stagePool = isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryStages : DEFAULT_SEED_POOLS.neutralStages;
      return [pickFromPool(stagePool, rowIndex, stagePool[0]), pickFromPool(stagePool, rowIndex + 1, stagePool[1] || stagePool[0])];
    }
    if (isDietaryDomain && lower.includes('ingredient')) {
      return [pickFromPool(DEFAULT_SEED_POOLS.dietaryIngredients, rowIndex, '西兰花'), pickFromPool(DEFAULT_SEED_POOLS.dietaryIngredients, rowIndex + 3, '红枣')];
    }
    if (lower.includes('photo') || lower.includes('url')) {
      return [`现场凭证_${formatBusinessCode(prefix, rowIndex, false)}.jpg`];
    }
    const tagPool = isDietaryDomain ? DEFAULT_SEED_POOLS.modifiers : DEFAULT_SEED_POOLS.neutralModifiers;
    return [pickFromPool(tagPool, rowIndex, tagPool[0]), pickFromPool(tagPool, rowIndex + 1, tagPool[1] || tagPool[0])];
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
  if (type === 'attachment' || lower.includes('photo') || lower.includes('evidence') || lower.includes('image') || lower.includes('avatar')) {
    return `/mock-evidence/${prefix.toLowerCase()}-${String(idx).padStart(2, '0')}.jpg`;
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
      return addDaysIso(deterministicDate(`${entityId}:base`, rowIndex), 90 + (rowIndex % 6) * 30);
    }
    return deterministicDate(`${entityId}:${name}`, rowIndex);
  }
  if (lower.includes('fieldchanged')) {
    const fields = ['销售挂牌价', '最低限价', '锁定汇率', '结算币种', '运费补贴', '税率口径'];
    return fields[rowIndex % fields.length];
  }
  if (lower.includes('targetentity')) {
    const targets = ['多币种定价规则', '汇率快照记录', '跨境销售订单', '部分退款申请单'];
    return targets[rowIndex % targets.length];
  }
  if (lower === 'beforevalue') {
    const beforeVals = ['1299.00', '7.1850', '980.00', '6.9200', '450.00', '7.2100'];
    return beforeVals[rowIndex % beforeVals.length];
  }
  if (lower === 'aftervalue') {
    const afterVals = ['1359.00', '7.2480', '920.00', '7.0150', '420.00', '7.1950'];
    return afterVals[rowIndex % afterVals.length];
  }
  if ((lower.endsWith('currency') || lower.endsWith('ccy')) && /(?:amount|amt|cost|price|diff|refundable|fee|debit|credit)/.test(lower)) {
    return Number((500 + ((h % 20) + 1) * 185.5).toFixed(2));
  }
  if (lower.endsWith('currency') || lower.endsWith('ccy')) {
    const currencies = ['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'SGD'];
    return currencies[rowIndex % currencies.length];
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
  if (lower.includes('roomtransfernote')) {
    return pickFromPool(DEFAULT_SEED_POOLS.roomTransferNotes, rowIndex, '无转房记录');
  }
  if (lower.includes('substitutionnote')) {
    return pickFromPool(DEFAULT_SEED_POOLS.substitutionNotes, rowIndex, '替换为同价位低敏当季蔬菜');
  }
  if (lower.includes('dietitiansignoffnote')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietitianSignoffNotes, rowIndex, '营养师核验热量达标，准予执行');
  }
  if (/(?:note|remark|comment|memo|changelog)$/i.test(lower) && !lower.includes('roomtransfer')) {
    if (lower.includes('stopchangelog')) {
      return pickFromPool(DEFAULT_SEED_POOLS.stopChangeLogs, rowIndex, '正常供餐，无停餐记录');
    }
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.notes : DEFAULT_SEED_POOLS.neutralNotes, rowIndex, isDietaryDomain ? '已与产妇及家属确认无误' : '已完成信息核验');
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
  if (lower.includes('barcode')) {
    return formatDistinctCode(name, prefix, rowIndex, h);
  }
  if (/(?:^)(?:orderno|visitno|insertno|receiptno|callorderno|workorderno|disburseno|caseno|refundno|rmano|shipmentno|reservationno|snapshotcode|rulecode|entryno|ledgerno|docno|auditid)$/i.test(lower)) {
    const isSelfCode = !(entityId === 'line_receipt' && lower === 'callorderno');
    if (isSelfCode) {
      return formatBusinessCode(prefix, rowIndex, true);
    }
  }
  if (/(?:code|no|num|number|serial|seq)$/i.test(name) && !/(?:promo|action|meal|room|plate|bin|period|temp)/i.test(lower)) {
    return formatDistinctCode(name, prefix, rowIndex, h);
  }
  if (lower.includes('dept')) {
    const deptPool = isDietaryDomain
      ? DEFAULT_SEED_POOLS.dietaryDepartments
      : (isRetailDomain ? DEFAULT_SEED_POOLS.retailDepartments : DEFAULT_SEED_POOLS.departments);
    return pickFromPool(resolveOverridePool(seedContext, 'departments') || deptPool, rowIndex, deptPool[0]);
  }
  if (/(?:id|code|no|num|number)$/i.test(name) && /(?:mother|patient|customer|client|claimant|holder|insured|reporter|payee|member)/i.test(lower)) {
    return formatDistinctCode(name, prefix, rowIndex, h);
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
    const supPool = isAgriDomain
      ? DEFAULT_SEED_POOLS.suppliersAgri
      : (domainKind === 'erp'
        ? DEFAULT_SEED_POOLS.suppliersErp
        : (domainKind === 'insurance'
          ? DEFAULT_SEED_POOLS.suppliersInsurance
          : (isDietaryDomain
            ? DEFAULT_SEED_POOLS.suppliersDietary
            : (isRetailDomain ? DEFAULT_SEED_POOLS.suppliersRetail : DEFAULT_SEED_POOLS.neutralSuppliers))));
    return pickFromPool(resolveOverridePool(seedContext, 'suppliers') || supPool, rowIndex, isDietaryDomain ? '绿野生态有机农场' : '华兴供应链中心');
  }
  if (lower.includes('dishcategory')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietaryCategories, rowIndex, '热菜荤菜');
  }
  if (lower.includes('dishcode') || lower.includes('ingredientcode') || lower.includes('skucode') || lower.includes('suppliercode') || lower.includes('warehousecode') || lower.includes('deptcode') || lower.includes('empcode') || lower.includes('productcode') || lower.includes('networkcode') || lower.includes('templatecode') || lower.includes('termcode') || lower.includes('configcode') || lower.includes('pricecode') || lower.includes('itemcode') || lower.includes('nodecode') || lower.includes('docno') || lower.includes('policyno') || lower.includes('profileno') || lower.includes('invoiceno') || lower.includes('batchno') || lower.includes('costcentercode') || lower.includes('citycode') || lower.includes('diagnosiscode')) {
    return formatBusinessCode(prefix, rowIndex, true);
  }
  if (isDietaryDomain && (lower.includes('dish') || lower.includes('recipe') || lower.includes('kitchenlabel'))) {
    const offset = lower.includes('target') ? 1 : 0;
    return pickFromPool(resolveOverridePool(seedContext, 'dishes') || DEFAULT_SEED_POOLS.dietaryDishes, rowIndex + offset, '清蒸鲈鱼');
  }
  if (isDietaryDomain && lower.includes('ingredient')) {
    return pickFromPool(resolveOverridePool(seedContext, 'ingredients') || DEFAULT_SEED_POOLS.dietaryIngredients, rowIndex, '有机鲈鱼');
  }
  if (lower.includes('sku')) {
    const skuPool = isAgriDomain
      ? DEFAULT_SEED_POOLS.agriSkus
      : (isErpDomain
        ? DEFAULT_SEED_POOLS.erpSkus
        : (isRetailDomain ? DEFAULT_SEED_POOLS.retailSkus : DEFAULT_SEED_POOLS.neutralSkus));
    return pickFromPool(resolveOverridePool(seedContext, 'skus') || skuPool, rowIndex, skuPool[0]);
  }
  if (lower.includes('product') || lower.includes('ridername')) {
    const pPool = domainKind === 'insurance'
      ? DEFAULT_SEED_POOLS.insuranceProducts
      : (isAgriDomain
        ? DEFAULT_SEED_POOLS.agriSkus
        : (isErpDomain ? DEFAULT_SEED_POOLS.erpSkus : (isRetailDomain ? DEFAULT_SEED_POOLS.retailSkus : DEFAULT_SEED_POOLS.neutralSkus)));
    return pickFromPool(resolveOverridePool(seedContext, 'products') || pPool, rowIndex, pPool[0]);
  }
  if (lower.includes('coverage')) {
    return pickFromPool(DEFAULT_SEED_POOLS.insuranceCoverages, rowIndex, '一般医疗费用');
  }
  if (lower.includes('itemname') || lower.includes('partoritem')) {
    const iPool = domainKind === 'insurance'
      ? DEFAULT_SEED_POOLS.insuranceItems
      : (isAgriDomain
        ? DEFAULT_SEED_POOLS.agriSkus
        : (isErpDomain ? DEFAULT_SEED_POOLS.erpSkus : (isRetailDomain ? DEFAULT_SEED_POOLS.retailSkus : DEFAULT_SEED_POOLS.neutralSkus)));
    return pickFromPool(iPool, rowIndex, iPool[0]);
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
    if (/(?:qty|count|minutes|minute|amount|amt|rate|pct|percent|cost|price|hours)$/.test(lower)) {
      return 10 + (h % 50);
    }
    if (lower.includes('date') || (lower.includes('time') && !lower.includes('minutes') && !lower.includes('downtime'))) {
      return deterministicDate(`${entityId}:${name}`, rowIndex);
    }
    if (lower.includes('no') || lower.includes('code') || lower.includes('id')) {
      return formatBusinessCode(prefix, rowIndex, true);
    }
    const plPool = domainKind === 'insurance'
      ? DEFAULT_SEED_POOLS.insurancePolicies
      : (isAgriDomain
        ? DEFAULT_SEED_POOLS.agriPlans
        : (domainKind === 'erp'
          ? DEFAULT_SEED_POOLS.erpPlans
          : (isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryPlans : DEFAULT_SEED_POOLS.neutralPlans)));
    const seedPlanPool = resolveAnyOverridePool(seedContext, ['plans', 'rectificationPlans', 'actionPlans', 'projects', 'programs', 'themes']);
    return pickFromPool(seedPlanPool || plPool, rowIndex, isDietaryDomain ? '产后第1周排露调理方案' : '标准作业方案');
  }
  if (/(?:promo|promotion|discount|campaign)(?:type|mode|kind)/i.test(lower) || /促销类型|活动类型/.test(fieldLabel)) {
    return pickFromPool(resolveOverridePool(seedContext, 'promoTypes') || DEFAULT_SEED_POOLS.promoTypes, rowIndex, DEFAULT_SEED_POOLS.promoTypes[0]);
  }
  if (lower.includes('stage')) {
    const stagePool = isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryStages : DEFAULT_SEED_POOLS.neutralStages;
    return pickFromPool(resolveOverridePool(seedContext, 'stages') || stagePool, rowIndex, stagePool[0]);
  }
  if (lower.includes('package')) {
    const pkgPool = isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryPackages : DEFAULT_SEED_POOLS.neutralPackages;
    return pickFromPool(resolveOverridePool(seedContext, 'packages') || pkgPool, rowIndex, pkgPool[0]);
  }
  if (isDietaryDomain && lower.includes('mealslotcode')) {
    return pickFromPool(DEFAULT_SEED_POOLS.mealSlotCodes, rowIndex, 'L');
  }
  if (lower.includes('mealtier') || lower === 'tier') {
    return pickFromPool(DEFAULT_SEED_POOLS.mealTiers, rowIndex, '经典套餐');
  }
  if (lower.includes('mealslot') || lower.includes('mealperiod') || lower.includes('slot')) {
    const isWarehouseSlot = /货位|库位|仓位|储位|shelf|rack|bin|loc/.test(`${lower} ${fieldLabel}`);
    if (isDietaryDomain && !isWarehouseSlot) {
      return pickFromPool(DEFAULT_SEED_POOLS.mealSlots, rowIndex, '午餐');
    }
    return pickFromPool(resolveOverridePool(seedContext, 'slots') || DEFAULT_SEED_POOLS.neutralSlots, rowIndex, DEFAULT_SEED_POOLS.neutralSlots[0]);
  }
  if (lower.includes('orderitem')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryOrderItems : DEFAULT_SEED_POOLS.retailSkus, rowIndex, isDietaryDomain ? '家属营养套餐×1' : '有机纯牛奶 1L');
  }
  if (lower.includes('requesttype') || lower.includes('swaptype')) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.dietarySwapTypes : DEFAULT_SEED_POOLS.neutralActionTypes, rowIndex, isDietaryDomain ? '换菜' : '变更调整');
  }
  if (lower.includes('eslsyncstatus') || lower.includes('syncstatus')) {
    return pickFromPool(DEFAULT_SEED_POOLS.eslSyncStatuses, rowIndex, '已同步');
  }
  if (lower.includes('counttype')) {
    return pickFromPool(DEFAULT_SEED_POOLS.countTypes, rowIndex, '全盘');
  }
  if (lower.includes('scrapreason')) {
    return pickFromPool(DEFAULT_SEED_POOLS.scrapReasons, rowIndex, '临期报损');
  }
  if (lower.includes('variancereason')) {
    return pickFromPool(DEFAULT_SEED_POOLS.varianceReasons, rowIndex, '称重误差');
  }
  if (lower.includes('allergenseverity')) {
    return pickFromPool(DEFAULT_SEED_POOLS.allergenSeverities, rowIndex, '轻度忌口');
  }
  if (lower.includes('religiousrestriction')) {
    return pickFromPool(DEFAULT_SEED_POOLS.religiousRestrictions, rowIndex, '无特殊要求');
  }
  if (lower.includes('crosscontactisolation') || lower.includes('isolationflag')) {
    return pickFromPool(DEFAULT_SEED_POOLS.isolationFlags, rowIndex, '常规分区');
  }
  if (lower.includes('dietitianconfirmed')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietitianConfirmations, rowIndex, '已确认');
  }
  if (lower.includes('conflictflag')) {
    return pickFromPool(DEFAULT_SEED_POOLS.conflictFlags, rowIndex, '无冲突');
  }
  if (lower.includes('triplecheckresult')) {
    return pickFromPool(DEFAULT_SEED_POOLS.tripleCheckResults, rowIndex, '三核通过');
  }
  if (lower.includes('swapdetail')) {
    const a = pickFromPool(DEFAULT_SEED_POOLS.dietaryDishes, rowIndex, '清蒸鲈鱼');
    const b = pickFromPool(DEFAULT_SEED_POOLS.dietaryDishes, rowIndex + 2, '红枣乌鸡汤');
    return `${a} → ${b}`;
  }
  if (lower.includes('mealfeedback') || lower.includes('feedback')) {
    return pickFromPool(DEFAULT_SEED_POOLS.mealFeedbacks, rowIndex, '口味适中，产妇满意');
  }
  if (lower.includes('actiontype')) {
    const actPool = isDietaryDomain ? DEFAULT_SEED_POOLS.actionTypes : DEFAULT_SEED_POOLS.neutralActionTypes;
    return pickFromPool(resolveOverridePool(seedContext, 'actionTypes') || actPool, rowIndex, actPool[0]);
  }
  if (lower.includes('modifier') || lower.includes('taste') || lower.includes('flavor')) {
    const modPool = isDietaryDomain ? DEFAULT_SEED_POOLS.modifiers : DEFAULT_SEED_POOLS.neutralModifiers;
    return pickFromPool(modPool, rowIndex, modPool[0]);
  }
  if (isDietaryDomain && lower.includes('allergen')) {
    return pickFromPool(DEFAULT_SEED_POOLS.allergens, rowIndex, '海鲜过敏');
  }
  if (lower.includes('tempzone')) {
    const tzPool = (isDietaryDomain || isRetailDomain) ? DEFAULT_SEED_POOLS.tempZones : DEFAULT_SEED_POOLS.neutralTempZones;
    return pickFromPool(tzPool, rowIndex, tzPool[0]);
  }
  if (lower.includes('freshness')) {
    const frPool = (isDietaryDomain || isRetailDomain) ? DEFAULT_SEED_POOLS.freshnessGrades : DEFAULT_SEED_POOLS.neutralFreshnessGrades;
    return pickFromPool(frPool, rowIndex, frPool[0]);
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
    return pickFromPool(DEFAULT_SEED_POOLS.diagnosisCodes, rowIndex, 'J06.9 急性上呼吸道感染');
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
    const rejectPool = domainKind === 'insurance' ? DEFAULT_SEED_POOLS.insuranceRejectReasons : DEFAULT_SEED_POOLS.rejectReasons;
    return pickFromPool(rejectPool, rowIndex, rejectPool[0]);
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
  if (lower === 'species' || lower.endsWith('species')) {
    return ['犬类', '猫类', '异宠'][rowIndex % 3];
  }
  if (lower.includes('breed')) {
    return ['金毛寻回犬', '英国短毛猫', '柯基犬', '布偶猫', '泰迪犬'][rowIndex % 5];
  }
  if (lower.includes('dosageform')) {
    return ['片剂', '口服液', '注射液', '外用滴剂'][rowIndex % 4];
  }
  if (lower.includes('platenumber') || lower === 'plate') {
    return ['沪A·82K19', '京B·63M08', '粤B·91D52', '浙A·37H64', '苏E·54N21'][rowIndex % 5];
  }
  if (lower.includes('brandmodel')) {
    return ['比亚迪宋PLUS', '丰田凯美瑞', '特斯拉Model Y', '大众迈腾', '理想L7'][rowIndex % 5];
  }
  if (lower.includes('visittype')) {
    return ['初诊检查', '疫苗接种', '复诊换药', '术后复查'][rowIndex % 4];
  }
  if (lower.includes('scheduledslot')) {
    return ['上午 09:00-11:00', '下午 14:00-16:00', '傍晚 17:00-19:00'][rowIndex % 3];
  }
  if (lower.includes('maintenancepackage')) {
    return ['全合成小保养套餐', '深度积碳清洗套餐', '四轮定位与刹车养护', '空调系统杀菌保养'][rowIndex % 4];
  }
  if (lower.includes('accidentarea')) {
    return ['前保险杠及左翼子板', '右侧车门及后视镜', '后备箱盖及后包围'][rowIndex % 3];
  }
  if (lower.includes('feedingplan')) {
    return ['早晚各一顿低敏处方粮', '定时定量幼宠营养餐', '术后流食分三次喂养'][rowIndex % 3];
  }
  if (lower.includes('spec')) {
    const specPool = isAgriDomain
      ? DEFAULT_SEED_POOLS.agriSpecs
      : (isErpDomain ? DEFAULT_SEED_POOLS.erpSpecs : ['标准型-A', '增强型-B', '通用型-C', '适配款-D']);
    return pickFromPool(specPool, rowIndex, specPool[0]);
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
  if (/(?:summary|conclusion|verdict|abstract|excerpt|digest)/i.test(lower)) {
    const summaryPool = resolveAnyOverridePool(seedContext, ['summaries', 'conclusions', 'verdicts', 'abstracts', 'notes']) || DEFAULT_SEED_POOLS.neutralSummaries;
    return pickFromPool(summaryPool, rowIndex, '已完成核验与口径对齐，符合规范要求。');
  }
  if (/(?:title|subject|topic)/i.test(lower)) {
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
  if (/(?:system|source|platform|upstream|downstream|channel|database|interface|service)/i.test(lower) || /(?:系统|数据源|平台|渠道|接口)/.test(fieldLabel)) {
    const defaultSysPool = isAgriDomain
      ? DEFAULT_SEED_POOLS.agriSources
      : (isErpDomain
        ? DEFAULT_SEED_POOLS.erpSystems
        : (isRetailDomain ? DEFAULT_SEED_POOLS.retailSources : DEFAULT_SEED_POOLS.neutralSources));
    const sysPool = resolveAnyOverridePool(seedContext, ['dataSources', 'sources', 'systems', 'upstreamSystems', 'platforms', 'channels', 'services']) || defaultSysPool;
    return pickFromPool(sysPool, rowIndex, defaultSysPool[0]);
  }
  if (lower.includes('effecttype')) {
    return pickFromPool(DEFAULT_SEED_POOLS.effectTypes, rowIndex, '入库增加');
  }
  if (lower.includes('category')) {
    const cPool = isAgriDomain
      ? DEFAULT_SEED_POOLS.agriCategories
      : (isErpDomain
        ? DEFAULT_SEED_POOLS.erpCategories
        : (isRetailDomain ? DEFAULT_SEED_POOLS.retailCategories : (isDietaryDomain ? DEFAULT_SEED_POOLS.dietaryCategories : DEFAULT_SEED_POOLS.categories)));
    return pickFromPool(cPool, rowIndex, cPool[0]);
  }
  if (lower.includes('termtype')) {
    return rowIndex % 2 === 0 ? '过敏原' : '口味偏好';
  }
  if (lower.includes('termname') || lower.includes('termid')) {
    return pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐');
  }
  if (isDietaryDomain && lower.includes('bucketlabel')) {
    return `${pickFromPool(DEFAULT_SEED_POOLS.dietaryDishes, rowIndex, '清蒸鲈鱼')}·${pickFromPool(DEFAULT_SEED_POOLS.modifiers, rowIndex, '少盐')}`;
  }
  if (lower.includes('overallresult') || lower.includes('qualificationstatus')) {
    return rowIndex % 5 === 4 ? '让步接收' : '合格';
  }
  if (lower.includes('risklevel') || lower.includes('severitylevel')) {
    return rowIndex % 3 === 0 ? '低风险' : (rowIndex % 3 === 1 ? '中风险' : '高风险');
  }
  if (lower.includes('deliver')) {
    const isDeliveryLogistics = /(?:method|mode|type|way|channel|route|zone|status|addr|date|time|fee|cost|qty|no|code|id)/.test(lower) || /配送|发货|送货|交付|物流/.test(fieldLabel);
    if (isDietaryDomain && !isDeliveryLogistics) {
      return rowIndex % 2 === 0 ? '顺产' : '剖宫产';
    }
    return pickFromPool(resolveOverridePool(seedContext, 'deliveryMethods') || DEFAULT_SEED_POOLS.deliveryMethods, rowIndex, DEFAULT_SEED_POOLS.deliveryMethods[0]);
  }
  if (isDietaryDomain && lower.includes('feeding')) {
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
  if (isDietaryDomain && lower.includes('cookstatus')) {
    return rowIndex % 2 === 0 ? '已出锅' : '炒制中';
  }
  if (isDietaryDomain && lower.includes('nutritiongoal')) {
    return pickFromPool(DEFAULT_SEED_POOLS.dietaryStages, rowIndex, '排露期(1-7天)');
  }
  if (lower.includes('code') || lower.includes('serial') || lower.includes('docno') || lower.endsWith('no') || lower.endsWith('id') || lower.includes('batch')) {
    return formatDistinctCode(name, prefix, rowIndex, h);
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
    if (/client|customer|contact|owner|author|teacher|doctor|vet|lawyer|judge|patient|student|resident|guest|manager|applicant|operator|person|caller|receiver|sender|recipient|assignee|approver|reviewer|handler|reporter|driver|courier|picker/.test(lower)) {
      return humanNames[rowIndex % humanNames.length];
    }
    if (/company|org|vendor|supplier|contractor|corp|agency|dept|department|school|hospital|hotel|firm|court/.test(lower)) {
      return orgNames[rowIndex % orgNames.length];
    }
    const labelZh = resolveSeedFieldLabel(norm, name).replace(/名称$/g, '').trim();
    const cleanEntityName = labelZh && labelZh !== '业务事项' ? labelZh : '标准服务方案';
    const tierTags = ['标准版', '进阶版', '尊享版', '常规项', '专项项', '优先项'];
    return `${tierTags[rowIndex % tierTags.length]}${cleanEntityName}`;
  }
  if (/(?:remark|note|notes|memo|comment|备注)/i.test(name)) {
    return pickFromPool(isDietaryDomain ? DEFAULT_SEED_POOLS.notes : DEFAULT_SEED_POOLS.neutralNotes, rowIndex, isDietaryDomain ? '已与产妇及家属确认无误' : '已完成信息核验');
  }
  if (lower.includes('equipmentstate') || lower.endsWith('state')) {
    return ['运行中', '待机', '维保中'][rowIndex % 3];
  }
  if (lower.includes('cellchemistry')) {
    return ['磷酸铁锂 LFP', '三元 NCM811', '半固态电芯'][rowIndex % 3];
  }
  if (lower === 'grade' || lower.endsWith('grade')) {
    return ['A品', 'A-品', 'B品'][rowIndex % 3];
  }
  if (lower.includes('vehiclemodel')) {
    return ['纯电SUV-E01', '混动轿车-H02', '商用轻卡-C03'][rowIndex % 3];
  }
  if (lower.includes('wirefamily')) {
    return ['高压主线束', '座舱仪表线束', '底盘传感器线束'][rowIndex % 3];
  }
  if (lower.includes('marketplace')) {
    return ['Amazon US', 'Wayfair US', 'Shopify 独立站'][rowIndex % 3];
  }
  const resolvedFallbackLabel = /[\u4e00-\u9fff]/.test(String(fieldLabel || ''))
    ? String(fieldLabel).replace(/\s+/g, '')
    : (resolveSeedFieldLabel(norm, name) || '').replace(/\s+/g, '');
  if (/[\u4e00-\u9fff]/.test(resolvedFallbackLabel) && !['业务项', '业务事项'].includes(resolvedFallbackLabel)) {
    const shortPrefix = ['常规', '专项', '加急', '标准', '定制', '复核'][rowIndex % 6];
    return `${shortPrefix}${resolvedFallbackLabel}`;
  }
  const fallbackDescriptors = ['常规标准', '优先处理', '专项核验', '周期巡检', '复核归档', '现场确认'];
  return fallbackDescriptors[rowIndex % fallbackDescriptors.length];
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
  const subPrefix = (seedContext && seedContext.entityPrefixMap && seedContext.entityPrefixMap.get(subKey)) || shortEntityPrefix(subKey);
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

  const qtyKeys = keysToCheck.filter((k) => /(?:Qty|Quantity|Count|Num)$/i.test(k));
  const plannedQtyKeys = qtyKeys.filter((k) => /(?:planned|target|plan|order|scheduled|allocated|required)(?:Qty|Quantity|Count|Num)$/i.test(k) && !/(?:picked|actual|completed|good|qualified|pass|ok|shortage|variance|diff|remaining)/i.test(k));
  const actualQtyKeys = qtyKeys.filter((k) => /(?:picked|actual|completed|fulfilled|packed|sorted|shipped|delivered|issued)(?:Qty|Quantity|Count|Num)$/i.test(k));
  const primaryPlannedKey = plannedQtyKeys.find((k) => /^total/i.test(k)) || plannedQtyKeys[0] || null;
  if (primaryPlannedKey) {
    for (const pk of plannedQtyKeys) {
      const pv = Number(record[pk]);
      if (!Number.isFinite(pv) || pv < 1) {
        record[pk] = 10 + ((rowIdx % 8) * 5);
      }
    }
    for (const ak of actualQtyKeys) {
      const targetPlannedKey = /^total/i.test(ak)
        ? (plannedQtyKeys.find((pk) => /^total/i.test(pk)) || primaryPlannedKey)
        : (plannedQtyKeys.find((pk) => !/^total/i.test(pk)) || primaryPlannedKey);
      const pVal = Math.max(1, Number(record[targetPlannedKey]));
      record[targetPlannedKey] = pVal;
      const aVal = Number(record[ak]);
      if (!Number.isFinite(aVal) || aVal < 0) {
        record[ak] = 0;
      } else if (aVal > pVal) {
        record[ak] = pVal;
      }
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

  const retailPriceKey = keysToCheck.find((k) => /(?:^retailprice$|^regularprice$|^listprice$|^originprice$|^originalprice$|^mrpprice$|^standardprice$)/i.test(k));
  if (retailPriceKey) {
    const basePrice = Math.max(10, Number(record[retailPriceKey]) || 100);
    record[retailPriceKey] = Number(basePrice.toFixed(2));
    let memberCap = basePrice;
    const memberKey = keysToCheck.find((k) => k !== retailPriceKey && /(?:member|vip)price$/i.test(k));
    if (memberKey) {
      const mVal = Number(record[memberKey]);
      const nextMember = (!Number.isFinite(mVal) || mVal <= 0 || mVal > basePrice)
        ? Number((basePrice * (0.86 + (rowIdx % 4) * 0.02)).toFixed(2))
        : Number(mVal.toFixed(2));
      record[memberKey] = Math.min(basePrice, nextMember);
      memberCap = record[memberKey];
    }
    for (const k of keysToCheck) {
      if (k === retailPriceKey || k === memberKey) continue;
      if (/(?:promo|promotion|discount|sale|actual)price$/i.test(k)) {
        const pVal = Number(record[k]);
        if (!Number.isFinite(pVal) || pVal <= 0 || pVal > memberCap) {
          record[k] = Number((memberCap * (0.78 + (rowIdx % 4) * 0.04)).toFixed(2));
        }
      } else if (/purchaseprice$/i.test(k)) {
        const costVal = Number(record[k]);
        if (!Number.isFinite(costVal) || costVal <= 0 || costVal >= memberCap) {
          record[k] = Number((memberCap * 0.65).toFixed(2));
        }
      }
    }
  }

  const salesKey = keysToCheck.find((k) => /(?:^grosssales$|^netsales$|^totalsales$|^salesamount$|^saleamount$|^orderamount$|^payamount$|^paidamount(?:orderccy|baseccy|cny|usd)?$|^totalamount$|^revenueamount$|^grossamount$)/i.test(k));
  if (salesKey) {
    let baseSales = Number(record[salesKey]);
    if (!Number.isFinite(baseSales) || baseSales < 500) {
      baseSales = 8000 + rowIdx * 1250;
    }
    record[salesKey] = Number(baseSales.toFixed(2));
    for (const k of keysToCheck) {
      if (k === salesKey) continue;
      if (/(?:refund|return|rebate|discount)amount(?:orderccy|baseccy|cny|usd)?$/i.test(k)) {
        if (!(typeof record[k] === 'number') || record[k] > baseSales) {
          const pct = 0.03 + ((rowIdx % 5) * 0.025);
          record[k] = Number((baseSales * pct).toFixed(2));
        }
      }
    }
  }

  const prodNameKey = Object.keys(record).find((k) => /(?:skuname|productname)$/i.test(k) && typeof record[k] === 'string');
  const uomKey = Object.keys(record).find((k) => /^(?:uom|unit|baseunit|salesunit)$/i.test(k) && typeof record[k] === 'string');
  if (prodNameKey && uomKey) {
    const pName = String(record[prodNameKey]);
    if (/纯牛奶|牛奶/.test(pName) && /l|ml/i.test(pName)) {
      record[uomKey] = '盒';
    } else if (/\d+\s*(?:ml|l|升|毫升)/i.test(pName)) {
      record[uomKey] = '瓶';
    } else if (/\d+\s*(?:kg|g|千克|克)/i.test(pName)) {
      record[uomKey] = '袋';
    } else if (/连杯/.test(pName)) {
      record[uomKey] = '组';
    } else if (/瓶/.test(pName)) {
      record[uomKey] = '箱';
    } else if (/包/.test(pName)) {
      record[uomKey] = '提';
    } else if (/枚|颗/.test(pName)) {
      record[uomKey] = '盒';
    } else if (/吐司|面包/.test(pName)) {
      record[uomKey] = '袋';
    }
  }
  const tempZoneKey = Object.keys(record).find((k) => /tempzone$/i.test(k) && typeof record[k] === 'string');
  if (prodNameKey && tempZoneKey) {
    const pName = String(record[prodNameKey]);
    if (/速冻|牛排|虾仁|冰淇淋|冷冻|肉卷|水饺|汤圆/.test(pName)) {
      record[tempZoneKey] = '冷冻-18℃';
    } else if (/酸奶|鲜奶|低温|鸡蛋|冷鲜|熟食|刺身|豆腐|乳酪|奶酪|黄油|沙拉/.test(pName)) {
      record[tempZoneKey] = '冷藏0-4℃';
    } else if (/大米|抽纸|洗衣凝珠|橄榄油|饮用水|燕麦|生抽|酱油|醋|面粉|纸巾|洗洁精|吐司|苹果|纯牛奶|坚果|饼干|调味|粮油/.test(pName)) {
      record[tempZoneKey] = '常温通风';
    }
  }

  if (typeof record.bookQty === 'number' && typeof record.physicalQty === 'number' && typeof record.varianceQty === 'number') {
    record.physicalQty = Math.max(0, record.bookQty + ((rowIdx % 5) - 2));
    record.varianceQty = record.physicalQty - record.bookQty;
  }
  if (typeof record.totalQuotaQty === 'number') {
    const totalQ = Math.max(10, Math.round(record.totalQuotaQty));
    const reservedQ = typeof record.reservedQty === 'number'
      ? Math.max(0, Math.min(Math.floor(totalQ * 0.4), Math.round(record.reservedQty)))
      : 0;
    const disbursedQ = typeof record.disbursedQty === 'number'
      ? Math.max(0, Math.min(totalQ - reservedQ, Math.round(record.disbursedQty)))
      : 0;
    record.totalQuotaQty = totalQ;
    if (typeof record.reservedQty === 'number') record.reservedQty = reservedQ;
    if (typeof record.disbursedQty === 'number') record.disbursedQty = disbursedQ;
    if (typeof record.availableQty === 'number') {
      record.availableQty = Math.max(0, totalQ - reservedQ - disbursedQ);
    }
  }
  if (typeof record.expectedQty === 'number' && typeof record.receivedQty === 'number') {
    const expectedQ = Math.max(1, Math.round(record.expectedQty));
    const receivedQ = Math.max(0, Math.min(expectedQ, Math.round(record.receivedQty)));
    record.expectedQty = expectedQ;
    record.receivedQty = receivedQ;
    if (typeof record.shortageQty === 'number') {
      record.shortageQty = Math.max(0, expectedQ - receivedQ);
    }
  }
  if (typeof record.expectedLotNo === 'string' && typeof record.scannedLotNo === 'string' && Object.prototype.hasOwnProperty.call(record, 'mismatchFlag')) {
    record.mismatchFlag = record.scannedLotNo !== record.expectedLotNo;
  }
  if (typeof record.maxBufferQty === 'number' && typeof record.currentQty === 'number' && typeof record.pendingCallQty === 'number') {
    const maxB = Math.max(10, Math.round(record.maxBufferQty));
    const curB = Math.max(0, Math.min(Math.floor(maxB * 0.6), Math.round(record.currentQty)));
    const pendB = Math.max(0, Math.min(maxB - curB, Math.round(record.pendingCallQty)));
    record.maxBufferQty = maxB;
    record.currentQty = curB;
    record.pendingCallQty = pendB;
  }
  if (typeof record.dailyCapacityMinutes === 'number') {
    record.dailyCapacityMinutes = Math.max(60, Math.min(1440, Math.round(record.dailyCapacityMinutes)));
  }
  if (typeof record.capacityDeltaPct === 'number' && record.capacityDeltaPct > 10) {
    record.capacityDeltaPct = Number((0.5 + (rowIdx % 45) * 0.1).toFixed(1));
  }

  const datePairs = [
    [/(?:proddate|productiondate|manufacturedate|mfgdate)$/i, /(?:expirydate|expirationdate|expdate|validuntil|validto|bestbeforedate)$/i, 180],
    [/(?:startdate|effectivefrom|validfrom|beginDate)$/i, /(?:enddate|effectiveto|validto|validuntil|deadline)$/i, 90]
  ];
  const allKeys = Object.keys(record);
  for (const [startRe, endRe, minDays] of datePairs) {
    const sKey = allKeys.find((k) => startRe.test(k) && typeof record[k] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(record[k]));
    const eKey = allKeys.find((k) => endRe.test(k) && typeof record[k] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(record[k]));
    if (sKey && eKey && sKey !== eKey) {
      const sDate = record[sKey].slice(0, 10);
      const eDate = record[eKey].slice(0, 10);
      if (sDate >= eDate) {
        record[eKey] = addDaysIso(sDate, minDays + ((rowIdx % 4) * 30));
      }
    }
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

export function generateSeedData(blueprint) {
  const entities = Array.isArray(blueprint.entities) ? blueprint.entities : [];
  const stateMachines = Array.isArray(blueprint.stateMachines) ? blueprint.stateMachines : [];
  const relations = Array.isArray(blueprint.mockRelations) ? blueprint.mockRelations : [];
  const forbiddenTerms = Array.isArray(blueprint && blueprint.forbiddenTerms) ? blueprint.forbiddenTerms : [];
  const entityPrefixMap = buildUniqueEntityPrefixMap(entities, forbiddenTerms);
  const entityStatusEnumsMap = new Map();
  for (const entity of entities) {
    const eid = getEntityId(entity);
    if (!eid) continue;
    const rawEnums = (Array.isArray(entity && entity.statusEnums) && entity.statusEnums.length > 0)
      ? entity.statusEnums
      : (Array.isArray(entity && entity.statuses) && entity.statuses.length > 0
        ? entity.statuses
        : (blueprint && blueprint.statusEnums && Array.isArray(blueprint.statusEnums[eid]) ? blueprint.statusEnums[eid] : []));
    if (rawEnums.length > 0) {
      entityStatusEnumsMap.set(eid, rawEnums.map((s) => (typeof s === 'string' ? s : getStateId(s))).filter(Boolean));
    }
  }
  const seedContext = {
    domainKind: detectDomainKind(blueprint),
    seedDictionary: blueprint && typeof blueprint.seedDictionary === 'object' ? blueprint.seedDictionary : null,
    entityPrefixMap,
    entityStatusEnumsMap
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
    const rawLineItems = entity && entity.lineItems;
    const subTables = entity && Array.isArray(entity.subTables) && entity.subTables.length > 0
      ? entity.subTables
      : (Array.isArray(rawLineItems)
        ? rawLineItems
        : (rawLineItems && typeof rawLineItems === 'object'
          ? [{ id: rawLineItems.id || rawLineItems.entity || rawLineItems.name || 'line_items', name: rawLineItems.name || rawLineItems.entity || '明细行', fields: rawLineItems.fields || rawLineItems.columns || [] }]
          : []));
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
      const declaresStatusField = fields.some((f) => normalizeFieldDef(f).name.toLowerCase() === 'status');
      const isStatelessEntity = (!smStates || smStates.length === 0)
        && !declaresStatusField
        && (
          (entity && (entity.kind === 'master' || entity.kind === 'ledger' || entity.immutable === true))
          || /(?:ledger|journal|audit_trail|history|snapshot|balance|master|dict|config|template)$/i.test(entityId)
        );
      if (!isStatelessEntity && (row.status === undefined || row.status === null || String(row.status).trim() === '')) {
        if (smStates && smStates.length > 0) {
          row.status = smStates[i % smStates.length];
        } else {
          const entityEnums = entityStatusEnumsMap.get(entityId) || [];
          const statusPool = entityEnums.length > 0 ? entityEnums : DEFAULT_SEED_POOLS.defaultStatuses;
          row.status = statusPool[i % statusPool.length];
        }
      }
      if (!row.updatedAt) {
        row.updatedAt = deterministicDateTime(`${entityId}:updatedAt`, i).replace('T', ' ').replace(':00Z', '');
      }
      const hasCanonicalCalDate = ['date', 'scheduledDate', 'hearingDate', 'publishAt', 'startDate', 'createdAt'].some(
        (k) => typeof row[k] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(row[k])
      );
      if (!hasCanonicalCalDate) {
        const entityDateKey = Object.keys(row).find((k) => k !== 'updatedAt' && /(?:date|start)$/i.test(k) && typeof row[k] === 'string' && /^\d{4}-\d{2}-\d{2}/.test(row[k]));
        const isCalendarCandidate = Boolean(entityDateKey) || /(?:menu|schedule|plan|calendar|event|shift|booking|appointment)/i.test(entityId);
        if (isCalendarCandidate) {
          row.date = entityDateKey ? row[entityDateKey].slice(0, 10) : deterministicDate(`${entityId}:calDate`, i);
          if (!row.slot && !row.timeSlot) {
            row.slot = pickFromPool(DEFAULT_SEED_POOLS.calendarSlots, i, '09:00');
          }
        }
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

      const statusLower = String(row.status || '').toLowerCase();
      const isRejectedState = /(?:reject|return|denied|驳回|退回|拒绝)/.test(statusLower);
      const isReversedState = /(?:revers|void|cancel|冲销|作废|撤销|红冲)/.test(statusLower);
      if (Object.prototype.hasOwnProperty.call(row, 'rejectReason') && !isRejectedState) {
        row.rejectReason = '';
      }
      if (Object.prototype.hasOwnProperty.call(row, 'reversalReason') && !isReversedState) {
        row.reversalReason = '';
      }
      if (typeof row.floorValue === 'number' && typeof row.targetValue === 'number' && typeof row.stretchValue === 'number') {
        const sorted = [row.floorValue, row.targetValue, row.stretchValue].sort((a, b) => a - b);
        row.floorValue = sorted[0];
        row.targetValue = sorted[1];
        row.stretchValue = sorted[2];
      }
      if (typeof row.loggedHours === 'number') {
        row.loggedHours = Math.max(1, Math.min(24, row.loggedHours));
      }
      if (typeof row.damagedBoxes === 'number' && typeof row.receivedBoxes === 'number') {
        row.damagedBoxes = Math.max(0, Math.min(row.receivedBoxes, row.damagedBoxes));
      }
      if (Object.prototype.hasOwnProperty.call(row, 'isLocked')) {
        if (/(?:draft|planned|pending|under_review|open)/.test(statusLower)) {
          row.isLocked = false;
        } else if (statusLower === 'locked') {
          row.isLocked = true;
        }
      }
      if (typeof row.specMinPct === 'number' && typeof row.specMaxPct === 'number' && row.specMinPct >= row.specMaxPct) {
        row.specMaxPct = Number((row.specMinPct + 10).toFixed(1));
      }
      if (Object.prototype.hasOwnProperty.call(row, 'oosFlag') && typeof row.potencyPct === 'number' && typeof row.specMinPct === 'number' && typeof row.specMaxPct === 'number') {
        row.oosFlag = row.potencyPct < row.specMinPct || row.potencyPct > row.specMaxPct;
      }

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
        const parentRow = fromRows[i % fromRows.length];
        const targetId = parentRow.id || `${fromId}-001`;
        if (Object.prototype.hasOwnProperty.call(toRows[i], fk)) {
          toRows[i][fk] = targetId;
        }
        if (typeof parentRow.lockedFxRate === 'number' && Object.prototype.hasOwnProperty.call(toRows[i], 'lockedFxRate')) {
          toRows[i].lockedFxRate = parentRow.lockedFxRate;
        }
        if (typeof parentRow.paidAmountOrderCcy === 'number' && typeof toRows[i].refundAmountOrderCcy === 'number' && toRows[i].refundAmountOrderCcy > parentRow.paidAmountOrderCcy) {
          toRows[i].refundAmountOrderCcy = Number((parentRow.paidAmountOrderCcy * (0.2 + (i % 5) * 0.15)).toFixed(2));
        }
      }
    }
  }

  const entityKeys = Object.keys(seed).filter((k) => Array.isArray(seed[k]) && seed[k].length > 0);
  const normKey = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const resolveTargetEntity = (sourceEntityId, fieldName) => {
    const stem = fieldName.replace(/Id$/i, '');
    const stemNorm = normKey(stem);
    if (!stemNorm) return null;
    let exact = null;
    let suffix = null;
    for (const candidate of entityKeys) {
      if (candidate === sourceEntityId) continue;
      const candNorm = normKey(candidate);
      if (candNorm === stemNorm) {
        exact = candidate;
        break;
      }
      if (!suffix && candNorm.endsWith(stemNorm)) {
        suffix = candidate;
      }
    }
    return exact || suffix;
  };
  for (const sourceEntityId of entityKeys) {
    const rows = seed[sourceEntityId];
    for (let i = 0; i < rows.length; i += 1) {
      const row = rows[i];
      if (!row || typeof row !== 'object') continue;
      for (const fk of Object.keys(row)) {
        if (fk === 'id' || fk === 'parentId' || !/^[a-zA-Z][a-zA-Z0-9_]*Id$/.test(fk)) continue;
        const targetEntity = resolveTargetEntity(sourceEntityId, fk);
        if (!targetEntity) continue;
        const targetRows = seed[targetEntity];
        const targetIds = new Set(targetRows.map((r) => r && r.id).filter(Boolean));
        if (row[fk] === row.id || !targetIds.has(row[fk])) {
          row[fk] = targetRows[i % targetRows.length].id;
        }
      }
    }
  }

  if (blueprint && blueprint.goldenSeeds && typeof blueprint.goldenSeeds === 'object') {
    for (const [entityId, goldenRows] of Object.entries(blueprint.goldenSeeds)) {
      if (!Array.isArray(goldenRows) || goldenRows.length === 0) continue;
      if (!Array.isArray(seed[entityId])) {
        seed[entityId] = [];
      }
      const goldenIds = new Set(goldenRows.map((r) => (r && r.id ? String(r.id) : '')).filter(Boolean));
      const kept = seed[entityId].filter((r) => !r || !goldenIds.has(String(r.id || '')));
      seed[entityId] = [...goldenRows.map((r) => JSON.parse(JSON.stringify(r))), ...kept];
    }
  }

  return seed;
}

export function generateMockSeedTs(blueprint) {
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

