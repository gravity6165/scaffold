import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import {
  checkEntityDepth,
  checkGlobalUniqueness,
  checkRbacInvariant,
  checkRuntimeRbacSource,
  checkStateMachineReachability
} from './verify-formal-invariants.mjs';
import {
  buildGapReport,
  createGapEntry,
  parseJsonCliFlags,
  writeGapReport
} from './lib/gate-gap-report.mjs';

const root = process.cwd();
const args = process.argv.slice(2);
const runSelfTest = args.includes('--self-test') || args.includes('--benchmark');
const skipMissingDist = args.includes('--skip-missing-dist');
const outIdx = args.indexOf('--out');
const outFile = outIdx >= 0 ? args[outIdx + 1] : null;
const { jsonStdout, jsonOut } = parseJsonCliFlags(args);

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

export function evaluateDomSnapshot(snapshot) {
  const findings = [];
  const route = snapshot.route || '/';
  for (const el of snapshot.elements || []) {
    const selector = el.selector || 'unknown';
    if (el.borderWidthPx > 0 && el.parentBorderWidthPx > 0 && el.isEmptyStateContainer) {
      findings.push({
        rule: 'nested-double-border',
        route,
        selector,
        reason: `Empty state container has border ${el.borderWidthPx}px inside bordered parent ${el.parentBorderWidthPx}px`
      });
    }
    if (el.isMonoId && el.fontSizePx && el.fontSizePx !== 12) {
      findings.push({
        rule: 'mono-size-drift',
        route,
        selector,
        reason: `Monospace ID font-size ${el.fontSizePx}px drifts from 12px standard`
      });
    }
    if (el.required && el.kind === 'form-label' && !String(el.text || '').includes('*')) {
      findings.push({
        rule: 'missing-required-asterisk',
        route,
        selector,
        reason: `Required form label "${el.text || ''}" missing asterisk indicator`
      });
    }
    if (el.kind === 'meta-row' && /•\s*(?:-|—|$)/.test(String(el.text || '').trim())) {
      findings.push({
        rule: 'empty-meta-bullet',
        route,
        selector,
        reason: `Meta row contains empty placeholder bullet "${el.text || ''}"`
      });
    }
  }
  if (snapshot.surface === 'h5' && snapshot.scrollWidth > snapshot.viewportWidth + 1) {
    findings.push({
      rule: 'h5-horizontal-overflow',
      route,
      selector: 'document.documentElement',
      reason: `H5 horizontal overflow ${snapshot.scrollWidth}px > ${snapshot.viewportWidth}px`
    });
  }
  if (snapshot.pageErrors && snapshot.pageErrors.length > 0) {
    for (const err of snapshot.pageErrors) {
      findings.push({
        rule: 'runtime-pageerror',
        route,
        selector: 'window',
        reason: err
      });
    }
  }
  return {
    target: `dom:${snapshot.surface || 'pc'}:${route}`,
    status: findings.length === 0 ? 'PASS' : 'FAIL',
    findings
  };
}

export function evaluateBlueprintContract(bp, label) {
  const findings = [];
  for (const [rule, errs] of [
    ['entity-depth', checkEntityDepth(bp, label)],
    ['rbac-fail-closed', checkRbacInvariant(bp, label)],
    ['state-machine', checkStateMachineReachability(bp, label)],
    ['uniqueness-and-tile-parity', checkGlobalUniqueness(bp, label)]
  ]) {
    for (const reason of errs) {
      findings.push({ rule, route: label, selector: rule, reason });
    }
  }
  return {
    target: `blueprint:${label}`,
    status: findings.length === 0 ? 'PASS' : 'FAIL',
    findings
  };
}

function evaluateRbacSourceFile(enginePath) {
  const errs = checkRuntimeRbacSource(enginePath);
  return {
    target: `source:${path.basename(enginePath)}`,
    status: errs.length === 0 ? 'PASS' : 'FAIL',
    findings: errs.map((reason) => ({
      rule: 'rbac-fail-open',
      route: enginePath,
      selector: 'canRolePerformEntityAction/canRoleViewEntity',
      reason
    }))
  };
}

