import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  detectRuntimeCrashMarkers,
  detectRawEnglishKeyLeak,
  evaluateLivePageHealth,
  evaluateRollbackCircuitBreaker
} from './lib/live-smoke-oracle.mjs';

const __filename = fileURLToPath(import.meta.url);

const DEFAULT_CANARY_SLUGS = [
  'auto-parts-mes',
  'biopharma-gmp-release',
  'aviation-mro-fleet',
  'central-kitchen-food-safety',
  'expo-venue-booth-safety'
];

function parseArgs(argv) {
  const opts = {
    baseUrl: 'https://scaffold-preview.pages.dev',
    expectedSha: '',
    waitTimeoutSec: 90,
    retryDelaySec: 20,
    canaryCount: 5,
    reportOut: '',
    selfTest: false
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--self-test') opts.selfTest = true;
    else if (a === '--base-url' && argv[i + 1]) opts.baseUrl = argv[++i].replace(/\/+$/, '');
    else if (a === '--expected-sha' && argv[i + 1]) opts.expectedSha = argv[++i].trim();
    else if (a === '--wait-timeout-sec' && argv[i + 1]) opts.waitTimeoutSec = Number(argv[++i]) || 90;
    else if (a === '--retry-delay-sec' && argv[i + 1]) opts.retryDelaySec = Number(argv[++i]) || 20;
    else if (a === '--canary-count' && argv[i + 1]) opts.canaryCount = Number(argv[++i]) || 5;
    else if (a === '--report-out' && argv[i + 1]) opts.reportOut = argv[++i];
  }
  return opts;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForBuildSha(baseUrl, expectedSha, timeoutSec) {
  const metaUrl = `${baseUrl}/build-meta.json`;
  const deadline = Date.now() + timeoutSec * 1000;
  let lastMeta = null;
  let lastErr = '';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${metaUrl}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const meta = await res.json();
        lastMeta = meta;
        if (!expectedSha || String(meta.buildSha || '').startsWith(expectedSha.slice(0, 7))) {
          return { ok: true, meta };
        }
      } else {
        lastErr = `HTTP ${res.status}`;
      }
    } catch (err) {
      lastErr = err.message;
    }
    await sleep(5000);
  }
  return {
    ok: false,
    meta: lastMeta,
    error: `buildSha convergence timeout (${timeoutSec}s): expected=${expectedSha} last=${lastMeta?.buildSha || lastErr}`
  };
}

async function sweepHttp200(baseUrl, slugs) {
  const paths = ['/', '/evidence.html', '/scaffold-templates/', '/scaffold-templates/h5/'];
  for (const slug of slugs) {
    paths.push(`/${slug}/`);
    paths.push(`/${slug}/h5/`);
  }
  const failures = [];
  const batchSize = 8;
  for (let i = 0; i < paths.length; i += batchSize) {
    const chunk = paths.slice(i, i + batchSize);
    const results = await Promise.all(
      chunk.map(async (p) => {
        try {
          const res = await fetch(`${baseUrl}${p}`, { redirect: 'follow' });
          return { path: p, status: res.status };
        } catch (err) {
          return { path: p, status: 0, error: err.message };
        }
      })
    );
    for (const r of results) {
      if (r.status !== 200) {
        failures.push(r);
      }
    }
  }
  return { ok: failures.length === 0, checked: paths.length, failures };
}

