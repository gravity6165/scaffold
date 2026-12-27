import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function findChromiumExecutable() {
  const candidates = ['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser'];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) {
      return bin;
    }
  }
  return undefined;
}

export function analyzeKeyframeDelta(before, after, thresholds = {}) {
  const maxHeaderJumpPx = thresholds.maxHeaderJumpPx ?? 8;
  const maxFooterJumpPx = thresholds.maxFooterJumpPx ?? 12;
  const maxHeightJumpPx = thresholds.maxHeightJumpPx ?? 6;
  const issues = [];

  if (before.header && after.header) {
    const dy = Math.abs(after.header.top - before.header.top);
    const dh = Math.abs(after.header.height - before.header.height);
    if (dy > maxHeaderJumpPx) {
      issues.push(`header vertical jump ${dy.toFixed(1)}px exceeds ${maxHeaderJumpPx}px`);
    }
    if (dh > maxHeightJumpPx) {
      issues.push(`header height jump/wrap ${dh.toFixed(1)}px exceeds ${maxHeightJumpPx}px`);
    }
  }

  if (before.footer && after.footer) {
    const dy = Math.abs(after.footer.top - before.footer.top);
    if (dy > maxFooterJumpPx) {
      issues.push(`footer vertical jump ${dy.toFixed(1)}px exceeds ${maxFooterJumpPx}px`);
    }
  }

  const beforeBtns = new Map();
  for (const b of before.buttons || []) {
    if (b.label) {
      beforeBtns.set(b.label, b);
    }
  }
  for (const btn of after.buttons || []) {
    if (!btn.label) continue;
    const prev = beforeBtns.get(btn.label);
    if (prev && Math.abs(btn.height - prev.height) > maxHeightJumpPx) {
      issues.push(`button "${btn.label}" wrap/height jump ${prev.height.toFixed(1)}px -> ${btn.height.toFixed(1)}px`);
    }
  }

  return issues;
}

export function analyzeContainerOverflow(snapshot, label = 'view') {
  const issues = [];
  if (!snapshot) {
    return [`${label}: empty snapshot`];
  }

  if (snapshot.docScrollWidth > snapshot.docClientWidth + 1) {
    issues.push(
      `${label}: horizontal overflow ${snapshot.docScrollWidth}px > ${snapshot.docClientWidth}px`
    );
  }

  for (const c of snapshot.clippedButtons || []) {
    issues.push(`${label}: clipped button "${c}"`);
  }

  for (const o of snapshot.overlaps || []) {
    issues.push(`${label}: overlapping controls "${o.a}" <-> "${o.b}"`);
  }

  if (snapshot.hiddenAfterFrame) {
    issues.push(`${label}: active frame stuck invisible (opacity 0 / blank blink)`);
  }

  return issues;
}

async function captureFrameSnapshot(page, selectors = {}) {
  return page.evaluate((sel) => {
    const rectOf = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        top: r.top,
        left: r.left,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height
      };
    };

    const headerEl = sel.header ? document.querySelector(sel.header) : document.querySelector('header, [data-slot="archetype-header"]');
    const footerEl = sel.footer ? document.querySelector(sel.footer) : document.querySelector('footer, [data-slot="archetype-footer"], [data-slot="wizard-footer"]');
    const frameEl = sel.frame ? document.querySelector(sel.frame) : document.documentElement;

    const btnEls = Array.from(document.querySelectorAll('button, [role="tab"]')).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    const buttons = btnEls.slice(0, 40).map((el) => {
      const r = el.getBoundingClientRect();
      return {
        label: (el.textContent || '').trim().slice(0, 24),
        top: r.top,
        left: r.left,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height
      };
    });

    const clippedButtons = [];
    for (const el of btnEls) {
      const text = (el.textContent || '').trim().slice(0, 24);
      if (!text) continue;
      if (el.scrollWidth > el.clientWidth + 4 && getComputedStyle(el).overflow !== 'visible') {
        clippedButtons.push(text);
      }
      if (frameEl && frameEl !== document.documentElement) {
        const fr = frameEl.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        if (er.right > fr.right + 2 || er.left < fr.left - 2) {
          clippedButtons.push(`${text}@frame`);
        }
      }
    }

    const overlaps = [];
    for (let i = 0; i < buttons.length; i += 1) {
      for (let j = i + 1; j < buttons.length; j += 1) {
        const a = buttons[i];
        const b = buttons[j];
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 4 && oy > 4) {
          overlaps.push({ a: a.label || `#${i}`, b: b.label || `#${j}` });
        }
      }
    }

    const docScrollWidth = frameEl ? frameEl.scrollWidth : document.documentElement.scrollWidth;
    const docClientWidth = frameEl ? frameEl.clientWidth : document.documentElement.clientWidth;
    const activePanel = sel.panel ? document.querySelector(sel.panel) : null;
    const hiddenAfterFrame = activePanel ? parseFloat(getComputedStyle(activePanel).opacity || '1') === 0 : false;

    return {
      header: rectOf(headerEl),
      footer: rectOf(footerEl),
      buttons,
      clippedButtons,
      overlaps,
      docScrollWidth,
      docClientWidth,
      hiddenAfterFrame
    };
  }, selectors);
}

