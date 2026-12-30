import fs from 'node:fs';
import path from 'node:path';

export const DIETARY_LEAK_TOKENS = ['早餐', '早加餐', '午餐', '午加餐', '晚餐', '晚加餐', '顺产', '剖宫产', '排露期', '营养膳食部', '产后护理部'];
export const ERP_LEAK_TOKENS = ['不锈钢深沟球轴承', '工业级润滑脂', '镀锌六角螺栓', '气动快速接头', '防静电周转箱', '核心财务核算系统', '集团ERP业务中台'];
export const INDUSTRIAL_SUPPLIER_TOKENS = ['恒达精密工业供应', '博瑞材料科技', '精工标准件直供', '新锐设备服务商'];
export const INSURANCE_LEAK_TOKENS = ['属免责条款范围不予赔付', '未过等待期暂不符合理赔条件', '超出年度保额上限', '免责条款', '不予赔付', '保额上限', '理赔'];
export const REMARK_KEY_RE = /(?:remark|note|notes|memo|comment|备注)/i;
export const REMARK_SENTENCE_TOKENS = [
  '已与产妇及家属确认无误', '后厨按分桶标签独立制作', '冷链温控全程达标已签收',
  '经主管复核同意按新方案执行', '现场拍照留存已归档备查', '系统自动同步至下游执行单据',
  '已完成信息核验', '经主管复核确认', '相关资料已归档备查', '系统自动同步记录',
  '已按标准流程核销', '已纳入周期跟踪台账'
];
export const H5_STANDARD_ADMIN_ROUTES = ['/audit', '/menus', '/org', '/roles', '/users'];

