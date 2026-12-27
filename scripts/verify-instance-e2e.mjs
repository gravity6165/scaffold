import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

const DIETARY_LEAK_TOKENS = ['早餐', '早加餐', '午餐', '午加餐', '晚餐', '晚加餐', '顺产', '剖宫产', '排露期', '营养膳食部', '产后护理部'];
const ERP_LEAK_TOKENS = ['不锈钢深沟球轴承', '工业级润滑脂', '镀锌六角螺栓', '气动快速接头', '防静电周转箱', '核心财务核算系统', '集团ERP业务中台'];
const INDUSTRIAL_SUPPLIER_TOKENS = ['恒达精密工业供应', '博瑞材料科技', '精工标准件直供', '新锐设备服务商'];
const REMARK_KEY_RE = /(?:remark|note|notes|memo|comment|备注)/i;
const REMARK_SENTENCE_TOKENS = [
  '已与产妇及家属确认无误', '后厨按分桶标签独立制作', '冷链温控全程达标已签收',
  '经主管复核同意按新方案执行', '现场拍照留存已归档备查', '系统自动同步至下游执行单据',
  '已完成信息核验', '经主管复核确认', '相关资料已归档备查', '系统自动同步记录',
  '已按标准流程核销', '已纳入周期跟踪台账'
];
const H5_STANDARD_ADMIN_ROUTES = ['/audit', '/menus', '/org', '/roles', '/users'];

function parseArgs(argv) {
  const args = {
    instanceDir: '',
    outDir: '',
    label: 'instance',
    strict: true,
    selfTest: false
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--instance' && argv[i + 1]) {
      args.instanceDir = argv[++i];
    } else if (a.startsWith('--instance=')) {
      args.instanceDir = a.slice('--instance='.length);
    } else if (a === '--out' && argv[i + 1]) {
      args.outDir = argv[++i];
    } else if (a.startsWith('--out=')) {
      args.outDir = a.slice('--out='.length);
    } else if (a === '--label' && argv[i + 1]) {
      args.label = argv[++i];
    } else if (a.startsWith('--label=')) {
      args.label = a.slice('--label='.length);
    } else if (a === '--capture-only') {
      args.strict = false;
    } else if (a === '--self-test') {
      args.selfTest = true;
    }
  }
  return args;
}

function findChromeExecutable() {
  const candidates = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function normalizeFingerprint(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

export function detectInstanceDomain(hintText) {
  const probe = String(hintText || '').toLowerCase();
  if (/(?:postpartum|dietary|diet|meal|maternal|月子|膳食)/.test(probe)) return 'dietary';
  if (/(?:retail|supermarket|grocery|store|pos|mart|shop|超市|零售|门店|便利店|商超)/.test(probe)) return 'retail';
  if (/(?:erp|inventory|warehouse|supply)/.test(probe)) return 'erp';
  if (/(?:insur|claim|policy)/.test(probe)) return 'insurance';
  return 'general';
}

export function checkSeedInvariants(seedObj, domainKind = 'general') {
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
      }
      if (domainKind === 'retail') {
        for (const tok of INDUSTRIAL_SUPPLIER_TOKENS) {
          if (JSON.stringify(r).includes(tok)) {
            errors.push(`industrial_supplier_leak:${entityId}[${i}]:${tok}`);
          }
        }
      }
      const serialized = JSON.stringify(r);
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
      if (candidate.length > 1 && candidate.length <= 64 && !candidate.includes('//') && !/^\/(?:assets|api|http)/.test(candidate)) {
        routes.add(candidate);
      }
    }
  }
  return Array.from(routes).sort();
}

function findSeedFiles(instanceDir) {
  const found = [];
  const skip = new Set(['node_modules', '.next', 'out', 'dist', '.git']);
  const walk = (dir, depth = 0) => {
    if (depth > 6 || !fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
      } else if (/(?:seed\.gen\.ts|mock-seed.*\.(?:ts|js|json)|seed\.json)$/i.test(entry.name)) {
        found.push(full);
      }
    }
  };
  walk(instanceDir, 0);
  return found;
}

function loadSeedObjectFromFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  if (filePath.endsWith('.json')) {
    return JSON.parse(raw);
  }
  const m = /export\s+const\s+INITIAL_SEED[^=]*=\s*(\{[\s\S]*\})\s*;/.exec(raw);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
}