async function runCanaryBrowserChecks(baseUrl, slugs, canaryCount) {
  const { chromium } = await import('playwright-core');
  const preferred = DEFAULT_CANARY_SLUGS.filter((s) => slugs.includes(s));
  const remaining = slugs.filter((s) => !preferred.includes(s));
  const canaries = [...preferred, ...remaining].slice(0, canaryCount);

  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const slug of canaries) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('pageerror', (err) => consoleErrors.push(err.message));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      const homeUrl = `${baseUrl}/${slug}/`;
      const resp = await page.goto(homeUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(800);
      const homeMetrics = await page.evaluate(() => {
        const root = document.querySelector('main') || document.body;
        const rect = root ? root.getBoundingClientRect() : { height: 0 };
        return {
          bodyText: document.body?.innerText || '',
          rootHeight: Math.round(rect.height || 0)
        };
      });
      const homeHealth = evaluateLivePageHealth({
        httpStatus: resp?.status() || 0,
        bodyText: homeMetrics.bodyText,
        rootHeight: homeMetrics.rootHeight,
        routePath: `/${slug}/`
      });
      if (consoleErrors.length > 0) {
        homeHealth.ok = false;
        homeHealth.failures.push(`console_errors:${consoleErrors.slice(0, 3).join(' | ')}`);
      }
      results.push({ slug, stage: 'home', ...homeHealth });

      const navHref = await page.evaluate((s) => {
        const links = Array.from(document.querySelectorAll('aside a[href], nav a[href]'));
        for (const a of links) {
          const href = a.getAttribute('href') || '';
          if (!href || href.includes('/dashboard') || href.includes('/approvals') || href === `/${s}/` || href === '/') {
            continue;
          }
          return href;
        }
        return '';
      }, slug);

      if (navHref) {
        const listUrl = new URL(navHref, homeUrl).toString();
        const listResp = await page.goto(listUrl, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(600);
        const createBtn = page.locator('button').filter({ hasText: /新增|新建|发起|登记/ }).first();
        if ((await createBtn.count()) > 0) {
          await createBtn.click();
          await page.waitForTimeout(700);
          const formMetrics = await page.evaluate(() => {
            const root = document.querySelector('main') || document.body;
            const rect = root ? root.getBoundingClientRect() : { height: 0 };
            const inputs = document.querySelectorAll('input:not([type="hidden"]), textarea, select, [role="textbox"], [role="combobox"]');
            return {
              bodyText: document.body?.innerText || '',
              rootHeight: Math.round(rect.height || 0),
              textboxesCount: inputs.length
            };
          });
          const formHealth = evaluateLivePageHealth({
            httpStatus: listResp?.status() || 200,
            bodyText: formMetrics.bodyText,
            rootHeight: formMetrics.rootHeight,
            routePath: `${navHref}#create`,
            isCreateForm: true,
            textboxesCount: formMetrics.textboxesCount
          });
          results.push({ slug, stage: 'create_form', ...formHealth });
        }
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const failures = results.filter((r) => !r.ok);
  return { ok: failures.length === 0, canaries, results, failures };
}

async function runSingleSmokePass(opts) {
  const convergence = await waitForBuildSha(opts.baseUrl, opts.expectedSha, opts.waitTimeoutSec);
  if (!convergence.ok) {
    return { ok: false, phase: 'convergence', convergence };
  }
  const slugs = Array.isArray(convergence.meta?.slugs) && convergence.meta.slugs.length > 0
    ? convergence.meta.slugs
    : DEFAULT_CANARY_SLUGS;
  const httpSweep = await sweepHttp200(opts.baseUrl, slugs);
  if (!httpSweep.ok) {
    return { ok: false, phase: 'http_sweep', convergence, httpSweep };
  }
  const browserCheck = await runCanaryBrowserChecks(opts.baseUrl, slugs, opts.canaryCount);
  return {
    ok: browserCheck.ok,
    phase: browserCheck.ok ? 'passed' : 'canary_browser',
    convergence,
    httpSweep,
    browserCheck
  };
}

function runSelfTest() {
  const cases = [];

  const crashRes = evaluateLivePageHealth({
    httpStatus: 200,
    bodyText: '页面加载异常 请尝试重新加载当前页面 Minified React error #300',
    rootHeight: 620,
    routePath: '/auto-parts-mes/shift-reports/',
    isCreateForm: true,
    textboxesCount: 0
  });
  cases.push({
    name: 'RED crash oracle rejects React #300 ErrorBoundary + 0 inputs',
    ok: !crashRes.ok
      && crashRes.failures.some((f) => f.startsWith('runtime_crash:'))
      && crashRes.failures.some((f) => f.startsWith('create_form_missing_inputs:'))
  });

  const blankRes = evaluateLivePageHealth({
    httpStatus: 200,
    bodyText: '生产工单',
    rootHeight: 40,
    routePath: '/auto-parts-mes/'
  });
  cases.push({
    name: 'RED blank page detector rejects rootHeight <= 200',
    ok: !blankRes.ok && blankRes.failures.some((f) => f.startsWith('blank_or_collapsed_root:'))
  });

  const leakRes = evaluateLivePageHealth({
    httpStatus: 200,
    bodyText: '工序报工 状态 pending_approval 关联 workOrderId',
    rootHeight: 800,
    routePath: '/auto-parts-mes/shift-reports/'
  });
  cases.push({
    name: 'RED raw English key detector catches snake_case and camelCase leaks',
    ok: !leakRes.ok && leakRes.failures.some((f) => f.startsWith('raw_english_key_leak:'))
  });

  const greenRes = evaluateLivePageHealth({
    httpStatus: 200,
    bodyText: '工序报工单 工单编号 WO-2026-001 产线 A1 合格数量 120 提交保存',
    rootHeight: 860,
    routePath: '/auto-parts-mes/shift-reports/#create',
    isCreateForm: true,
    textboxesCount: 4
  });
  cases.push({
    name: 'GREEN live health check accepts healthy Chinese create form',
    ok: greenRes.ok && greenRes.failures.length === 0
  });

  const sameShaCb = evaluateRollbackCircuitBreaker({
    failedSha: 'abc1234',
    lastRollbackSha: 'abc1234',
    lastRollbackIso: '2026-12-29T00:00:00Z',
    nowMs: Date.parse('2026-12-30T00:00:00Z')
  });
  cases.push({
    name: 'RED circuit breaker blocks duplicate rollback for same SHA',
    ok: !sameShaCb.allowRollback && sameShaCb.reason === 'same_sha_already_rolled_back'
  });

  const cooldownCb = evaluateRollbackCircuitBreaker({
    failedSha: 'def5678',
    lastRollbackSha: 'abc1234',
    lastRollbackIso: '2026-12-30T06:00:00Z',
    nowMs: Date.parse('2026-12-30T06:15:00Z')
  });
  cases.push({
    name: 'RED circuit breaker blocks rollback inside 30-min cooldown window',
    ok: !cooldownCb.allowRollback && cooldownCb.reason === 'cooldown_active'
  });

  const allowedCb = evaluateRollbackCircuitBreaker({
    failedSha: 'def5678',
    lastRollbackSha: 'abc1234',
    lastRollbackIso: '2026-12-30T05:00:00Z',
    nowMs: Date.parse('2026-12-30T06:00:00Z')
  });
  cases.push({
    name: 'GREEN circuit breaker allows rollback after 30-min cooldown on new SHA',
    ok: allowedCb.allowRollback && allowedCb.reason === 'allowed'
  });

  let failed = 0;
  for (const c of cases) {
    console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}`);
    if (!c.ok) failed += 1;
  }
  if (failed > 0) process.exit(1);
  console.log(`verify-live-smoke self-test passed: ${cases.length}/${cases.length}`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) {
    runSelfTest();
    return;
  }
  let attempt1 = await runSingleSmokePass(opts);
  let finalReport = { attempts: [attempt1], ok: attempt1.ok };
  if (!attempt1.ok) {
    console.error(`First live smoke pass failed (${attempt1.phase}); waiting ${opts.retryDelaySec}s before 1 retry...`);
    await sleep(opts.retryDelaySec * 1000);
    const attempt2 = await runSingleSmokePass(opts);
    finalReport = { attempts: [attempt1, attempt2], ok: attempt2.ok };
  }
  if (opts.reportOut) {
    fs.mkdirSync(path.dirname(opts.reportOut), { recursive: true });
    fs.writeFileSync(opts.reportOut, JSON.stringify(finalReport, null, 2), 'utf8');
  }
  if (!finalReport.ok) {
    console.error('LIVE SMOKE FAILED AFTER RETRY:', JSON.stringify(finalReport.attempts.at(-1), null, 2));
    process.exit(1);
  }
  console.log(`LIVE SMOKE PASSED (${finalReport.attempts.length} attempt(s))`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