export function normalizeFingerprint(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

export function detectInstanceDomain(hintText) {
  const probe = String(hintText || '').toLowerCase();
  if (/(?:postpartum|dietary|diet|meal|maternal|月子|膳食)/.test(probe)) return 'dietary';
  if (/(?:retail|supermarket|grocery|store|pos|mart|shop|超市|零售|门店|便利店|商超)/.test(probe) && !/(?:auto.?service|car.?repair|auto.?repair|pet.?clinic|vet|boarding|home.?care|housekeep|汽修|汽车快修|美容养护|宠物医院|寄养|家政|保洁|居家照护)/.test(probe)) return 'retail';
  if (/(?:agri|agricultur|farm|crop|seed|fertiliz|pesticide|农资|农业|种植|产地|粮油|果蔬)/.test(probe)) return 'agri';
  if (/(?:insur|claim|policy|保险|理赔|保单)/.test(probe)) return 'insurance';
  if (/(?:\bsrm\b|supplier.?rel|supplier.?portal|rfq|sourcing|vendor.?score|供应商协同|寻源|询报价|招投标|供方)/.test(probe)) return 'srm';
  if (/(?:\beam\b|equipment.?maint|asset.?maint|preventive.?maint|spare.?part|cmms|设备资产|设备管理|预防性维保|维修工单|备品备件)/.test(probe)) return 'eam';
  if (/(?:\bqms\b|quality.?inspect|nonconform|\bncr\b|\bcapa\b|iqc|oqc|ipqc|质量管理|质量检验|不合格品|客诉整改|纠正预防)/.test(probe)) return 'qms';
  if (/(?:\bbi\b|business.?intel|analytics.?dash|executive.?dash|kpi.?dash|olap|经营分析|数据看板|驾驶舱|指标分析|bi看板)/.test(probe)) return 'bi';
  if (/(?:\btms\b|transport(?:ation)?|freight|dispatch|carrier|waybill|shipment|干线|运输|运力|调度|承运商|运单|货运)/.test(probe)) return 'tms';
  if (/(?:manufacturing|\bmes\b|takt|andon|workstation|离散制造|节拍|安灯|工位|报工|产线)/.test(probe)) return 'manufacturing';
  if (/(?:\bwms\b|wave.?pick|cross.?dock|cycle.?count|putaway|warehouse.?mgmt|波次|拣货|越库|盘点|仓储|库位)/.test(probe)) return 'wms';
  if (/(?:engineering|\boa\b|\bbpm\b|progress.?billing|\bwbs\b|工程|总包|进度款|会签|审批)/.test(probe)) return 'engineering';
  if (/(?:erp|inventory|warehouse|supply)/.test(probe)) return 'erp';
  return 'general';
}

export function checkSeedInvariants(seedObj, domainKind = 'general', options = {}) {
  const forbiddenTerms = Array.isArray(options && options.forbiddenTerms)
    ? options.forbiddenTerms.map((t) => String(t || '').trim()).filter(Boolean)
    : [];
  const errors = [];
  if (!seedObj || typeof seedObj !== 'object') return errors;
  for (const [entityId, rows] of Object.entries(seedObj)) {
    if (!Array.isArray(rows) || rows.length === 0) continue;
    const statusValues = rows
      .filter((r) => r && typeof r === 'object')
      .map((r) => (Object.prototype.hasOwnProperty.call(r, 'status') ? String(r.status ?? '').trim() : ''));
    if (statusValues.length > 0 && statusValues.every((s) => !s || s === '-')) {
      errors.push(`entity_all_dash_status:${entityId}`);
    }
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      if (!r || typeof r !== 'object') continue;
      if (typeof r.prodDate === 'string' && typeof r.expiryDate === 'string' && r.prodDate >= r.expiryDate) {
        errors.push(`date_order_violation:${entityId}[${i}]:prodDate(${r.prodDate})>=expiryDate(${r.expiryDate})`);
      }
      if (typeof r.startDate === 'string' && typeof r.endDate === 'string' && r.startDate >= r.endDate) {
        errors.push(`date_order_violation:${entityId}[${i}]:startDate(${r.startDate})>=endDate(${r.endDate})`);
      }
      const basePrice = typeof r.retailPrice === 'number' ? r.retailPrice : (typeof r.regularPrice === 'number' ? r.regularPrice : null);
      const basePriceKey = typeof r.retailPrice === 'number' ? 'retailPrice' : 'regularPrice';
      if (typeof r.memberPrice === 'number' && basePrice !== null && r.memberPrice > basePrice) {
        errors.push(`price_violation:${entityId}[${i}]:memberPrice(${r.memberPrice})>${basePriceKey}(${basePrice})`);
      }
      if (typeof r.promoPrice === 'number' && basePrice !== null && r.promoPrice > basePrice) {
        errors.push(`price_violation:${entityId}[${i}]:promoPrice(${r.promoPrice})>${basePriceKey}(${basePrice})`);
      }
      if (typeof r.promoPrice === 'number' && typeof r.memberPrice === 'number' && r.promoPrice > r.memberPrice) {
        errors.push(`price_violation:${entityId}[${i}]:promoPrice(${r.promoPrice})>memberPrice(${r.memberPrice})`);
      }
      const salesVal = typeof r.grossSales === 'number' ? r.grossSales : (typeof r.salesAmount === 'number' ? r.salesAmount : null);
      const salesKey = typeof r.grossSales === 'number' ? 'grossSales' : 'salesAmount';
      if (typeof r.refundAmount === 'number' && salesVal !== null && r.refundAmount > salesVal) {
        errors.push(`refund_violation:${entityId}[${i}]:refundAmount(${r.refundAmount})>${salesKey}(${salesVal})`);
      }
      const qtyPairs = [
        ['totalPickedQty', 'totalPlannedQty'],
        ['totalActualQty', 'totalPlannedQty'],
        ['totalCompletedQty', 'totalPlannedQty'],
        ['actualQty', 'plannedQty'],
        ['pickedQty', 'plannedQty'],
        ['actualPickedQty', 'plannedQty'],
        ['completedQty', 'plannedQty'],
      ];
      for (const [actualKey, plannedKey] of qtyPairs) {
        if (typeof r[actualKey] === 'number' && typeof r[plannedKey] === 'number' && r[actualKey] > r[plannedKey]) {
          errors.push(`qty_invariant_violation:${entityId}[${i}]:${actualKey}(${r[actualKey]})>${plannedKey}(${r[plannedKey]})`);
        }
      }
      if (typeof r.skuName === 'string' && typeof r.uom === 'string') {
        if (/(?:1L|500ml)/i.test(r.skuName) && ['千克', '克', '袋'].includes(r.uom)) {
          errors.push(`uom_violation:${entityId}[${i}]:${r.skuName}->${r.uom}`);
        }
        if (/5kg/i.test(r.skuName) && ['千克', '克'].includes(r.uom)) {
          errors.push(`uom_violation:${entityId}[${i}]:${r.skuName}->${r.uom}`);
        }
      }
      for (const [fk, fv] of Object.entries(r)) {
        if (typeof fv === 'string' && !REMARK_KEY_RE.test(fk) && REMARK_SENTENCE_TOKENS.some((tok) => fv.includes(tok))) {
          errors.push(`remark_leak:${entityId}[${i}]:${fk}=${fv}`);
        }
        if (typeof fv === 'string' && /^[a-z][a-zA-Z0-9]*-\d{2}$/.test(fv)) {
          errors.push(`raw_camel_fallback_value:${entityId}[${i}]:${fk}=${fv}`);
        }
        if (typeof fv === 'string' && /^[\u4e00-\u9fff]{1,12}-0[1-9]$/.test(fv.trim())) {
          errors.push(`fake_zh_enum_suffix:${entityId}[${i}]:${fk}=${fv}`);
        }
        if (typeof fv === 'string' && /(?:华东业务事项|华北业务事项|华南业务事项|业务项-\d{2})/.test(fv)) {
          errors.push(`generic_placeholder_leak:${entityId}[${i}]:${fk}=${fv}`);
        }
      }
      const serialized = JSON.stringify(r);
      if (domainKind === 'retail') {
        for (const tok of INDUSTRIAL_SUPPLIER_TOKENS) {
          if (serialized.includes(tok)) {
            errors.push(`industrial_supplier_leak:${entityId}[${i}]:${tok}`);
          }
        }
      }
      if (domainKind !== 'dietary') {
        for (const tok of DIETARY_LEAK_TOKENS) {
          if (serialized.includes(tok)) {
            errors.push(`cross_domain_leak:${entityId}[${i}]:dietary_token=${tok}`);
          }
        }
      }
      if (domainKind !== 'erp') {
        for (const tok of ERP_LEAK_TOKENS) {
          if (serialized.includes(tok)) {
            errors.push(`cross_domain_leak:${entityId}[${i}]:erp_token=${tok}`);
          }
        }
      }
      if (domainKind !== 'insurance') {
        for (const tok of INSURANCE_LEAK_TOKENS) {
          if (serialized.includes(tok)) {
            errors.push(`cross_domain_leak:${entityId}[${i}]:insurance_token=${tok}`);
          }
        }
      }
      for (const term of forbiddenTerms) {
        if (serialized.includes(term)) {
          errors.push(`forbidden_term_leak:${entityId}[${i}]:${term}`);
        }
      }
    }
  }
  return errors;
}