async function attachStaticRoute(context, rootDir, host, spaFallback = false) {
  const routeStatusMap = new Map();
  await context.route(`http://${host}/**`, (route) => {
    const reqUrl = new URL(route.request().url());
    let rel = decodeURIComponent(reqUrl.pathname || '/');
    if (rel === '/') {
      rel = '/index.html';
    }
    let filePath = path.join(rootDir, rel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath) && !path.extname(filePath)) {
      const htmlCandidate = path.join(rootDir, `${rel}.html`);
      const dirIndexCandidate = path.join(rootDir, rel, 'index.html');
      if (fs.existsSync(htmlCandidate)) {
        filePath = htmlCandidate;
      } else if (fs.existsSync(dirIndexCandidate)) {
        filePath = dirIndexCandidate;
      } else if (spaFallback) {
        const spaIndex = path.join(rootDir, 'index.html');
        if (fs.existsSync(spaIndex)) {
          filePath = spaIndex;
        }
      }
    }
    if (!fs.existsSync(filePath)) {
      routeStatusMap.set(reqUrl.pathname, 404);
      const notFound = path.join(rootDir, '404.html');
      route.fulfill({
        status: 404,
        contentType: 'text/html; charset=utf-8',
        body: fs.existsSync(notFound) ? fs.readFileSync(notFound) : Buffer.from('<h1>404 Not Found</h1>')
      });
      return;
    }
    routeStatusMap.set(reqUrl.pathname, 200);
    const ext = path.extname(filePath).toLowerCase();
    route.fulfill({
      status: 200,
      contentType: MIME_TYPES[ext] || 'application/octet-stream',
      body: fs.readFileSync(filePath)
    });
  });
  return routeStatusMap;
}

function getGridColumnCount(page, selector) {
  return page.evaluate((sel) => {
    const dialog = document.querySelector(sel);
    if (!dialog) return null;
    const grids = Array.from(dialog.querySelectorAll('div')).filter((el) => {
      const style = window.getComputedStyle(el);
      return style.display === 'grid' && style.gridTemplateColumns && el.querySelectorAll('input, select, textarea').length > 0;
    });
    if (grids.length === 0) return 0;
    const target = grids[0];
    const cols = window.getComputedStyle(target).gridTemplateColumns.trim().split(/\s+/);
    return cols.length;
  }, selector);
}