function attachStaticRoute(context, staticDir, originHost) {
  return context.route(`http://${originHost}/**`, async (route) => {
    const url = new URL(route.request().url());
    let relPath = decodeURIComponent(url.pathname);
    if (relPath === '/') relPath = '/index.html';
    let filePath = path.join(staticDir, relPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    } else if (!fs.existsSync(filePath) && !path.extname(filePath)) {
      const htmlCandidate = path.join(staticDir, `${relPath.replace(/\/$/, '')}/index.html`);
      if (fs.existsSync(htmlCandidate)) {
        filePath = htmlCandidate;
      } else {
        filePath = path.join(staticDir, 'index.html');
      }
    }
    if (!fs.existsSync(filePath)) {
      await route.fulfill({ status: 404, body: 'Not found' });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    await route.fulfill({
      status: 200,
      contentType: MIME[ext] || 'application/octet-stream',
      body: fs.readFileSync(filePath)
    });
  });
}

async function runLivePlaywrightDomAudit() {
  const pcOut = path.join(root, 'apps/pc-admin/out');
  const h5Dist = path.join(root, 'apps/h5-mobile/dist');
  const missing = [];
  if (!fs.existsSync(pcOut)) missing.push(`apps/pc-admin/out (${pcOut})`);
  if (!fs.existsSync(h5Dist)) missing.push(`apps/h5-mobile/dist (${h5Dist})`);
  if (missing.length > 0) {
    if (!skipMissingDist) {
      throw new Error(
        `Missing required build output(s) for live DOM audit: ${missing.join(', ')}. ` +
        `Build PC/H5 first or pass --skip-missing-dist to explicitly opt out.`
      );
    }
    console.warn(`WARN run-autonomous-critic: --skip-missing-dist active; skipping missing ${missing.join(', ')}`);
  }

  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({ headless: true, executablePath });
  const scorecards = [];

  try {
    if (fs.existsSync(pcOut)) {
      const pcCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await attachStaticRoute(pcCtx, pcOut, 'pc.demo.local');
      const pcRoutes = ['/', '/users/', '/templates/list-table/', '/templates/wizard/'];
      for (const r of pcRoutes) {
        const page = await pcCtx.newPage();
        const pageErrors = [];
        page.on('pageerror', (err) => pageErrors.push(err.message));
        await page.goto(`http://pc.demo.local${r}`, { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(300);
        const snap = await page.evaluate(() => {
          const elements = [];
          for (const el of document.querySelectorAll('[data-testid*="empty"], .empty-state')) {
            const st = window.getComputedStyle(el);
            const parent = el.parentElement;
            const pst = parent ? window.getComputedStyle(parent) : null;
            elements.push({
              selector: el.getAttribute('data-testid') || el.className.toString().slice(0, 40),
              isEmptyStateContainer: true,
              borderWidthPx: parseFloat(st.borderTopWidth) || 0,
              parentBorderWidthPx: pst ? parseFloat(pst.borderTopWidth) || 0 : 0
            });
          }
          for (const el of document.querySelectorAll('.font-mono[data-testid*="id"], td.font-mono')) {
            const st = window.getComputedStyle(el);
            const txt = (el.textContent || '').trim();
            if (txt && /^[A-Z]{2,5}-\d/.test(txt)) {
              elements.push({
                selector: el.getAttribute('data-testid') || 'td.font-mono',
                isMonoId: true,
                fontSizePx: Math.round(parseFloat(st.fontSize) || 0)
              });
            }
          }
          return {
            viewportWidth: window.innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            elements
          };
        });
        scorecards.push(evaluateDomSnapshot({ surface: 'pc', route: r, pageErrors, ...snap }));
        await page.close();
      }
      await pcCtx.close();
    }

    if (fs.existsSync(h5Dist)) {
      const h5Ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await attachStaticRoute(h5Ctx, h5Dist, 'h5.demo.local');
      const page = await h5Ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));
      await page.goto('http://h5.demo.local/', { waitUntil: 'networkidle', timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(300);
      const snap = await page.evaluate(() => {
        const elements = [];
        for (const el of document.querySelectorAll('[data-testid*="empty"], .empty-state')) {
          const st = window.getComputedStyle(el);
          const parent = el.parentElement;
          const pst = parent ? window.getComputedStyle(parent) : null;
          elements.push({
            selector: el.getAttribute('data-testid') || 'empty-state',
            isEmptyStateContainer: true,
            borderWidthPx: parseFloat(st.borderTopWidth) || 0,
            parentBorderWidthPx: pst ? parseFloat(pst.borderTopWidth) || 0 : 0
          });
        }
        return {
          viewportWidth: window.innerWidth,
          scrollWidth: document.documentElement.scrollWidth,
          elements
        };
      });
      scorecards.push(evaluateDomSnapshot({ surface: 'h5', route: '/', pageErrors, ...snap }));
      await page.close();
      await h5Ctx.close();
    }
  } finally {
    await browser.close();
  }
  return scorecards;
}

function buildSeededMutationBenchmark() {
  const cleanBp = {
    entities: [
      {
        id: 'order_doc',
        shortName: '订单',
        idPrefix: 'ORD',
        fields: [
          { name: 'id' },
          { name: 'code' },
          { name: 'title' },
          { name: 'amount' },
          { name: 'status' },
          { name: 'owner' }
        ]
      },
      {
        id: 'customer',
        shortName: '客户',
        idPrefix: 'CUS',
        fields: [
          { name: 'id' },
          { name: 'code' },
          { name: 'name' },
          { name: 'phone' },
          { name: 'region' },
          { name: 'tier' }
        ]
      }
    ],
    rolesPermissions: {
      viewer: { entities: { order_doc: ['read'], customer: ['read'] } }
    },
    stateMachines: [
      {
        entity: 'order_doc',
        initialState: 'created',
        states: ['created', 'paid', 'shipped', 'cancelled'],
        transitions: [
          { from: 'created', to: 'paid' },
          { from: 'paid', to: 'shipped' },
          { from: 'created', to: 'cancelled' }
        ]
      }
    ],
    mobileBindings: [{ id: 'm-home', route: '/' }, { id: 'm-order', route: '/order' }],
    mobileWorkbenchTiles: [{ tileId: 't1', label: '订单', targetRoute: '/order' }]
  };

  const cleanDom = {
    surface: 'h5',
    route: '/messages',
    viewportWidth: 390,
    scrollWidth: 390,
    elements: [
      { selector: '.empty-state', isEmptyStateContainer: true, borderWidthPx: 0, parentBorderWidthPx: 0 },
      { selector: '.record-id', isMonoId: true, fontSizePx: 12 },
      { selector: 'label[for=title]', kind: 'form-label', required: true, text: '单据标题 *' },
      { selector: '.meta-line', kind: 'meta-row', text: '2026-12-26 • 张伟' }
    ]
  };

  const tmpFailOpenPath = path.join(os.tmpdir(), `critic-fail-open-${process.pid}.tsx`);
  const failOpenSource = [
    'export function canRolePerformEntityAction(permissionsConfig: unknown) {',
    '  if (!Array.isArray(permissionsConfig)) { return true; }',
    '  return false;',
    '}',
    'export function canRoleViewEntity(permissionsConfig: unknown) {',
    '  if (!Array.isArray(permissionsConfig)) { return true; }',
    '  return false;',
    '}'
  ].join('\n');

  const mutations = [
    {
      id: 'nested-double-border',
      split: 'dev',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: '.empty-box', isEmptyStateContainer: true, borderWidthPx: 1, parentBorderWidthPx: 1 }]
      })
    },
    {
      id: 'mono-size-drift',
      split: 'dev',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: '.id-cell', isMonoId: true, fontSizePx: 14 }]
      })
    },
    {
      id: 'missing-required-asterisk',
      split: 'dev',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: 'label[for=amt]', kind: 'form-label', required: true, text: '申请金额' }]
      })
    },
    {
      id: 'empty-meta-bullet',
      split: 'test',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        elements: [{ selector: '.meta', kind: 'meta-row', text: '2026-12-26 • -' }]
      })
    },
    {
      id: 'h5-horizontal-overflow',
      split: 'test',
      run: () => evaluateDomSnapshot({
        ...cleanDom,
        scrollWidth: 448
      })
    },
    {
      id: 'prefix-collision',
      split: 'dev',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        entities: [
          { ...cleanBp.entities[0], idPrefix: 'DUP' },
          { ...cleanBp.entities[1], idPrefix: 'DUP' }
        ]
      }, 'mut-prefix')
    },
    {
      id: 'shallow-entity-stub',
      split: 'dev',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        entities: [{ id: 'tiny', shortName: '简', fields: [{ name: 'id' }, { name: 'name' }] }]
      }, 'mut-shallow')
    },
    {
      id: 'rbac-fail-open-source',
      split: 'test',
      run: () => {
        fs.writeFileSync(tmpFailOpenPath, failOpenSource, 'utf8');
        try {
          return evaluateRbacSourceFile(tmpFailOpenPath);
        } finally {
          if (fs.existsSync(tmpFailOpenPath)) fs.unlinkSync(tmpFailOpenPath);
        }
      }
    },
    {
      id: 'cloned-state-machine',
      split: 'test',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        stateMachines: [{
          entity: 'order_doc',
          initialState: 'draft',
          states: ['draft', 'pending_approval', 'approved', 'rejected'],
          transitions: [
            { from: 'draft', to: 'pending_approval' },
            { from: 'pending_approval', to: 'approved' },
            { from: 'pending_approval', to: 'rejected' }
          ]
        }]
      }, 'mut-sm')
    },
    {
      id: 'orphaned-h5-tile',
      split: 'test',
      run: () => evaluateBlueprintContract({
        ...cleanBp,
        mobileWorkbenchTiles: [{ tileId: 't-bad', label: 'Ghost', targetRoute: '/nonexistent' }]
      }, 'mut-tile')
    }
  ];

  const controls = [
    { id: 'clean-blueprint', split: 'dev', run: () => evaluateBlueprintContract(cleanBp, 'control-bp') },
    { id: 'clean-dom', split: 'dev', run: () => evaluateDomSnapshot(cleanDom) },
    {
      id: 'clean-live-rbac-source',
      split: 'test',
      run: () => evaluateRbacSourceFile(path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'))
    }
  ];

  return { mutations, controls };
}