export function checkCalendarDistribution(dayCounts, { requireEvents = false } = {}) {
  const entries = Object.entries(dayCounts || {}).map(([k, v]) => [k, Number(v)]).filter(([, n]) => Number.isFinite(n) && n > 0);
  const counts = entries.map(([, n]) => n);
  const total = counts.reduce((a, b) => a + b, 0);
  const distinctDays = entries.length;
  if (total === 0) {
    return { ok: !requireEvents, total: 0, distinctDays: 0, maxCount: 0, ratio: requireEvents ? 1 : 0 };
  }
  if (total < 4) return { ok: true, total, distinctDays, maxCount: counts[0] || 0, ratio: Number(((counts[0] || 0) / total).toFixed(2)) };
  const maxCount = Math.max(...counts);
  const ratio = maxCount / total;
  return { ok: ratio <= 0.5 && distinctDays > 1, total, distinctDays, maxCount, ratio: Number(ratio.toFixed(2)) };
}

export function checkPendingApprovalCount(seedObj) {
  const pendingRe = /(?:pending|submitted|review|audit|verify|待审批|待审核|待复核|待核验|待造价|待财务|待总监)/i;
  let pending = 0;
  if (!seedObj || typeof seedObj !== 'object') return 0;
  for (const rows of Object.values(seedObj)) {
    if (!Array.isArray(rows)) continue;
    for (const r of rows) {
      if (r && typeof r === 'object' && typeof r.status === 'string' && pendingRe.test(r.status)) {
        pending += 1;
      }
    }
  }
  return pending;
}

