import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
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

async function mountVirtualOrigin(page, originPrefix, rootDir) {
  await page.route(`${originPrefix}/**`, async (route) => {
    const reqUrl = new URL(route.request().url());
    const rel = reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname.replace(/^\/+/, '');
    let filePath = path.join(rootDir, rel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    if (!fs.existsSync(filePath)) {
      filePath = path.join(rootDir, 'index.html');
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

async function captureDomMetrics(page) {
  return page.evaluate(() => {
    const count = (sel) => document.querySelectorAll(sel).length;
    const bodyText = (document.body.innerText || '');
    return {
      buttonCount: count('button'),
      inputCount: count('input, textarea, select'),
      linkCount: count('a'),
      sectionCount: count('section'),
      tileGroupCount: count('[data-testid="workbench-tile-group"]'),
      kpiCount: count('.m-kpi-float, [data-testid^="h5-kpi-"]'),
      alertCardCount: count('[data-testid^="h5-alert-card-"]'),
      tabCount: count('[role="tab"]'),
      toastCount: count('[role="status"], [data-testid*="toast"]'),
      bannerCount: count('[role="alert"]'),
      scrollHeight: document.documentElement.scrollHeight,
      clientHeight: document.documentElement.clientHeight,
      textLength: bodyText.length
    };
  });
}

function diffMetrics(prev, next) {
  const delta = {};
  for (const key of Object.keys(next)) {
    if (prev[key] !== next[key]) {
      delta[key] = next[key] - (prev[key] ?? 0);
    }
  }
  return delta;
}

export async function runH5StateMine({ target, name = 'h5-mobile', outDir }) {
  const isUrl = target.startsWith('http://') || target.startsWith('https://');
  const originPrefix = 'https://miner.local';
  const resolvedUrl = isUrl ? target : `${originPrefix}/`;
  const targetDir = isUrl ? null : path.resolve(process.cwd(), target);

  if (!isUrl && (!targetDir || !fs.existsSync(targetDir))) {
    throw new Error(`Target dist directory not found: ${target}`);
  }

  const launchOpts = { headless: true, args: ['--no-sandbox', '--disable-gpu'] };
  if (fs.existsSync('/usr/bin/chromium')) {
    launchOpts.executablePath = '/usr/bin/chromium';
  }
  const browser = await chromium.launch(launchOpts);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2
  });
  const page = await context.newPage();

  if (!isUrl && targetDir) {
    await mountVirtualOrigin(page, originPrefix, targetDir);
  }

  const t0 = Date.now();
  const states = [];
  const recordStep = async (stateName, action) => {
    const startMs = Date.now() - t0;
    let actionPerformed = 'observe';
    if (action) {
      actionPerformed = await action();
    }
    await page.waitForTimeout(180);
    const endMs = Date.now() - t0;
    const metrics = await captureDomMetrics(page);
    const prevMetrics = states.length > 0 ? states[states.length - 1].metrics : {};
    states.push({
      state: stateName,
      action: actionPerformed,
      startMs,
      endMs,
      elapsedMs: endMs - startMs,
      metrics,
      delta: diffMetrics(prevMetrics, metrics)
    });
  };

  try {
    await page.goto(resolvedUrl, { waitUntil: 'networkidle', timeout: 20000 });
    await recordStep('initial', null);

    await recordStep('search-filter', async () => {
      const searchInput = page.locator('input[type="search"], input[type="text"]').first();
      if ((await searchInput.count()) > 0) {
        await searchInput.fill('审批');
        return 'fill-first-search-input';
      }
      return 'skipped-no-search-input';
    });

    await recordStep('tab-switch', async () => {
      const tabs = page.locator('[role="tab"], nav button');
      const count = await tabs.count();
      if (count >= 2) {
        await tabs.nth(1).click();
        return 'click-second-tab';
      }
      return 'skipped-insufficient-tabs';
    });

    await recordStep('form-submit-or-error', async () => {
      const submitBtn = page.locator('button[type="submit"], button').filter({ hasText: /提交|保存|确认/ }).first();
      if ((await submitBtn.count()) > 0 && (await submitBtn.isVisible())) {
        await submitBtn.click({ timeout: 2000 }).catch(() => {});
        return 'click-primary-submit';
      }
      return 'skipped-no-submit-button';
    });

    await recordStep('reset', async () => {
      await page.goto(resolvedUrl, { waitUntil: 'networkidle', timeout: 20000 });
      return 'reload-initial-route';
    });
  } finally {
    await browser.close();
  }

  const bundle = {
    tool: 'mine-h5-states',
    schema: 'demo-factory.trace-bundle.v1',
    name,
    viewport: { width: 390, height: 844, deviceScaleFactor: 2 },
    capturedAt: new Date().toISOString(),
    brandAssetsStripped: true,
    copyStripped: true,
    totalDurationMs: Date.now() - t0,
    states
  };

  const finalOutDir = outDir || path.join(process.cwd(), 'artifacts/design-miner', name);
  fs.mkdirSync(finalOutDir, { recursive: true });
  const bundlePath = path.join(finalOutDir, 'trace-bundle.json');
  fs.writeFileSync(bundlePath, JSON.stringify(bundle, null, 2), 'utf8');
  return { bundlePath, bundle };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  const args = process.argv.slice(2);
  const nameIdx = args.indexOf('--name');
  const positional = args.filter((arg, idx) => arg !== '--name' && (nameIdx < 0 || idx !== nameIdx + 1) && !arg.startsWith('--'));
  const target = positional[0] || 'apps/h5-mobile/dist';
  const name = nameIdx >= 0 ? args[nameIdx + 1] : (positional[1] || 'h5-mobile');
  runH5StateMine({ target, name })
    .then(({ bundlePath, bundle }) => {
      console.log(JSON.stringify({ bundlePath, states: bundle.states.length, totalDurationMs: bundle.totalDurationMs }, null, 2));
    })
    .catch((err) => {
      console.error(err.message || String(err));
      process.exit(1);
    });
}