export function computeCalibrationMetrics(mutResults, ctrlResults, minSample = 20) {
  const totalMutations = mutResults.length;
  const totalControls = ctrlResults.length;
  const tp = mutResults.filter((r) => r.status === 'FAIL').length;
  const fn = totalMutations - tp;
  const fp = ctrlResults.filter((r) => r.status === 'FAIL').length;
  const tn = totalControls - fp;
  const tprPct = totalMutations > 0 ? Number(((tp / totalMutations) * 100).toFixed(1)) : 0;
  const tnrPct = totalControls > 0 ? Number(((tn / totalControls) * 100).toFixed(1)) : 0;
  const fpRatePct = totalControls > 0 ? Number(((fp / totalControls) * 100).toFixed(1)) : 0;
  const lowPowerPos = totalMutations < minSample;
  const lowPowerNeg = totalControls < minSample;
  const powerStatus = lowPowerPos || lowPowerNeg ? 'LOW_POWER' : 'ADEQUATE';
  return {
    totalMutations,
    caughtMutations: tp,
    missedMutations: fn,
    tprPct,
    recallPct: tprPct,
    totalControls,
    trueNegatives: tn,
    falsePositives: fp,
    tnrPct,
    fpRatePct,
    minSample,
    lowPowerPos,
    lowPowerNeg,
    powerStatus
  };
}