export function checkQuickEntryVsChart(quickEntryCounts, chartCounts) {
  const mismatches = [];
  if (!quickEntryCounts || !chartCounts) return mismatches;
  for (const [label, qVal] of Object.entries(quickEntryCounts)) {
    if (Object.prototype.hasOwnProperty.call(chartCounts, label) && Number(chartCounts[label]) !== Number(qVal)) {
      mismatches.push(`${label}:card=${qVal}!==chart=${chartCounts[label]}`);
    }
  }
  return mismatches;
}

export function checkRouteNotFallback(route, homeFingerprint, routeFingerprint) {
  if (!route || route === '/' || route === '/index.html') return true;
  if (!homeFingerprint || !routeFingerprint) return true;
  return normalizeFingerprint(routeFingerprint) !== normalizeFingerprint(homeFingerprint);
}

export function checkViewportOverflow(metrics) {
  const issues = [];
  if (!metrics || typeof metrics !== 'object') {
    return { ok: false, docOverflow: 0, issues: ['viewport_metrics_missing'] };
  }
  const scrollWidth = Number(metrics.scrollWidth || 0);
  const clientWidth = Number(metrics.clientWidth || 0);
  const innerWidth = Number(metrics.innerWidth || clientWidth || 0);
  const docOverflow = scrollWidth - clientWidth;
  if (docOverflow > 1) {
    issues.push(`viewport_horizontal_overflow:${Math.round(docOverflow)}px`);
  }
  const clipped = Array.isArray(metrics.clippedElements) ? metrics.clippedElements : [];
  for (const el of clipped) {
    const right = Number(el?.right || 0);
    const limit = Number(el?.innerWidth || innerWidth || 0);
    if (right > limit + 1) {
      const sel = String(el?.selector || 'element');
      const label = String(el?.label || '').trim();
      issues.push(`element_right_edge_clipped:${sel}:${label || 'unnamed'}:${Math.round(right)}>${Math.round(limit)}`);
    }
  }
  return { ok: issues.length === 0, docOverflow, issues };
}

export function buildViewportOverflowProbeExpression() {
  const fn = () => {
    const scrollWidth = document.documentElement.scrollWidth;
    const clientWidth = document.documentElement.clientWidth;
    const innerWidth = window.innerWidth;
    const selectors = [
      '[data-testid="device-toolbar"]',
      '[data-testid="h5-reset-demo-data"]',
      '[data-testid="device-toolbar"] button',
      'header button',
      'button[type="submit"]',
      'button[data-variant="primary"]',
      'button'
    ];
    const seen = new Set();
    const clippedElements = [];
    for (const sel of selectors) {
      for (const el of Array.from(document.querySelectorAll(sel))) {
        if (seen.has(el)) continue;
        seen.add(el);
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        if (rect.right > innerWidth + 1) {
          const label = (el.getAttribute('data-testid') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 32);
          clippedElements.push({ selector: sel, label, right: rect.right, innerWidth });
        }
      }
    }
    return JSON.stringify({ scrollWidth, clientWidth, innerWidth, clippedElements: clippedElements.slice(0, 10) });
  };
  return fn.toString();
}