function buildFixtures() {
  return {
    wizardBad: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
      <header data-slot="archetype-header" style="height:48px;background:#fff;border-bottom:1px solid #eee">向导标题</header>
      <main id="body" style="height:220px;padding:12px">第一步内容</main>
      <footer data-slot="wizard-footer" style="position:relative;display:flex;gap:0;padding:8px">
        <button id="prev" style="width:120px;height:32px">上一步</button>
        <button id="next" style="width:120px;height:32px;margin-left:-40px;white-space:nowrap;overflow:hidden">下一步非常长被裁剪按钮文案示例</button>
      </footer>
      <script>
        document.getElementById('next').onclick = () => {
          document.getElementById('body').style.height = '310px';
          document.getElementById('next').style.width = '80px';
        };
      </script>
    </body></html>`,
    wizardGood: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
      <header data-slot="archetype-header" style="height:48px;display:flex;align-items:center;padding:0 16px;border-bottom:1px solid #eee">向导标题</header>
      <main id="body" style="height:260px;overflow:auto;padding:16px">第一步内容</main>
      <footer data-slot="wizard-footer" style="display:flex;gap:12px;padding:12px 16px;border-top:1px solid #eee">
        <button id="prev" style="height:32px;padding:0 12px">上一步</button>
        <button id="next" style="height:32px;padding:0 12px">下一步</button>
      </footer>
      <script>
        document.getElementById('next').onclick = () => {
          document.getElementById('body').textContent = '第二步内容';
        };
      </script>
    </body></html>`,
    listBad: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
      <header data-slot="archetype-header" style="display:flex;align-items:center;gap:12px;padding:8px 16px;background:#fff">
        <span>订单列表</span>
        <button id="toggle" style="height:32px;width:96px">切换卡片视图</button>
      </header>
      <main style="padding:16px">列表内容</main>
      <script>
        document.getElementById('toggle').onclick = () => {
          const h = document.querySelector('header');
          h.style.marginTop = '24px';
          const b = document.getElementById('toggle');
          b.style.height = '64px';
        };
      </script>
    </body></html>`,
    listGood: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
      <header data-slot="archetype-header" style="height:48px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#fff;border-bottom:1px solid #eee">
        <span>订单列表</span>
        <button id="toggle" style="height:32px;padding:0 12px;white-space:nowrap">切换视图</button>
      </header>
      <main id="content" style="padding:16px">表格视图内容</main>
      <script>
        document.getElementById('toggle').onclick = () => {
          document.getElementById('content').textContent = '卡片视图内容';
        };
      </script>
    </body></html>`,
    h5Bad: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
      <div id="frame" style="width:390px;max-width:390px;overflow-x:auto">
        <div role="tablist" style="display:flex;gap:8px;padding:8px">
          <button role="tab" id="t1" style="height:32px">待审批</button>
          <button role="tab" id="t2" style="height:32px">已处理</button>
        </div>
        <section id="panel" style="padding:8px">待审批记录</section>
      </div>
      <script>
        document.getElementById('t2').onclick = () => {
          const p = document.getElementById('panel');
          p.style.width = '540px';
          p.style.opacity = '0';
          p.textContent = '超宽溢出且闪烁隐藏内容';
        };
      </script>
    </body></html>`,
    h5Good: `<!doctype html><html><body style="margin:0;font-family:sans-serif">
      <div id="frame" style="width:390px;max-width:390px;overflow-x:hidden">
        <div role="tablist" style="display:flex;gap:8px;padding:8px">
          <button role="tab" id="t1" style="height:32px;padding:0 12px">待审批</button>
          <button role="tab" id="t2" style="height:32px;padding:0 12px">已处理</button>
        </div>
        <section id="panel" style="padding:12px;opacity:1">待审批记录</section>
      </div>
      <script>
        document.getElementById('t2').onclick = () => {
          document.getElementById('panel').textContent = '已处理记录';
        };
      </script>
    </body></html>`
  };
}

async function runFlowCheck(browser, { name, html, url, clickSelector, selectors, viewport, thresholds }) {
  const context = await browser.newContext({ viewport: viewport || { width: 1280, height: 800 } });
  const page = await context.newPage();
  try {
    if (html) {
      await page.setContent(html, { waitUntil: 'load' });
    } else {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
    }
    const before = await captureFrameSnapshot(page, selectors);
    if (clickSelector) {
      const target = page.locator(clickSelector).first();
      if ((await target.count()) > 0) {
        await target.click();
        await page.waitForTimeout(250);
      }
    }
    const after = await captureFrameSnapshot(page, selectors);
    const deltaIssues = analyzeKeyframeDelta(before, after, thresholds);
    const overflowIssues = analyzeContainerOverflow(after, name);
    return { name, issues: [...deltaIssues, ...overflowIssues] };
  } finally {
    await context.close();
  }
}

async function mountStaticOrigin(context, origin, rootDir) {
  await context.route(`${origin}/**`, async (route) => {
    const reqUrl = new URL(route.request().url());
    const rel = reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname.replace(/^\/+/, '');
    let filePath = path.join(rootDir, rel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      await route.fulfill({ status: 404, body: 'Not Found' });
      return;
    }
    const ext = path.extname(filePath);
    await route.fulfill({
      status: 200,
      contentType: MIME[ext] || 'application/octet-stream',
      body: fs.readFileSync(filePath)
    });
  });
}

async function runSelfTest(browser) {
  const fx = buildFixtures();
  const cases = [
    { name: 'fixture-wizard-bad', expectFail: true, html: fx.wizardBad, clickSelector: '#next', selectors: { header: 'header', footer: 'footer' } },
    { name: 'fixture-list-bad', expectFail: true, html: fx.listBad, clickSelector: '#toggle', selectors: { header: 'header' } },
    { name: 'fixture-h5-bad', expectFail: true, html: fx.h5Bad, clickSelector: '#t2', selectors: { frame: '#frame', panel: '#panel' }, viewport: { width: 390, height: 844 } },
    { name: 'fixture-wizard-good', expectFail: false, html: fx.wizardGood, clickSelector: '#next', selectors: { header: 'header', footer: 'footer' } },
    { name: 'fixture-list-good', expectFail: false, html: fx.listGood, clickSelector: '#toggle', selectors: { header: 'header' } },
    { name: 'fixture-h5-good', expectFail: false, html: fx.h5Good, clickSelector: '#t2', selectors: { frame: '#frame', panel: '#panel' }, viewport: { width: 390, height: 844 } }
  ];

  let redCaught = 0;
  let greenPassed = 0;
  const failures = [];

  for (const c of cases) {
    const res = await runFlowCheck(browser, c);
    const hasIssues = res.issues.length > 0;
    if (c.expectFail) {
      if (hasIssues) {
        redCaught += 1;
        console.log(`RED CAUGHT ${c.name}: ${res.issues.join('; ')}`);
      } else {
        failures.push(`${c.name}: expected failure on injected defect but passed`);
      }
    } else if (!hasIssues) {
      greenPassed += 1;
      console.log(`GREEN PASS ${c.name}`);
    } else {
      failures.push(`${c.name}: unexpected failure: ${res.issues.join('; ')}`);
    }
  }

  if (failures.length > 0) {
    for (const f of failures) {
      console.error(`SELF-TEST FAIL: ${f}`);
    }
    process.exit(1);
  }
  console.log(`PASS verify-interaction-keyframes (self-test: ${redCaught}/3 red caught, ${greenPassed}/3 green passed)`);
}

async function runLiveTargets(browser, pcOutDir, h5DistDir) {
  const checks = [];
  if (pcOutDir && fs.existsSync(pcOutDir)) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pcOrigin = 'http://pc.local';
    await mountStaticOrigin(ctx, pcOrigin, pcOutDir);
    const pcRoutes = [
      {
        name: 'pc-step-wizard',
        url: `${pcOrigin}/templates/wizard/`,
        clickSelector: 'button:has-text("下一步")',
        selectors: { header: 'header, [data-slot="archetype-header"]', footer: 'footer, [data-slot="wizard-footer"]' }
      },
      {
        name: 'pc-list-view-toggle',
        url: `${pcOrigin}/templates/list-card-grid/`,
        clickSelector: 'button[role="tab"], button:has-text("表格"), button:has-text("列表")',
        selectors: { header: 'header, [data-slot="archetype-header"]' }
      }
    ];
    for (const r of pcRoutes) {
      const page = await ctx.newPage();
      try {
        await page.goto(r.url, { waitUntil: 'networkidle', timeout: 15000 });
        const before = await captureFrameSnapshot(page, r.selectors);
        const target = page.locator(r.clickSelector).first();
        if ((await target.count()) > 0) {
          await target.click();
          await page.waitForTimeout(300);
        }
        const after = await captureFrameSnapshot(page, r.selectors);
        const issues = [
          ...analyzeKeyframeDelta(before, after),
          ...analyzeContainerOverflow(after, r.name)
        ];
        checks.push({ name: r.name, issues });
      } finally {
        await page.close();
      }
    }
    await ctx.close();
  }

  if (h5DistDir && fs.existsSync(h5DistDir)) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const h5Origin = 'http://h5.local';
    await mountStaticOrigin(ctx, h5Origin, h5DistDir);
    const page = await ctx.newPage();
    try {
      await page.goto(`${h5Origin}/`, { waitUntil: 'networkidle', timeout: 15000 });
      const before = await captureFrameSnapshot(page, { frame: '#root' });
      const tab = page.locator('[role="tab"], nav button, footer button').nth(1);
      if ((await tab.count()) > 0) {
        await tab.click();
        await page.waitForTimeout(300);
      }
      const after = await captureFrameSnapshot(page, { frame: '#root' });
      const issues = [
        ...analyzeKeyframeDelta(before, after),
        ...analyzeContainerOverflow(after, 'h5-approval-tab-transition')
      ];
      checks.push({ name: 'h5-approval-tab-transition', issues });
    } finally {
      await page.close();
    }
    await ctx.close();
  }

  return checks;
}

const isSelfTest = process.argv.includes('--self-test');
const skipMissingDist = process.argv.includes('--skip-missing-dist');
const pcOutIdx = process.argv.indexOf('--pc-out');
const h5DistIdx = process.argv.indexOf('--h5-dist');
const pcOutArg = pcOutIdx >= 0 ? process.argv[pcOutIdx + 1] : path.join(process.cwd(), 'apps/pc-admin/out');
const h5DistArg = h5DistIdx >= 0 ? process.argv[h5DistIdx + 1] : path.join(process.cwd(), 'apps/h5-mobile/dist');

if (!isSelfTest) {
  const missing = [];
  if (!pcOutArg || !fs.existsSync(pcOutArg)) missing.push(`apps/pc-admin/out (${pcOutArg})`);
  if (!h5DistArg || !fs.existsSync(h5DistArg)) missing.push(`apps/h5-mobile/dist (${h5DistArg})`);
  if (missing.length > 0) {
    if (!skipMissingDist) {
      console.error(
        `FAIL verify-interaction-keyframes: missing required build output(s): ${missing.join(', ')}. ` +
        `Build PC/H5 first or pass --skip-missing-dist (or --self-test for fixture-only mode).`
      );
      process.exit(1);
    }
    console.warn(`WARN verify-interaction-keyframes: --skip-missing-dist active; skipping missing ${missing.join(', ')}`);
  }
}

const executablePath = findChromiumExecutable();
const browser = await chromium.launch({ headless: true, executablePath });
try {
  if (isSelfTest) {
    await runSelfTest(browser);
  } else {
    const results = await runLiveTargets(browser, pcOutArg, h5DistArg);
    if (results.length === 0) {
      console.error(`FAIL verify-interaction-keyframes: no built PC/H5 targets found (${pcOutArg}, ${h5DistArg}); pass --self-test for fixture-only mode`);
      process.exit(1);
    } else {
      const failed = results.filter((r) => r.issues.length > 0);
      for (const r of results) {
        if (r.issues.length === 0) {
          console.log(`PASS ${r.name}`);
        } else {
          console.error(`FAIL ${r.name}: ${r.issues.join('; ')}`);
        }
      }
      if (failed.length > 0) {
        process.exit(1);
      }
      console.log(`PASS verify-interaction-keyframes (${results.length}/${results.length} live flows clean)`);
    }
  }
} finally {
  await browser.close();
}