function runBenchmark() {
  const { mutations, controls } = buildSeededMutationBenchmark();
  const mutResults = mutations.map((m) => ({ id: m.id, split: m.split || 'dev', ...m.run() }));
  const ctrlResults = controls.map((c) => ({ id: c.id, split: c.split || 'dev', ...c.run() }));

  const overall = computeCalibrationMetrics(mutResults, ctrlResults);
  const dev = computeCalibrationMetrics(
    mutResults.filter((r) => r.split === 'dev'),
    ctrlResults.filter((r) => r.split === 'dev')
  );
  const test = computeCalibrationMetrics(
    mutResults.filter((r) => r.split === 'test'),
    ctrlResults.filter((r) => r.split === 'test')
  );

  const report = {
    mode: 'benchmark',
    tier: 'tier-1-deterministic-static-plus-dom-rules',
    timestamp: new Date().toISOString(),
    ...overall,
    splits: { dev, test },
    status: overall.tprPct >= 90 && overall.falsePositives === 0 ? 'PASS' : 'FAIL',
    results: [...mutResults, ...ctrlResults]
  };

  if (outFile) {
    fs.mkdirSync(path.dirname(path.resolve(root, outFile)), { recursive: true });
    fs.writeFileSync(path.resolve(root, outFile), JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  console.log(
    `CRITIC BENCHMARK ${report.status} [${overall.powerStatus}]: TPR=${overall.caughtMutations}/${overall.totalMutations} (${overall.tprPct}%), TNR=${overall.trueNegatives}/${overall.totalControls} (${overall.tnrPct}%), dev(TPR=${dev.tprPct}%,TNR=${dev.tnrPct}%,${dev.powerStatus}), test(TPR=${test.tprPct}%,TNR=${test.tnrPct}%,${test.powerStatus})`
  );
  if (report.status !== 'PASS') process.exit(1);
}

async function runBaselineAudit() {
  const staticCards = [];
  for (const relDir of ['blueprints', 'overnight-lab/blind-tests']) {
    const absDir = path.join(root, relDir);
    if (!fs.existsSync(absDir)) continue;
    for (const f of fs.readdirSync(absDir).filter((x) => x.endsWith('.blueprint.json')).sort()) {
      const bp = JSON.parse(fs.readFileSync(path.join(absDir, f), 'utf8'));
      staticCards.push(evaluateBlueprintContract(bp, `${relDir}/${f}`));
    }
  }
  staticCards.push(
    evaluateRbacSourceFile(path.join(root, 'apps/pc-admin/src/components/runtime/UniversalSurfaceEngine.tsx'))
  );

  const domCards = await runLivePlaywrightDomAudit();
  const allCards = [...staticCards, ...domCards];
  const failed = allCards.filter((s) => s.status === 'FAIL');

  const report = {
    mode: 'baseline',
    tier: 'tier-1-deterministic-static-plus-playwright-dom',
    timestamp: new Date().toISOString(),
    staticTargets: staticCards.length,
    staticPassed: staticCards.filter((s) => s.status === 'PASS').length,
    domTargets: domCards.length,
    domPassed: domCards.filter((s) => s.status === 'PASS').length,
    totalTargets: allCards.length,
    passedTargets: allCards.length - failed.length,
    failedTargets: failed.length,
    status: failed.length === 0 ? 'PASS' : 'FAIL',
    scorecards: allCards
  };

  const criticGaps = [];
  for (const s of failed) {
    for (const f of s.findings || []) {
      criticGaps.push(
        createGapEntry({
          gate: 'run-autonomous-critic',
          type: 'failed',
          location: f.route ? `${s.target} (${f.route})` : String(s.target),
          check: String(f.rule || 'critic-rule'),
          status: 'suspected_bug',
          detail: `${f.selector || ''}: ${f.reason || ''}`.trim()
        })
      );
    }
  }
  const gapReport = buildGapReport({
    tool: 'run-autonomous-critic',
    mode: 'baseline',
    results: allCards.map((c) => ({
      gate: String(c.target),
      status: c.status === 'PASS' ? 'passed' : 'failed',
      findingsCount: (c.findings || []).length
    })),
    gaps: criticGaps,
    meta: {
      staticPassed: report.staticPassed,
      staticTargets: report.staticTargets,
      domPassed: report.domPassed,
      domTargets: report.domTargets
    }
  });
  report.gapReport = gapReport;

  if (outFile) {
    fs.mkdirSync(path.dirname(path.resolve(root, outFile)), { recursive: true });
    fs.writeFileSync(path.resolve(root, outFile), JSON.stringify(report, null, 2) + '\n', 'utf8');
  }
  const gapJson = writeGapReport(gapReport, jsonOut);
  if (jsonStdout) {
    process.stdout.write(gapJson);
    if (failed.length > 0) process.exit(1);
    return;
  }
  console.log(
    `CRITIC BASELINE ${report.status}: static=${report.staticPassed}/${report.staticTargets}, liveDom=${report.domPassed}/${report.domTargets} (${domCards.map((d) => d.target).join(', ')})`
  );
  if (failed.length > 0) {
    for (const s of failed) {
      for (const f of s.findings) {
        console.error(`  FAIL ${s.target} [${f.rule}] ${f.selector}: ${f.reason}`);
      }
    }
    process.exit(1);
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  if (runSelfTest) {
    runBenchmark();
  } else {
    await runBaselineAudit();
  }
}