export function discoverStaticHtmlRoutes(outDir) {
  const routes = new Set();
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('_') || entry.name === 'assets' || entry.name === 'static') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith('.html') && entry.name !== '404.html') {
        const rel = path.relative(outDir, full).replace(/\\/g, '/');
        if (rel === 'index.html') {
          routes.add('/');
        } else if (rel.endsWith('/index.html')) {
          routes.add(`/${rel.slice(0, -'/index.html'.length)}`);
        } else {
          routes.add(`/${rel.slice(0, -'.html'.length)}`);
        }
      }
    }
  };
  walk(outDir);
  return Array.from(routes).sort();
}

export function discoverH5RoutesFromBundle(distDir) {
  const routes = new Set(['/']);
  const assetsDir = path.join(distDir, 'assets');
  if (!fs.existsSync(assetsDir)) return Array.from(routes);
  const routePattern = /(?:path|to|href)\s*:\s*["'](\/[a-zA-Z0-9_/-]+)["']|navigate\(\s*["'](\/[a-zA-Z0-9_/-]+)["']/g;
  for (const file of fs.readdirSync(assetsDir)) {
    if (!file.endsWith('.js')) continue;
    const content = fs.readFileSync(path.join(assetsDir, file), 'utf8');
    let m;
    while ((m = routePattern.exec(content)) !== null) {
      const candidate = m[1] || m[2] || '';
      if (
        candidate.length > 1 &&
        candidate.length <= 64 &&
        !candidate.includes('//') &&
        !/^\/(?:assets|api|http)/.test(candidate) &&
        /^\/[a-z0-9][a-z0-9/_-]*$/.test(candidate) &&
        candidate !== '/templates' &&
        !candidate.startsWith('/templates/')
      ) {
        routes.add(candidate);
      }
    }
  }
  return Array.from(routes).sort();
}

export function parseSeedFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.json')) {
    return JSON.parse(raw);
  }
  const m = raw.match(/export\s+const\s+INITIAL_SEED(?:\s*:\s*[^=]+)?\s*=\s*/);
  if (!m) {
    throw new Error(`Unable to locate INITIAL_SEED export in ${filePath}`);
  }
  const start = raw.indexOf('{', m.index + m[0].length);
  if (start < 0) {
    throw new Error(`Unable to locate seed object start in ${filePath}`);
  }
  let depth = 0;
  let inStr = false;
  let quote = '';
  let escape = false;
  let end = -1;
  for (let i = start; i < raw.length; i += 1) {
    const ch = raw[i];
    if (inStr) {
      if (escape) {
        escape = false;
      } else if (ch === '\\') {
        escape = true;
      } else if (ch === quote) {
        inStr = false;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      inStr = true;
      quote = ch;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) {
    throw new Error(`Unterminated seed object in ${filePath}`);
  }
  return JSON.parse(raw.slice(start, end + 1));
}

export function findSeedFiles(instanceDir) {
  const found = [];
  const candidates = [
    path.join(instanceDir, 'apps/pc-admin/src/generated/mockSeed.gen.ts'),
    path.join(instanceDir, 'apps/h5-mobile/src/generated/mockSeed.gen.ts'),
    path.join(instanceDir, 'apps/pc-admin/src/data/seed.json'),
    path.join(instanceDir, 'apps/pc-admin/src/data/demo-seed.json'),
    path.join(instanceDir, 'contracts/seed.json'),
    path.join(instanceDir, 'seed.json'),
    path.join(instanceDir, 'data/seed.json')
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) found.push(p);
  }
  const pcDataDir = path.join(instanceDir, 'apps/pc-admin/src/data');
  if (fs.existsSync(pcDataDir)) {
    for (const f of fs.readdirSync(pcDataDir)) {
      if (f.endsWith('.json') && /seed|mock|demo/i.test(f)) {
        const full = path.join(pcDataDir, f);
        if (!found.includes(full)) found.push(full);
      }
    }
  }
  return found;
}