function runSelfTest() {
  const redSeed = {
    product_sku: [
      {
        id: 'PS-01',
        status: '-',
        slot: '早餐',
        dataSource: '核心财务核算系统',
        prodDate: '2026-12-20',
        expiryDate: '2026-12-01',
        retailPrice: 100,
        memberPrice: 150,
        salesAmount: 200,
        refundAmount: 500
      }
    ]
  };
  const redErrors = checkSeedInvariants(redSeed, 'retail');
  const redCal = checkCalendarDistribution({ '2026-12-26': 12 });
  const redEmptyCal = checkCalendarDistribution({}, { requireEvents: true });
  const redMissingStatus = checkSeedInvariants({ stock_batch: [{ id: 'SB-01', grossSales: 10, refundAmount: 5000, regularPrice: 100, memberPrice: 120, promoPrice: 150, supplierName: '恒达精密工业供应', skuName: '有机纯牛奶 1L', uom: '千克', mealTier: '已与产妇及家属确认无误' }] }, 'retail');
  const redPending = checkPendingApprovalCount({ order: [{ id: '1', status: 'draft' }] });
  const redFallback = checkRouteNotFallback('/workbench', 'Home Title Summary', 'Home Title Summary');
  const redMismatch = checkQuickEntryVsChart({ '商品档案': 12 }, { '商品档案': 8 });

  const greenSeed = {
    product_sku: [
      {
        id: 'PS-01',
        status: '销售中',
        slot: 'A01-01',
        dataSource: '门店收银POS',
        prodDate: '2026-12-01',
        expiryDate: '2027-06-01',
        retailPrice: 100,
        memberPrice: 88,
        salesAmount: 200,
        refundAmount: 20
      }
    ]
  };
  const greenErrors = checkSeedInvariants(greenSeed, 'retail');
  const greenCal = checkCalendarDistribution({ '2026-12-02': 2, '2026-12-05': 2, '2026-12-10': 2, '2026-12-15': 2, '2026-12-20': 2, '2026-12-25': 2 });
  const greenFallback = checkRouteNotFallback('/workbench', 'Home Title Summary', 'Workbench Queue Detail');
  const greenMismatch = checkQuickEntryVsChart({ '商品档案': 12 }, { '商品档案': 12 });

  const greenPending = checkPendingApprovalCount({ order: [{ id: '1', status: 'pending_approval' }, { id: '2', status: 'draft' }] });
  const ok =
    redErrors.length >= 6 &&
    redMissingStatus.length >= 7 &&
    !redCal.ok &&
    !redEmptyCal.ok &&
    redPending === 0 &&
    greenPending === 1 &&
    !redFallback &&
    redMismatch.length === 1 &&
    greenErrors.length === 0 &&
    greenCal.ok &&
    greenFallback &&
    greenMismatch.length === 0;

  if (!ok) {
    console.error('FAIL verify-instance-e2e --self-test', { redErrors, redMissingStatus, redCal, redEmptyCal, redPending, greenPending, redFallback, redMismatch, greenErrors, greenCal, greenFallback, greenMismatch });
    process.exit(1);
  }
  console.log(`PASS verify-instance-e2e --self-test (redSeed=${redErrors.length}, redRound2=${redMissingStatus.length}, redCal+emptyCal/pending/fallback/mismatch caught, green=0)`);
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    runSelfTest();
    return;
  }
  if (!args.instanceDir || !args.outDir) {
    console.error('Usage: node scripts/verify-instance-e2e.mjs --instance <dir> --out <shotsDir> [--label name] [--capture-only] [--self-test]');
    process.exit(1);
  }
  const absInstance = path.resolve(args.instanceDir);
  const pcOutDir = path.join(absInstance, 'apps', 'pc-admin', 'out');
  const h5DistDir = path.join(absInstance, 'apps', 'h5-mobile', 'dist');
  if (!fs.existsSync(pcOutDir)) {
    console.error(`Missing built PC static output: ${pcOutDir}`);
    process.exit(1);
  }
  fs.mkdirSync(args.outDir, { recursive: true });

  const checks = [];
  const screenshots = [];
  const consoleErrors = [];
  const pageErrors = [];
  const badResponses = [];

  const record = (name, ok, detail = '') => {
    checks.push({ name, ok: Boolean(ok), detail });
    const tag = ok ? 'PASS' : 'FAIL';
    console.log(`[${args.label}] ${tag} ${name}${detail ? ` — ${detail}` : ''}`);
  };

  const domainKind = detectInstanceDomain(`${args.label} ${absInstance}`);
  const seedFiles = findSeedFiles(absInstance);
  for (const sf of seedFiles) {
    const seedObj = loadSeedObjectFromFile(sf);
    if (!seedObj) continue;
    const errs = checkSeedInvariants(seedObj, domainKind);
    record(`seed_invariants:${path.basename(sf)}`, errs.length === 0, errs.slice(0, 5).join(' | '));
  }

  const host = 'pc.demo.local';
  const baseUrl = `http://${host}`;
  const browser = await chromium.launch({
    headless: true,
    executablePath: findChromeExecutable()
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await attachStaticRoute(context, pcOutDir, host, false);
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) {
        badResponses.push({ url: res.url(), status: res.status() });
      }
    });

    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    const homeShot = path.join(args.outDir, `${args.label}-01-home.png`);
    await page.screenshot({ path: homeShot, fullPage: false });
    screenshots.push(homeShot);

    const homeFingerprint = await page.evaluate(() => document.body.innerText || '');

    const brandInfo = await page.evaluate(() => {
      const aside = document.querySelector('aside');
      if (!aside) return { text: '', length: 0 };
      const titleEl = aside.querySelector('a span, div > span, h1, h2') || aside;
      const text = (titleEl.textContent || '').trim().split('\n')[0].trim();
      return { text, length: [...text].length };
    });
    record('system_name_len_le_6', brandInfo.length > 0 && brandInfo.length <= 6, `text="${brandInfo.text}" len=${brandInfo.length}`);

    const dashboardAudit = await page.evaluate(() => {
      const bodyText = document.body.innerText || '';
      const hasUnlabeled100 = /未标注\s*100%/.test(bodyText);
      const quickCounts = {};
      document.querySelectorAll('a[href], [data-quick-entry]').forEach((el) => {
        const text = (el.innerText || '').trim();
        const m = /^([^\n\d]{2,12})\s+(\d+)(?:\s*条)?/.exec(text);
        if (m) quickCounts[m[1].trim()] = Number(m[2]);
      });
      const chartCounts = {};
      document.querySelectorAll('[data-chart-label][data-chart-value]').forEach((el) => {
        chartCounts[el.getAttribute('data-chart-label')] = Number(el.getAttribute('data-chart-value'));
      });
      return { hasUnlabeled100, quickCounts, chartCounts };
    });
    record('home_no_unlabeled_100_donut', !dashboardAudit.hasUnlabeled100, `hasUnlabeled100=${dashboardAudit.hasUnlabeled100}`);
    const countMismatches = checkQuickEntryVsChart(dashboardAudit.quickCounts, dashboardAudit.chartCounts);
    if (Object.keys(dashboardAudit.chartCounts).length > 0) {
      record('quick_entry_matches_chart_counts', countMismatches.length === 0, countMismatches.join(' | '));
    }

    const sidebarLinks = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('aside a[href]'));
      const seen = new Set();
      return links
        .map((a) => ({ href: a.getAttribute('href') || '', text: (a.textContent || '').trim() }))
        .filter((l) => l.href.startsWith('/') && !seen.has(l.href) && seen.add(l.href));
    });
    const staticRoutes = discoverStaticHtmlRoutes(pcOutDir);
    const allPcRouteMap = new Map();
    for (const l of sidebarLinks) allPcRouteMap.set(l.href, l.text);
    for (const r of staticRoutes) {
      if (!allPcRouteMap.has(r)) allPcRouteMap.set(r, '');
    }
    const allPcRoutes = Array.from(allPcRouteMap.entries()).map(([href, text]) => ({ href, text }));
    record('pc_routes_discovered', allPcRoutes.length > 0, `sidebar=${sidebarLinks.length} static=${staticRoutes.length} total=${allPcRoutes.length}`);

    let modalCaptured = false;
    let detailCaptured = false;
    let filterTabChecked = false;
    let formSubmitChecked = false;
    let workflowTransitionChecked = false;
    let calendarSwitchChecked = false;
    let expectedPendingApprovals = 0;
    for (const sf of seedFiles) {
      const seedObj = loadSeedObjectFromFile(sf);
      if (seedObj) expectedPendingApprovals = Math.max(expectedPendingApprovals, checkPendingApprovalCount(seedObj));
    }
    for (const link of allPcRoutes) {
      const navRes = await page.goto(`${baseUrl}${link.href}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(250);
      const status = navRes ? navRes.status() : 0;
      const bodyText = await page.evaluate(() => document.body.innerText || '');
      const is404 = status === 404 || /404\s*[:|]?\s*This page could not be found/i.test(bodyText);
      record(`pc_route_http_200:${link.href}`, status === 200 && !is404, `status=${status} text="${link.text}"`);
      if (link.href !== '/' && link.href !== '/dashboard') {
        const distinctFromHome = checkRouteNotFallback(link.href, homeFingerprint, bodyText);
        record(`pc_route_distinct_from_home:${link.href}`, distinctFromHome, distinctFromHome ? 'ok' : 'identical_to_home');
      }
      if (/未标注\s*100%/.test(bodyText)) {
        record(`pc_no_unlabeled_100_donut:${link.href}`, false, 'found 未标注 100%');
      }

      const calCheck = await page.evaluate(() => {
        const cal = document.querySelector('[data-archetype^="calendar"]');
        if (!cal) return null;
        const table = document.querySelector('table');
        const header = document.querySelector('h1')?.closest('div.flex.flex-wrap') || document.querySelector('header');
        const calInsideHeader = Boolean(header && header.contains(cal));
        const dayCounts = {};
        const dataDateCells = cal.querySelectorAll('[data-date]');
        if (dataDateCells.length > 0) {
          dataDateCells.forEach((cell) => {
            const d = cell.getAttribute('data-date') || '';
            const events = cell.querySelectorAll('[data-calendar-event], a, button, span.truncate, div.truncate').length;
            if (d && events > 0) dayCounts[d] = events;
          });
        } else {
          const monthGridWrap = cal.querySelector('[data-slot="calendar-mode-month"]');
          const grids = monthGridWrap ? monthGridWrap.querySelectorAll('div.grid.grid-cols-7') : [];
          const dayGrid = grids.length > 0 ? grids[grids.length - 1] : null;
          if (dayGrid) {
            Array.from(dayGrid.children).forEach((cell, idx) => {
              const text = (cell.textContent || '').trim();
              const countMatch = /(\d+)\s*项/.exec(text);
              const pillCount = cell.querySelectorAll('div.truncate[title], [data-calendar-event]').length;
              const eventCount = countMatch ? Number(countMatch[1]) : pillCount;
              if (eventCount > 0) {
                const dayEl = cell.querySelector('span.tabular-nums');
                const dayLabel = dayEl ? dayEl.textContent.trim() : String(idx + 1);
                dayCounts[`cell-${idx}-day-${dayLabel}`] = eventCount;
              }
            });
          }
        }
        return { calInsideHeader, hasTable: Boolean(table), dayCounts };
      });
      if (calCheck) {
        const dist = checkCalendarDistribution(calCheck.dayCounts, { requireEvents: true });
        record(`calendar_single_primary_view:${link.href}`, !calCheck.calInsideHeader && !calCheck.hasTable, JSON.stringify(calCheck));
        record(`calendar_spread_not_clustered:${link.href}`, dist.ok, JSON.stringify(dist));
      }

      const statusColCheck = await page.evaluate(() => {
        const table = document.querySelector('table');
        if (!table) return null;
        const headers = Array.from(table.querySelectorAll('thead th')).map((th) => (th.textContent || '').trim());
        const statusIdx = headers.findIndex((h) => /状态/.test(h));
        if (statusIdx < 0) return null;
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        if (rows.length === 0) return null;
        const values = rows.map((tr) => (tr.querySelectorAll('td')[statusIdx]?.textContent || '').trim());
        return { total: values.length, allDash: values.every((v) => !v || v === '-') };
      });
      if (statusColCheck) {
        record(`table_status_populated:${link.href}`, !statusColCheck.allDash, JSON.stringify(statusColCheck));
      }

      if (link.href === '/approvals' && expectedPendingApprovals > 0) {
        const pendingInfo = await page.evaluate(() => {
          const text = document.body.innerText || '';
          const rows = document.querySelectorAll('table tbody tr, [data-approval-item]').length;
          const hasEmpty = /暂无待审批|暂无数据|没有待审批/.test(text);
          return { rows, hasEmpty };
        });
        record('approvals_pending_non_zero', pendingInfo.rows > 0 && !pendingInfo.hasEmpty, JSON.stringify({ expectedPendingApprovals, ...pendingInfo }));
      }

      const kanbanCheck = await page.evaluate(() => {
        const cols = Array.from(document.querySelectorAll('[data-kanban-column], [data-archetype="kanban"] [data-column]'));
        if (cols.length === 0) return null;
        const counts = cols.map((c) => {
          const m = /\((\d+)\)|\b(\d+)\s*项/.exec(c.textContent || '');
          return m ? Number(m[1] || m[2]) : c.querySelectorAll('[data-kanban-card], article, [draggable="true"]').length;
        });
        return { cols: cols.length, counts, sum: counts.reduce((a, b) => a + b, 0) };
      });
      if (kanbanCheck) {
        record(`kanban_columns_non_empty:${link.href}`, kanbanCheck.sum > 0, JSON.stringify(kanbanCheck));
      }

      if (!calendarSwitchChecked && calCheck) {
        const listBtn = page.locator('button').filter({ hasText: /^(列表|表格|清单)$/ }).first();
        const calBtn = page.locator('button').filter({ hasText: /^(日历|月视图)$/ }).first();
        if (await listBtn.count()) {
          calendarSwitchChecked = true;
          await listBtn.click();
          await page.waitForTimeout(200);
          const switchedToTable = (await page.locator('table').count()) > 0;
          let switchedBack = true;
          if (await calBtn.count()) {
            await calBtn.click();
            await page.waitForTimeout(200);
            switchedBack = (await page.locator('[data-archetype^="calendar"]').count()) > 0;
          }
          record(`dynamic_calendar_list_switch_ok:${link.href}`, switchedToTable && switchedBack, `switchedToTable=${switchedToTable} switchedBack=${switchedBack}`);
        }
      }

      if (!filterTabChecked && link.href !== '/' && link.href !== '/approvals' && (await page.locator('table tbody tr').count()) > 0) {
        const initialRows = await page.locator('table tbody tr').count();
        const tabCandidates = page.locator('[role="tab"], main button').filter({ hasText: /待|进行中|已完成|已驳回|草稿|approved|pending|draft|completed/i });
        const tabCount = await tabCandidates.count();
        for (let ti = 0; ti < Math.min(tabCount, 4); ti += 1) {
          const btn = tabCandidates.nth(ti);
          const label = ((await btn.textContent()) || '').trim();
          if (!label || /全部|新增|新建|发起|查看|编辑|删除|导出/.test(label)) continue;
          await btn.click();
          await page.waitForTimeout(200);
          const filteredRows = await page.locator('table tbody tr').count();
          if (filteredRows !== initialRows || filteredRows > 0) {
            filterTabChecked = true;
            record(`dynamic_filter_tab_updates_rows:${link.href}`, filteredRows <= initialRows, `tab="${label}" before=${initialRows} after=${filteredRows}`);
            const allBtn = page.locator('[role="tab"], main button').filter({ hasText: /^全部/ }).first();
            if (await allBtn.count()) {
              await allBtn.click();
              await page.waitForTimeout(150);
            }
            break;
          }
        }
      }

      if (!modalCaptured && link.href !== '/' && link.href !== '/approvals') {
        const rowsBefore = await page.locator('table tbody tr').count();
        const createBtn = page.locator('button').filter({ hasText: /新增|发起|登记|新建/ }).first();
        if (await createBtn.count()) {
          await createBtn.click();
          await page.waitForTimeout(250);
          const dialog = page.locator('[role="dialog"]').first();
          if (await dialog.count()) {
            modalCaptured = true;
            const arch = await dialog.getAttribute('data-form-archetype');
            const shot = path.join(args.outDir, `${args.label}-02-form.png`);
            await page.screenshot({ path: shot, fullPage: false });
            screenshots.push(shot);
            const cols = await getGridColumnCount(page, '[role="dialog"]');
            record(`form_dialog_cols_le_2:${link.href}`, cols !== null && cols > 0 && cols <= 2, `arch=${arch} cols=${cols}`);

            if (!formSubmitChecked) {
              const inputs = dialog.locator('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([disabled]):not([readonly]), textarea:not([disabled])');
              const inputCount = await inputs.count();
              for (let ii = 0; ii < Math.min(inputCount, 8); ii += 1) {
                const inp = inputs.nth(ii);
                const t = ((await inp.getAttribute('type')) || 'text').toLowerCase();
                const val = await inp.inputValue().catch(() => '');
                if (val) continue;
                if (t === 'number') await inp.fill('10').catch(() => {});
                else if (t === 'date') await inp.fill('2026-12-20').catch(() => {});
                else await inp.fill('E2E测试数据').catch(() => {});
              }
              const submitBtn = dialog.locator('button[type="submit"], button:has-text("保存"), button:has-text("提交"), button:has-text("确定"), button:has-text("确认")').first();
              if (await submitBtn.count()) {
                formSubmitChecked = true;
                await submitBtn.click();
                await page.waitForTimeout(300);
                const dialogStillOpen = (await page.locator('[role="dialog"]').count()) > 0;
                const rowsAfter = await page.locator('table tbody tr').count();
                const hasValidationFeedback = await dialog.evaluate((el) => /必填|请填写|不能为空|请输入|格式|无效/.test(el.textContent || '')).catch(() => false);
                const okSubmit = rowsAfter > rowsBefore || !dialogStillOpen || hasValidationFeedback;
                record(`dynamic_form_submit_ok:${link.href}`, okSubmit, `before=${rowsBefore} after=${rowsAfter} dialogOpen=${dialogStillOpen} validation=${hasValidationFeedback}`);
              }
            }

            const closeBtn = page.locator('[role="dialog"] button[aria-label="关闭"], [role="dialog"] button:has-text("取消")').first();
            if (await closeBtn.count()) {
              await closeBtn.click();
              await page.waitForTimeout(150);
            }
          }
        }
      }

      if (!detailCaptured && link.href !== '/' && link.href !== '/approvals') {
        const viewBtn = page.locator('table button').filter({ hasText: /^查看$/ }).first();
        if (await viewBtn.count()) {
          await viewBtn.click();
          await page.waitForTimeout(300);
          const detailAudit = await page.evaluate(() => {
            const shell = document.querySelector('[data-archetype="advanced-detail"]');
            if (!shell) return { found: false };
            const h1Text = (shell.querySelector('h1')?.textContent || '').trim();
            const headerArea = shell.querySelector('h1')?.parentElement;
            const badgeTexts = headerArea ? Array.from(headerArea.querySelectorAll('span')).map((s) => (s.textContent || '').trim()) : [];
            return { found: true, h1Text, hasOrphanDashBadge: badgeTexts.some((t) => t === '-') };
          });
          if (detailAudit.found) {
            detailCaptured = true;
            const detailShot = path.join(args.outDir, `${args.label}-04-detail.png`);
            await page.screenshot({ path: detailShot, fullPage: true });
            screenshots.push(detailShot);
            record(`detail_no_orphan_dash_badge:${link.href}`, !detailAudit.hasOrphanDashBadge, detailAudit.h1Text);
            if (!workflowTransitionChecked) {
              const shell = page.locator('[data-archetype="advanced-detail"]').first();
              const txBtns = shell.locator('button').filter({ hasText: /提交|审批|通过|复核|核验|开始|完成|确认|核销|收货|调整|归档/ });
              if (await txBtns.count()) {
                workflowTransitionChecked = true;
                const beforeText = await shell.evaluate((el) => (el.querySelector('h1')?.parentElement?.textContent || '').trim());
                const btnLabel = ((await txBtns.first().textContent()) || '').trim();
                await txBtns.first().click();
                await page.waitForTimeout(300);
                const afterText = await shell.evaluate((el) => (el.querySelector('h1')?.parentElement?.textContent || '').trim());
                record(`dynamic_workflow_transition_ok:${link.href}`, afterText !== beforeText, `action="${btnLabel}" changed=${afterText !== beforeText}`);
              }
            }
          }
        }
      }
    }

    if (fs.existsSync(h5DistDir)) {
      const h5Host = 'h5.demo.local';
      const h5Base = `http://${h5Host}`;
      const h5Context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await attachStaticRoute(h5Context, h5DistDir, h5Host, true);
      const h5Page = await h5Context.newPage();
      h5Page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(`[h5] ${msg.text()}`);
      });
      h5Page.on('pageerror', (err) => {
        pageErrors.push(`[h5] ${err.message}`);
      });
      await h5Page.goto(`${h5Base}/`, { waitUntil: 'networkidle' });
      await h5Page.waitForTimeout(350);
      const h5HomeText = await h5Page.evaluate(() => document.body.innerText || '');
      const h5DomRoutes = await h5Page.evaluate(() => {
        const out = new Set();
        document.querySelectorAll('a[href]').forEach((a) => {
          const href = a.getAttribute('href') || '';
          if (href.startsWith('/') && !href.startsWith('//')) out.add(href);
        });
        return Array.from(out);
      });
      const h5BundleRoutes = discoverH5RoutesFromBundle(h5DistDir);
      const h5Routes = Array.from(new Set([...h5DomRoutes, ...h5BundleRoutes, ...H5_STANDARD_ADMIN_ROUTES])).filter((r) => r !== '/');
      record('h5_routes_discovered', h5Routes.length > 0, `dom=${h5DomRoutes.length} bundle=${h5BundleRoutes.length} total=${h5Routes.length}`);
      for (const hr of h5Routes) {
        const res = await h5Page.goto(`${h5Base}${hr}`, { waitUntil: 'networkidle' });
        await h5Page.waitForTimeout(250);
        const status = res ? res.status() : 0;
        const text = await h5Page.evaluate(() => document.body.innerText || '');
        const distinct = checkRouteNotFallback(hr, h5HomeText, text);
        record(`h5_route_ok:${hr}`, status === 200 && distinct, `status=${status} distinct=${distinct}`);
      }
      await h5Context.close();
    }

    const realConsoleErrors = consoleErrors.filter((e) => !/favicon/i.test(e));
    record('zero_console_errors', realConsoleErrors.length === 0, realConsoleErrors.slice(0, 3).join(' | '));
    record('zero_page_errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

    const summary = {
      label: args.label,
      instanceDir: args.instanceDir,
      domainKind,
      totalChecks: checks.length,
      passed: checks.filter((c) => c.ok).length,
      failed: checks.filter((c) => !c.ok).length,
      screenshots,
      badResponses,
      checks
    };
    const reportPath = path.join(args.outDir, `${args.label}-report.json`);
    fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2), 'utf8');
    console.log(`[${args.label}] REPORT ${reportPath} (${summary.passed}/${summary.totalChecks} passed, ${summary.failed} failed)`);

    if (args.strict && summary.failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
