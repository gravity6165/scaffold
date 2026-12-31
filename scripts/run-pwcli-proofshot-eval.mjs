import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  detectH5Issue80Leaks,
  detectLeakedEnglishStatusTokens,
  detectRuntimeCrashMarkers,
  ENGLISH_STATUS_LEAK_FIXTURES,
  evaluateCreateFormOpen,
  evaluateDetailViewOpen
} from './lib/live-smoke-oracle.mjs';
export { detectH5Issue80Leaks, detectLeakedEnglishStatusTokens, detectRuntimeCrashMarkers, evaluateCreateFormOpen, evaluateDetailViewOpen };
import {
  H5_STANDARD_ADMIN_ROUTES,
  buildViewportOverflowProbeExpression,
  checkCalendarDistribution,
  checkPendingApprovalCount,
  checkRouteNotFallback,
  checkSeedInvariants,
  checkViewportOverflow,
  detectInstanceDomain,
  discoverH5RoutesFromBundle,
  discoverStaticHtmlRoutes,
  findSeedFiles,
  normalizeFingerprint,
  parseSeedFile,
} from './lib/instance-domain-checks.mjs';
export { checkViewportOverflow };

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..');
const LOCK_SCRIPT = path.join(REPO_ROOT, 'scripts/verify-workflow-lock.mjs');
const FORM_THRESHOLDS_PATH = path.join(REPO_ROOT, 'contracts/form-container-thresholds.json');
const FORM_THRESHOLDS = JSON.parse(fs.readFileSync(FORM_THRESHOLDS_PATH, 'utf8'));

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
  '.txt': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
  const args = {
    instanceDir: '',
    url: '',
    outDir: '',
    label: 'instance',
    strict: true,
    selfTest: false,
    pwcliBin: '',
    proofshotMode: 'auto',
    video: false,
    maxRoutes: 10,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--instance' && argv[i + 1]) args.instanceDir = argv[++i];
    else if (a.startsWith('--instance=')) args.instanceDir = a.slice('--instance='.length);
    else if (a === '--url' && argv[i + 1]) args.url = argv[++i];
    else if (a.startsWith('--url=')) args.url = a.slice('--url='.length);
    else if (a === '--out' && argv[i + 1]) args.outDir = argv[++i];
    else if (a.startsWith('--out=')) args.outDir = a.slice('--out='.length);
    else if (a === '--label' && argv[i + 1]) args.label = argv[++i];
    else if (a.startsWith('--label=')) args.label = a.slice('--label='.length);
    else if (a === '--pwcli' && argv[i + 1]) args.pwcliBin = argv[++i];
    else if (a.startsWith('--pwcli=')) args.pwcliBin = a.slice('--pwcli='.length);
    else if (a === '--proofshot') args.proofshotMode = 'require';
    else if (a === '--no-proofshot') args.proofshotMode = 'off';
    else if (a === '--video') args.video = true;
    else if (a === '--max-routes' && argv[i + 1]) args.maxRoutes = Number(argv[++i]) || 10;
    else if (a === '--capture-only') args.strict = false;
    else if (a === '--self-test') args.selfTest = true;
  }
  return args;
}

function findExecutable(candidates) {
  for (const bin of candidates) {
    if (!bin) continue;
    if (path.isAbsolute(bin)) {
      if (fs.existsSync(bin)) return bin;
      continue;
    }
    try {
      const resolved = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (resolved) return resolved;
    } catch {
      continue;
    }
  }
  return '';
}

function findChromeExecutable() {
  return findExecutable(['/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', 'chromium', 'google-chrome']);
}

export function probeTooling(preferredPwcli = '') {
  const localPwcli = path.join(REPO_ROOT, 'node_modules/.bin/playwright-cli');
  const probePwcli = '/tmp/pwcli-probe/node_modules/.bin/playwright-cli';
  const pwcliBin = findExecutable([preferredPwcli, localPwcli, 'playwright-cli', probePwcli]);
  const proofshotBin = findExecutable([path.join(REPO_ROOT, 'node_modules/.bin/proofshot'), 'proofshot', '/tmp/pwcli-probe/node_modules/.bin/proofshot']);
  const agentBrowserBin = findExecutable(['agent-browser']);
  const ffmpegBin = findExecutable(['ffmpeg', '/usr/bin/ffmpeg']);

  let pwcliVersion = '';
  let pwcliOk = false;
  let pwcliReason = '';
  if (pwcliBin) {
    try {
      const out = execFileSync(pwcliBin, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 8000 }).trim();
      if (/requires Node\.js 20/i.test(out)) {
        pwcliReason = `node_version_incompatible:${process.version}`;
      } else {
        pwcliVersion = out.split('\n').pop().trim();
        pwcliOk = true;
      }
    } catch (err) {
      pwcliReason = err.message || 'pwcli_exec_failed';
    }
  } else {
    pwcliReason = 'playwright_cli_not_found';
  }

  let proofshotVersion = '';
  let proofshotOk = false;
  let proofshotReason = '';
  if (proofshotBin) {
    try {
      proofshotVersion = execFileSync(proofshotBin, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 8000 }).trim();
      if (agentBrowserBin) {
        proofshotOk = true;
      } else {
        proofshotReason = `missing_agent_browser_peer_dep (vm_node=${process.version}; agent-browser@0.45.1 requires node>=22)`;
      }
    } catch (err) {
      proofshotReason = err.message || 'proofshot_exec_failed';
    }
  } else {
    proofshotReason = 'proofshot_not_found';
  }

  return {
    nodeVersion: process.version,
    chromium: findChromeExecutable() || null,
    playwrightCli: { bin: pwcliBin || null, version: pwcliVersion || null, ready: pwcliOk, reason: pwcliReason || null },
    proofshot: {
      bin: proofshotBin || null,
      version: proofshotVersion || null,
      agentBrowser: agentBrowserBin || null,
      ffmpeg: ffmpegBin || null,
      ready: proofshotOk,
      reason: proofshotReason || null,
    },
  };
}

export function parseSnapshotRefs(yamlText) {
  const links = [];
  const buttons = [];
  const tabs = [];
  const textboxes = [];
  const lines = String(yamlText || '').split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const linkMatch = line.match(/-\s+link\s+"([^"]*)"\s+\[ref=([^\]]+)\]/);
    if (linkMatch) {
      let url = '';
      for (let j = i + 1; j < Math.min(i + 4, lines.length); j += 1) {
        const um = lines[j].match(/-\s+\/url:\s+(\S+)/);
        if (um) {
          url = um[1];
          break;
        }
        if (lines[j].match(/^\s*-\s+(?:link|button|tab|generic|navigation|heading)\b/)) break;
      }
      links.push({ label: linkMatch[1], ref: linkMatch[2], url });
      continue;
    }
    const btnMatch = line.match(/-\s+button\s+"([^"]*)"\s+\[ref=([^\]]+)\]/);
    if (btnMatch) {
      buttons.push({ label: btnMatch[1], ref: btnMatch[2] });
      continue;
    }
    const tabMatch = line.match(/-\s+tab\s+"([^"]*)"\s+\[ref=([^\]]+)\]/);
    if (tabMatch) {
      tabs.push({ label: tabMatch[1], ref: tabMatch[2] });
      continue;
    }
    const tbMatch = line.match(/-\s+textbox(?:\s+"([^"]*)")?\s+\[ref=([^\]]+)\]/);
    if (tbMatch) {
      textboxes.push({ label: tbMatch[1] || '', ref: tbMatch[2] });
    }
  }
  return { links, buttons, tabs, textboxes };
}

export function parseEvalJson(stdout) {
  const text = String(stdout || '').trim();
  const resultIdx = text.indexOf('### Result');
  const slice = resultIdx >= 0 ? text.slice(resultIdx + '### Result'.length).trim() : text;
  const resultSection = slice.split('\n### ')[0].trim();
  const fenced = resultSection.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced ? fenced[1].trim() : resultSection;
  try {
    const parsed = JSON.parse(candidate);
    if (typeof parsed === 'string') {
      return JSON.parse(parsed);
    }
    return parsed;
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function validateOverlayLayout(layout, thresholds = FORM_THRESHOLDS) {
  const errors = [];
  if (!layout || typeof layout !== 'object' || !layout.found) {
    return { ok: false, errors: ['dialog_not_found'] };
  }
  if (!layout.liveListBehind) {
    errors.push('live_list_missing_behind_backdrop');
  }
  if (!layout.backdropTranslucent) {
    errors.push('backdrop_not_translucent');
  }
  const cols = Number(layout.columnCount || 0);
  if (layout.formArchetype === 'drawer') {
    if (cols !== thresholds.drawer.defaultColumns) {
      errors.push(`drawer_columns_expected_${thresholds.drawer.defaultColumns}_got_${cols}`);
    }
  } else if (layout.formArchetype === 'modal') {
    if (cols !== thresholds.modal.defaultColumns) {
      errors.push(`modal_columns_expected_${thresholds.modal.defaultColumns}_got_${cols}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

function buildOverlayProbeExpression() {
  const fn = () => {
    const dialog = document.querySelector('[role="dialog"]');
    if (!dialog) return JSON.stringify({ found: false });
    const formArchetype = dialog.getAttribute('data-form-archetype') || '';
    const attrCols = Number(dialog.getAttribute('data-form-columns') || 0);
    const bg = getComputedStyle(dialog).backgroundColor || '';
    const alphaMatch = bg.match(/rgba\([^,]+,[^,]+,[^,]+,\s*([0-9.]+)\)/i);
    const alpha = alphaMatch ? Number(alphaMatch[1]) : 1;
    const cls = String(dialog.className || '');
    const backdropTranslucent = alpha < 1 || /bg-black\/\d+|backdrop-blur/.test(cls);
    const listCandidate = Array.from(document.querySelectorAll('table, [data-slot="data-table"], tbody tr')).find((el) => !dialog.contains(el));
    const liveListBehind = Boolean(listCandidate);
    const grids = Array.from(dialog.querySelectorAll('[class*="grid-cols"]')).filter((el) => getComputedStyle(el).display === 'grid');
    let columnCount = attrCols;
    if (!columnCount && grids.length > 0) {
      const tracks = getComputedStyle(grids[0]).gridTemplateColumns.trim().split(/\s+/).filter(Boolean);
      columnCount = tracks.length;
    }
    return JSON.stringify({
      found: true,
      formArchetype,
      liveListBehind,
      backdropTranslucent,
      columnCount,
      backdropBg: bg
    });
  };
  return fn.toString();
}

function extractMarkdownArtifactPath(stdout, kind, cwd) {
  const re = new RegExp(`\\[${kind}[^\\]]*\\]\\(([^)]+)\\)`, 'i');
  const m = String(stdout || '').match(re);
  if (!m) return '';
  return path.isAbsolute(m[1]) ? m[1] : path.resolve(cwd, m[1]);
}

export function extractSnapshotYaml(stdout, workDir, sinceMs = 0) {
  const text = String(stdout || '');
  const linked = extractMarkdownArtifactPath(text, 'Snapshot', workDir);
  if (linked && fs.existsSync(linked)) {
    const content = fs.readFileSync(linked, 'utf8');
    if (content.trim()) return { file: linked, yaml: content };
  }
  const snapIdx = text.indexOf('### Snapshot');
  const slice = snapIdx >= 0 ? text.slice(snapIdx + '### Snapshot'.length) : text;
  const fenced = slice.match(/```(?:yaml|yml)?\s*([\s\S]*?)\s*```/i);
  if (fenced && fenced[1].trim()) {
    return { file: linked || '', yaml: fenced[1].trim() };
  }
  if (/^\s*-\s+(?:link|button|tab|generic|navigation|heading|document|main)\b/m.test(slice)) {
    const raw = slice.split('\n### ')[0].trim();
    if (raw) return { file: linked || '', yaml: raw };
  }
  const dir = path.join(workDir, '.playwright-cli');
  if (fs.existsSync(dir)) {
    const candidates = fs.readdirSync(dir)
      .filter((f) => /\.(?:ya?ml)$/i.test(f))
      .map((f) => {
        const full = path.join(dir, f);
        return { full, mtimeMs: fs.statSync(full).mtimeMs };
      })
      .filter((entry) => sinceMs <= 0 || entry.mtimeMs >= sinceMs - 2000)
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    if (candidates.length > 0) {
      const content = fs.readFileSync(candidates[0].full, 'utf8');
      if (content.trim()) return { file: candidates[0].full, yaml: content };
    }
  }
  return { file: linked || '', yaml: '' };
}

async function clickButtonFresh(cli, pattern, stage, matcher = null) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const freshSnap = await cli.snapshot();
    const btn = matcher
      ? matcher(freshSnap.refs.buttons)
      : freshSnap.refs.buttons.find((b) => pattern.test(String(b.label || '').trim()));
    if (!btn) {
      return { clicked: false, btn: null, snap: freshSnap };
    }
    try {
      await cli.click(btn.ref);
      return { clicked: true, btn, snap: freshSnap };
    } catch (err) {
      const msg = String(err?.message || err);
      if (attempt === 0 && /Ref\s+e\d+\s+not found/i.test(msg)) {
        continue;
      }
      throw new Error(`${stage} click failed (label="${btn.label}" ref=${btn.ref}): ${msg}`);
    }
  }
  return { clicked: false, btn: null, snap: await cli.snapshot() };
}

function runCommandAsync(cmd, args, cwd, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`command_timeout: ${cmd} ${args.join(' ')}`));
    }, timeoutMs);
    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

function createPwcliClient({ bin, session, workDir, configPath }) {
  const run = async (subArgs, timeoutMs = 30000) => {
    const fullArgs = [`-s=${session}`, ...subArgs];
    const res = await runCommandAsync(bin, fullArgs, workDir, timeoutMs);
    if (res.code !== 0) {
      throw new Error(`playwright-cli failed (${res.code}): ${fullArgs.join(' ')}\n${res.stderr || res.stdout}`);
    }
    if (/### Error\b/.test(res.stdout)) {
      throw new Error(`playwright-cli error: ${res.stdout.trim()}`);
    }
    return res.stdout;
  };
  return {
    open: (url) => run([...(configPath ? [`--config=${configPath}`] : []), 'open', ...(url ? [url] : [])]),
    resize: (w, h) => run(['resize', String(w), String(h)]),
    goto: (url) => run(['goto', url]),
    click: (ref) => run(['click', ref]),
    fill: (ref, val) => run(['fill', ref, String(val)]),
    eval: (expr) => run(['eval', expr]),
    videoStart: () => run(['video-start']),
    videoStop: () => run(['video-stop']),
    async snapshot() {
      const startedAt = Date.now();
      const out = await run(['snapshot']);
      const extracted = extractSnapshotYaml(out, workDir, startedAt);
      return { stdout: out, file: extracted.file, yaml: extracted.yaml, refs: parseSnapshotRefs(extracted.yaml) };
    },
    async screenshot(destPath) {
      const out = await run(['screenshot']);
      const src = extractMarkdownArtifactPath(out, 'Screenshot', workDir);
      if (!src || !fs.existsSync(src)) {
        throw new Error(`screenshot_file_not_found: ${out}`);
      }
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.copyFileSync(src, destPath);
      return destPath;
    },
    async consoleErrors() {
      const out = await run(['console']);
      const file = extractMarkdownArtifactPath(out, 'Console', workDir);
      if (!file || !fs.existsSync(file)) return [];
      const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
      return lines.filter((l) => /\[ERROR\]|\bError\b/i.test(l) && !/favicon/i.test(l));
    },
    async close() {
      try {
        await run(['close'], 10000);
      } catch {
      }
    },
  };
}

function resolveStaticFile(distDir, reqPath, spaFallback) {
  let rel = decodeURIComponent(reqPath || '/');
  if (rel === '/') return path.join(distDir, 'index.html');
  let full = path.join(distDir, rel);
  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    const idx = path.join(full, 'index.html');
    if (fs.existsSync(idx)) return idx;
  }
  if (fs.existsSync(full) && fs.statSync(full).isFile()) return full;
  if (fs.existsSync(`${full}.html`)) return `${full}.html`;
  if (spaFallback) return path.join(distDir, 'index.html');
  return null;
}

async function startVirtualHostCdpBridge(pcOutDir, h5DistDir, port = 9340) {
  const { chromium } = await import('playwright-core');
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', `--remote-debugging-port=${port}`],
  });
  const cdp = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const ctx = cdp.contexts()[0];
  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    const isPc = u.hostname === 'pc.demo.local' && pcOutDir && fs.existsSync(pcOutDir);
    const isH5 = u.hostname === 'h5.demo.local' && h5DistDir && fs.existsSync(h5DistDir);
    if (!isPc && !isH5) return route.abort();
    const targetDir = isPc ? pcOutDir : h5DistDir;
    const file = resolveStaticFile(targetDir, u.pathname, isH5);
    if (!file || !fs.existsSync(file)) {
      return route.fulfill({ status: 404, contentType: 'text/plain; charset=utf-8', body: 'Not found' });
    }
    const ext = path.extname(file).toLowerCase();
    return route.fulfill({
      status: 200,
      contentType: MIME_TYPES[ext] || 'application/octet-stream',
      body: fs.readFileSync(file),
    });
  });
  return {
    cdpEndpoint: `http://127.0.0.1:${port}`,
    close: async () => {
      await cdp.close().catch(() => {});
      await browser.close().catch(() => {});
    },
  };
}

function runDomainChecks(instanceDir, record) {
  const domainKind = detectInstanceDomain(`${path.basename(instanceDir)} ${instanceDir}`);
  const seedFiles = findSeedFiles(instanceDir);
  record('seed_files_discovered', seedFiles.length > 0, `files=${seedFiles.length}`);
  for (const sf of seedFiles) {
    const label = path.relative(instanceDir, sf).replace(/\\/g, '/');
    try {
      const data = parseSeedFile(sf);
      const invErrors = checkSeedInvariants(data, domainKind);
      record(`seed_invariants:${label}`, invErrors.length === 0, invErrors.slice(0, 5).join(' | '));
      const pending = checkPendingApprovalCount(data);
      record(`seed_pending_approvals_present:${label}`, pending > 0, `pending=${pending}`);
    } catch (err) {
      record(`seed_json_valid:${label}`, false, err.message);
    }
  }
  return domainKind;
}

async function runEvaluation(args) {
  const tooling = probeTooling(args.pwcliBin);
  if (!tooling.playwrightCli.ready) {
    throw new Error(`@playwright/cli is not ready (${tooling.playwrightCli.reason}). On Node 18, pin @playwright/cli@0.1.0; on Node 20+, latest @playwright/cli works.`);
  }
  if (args.proofshotMode === 'require' && !tooling.proofshot.ready) {
    throw new Error(`ProofShot requested with --proofshot but not ready: ${tooling.proofshot.reason}`);
  }
  if (!args.instanceDir && !args.url) {
    throw new Error('Provide --instance <dir> or --url <http-url>');
  }

  const outDir = path.resolve(args.outDir || path.join(os.tmpdir(), `pwcli-eval-${args.label}-${Date.now()}`));
  fs.mkdirSync(outDir, { recursive: true });
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pwcli-session-'));
  const session = `eval-${args.label}-${process.pid}`.replace(/[^a-zA-Z0-9_-]/g, '-');

  const checks = [];
  const screenshots = [];
  const record = (name, ok, detail = '') => {
    checks.push({ name, ok: Boolean(ok), detail: String(detail || '') });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  };

  let domainKind = 'general';
  let pcOutDir = '';
  let h5DistDir = '';
  if (args.instanceDir) {
    const absInstance = path.resolve(args.instanceDir);
    pcOutDir = path.join(absInstance, 'apps/pc-admin/out');
    h5DistDir = path.join(absInstance, 'apps/h5-mobile/dist');
    if (!fs.existsSync(pcOutDir) && fs.existsSync(path.join(absInstance, 'index.html'))) {
      pcOutDir = absInstance;
    }
    domainKind = runDomainChecks(absInstance, record);
    record('pc_static_build_exists', fs.existsSync(path.join(pcOutDir, 'index.html')), pcOutDir);
  }

  let bridge = null;
  let configPath = '';
  let videoPath = '';
  const evidenceDir = path.join(workDir, '.playwright-cli');

  try {
    let baseUrl = args.url;
    if (!baseUrl) {
      const cdpPort = 9340 + (process.pid % 40);
      bridge = await startVirtualHostCdpBridge(pcOutDir, h5DistDir, cdpPort);
      configPath = path.join(workDir, 'pwcli.config.json');
      fs.writeFileSync(configPath, JSON.stringify({ browser: { cdpEndpoint: bridge.cdpEndpoint } }));
      baseUrl = 'http://pc.demo.local/';
    } else if (tooling.chromium) {
      configPath = path.join(workDir, 'pwcli.config.json');
      fs.writeFileSync(configPath, JSON.stringify({
        browser: {
          browserName: 'chromium',
          launchOptions: {
            executablePath: tooling.chromium,
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
          },
        },
      }));
    }

    let filterTabChecked = false;
    let calendarChecked = false;
    let formSubmitChecked = false;
    let fullPageFormSubmitChecked = false;
    let overlayFormSubmitChecked = false;
    let emptySubmitValidated = false;
    let overlayLayoutChecked = false;
    let detailWorkflowChecked = false;
    let detailEditChecked = false;
    let reloadPersistenceStatus = 'NOT_RUN';
    let reloadProbeTarget = '';
    let reloadProbeMarker = '';

    const cli = createPwcliClient({ bin: tooling.playwrightCli.bin, session, workDir, configPath });
    try {
      await cli.open(baseUrl);
      await cli.resize(1440, 900);
      if (args.video) {
        try {
          await cli.videoStart();
        } catch (err) {
          record('video_start_optional', true, `skipped: ${err.message}`);
        }
      }

      let homeSnap = await cli.snapshot();
      let homeText = normalizeFingerprint(homeSnap.yaml);
      let homeLinks = homeSnap.refs.links.filter((l) => l.url && l.url.startsWith('/') && l.url !== '/');
      for (let attempt = 0; attempt < 2 && (homeText.length <= 50 || homeLinks.length === 0); attempt += 1) {
        await new Promise((r) => setTimeout(r, 1500));
        try {
          await cli.eval('() => document.readyState');
        } catch {
        }
        homeSnap = await cli.snapshot();
        homeText = normalizeFingerprint(homeSnap.yaml);
        homeLinks = homeSnap.refs.links.filter((l) => l.url && l.url.startsWith('/') && l.url !== '/');
      }
      const homeShot = path.join(outDir, `${args.label}-01-home.png`);
      await cli.screenshot(homeShot);
      screenshots.push(homeShot);
      record('home_snapshot_non_empty', homeText.length > 50, `chars=${homeText.length}`);
      const probeVp = async (name) => { try { const ov = checkViewportOverflow(parseEvalJson(await cli.eval(buildViewportOverflowProbeExpression()))); record(name, ov.ok, `overflow=${ov.docOverflow}px issues=${ov.issues.join(',') || 'none'}`); } catch (err) { record(name, false, err.message); } };
      await probeVp('pc_viewport_no_overflow');

      const staticRoutes = pcOutDir && fs.existsSync(pcOutDir) ? discoverStaticHtmlRoutes(pcOutDir) : [];
      const navLinks = homeSnap.refs.links.filter((l) => l.url && l.url.startsWith('/') && l.url !== '/');
      record('pc_menu_links_discovered', navLinks.length > 0, `links=${navLinks.length} staticRoutes=${staticRoutes.length}`);



      const uniqueLinks = [];
      const seenUrls = new Set();
      for (const l of navLinks) {
        const cleanUrl = l.url.replace(/\/+$/, '') || '/';
        if (seenUrls.has(cleanUrl)) continue;
        seenUrls.add(cleanUrl);
        uniqueLinks.push({ ...l, cleanUrl });
      }

      for (const item of uniqueLinks.slice(0, args.maxRoutes)) {
        const target = new URL(item.url, baseUrl).toString();
        await cli.goto(target);
        let snap = await cli.snapshot();
        const routeCrash = detectRuntimeCrashMarkers(snap.yaml);
        record(`pc_route_no_crash:${item.cleanUrl}`, !routeCrash.crashed, routeCrash.crashed ? `markers=${routeCrash.markers.join(',')}` : 'clean');
        const fp = normalizeFingerprint(snap.yaml);
        const distinct = !routeCrash.crashed && checkRouteNotFallback(item.cleanUrl, homeText, fp);
        record(`pc_route_ok:${item.cleanUrl}`, distinct, `label="${item.label}" distinct=${distinct}`);
        const pcLeaks = detectLeakedEnglishStatusTokens(snap.yaml);
        record(`pc_route_no_english_status_leak:${item.cleanUrl}`, pcLeaks.length === 0, pcLeaks.join(','));

        if (!filterTabChecked && item.cleanUrl !== '/approvals' && snap.refs.tabs.length > 0) {
          const candidateTab = snap.refs.tabs.find((t) => !/^全部/.test(t.label));
          if (candidateTab) {
            filterTabChecked = true;
            try {
              await cli.click(candidateTab.ref);
            } catch (err) {
              if (/Ref\s+e\d+\s+not found/i.test(String(err?.message || err))) {
                snap = await cli.snapshot();
                const retryTab = snap.refs.tabs.find((t) => t.label === candidateTab.label)
                  || snap.refs.tabs.find((t) => !/^全部/.test(t.label));
                if (retryTab) await cli.click(retryTab.ref);
              } else {
                throw err;
              }
            }
            snap = await cli.snapshot();
            record(`dynamic_filter_tab_switch:${item.cleanUrl}`, snap.yaml.length > 0, `tab="${candidateTab.label}"`);
          }
        }

        if (!calendarChecked) {
          const calBtn = snap.refs.buttons.find((b) => /日历|calendar/i.test(b.label));
          if (calBtn) {
            calendarChecked = true;
            await cli.click(calBtn.ref);
            const calShot = path.join(outDir, `${args.label}-03-calendar.png`);
            await cli.screenshot(calShot);
            screenshots.push(calShot);
            record(`dynamic_calendar_toggle:${item.cleanUrl}`, true, `clicked="${calBtn.label}"`);
            snap = await cli.snapshot();
            const listBtn = snap.refs.buttons.find((b) => /列表|list/i.test(b.label));
            if (listBtn) {
              await cli.click(listBtn.ref);
              snap = await cli.snapshot();
            }
          }
        }

        if (item.cleanUrl !== '/approvals') {
          const createAction = await clickButtonFresh(cli, /新增|发起|登记|新建/, 'form_open');
          if (createAction.clicked) {
            const formSnap = await cli.snapshot();
            const hasSubmitOrNext = Boolean(
              pickFormSubmitButton(formSnap.refs.buttons) ||
              formSnap.refs.buttons.some((b) => /下一步|保存|提交/.test(b.label))
            );
            const formHealth = evaluateCreateFormOpen({
              yaml: formSnap.yaml,
              textboxesCount: formSnap.refs.textboxes.length,
              buttonsCount: formSnap.refs.buttons.length,
              hasSubmitOrNext,
            });
            record(
              `dynamic_form_open_healthy:${item.cleanUrl}`,
              formHealth.ok,
              formHealth.ok ? `fields=${formSnap.refs.textboxes.length}` : `${formHealth.reason}${formHealth.markers.length ? ` markers=${formHealth.markers.join(',')}` : ''}`
            );
            if (formHealth.ok) {
              let isOverlay = false;
              try {
                const rawOverlay = await cli.eval(buildOverlayProbeExpression());
                const layout = parseEvalJson(rawOverlay);
                if (layout && layout.found) {
                  isOverlay = true;
                  if (!overlayLayoutChecked) {
                    overlayLayoutChecked = true;
                    const check = validateOverlayLayout(layout, FORM_THRESHOLDS);
                    record(
                      `dynamic_overlay_layout:${item.cleanUrl}`,
                      check.ok,
                      `archetype=${layout.formArchetype || 'unknown'} cols=${layout.columnCount} liveList=${layout.liveListBehind} translucent=${layout.backdropTranslucent}${check.errors.length ? ` errors=${check.errors.join(',')}` : ''}`
                    );
                  }
                }
              } catch (err) {
                record(`dynamic_overlay_layout:${item.cleanUrl}`, false, err.message);
              }
              const shouldRunFullSubmit = isOverlay ? !overlayFormSubmitChecked : !fullPageFormSubmitChecked;
              if (shouldRunFullSubmit) {
                const formShot = path.join(outDir, `${args.label}-02-${isOverlay ? 'overlay' : 'fullpage'}-form.png`);
                await cli.screenshot(formShot);
                if (!screenshots.includes(formShot)) screenshots.push(formShot);
                if (!emptySubmitValidated) {
                  const earlySubmit = pickFormSubmitButton(formSnap.refs.buttons);
                  if (earlySubmit) {
                    emptySubmitValidated = true;
                    await clickButtonFresh(cli, null, 'form_empty_submit_probe', pickFormSubmitButton).catch(() => {});
                    const afterEmptySnap = await cli.snapshot();
                    const emptyCrash = detectRuntimeCrashMarkers(afterEmptySnap.yaml);
                    record(`dynamic_form_empty_submit_no_crash:${item.cleanUrl}`, !emptyCrash.crashed, emptyCrash.crashed ? `markers=${emptyCrash.markers.join(',')}` : 'clean');
                  }
                }
                const probeValue = 'E2E测试数据';
                let activeFormSnap = await cli.snapshot();
                for (const tb of activeFormSnap.refs.textboxes.slice(0, 3)) {
                  await cli.fill(tb.ref, probeValue).catch(() => {});
                }
                let submitBtn = pickFormSubmitButton(activeFormSnap.refs.buttons);
                for (let stepHop = 0; !submitBtn && stepHop < 4; stepHop += 1) {
                  const nextBtn = activeFormSnap.refs.buttons.find((b) => /下一步/.test(b.label));
                  if (!nextBtn) break;
                  await cli.click(nextBtn.ref);
                  activeFormSnap = await cli.snapshot();
                  const stepCrash = detectRuntimeCrashMarkers(activeFormSnap.yaml);
                  record(`dynamic_wizard_step_no_crash:${item.cleanUrl}:step${stepHop + 1}`, !stepCrash.crashed, stepCrash.crashed ? `markers=${stepCrash.markers.join(',')}` : 'clean');
                  if (stepCrash.crashed) break;
                  for (const tb of activeFormSnap.refs.textboxes.slice(0, 3)) {
                    await cli.fill(tb.ref, probeValue).catch(() => {});
                  }
                  submitBtn = pickFormSubmitButton(activeFormSnap.refs.buttons);
                }
                if (submitBtn) {
                  await clickButtonFresh(cli, null, 'form_submit', pickFormSubmitButton);
                  const afterSubmitSnap = await cli.snapshot();
                  const submitCrash = detectRuntimeCrashMarkers(afterSubmitSnap.yaml);
                  const submittedOk = !submitCrash.crashed && afterSubmitSnap.yaml !== activeFormSnap.yaml;
                  record(`dynamic_form_submit:${item.cleanUrl}`, submittedOk, `mode=${isOverlay ? 'overlay' : 'fullpage'} submit="${submitBtn.label}"${submitCrash.crashed ? ` crash=${submitCrash.markers.join(',')}` : ''}`);
                  if (submittedOk) {
                    formSubmitChecked = true;
                    if (isOverlay) overlayFormSubmitChecked = true;
                    else fullPageFormSubmitChecked = true;
                    if (!reloadProbeTarget) {
                      reloadProbeTarget = target;
                      reloadProbeMarker = probeValue;
                    }
                  }
                }
              }
              const closeRe = isOverlay ? /取消|关闭/ : /取消|关闭|返回/; const pickLast = (bs) => { const m = bs.filter((b) => closeRe.test(String(b.label || '').trim())); return m.length ? m[m.length - 1] : null; }; const cancelRes = await clickButtonFresh(cli, null, 'form_cancel', pickLast).catch(() => ({ clicked: false })); if (!cancelRes.clicked) { await cli.goto(target); } else if (isOverlay) { const still = parseEvalJson(await cli.eval(buildOverlayProbeExpression()).catch(() => '')); if (still && still.found) await cli.goto(target); }
              const afterBackSnap = await cli.snapshot();
              const backCrash = detectRuntimeCrashMarkers(afterBackSnap.yaml);
              record(`dynamic_form_roundtrip_no_crash:${item.cleanUrl}`, !backCrash.crashed, backCrash.crashed ? `markers=${backCrash.markers.join(',')}` : 'clean');
            } else {
              await cli.goto(target);
            }
          }
        }

        if (item.cleanUrl !== '/approvals') {
          const viewAction = await clickButtonFresh(cli, /^查看$/, 'detail_open');
          if (viewAction.clicked) {
            const detailSnap = await cli.snapshot();
            const detailHealth = evaluateDetailViewOpen({ yaml: detailSnap.yaml });
            record(
              `dynamic_detail_open_healthy:${item.cleanUrl}`,
              detailHealth.ok,
              detailHealth.ok ? `chars=${detailSnap.yaml.length}` : `${detailHealth.reason}${detailHealth.markers.length ? ` markers=${detailHealth.markers.join(',')}` : ''}`
            );
            if (detailHealth.ok) {
              if (!detailWorkflowChecked) {
                detailWorkflowChecked = true;
                const detailShot = path.join(outDir, `${args.label}-04-detail.png`);
                await cli.screenshot(detailShot);
                screenshots.push(detailShot);
                if (!detailEditChecked) {
                  const editAction = await clickButtonFresh(cli, /^编辑$/, 'detail_edit_open');
                  if (editAction.clicked) {
                    detailEditChecked = true;
                    const editSnap = await cli.snapshot();
                    const editCrash = detectRuntimeCrashMarkers(editSnap.yaml);
                    record(`dynamic_detail_edit_no_crash:${item.cleanUrl}`, !editCrash.crashed, editCrash.crashed ? `markers=${editCrash.markers.join(',')}` : 'clean');
                    await clickButtonFresh(cli, null, 'detail_edit_cancel', (bs) => { const m = bs.filter((b) => /取消|关闭|返回/.test(String(b.label || '').trim())); return m.length ? m[m.length - 1] : null; }).catch(() => {});
                  }
                }
                const postEditDetailSnap = await cli.snapshot();
                const txBtn = postEditDetailSnap.refs.buttons.find((b) => /提交|审批|通过|复核|核验|开始|完成|确认|核销|收货|调整|归档/.test(b.label));
                if (txBtn) {
                  await cli.click(txBtn.ref);
                  const afterTxSnap = await cli.snapshot();
                  const txCrash = detectRuntimeCrashMarkers(afterTxSnap.yaml);
                  const txOk = !txCrash.crashed && afterTxSnap.yaml !== postEditDetailSnap.yaml;
                  record(`dynamic_workflow_transition:${item.cleanUrl}`, txOk, `action="${txBtn.label}"${txCrash.crashed ? ` crash=${txCrash.markers.join(',')}` : ''}`);
                  if (txOk && !reloadProbeTarget) {
                    reloadProbeTarget = target;
                    reloadProbeMarker = txBtn.label;
                  }
                }
              }
              await clickButtonFresh(cli, /^返回$/, 'detail_back').catch(() => {});
              const afterDetailBack = await cli.snapshot();
              const detailBackCrash = detectRuntimeCrashMarkers(afterDetailBack.yaml);
              record(`dynamic_detail_roundtrip_no_crash:${item.cleanUrl}`, !detailBackCrash.crashed, detailBackCrash.crashed ? `markers=${detailBackCrash.markers.join(',')}` : 'clean');
            } else {
              await cli.goto(target);
            }
          }
        }
      }

      if (reloadProbeTarget && reloadProbeMarker) {
        await cli.goto(reloadProbeTarget);
        const reloadedSnap = await cli.snapshot();
        const persisted = reloadedSnap.yaml.includes(reloadProbeMarker);
        reloadPersistenceStatus = persisted ? 'PERSISTED' : 'RESET_IN_MEMORY';
        record('dynamic_reload_persistence', persisted, `${reloadPersistenceStatus} target=${reloadProbeTarget}`);
      } else {
        reloadPersistenceStatus = 'RESET_IN_MEMORY';
        record('dynamic_reload_persistence', false, 'RESET_IN_MEMORY (no state-changing submission marker captured)');
      }

      if (h5DistDir && fs.existsSync(h5DistDir)) {
        const h5Base = 'http://h5.demo.local';
        await cli.resize(390, 844);
        await cli.goto(`${h5Base}/`);
        const h5HomeSnap = await cli.snapshot();
        const h5HomeText = normalizeFingerprint(h5HomeSnap.yaml);
        const h5Shot = path.join(outDir, `${args.label}-05-h5-home.png`);
        await cli.screenshot(h5Shot);
        screenshots.push(h5Shot);
        await probeVp('h5_viewport_no_overflow');

        let h5HeaderInfo = { headerTitle: '', headerOverflow: false, headerWrapped: false, workbenchText: '' };
        try {
          const ev = await cli.eval(`() => {
            const header = document.querySelector('[data-testid="blueprint-workspace-tab"] header') || document.querySelector('header');
            const titleEl = header ? header.querySelector('.truncate') : null;
            const title = (titleEl && titleEl.textContent || '').trim();
            const headerOverflow = titleEl ? titleEl.scrollWidth > titleEl.clientWidth + 1 : false;
            const headerWrapped = titleEl ? titleEl.getClientRects().length > 1 : false;
            const wb = document.querySelector('[data-testid="blueprint-workspace-tab"]');
            const navModeEl = document.querySelector('[data-workbench-nav-mode]');
            const tileEls = Array.from(document.querySelectorAll('[data-testid^="blueprint-tile-"]'));
            const tileMetrics = tileEls.map((el) => {
              const span = el.querySelector('span:last-of-type') || el;
              const text = (span.textContent || '').trim();
              const style = window.getComputedStyle(span);
              const lh = parseFloat(style.lineHeight) || 18;
              const rect = span.getBoundingClientRect();
              const wrapped = rect.height > lh * 1.55;
              return { text, wrapped };
            });
            const toolbarEl = document.querySelector('[data-testid="device-toolbar"]');
            const rightPanelEl = document.querySelector('[data-testid="director-console"], [data-testid="external-blueprint-controls"]');
            const resetBtnCount = Array.from(document.querySelectorAll('button')).filter((b) => /重置数据/.test((b.textContent || '').trim())).length;
            return JSON.stringify({
              headerTitle: title,
              headerOverflow,
              headerWrapped,
              navMode: navModeEl ? navModeEl.getAttribute('data-workbench-nav-mode') : '',
              workbenchText: ((wb && wb.innerText) || document.body.innerText || '').slice(0, 3000),
              tileMetrics,
              toolbarText: toolbarEl ? (toolbarEl.innerText || '').trim() : '',
              rightPanelText: rightPanelEl ? (rightPanelEl.innerText || '').trim() : '',
              resetButtonCount: resetBtnCount
            });
          }`);
          h5HeaderInfo = parseEvalJson(ev) || h5HeaderInfo;
        } catch {}

        let h5L2TabBarVisible = false;
        let h5ApprovalText = '';
        let h5DetailText = '';
        let l2DualTabInfo = null;
        try {
          const firstTile = await cli.eval(`() => {
            const el = document.querySelector('[data-testid^="blueprint-tile-"]');
            if (!el) return JSON.stringify({ found: false });
            el.click();
            return JSON.stringify({ found: true, testId: el.getAttribute('data-testid') });
          }`);
          const tileRes = parseEvalJson(firstTile);
          if (tileRes?.found) {
            await cli.snapshot();
            const h5ListShot = path.join(outDir, `${args.label}-06-h5-list.png`);
            await cli.screenshot(h5ListShot);
            screenshots.push(h5ListShot);
            const listTabBar = parseEvalJson(await cli.eval(`() => JSON.stringify({
              visible: Boolean(document.querySelector('[data-testid="h5-bottom-bar"], [data-testid="mobile-tab-bar"], nav[aria-label="主导航"]')),
              hasCreateTab: Boolean(document.querySelector('[data-testid="l2-tab-create"]')),
              hasHistoryTab: Boolean(document.querySelector('[data-testid="l2-tab-history"]'))
            })`));
            if (listTabBar?.visible) h5L2TabBarVisible = true;
            l2DualTabInfo = {
              hasCreateTab: Boolean(listTabBar?.hasCreateTab),
              hasHistoryTab: Boolean(listTabBar?.hasHistoryTab),
              canSwitchTabs: false
            };
            if (l2DualTabInfo.hasHistoryTab) {
              const switched = parseEvalJson(await cli.eval(`() => {
                const hist = document.querySelector('[data-testid="l2-tab-history"]');
                if (hist) hist.click();
                return JSON.stringify({ switched: Boolean(hist) });
              }`));
              await cli.snapshot();
              l2DualTabInfo.canSwitchTabs = Boolean(switched?.switched);
            }

            const openedDetail = parseEvalJson(await cli.eval(`() => {
              const card = document.querySelector('[data-testid^="entity-card-"], [data-testid^="blueprint-record-"], [data-testid="blueprint-entity-list"] main button');
              if (card) { card.click(); return JSON.stringify({ found: true }); }
              return JSON.stringify({ found: false });
            }`));
            if (openedDetail?.found) {
              await cli.snapshot();
              const h5DetailShot = path.join(outDir, `${args.label}-07-h5-detail.png`);
              await cli.screenshot(h5DetailShot);
              screenshots.push(h5DetailShot);
              const detailInfo = parseEvalJson(await cli.eval(`() => {
                const screen = document.querySelector('[data-testid="blueprint-entity-detail"]') || document.querySelector('main') || document.body;
                const visible = Boolean(document.querySelector('[data-testid="h5-bottom-bar"], [data-testid="mobile-tab-bar"], nav[aria-label="主导航"]'));
                return JSON.stringify({ visible, text: ((screen && screen.innerText) || '').slice(0, 3000) });
              }`));
              if (detailInfo?.visible) h5L2TabBarVisible = true;
              h5DetailText = detailInfo?.text || '';
            }
          }

          await cli.goto(`${h5Base}/`);
          await cli.snapshot();
          const openedTodo = parseEvalJson(await cli.eval(`() => {
            const btn = Array.from(document.querySelectorAll('button, [role="tab"]')).find((el) => /待办/.test((el.textContent || '').trim()));
            if (!btn) return JSON.stringify({ found: false });
            btn.click();
            return JSON.stringify({ found: true });
          }`));
          if (openedTodo?.found) {
            await cli.snapshot();
            const openedApproval = parseEvalJson(await cli.eval(`() => {
              const btn = document.querySelector('[data-testid^="blueprint-approval-"]:not([data-testid="blueprint-approval-screen"])') || Array.from(document.querySelectorAll('button')).find((el) => /签批|去审批|处理/.test((el.textContent || '').trim()));
              if (!btn) return JSON.stringify({ found: false });
              btn.click();
              return JSON.stringify({ found: true });
            }`));
            if (openedApproval?.found) {
              await cli.snapshot();
              const h5ApprovalShot = path.join(outDir, `${args.label}-08-h5-approval.png`);
              await cli.screenshot(h5ApprovalShot);
              screenshots.push(h5ApprovalShot);
              const apInfo = parseEvalJson(await cli.eval(`() => {
                const screen = document.querySelector('[data-testid="blueprint-approval-screen"]');
                const tabBar = Boolean(document.querySelector('[data-testid="h5-bottom-bar"], [data-testid="mobile-tab-bar"], nav[aria-label="主导航"]'));
                return JSON.stringify({
                  text: ((screen && screen.innerText) || '').slice(0, 3000),
                  tabBar
                });
              }`));
              h5ApprovalText = apInfo?.text || '';
              if (apInfo?.tabBar) h5L2TabBarVisible = true;
            }
          }
        } catch {}

        const h5DetailLeaks = detectH5Issue80Leaks(h5DetailText);
        const h5WorkbenchLeaks = detectH5Issue80Leaks(h5HeaderInfo.workbenchText);
        const h5Issue80Codes = [];
        if (h5DetailLeaks.rawCamelKeys.length > 0) {
          h5Issue80Codes.push(`detail_raw_camel_keys:${h5DetailLeaks.rawCamelKeys.slice(0, 5).join(',')}`);
        }
        if (h5DetailLeaks.fakeEnumValues.length > 0) {
          h5Issue80Codes.push(`detail_raw_fallback_values:${h5DetailLeaks.fakeEnumValues.slice(0, 5).join(',')}`);
        }
        if (h5WorkbenchLeaks.rawCamelKeys.length > 0) {
          h5Issue80Codes.push(`workbench_raw_camel_keys:${h5WorkbenchLeaks.rawCamelKeys.slice(0, 5).join(',')}`);
        }
        if (h5WorkbenchLeaks.fakeEnumValues.length > 0) {
          h5Issue80Codes.push(`workbench_raw_fallback_values:${h5WorkbenchLeaks.fakeEnumValues.slice(0, 5).join(',')}`);
        }
        record('h5_issue80_detail_no_raw_leaks', h5Issue80Codes.length === 0, `detailChars=${h5DetailText.length} workbenchChars=${String(h5HeaderInfo.workbenchText || '').length} issues=${h5Issue80Codes.join(',') || 'none'}`);

        const h5Audit = validateH5PreAudit({
          headerTitle: h5HeaderInfo.headerTitle,
          headerOverflow: h5HeaderInfo.headerOverflow,
          headerWrapped: h5HeaderInfo.headerWrapped,
          workbenchText: h5HeaderInfo.workbenchText,
          approvalText: h5ApprovalText,
          detailText: h5DetailText,
          l2TabBarVisible: h5L2TabBarVisible,
          tileMetrics: h5HeaderInfo.tileMetrics,
          toolbarText: h5HeaderInfo.toolbarText,
          rightPanelText: h5HeaderInfo.rightPanelText,
          resetButtonCount: h5HeaderInfo.resetButtonCount,
          l2DualTab: l2DualTabInfo,
        });
        record('h5_pre_audit_gate', h5Audit.ok, `title=${h5HeaderInfo.headerTitle} nav=${h5HeaderInfo.navMode || '-'} issues=${h5Audit.issues.join(',') || 'none'}`);

        const h5BundleRoutes = discoverH5RoutesFromBundle(h5DistDir);
        const h5Routes = Array.from(new Set([...h5BundleRoutes, ...H5_STANDARD_ADMIN_ROUTES])).filter((r) => r !== '/');
        record('h5_routes_discovered', h5Routes.length > 0, `total=${h5Routes.length}`);
        for (const hr of h5Routes.slice(0, args.maxRoutes)) {
          await cli.goto(`${h5Base}${hr}`);
          const s = await cli.snapshot();
          const distinct = checkRouteNotFallback(hr, h5HomeText, normalizeFingerprint(s.yaml));
          record(`h5_route_ok:${hr}`, distinct, `distinct=${distinct}`);
          const h5Leaks = detectLeakedEnglishStatusTokens(s.yaml);
          record(`h5_route_no_english_status_leak:${hr}`, h5Leaks.length === 0, h5Leaks.join(','));
        }
      }

      const consoleErrs = await cli.consoleErrors();
      record('zero_console_errors', consoleErrs.length === 0, consoleErrs.slice(0, 3).join(' | '));

      if (args.video) {
        try {
          const vOut = await cli.videoStop();
          videoPath = extractMarkdownArtifactPath(vOut, 'Video', workDir);
        } catch {
          videoPath = '';
        }
      }
    } finally {
      await cli.close();
    }

    const report = {
      label: args.label,
      runner: '@playwright/cli',
      runnerVersion: tooling.playwrightCli.version,
      transport: bridge ? 'cdp-virtual-host-route-bridge' : 'direct-playwright-cli',
      proofshot: {
        mode: args.proofshotMode,
        ready: tooling.proofshot.ready,
        version: tooling.proofshot.version,
        reason: tooling.proofshot.reason,
      },
      instanceDir: args.instanceDir || null,
      targetUrl: baseUrl,
      domainKind,
      captureOnly: !args.strict,
      dynamicActions: {
        filter: filterTabChecked,
        formSubmit: formSubmitChecked,
        overlayLayout: overlayLayoutChecked,
        workflowTransition: detailWorkflowChecked,
        reloadPersistence: reloadPersistenceStatus,
      },
      totalChecks: checks.length,
      passed: checks.filter((c) => c.ok).length,
      failed: checks.filter((c) => !c.ok).length,
      screenshots,
      evidenceDir,
      videoPath: videoPath || null,
      checks,
    };

    const reportPath = path.join(outDir, `${args.label}-report.json`);
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), 'utf8');
    console.log(`[${args.label}] REPORT ${reportPath} (${report.passed}/${report.totalChecks} passed, ${report.failed} failed)`);

    if (args.strict && report.failed > 0) {
      process.exitCode = 1;
    }
    return { reportPath, report };
  } finally {
    if (bridge) await bridge.close();
  }
}

const FORBIDDEN_TOUR_TERMS = ['话术', '讲解词', '卖点', '逼单', '痛点', 'demo脚本', '内部备注', '演示者'];
const FORBIDDEN_TOUR_FIELDS = ['talkingPoint', 'talkingPoints', 'speakerNotes', 'pitch', 'internalNote', 'internalNotes', 'script'];
const TOUR_PIXEL_DIM_RE = /\d{3,4}\s*[x×]\s*\d{3,4}/i;

export function validateClientSafeTour(tourPayload) {
  const issues = [];
  const steps = Array.isArray(tourPayload)
    ? tourPayload
    : (Array.isArray(tourPayload?.steps) ? tourPayload.steps : []);

  if (steps.length < 3 || steps.length > 5) {
    issues.push(`tour_step_count_out_of_range:${steps.length}`);
  }

  const checkText = (scope, value) => {
    const txt = String(value || '');
    if (!txt) return;
    const lower = txt.toLowerCase();
    for (const term of FORBIDDEN_TOUR_TERMS) {
      if (lower.includes(term.toLowerCase())) {
        issues.push(`tour_forbidden_term:${scope}:${term}`);
      }
    }
    if (TOUR_PIXEL_DIM_RE.test(txt)) {
      const m = txt.match(TOUR_PIXEL_DIM_RE);
      issues.push(`tour_raw_pixel_dimension:${scope}:${m ? m[0] : 'unknown'}`);
    }
  };

  if (tourPayload && !Array.isArray(tourPayload) && typeof tourPayload === 'object') {
    for (const key of ['title', 'subtitle', 'overlayText', 'description', 'note', 'notes']) {
      if (tourPayload[key]) checkText(`overlay.${key}`, tourPayload[key]);
    }
    for (const key of FORBIDDEN_TOUR_FIELDS) {
      if (tourPayload[key] !== undefined && String(tourPayload[key] || '').trim()) {
        issues.push(`tour_forbidden_field:overlay.${key}`);
        checkText(`overlay.${key}`, tourPayload[key]);
      }
    }
  }

  steps.forEach((step, idx) => {
    if (!step || typeof step !== 'object') {
      issues.push(`tour_invalid_step:${idx}`);
      return;
    }
    const label = `step[${idx}]`;
    for (const key of FORBIDDEN_TOUR_FIELDS) {
      if (step[key] !== undefined && String(step[key] || '').trim()) {
        issues.push(`tour_forbidden_field:${label}.${key}`);
        checkText(`${label}.${key}`, step[key]);
      }
    }
    for (const key of ['title', 'label', 'description', 'overlayText', 'caption', 'hint', 'summary', 'note', 'notes']) {
      if (step[key]) checkText(`${label}.${key}`, step[key]);
    }
    if (step.surface) checkText(`${label}.surface`, step.surface);
    if (step.route) checkText(`${label}.route`, step.route);
    if (step.targetRoute) checkText(`${label}.targetRoute`, step.targetRoute);
  });

  return { ok: issues.length === 0, issues: Array.from(new Set(issues)) };
}

export function validateDomStructureRedlines(snapshot = {}) {
  const issues = [];
  if (!snapshot || typeof snapshot !== 'object') {
    return { ok: false, issues: ['dom_snapshot_invalid'] };
  }
  if (Number(snapshot.nestedDialogCount || 0) > 0) {
    issues.push('dom_nested_dialog:' + snapshot.nestedDialogCount);
  }
  if (snapshot.hasFormAndTableTiledTogether === true) {
    issues.push('dom_form_table_tiled');
  }
  if (Number(snapshot.untabbedTableCount || 0) > 1) {
    issues.push('dom_untabbed_dual_tables:' + snapshot.untabbedTableCount);
  }
  if (snapshot.surface === 'h5') {
    if (snapshot.h5L2HasBottomTabBar === true) {
      issues.push('dom_h5_l2_bottom_tabbar');
    }
    if (Number(snapshot.h5ResetButtonCount || 0) > 1) {
      issues.push('dom_h5_duplicate_reset:' + snapshot.h5ResetButtonCount);
    }
  }
  return { ok: issues.length === 0, issues };
}

export function validateDeptRbacNegative(probeResult) {
  const issues = [];
  if (!probeResult || typeof probeResult !== 'object') {
    return { ok: false, issues: ['rbac_probe_missing'] };
  }
  const activeDept = String(probeResult.activeDept || '').trim();
  const targetDept = String(probeResult.targetDept || '').trim();
  if (activeDept && targetDept && activeDept === targetDept) {
    issues.push('rbac_probe_not_cross_dept');
  }
  if (probeResult.allowed !== false) {
    issues.push('dept_rbac_access_not_denied');
  }
  const unauthorizedRows = probeResult.unauthorizedRows;
  if (typeof unauthorizedRows !== 'number' || Number.isNaN(unauthorizedRows) || unauthorizedRows !== 0) {
    issues.push(`dept_rbac_row_leak:${unauthorizedRows}`);
  }
  if (probeResult.unauthorizedWriteBlocked !== true) {
    issues.push('dept_rbac_write_not_blocked');
  }
  return { ok: issues.length === 0, issues };
}

export function validateH5PreAudit(snapshot) {
  const issues = [];
  const headerTitle = String(snapshot?.headerTitle || '').trim();
  const headerOverflow = Boolean(snapshot?.headerOverflow);
  const headerWrapped = Boolean(snapshot?.headerWrapped);
  const workbenchText = String(snapshot?.workbenchText || '');
  const approvalText = String(snapshot?.approvalText || '');
  const detailText = String(snapshot?.detailText || '');
  const l2TabBarVisible = Boolean(snapshot?.l2TabBarVisible);

  if (!headerTitle) issues.push('missing_header_title');
  else {
    const n = [...headerTitle].length;
    if (n !== 4) issues.push(`h5_header_title_not_4_chars:${n}`);
    if (headerOverflow || headerWrapped) issues.push(`header_title_overflow:${n}`);
  }
  if (/当前暂无操作记录/.test(workbenchText)) {
    issues.push('empty_recent_activity_placeholder');
  }
  if (/动态数\s*0\b/.test(workbenchText) || /\b0\s*动态数/.test(workbenchText)) {
    issues.push('zero_activity_kpi_placeholder');
  }
  if (workbenchText) {
    const wbLeaks = detectH5Issue80Leaks(workbenchText);
    if (wbLeaks.rawCamelKeys.length > 0) {
      issues.push(`workbench_raw_camel_keys:${wbLeaks.rawCamelKeys.slice(0, 5).join(',')}`);
    }
    if (wbLeaks.fakeEnumValues.length > 0) {
      issues.push(`workbench_raw_fallback_values:${wbLeaks.fakeEnumValues.slice(0, 5).join(',')}`);
    }
  }
  if (approvalText) {
    if (approvalText.includes('系统用户')) {
      issues.push('fake_fallback_system_user');
    }
    if (approvalText.includes('常规业务流转审批申请')) {
      issues.push('fake_fallback_reason');
    }
    const rawCamelKeys = approvalText.match(/\b[a-z][a-zA-Z0-9]*[A-Z][a-zA-Z0-9]*\b/g) || [];
    const allowedCamel = new Set(['localStorage', 'sessionStorage', 'dataUrl', 'appId', 'userId']);
    const leaked = Array.from(new Set(rawCamelKeys.filter((k) => !allowedCamel.has(k))));
    if (leaked.length > 0) {
      issues.push(`raw_camel_keys:${leaked.slice(0, 5).join(',')}`);
    }
  }
  if (detailText) {
    const detailLeaks = detectH5Issue80Leaks(detailText);
    if (detailLeaks.rawCamelKeys.length > 0) {
      issues.push(`detail_raw_camel_keys:${detailLeaks.rawCamelKeys.slice(0, 5).join(',')}`);
    }
    if (detailLeaks.fakeEnumValues.length > 0) {
      issues.push(`detail_raw_fallback_values:${detailLeaks.fakeEnumValues.slice(0, 5).join(',')}`);
    }
  }
  if (l2TabBarVisible) {
    issues.push('tabbar_visible_on_l2');
  }
  if (Array.isArray(snapshot?.tileMetrics)) {
    for (const tm of snapshot.tileMetrics) {
      const txt = String(tm?.text || '').trim();
      if (/[一-鿿]/.test(txt) && txt.length > 4) {
        issues.push(`tile_label_gt4:${txt}`);
      }
      if (tm?.wrapped) {
        issues.push(`tile_label_wrapped:${txt}`);
      }
    }
  }
  if (typeof snapshot?.foldableGridCols === 'number' && snapshot.foldableGridCols !== 6) {
    issues.push(`foldable_grid_cols_not_6:${snapshot.foldableGridCols}`);
  }
  if (snapshot?.toolbarText && /\d+\s*[x×]\s*\d+/.test(String(snapshot.toolbarText))) {
    issues.push('toolbar_shows_pixel_dimensions');
  }
  if (snapshot?.rightPanelText) {
    const rp = String(snapshot.rightPanelText);
    if (/重置数据/.test(rp)) {
      issues.push('right_panel_has_reset_button');
    }
    if (/\d{4}-\d{2}-\d{2}/.test(rp)) {
      issues.push('right_panel_has_date_control');
    }
  }
  if (typeof snapshot?.resetButtonCount === 'number' && snapshot.resetButtonCount > 1) {
    issues.push(`duplicate_reset_buttons:${snapshot.resetButtonCount}`);
  }
  if (snapshot?.l2DualTab) {
    if (!snapshot.l2DualTab.hasCreateTab || !snapshot.l2DualTab.hasHistoryTab) {
      issues.push('l2_missing_dual_tabs');
    } else if (!snapshot.l2DualTab.canSwitchTabs) {
      issues.push('l2_dual_tabs_cannot_switch');
    }
  }
  return { ok: issues.length === 0, issues };
}

export function validateCliEvalCalls(source) {
  const bad = [];
  const re = new RegExp('cli\\.eval\\s*\\(\\s*([\x27\x22\x60])([\\s\\S]*?)\\1\\s*\\)', 'g');
  let m;
  while ((m = re.exec(String(source || ''))) !== null) {
    const body = m[2].trim();
    if (!/^(?:async\s+)?(?:\([^)]*\)\s*=>|function\s*\()/.test(body) || /\)\s*\(\s*\)\s*;?$/.test(body)) {
      bad.push(body.slice(0, 60));
    }
  }
  return { ok: bad.length === 0, bad };
}

export function isWizardStepButtonLabel(label) {
  return /^\d+\s+/.test(String(label || '').trim());
}

export function pickFormSubmitButton(buttons) {
  return (Array.isArray(buttons) ? buttons : []).find((b) => !isWizardStepButtonLabel(b?.label) && /保存|提交|确定|确认/.test(String(b?.label || ''))) || null;
}

function runSelfTest(args) {
  const tooling = probeTooling(args.pwcliBin);
  console.log('TOOLING_PROBE', JSON.stringify(tooling));

  const sampleYaml = [
    '- navigation [ref=e11]:',
    '  - link "经营总览" [ref=e18] [cursor=pointer]:',
    '    - /url: /dashboard/',
    '  - link "审批中心" [ref=e69] [cursor=pointer]:',
    '    - /url: /approvals/',
    '- tab "待审批" [ref=e90]',
    '- button "新增采购单" [ref=e91]',
    '- textbox "供应商名称" [ref=e92]',
  ].join('\n');
  const parsed = parseSnapshotRefs(sampleYaml);

  const cases = [
    { name: 'snapshot parses links with /url', ok: parsed.links.length === 2 && parsed.links[0].url === '/dashboard/' },
    { name: 'snapshot parses tabs', ok: parsed.tabs.length === 1 && parsed.tabs[0].ref === 'e90' },
    { name: 'snapshot parses buttons', ok: parsed.buttons.length === 1 && parsed.buttons[0].label === '新增采购单' },
    { name: 'snapshot parses textboxes', ok: parsed.textboxes.length === 1 && parsed.textboxes[0].ref === 'e92' },
    {
      name: 'RED seed invariant catches price violation',
      ok: checkSeedInvariants({ sku: [{ status: '在售', retailPrice: 10, memberPrice: 12 }] }, 'retail').some((e) => e.startsWith('price_violation')),
    },
    {
      name: 'GREEN seed invariant passes clean retail row',
      ok: checkSeedInvariants({ sku: [{ status: '在售', retailPrice: 12, memberPrice: 10 }] }, 'retail').length === 0,
    },
    { name: 'pending approval count detects 待审批', ok: checkPendingApprovalCount({ po: [{ status: '待审批' }, { status: '已完成' }] }) === 1 },
    { name: 'calendar distribution rejects single-day dump', ok: checkCalendarDistribution({ '2026-12-01': 10 }).ok === false },
    { name: 'route fallback detector flags identical text', ok: checkRouteNotFallback('/dashboard', 'home text', 'home text') === false },
    { name: 'capture-only flag sets strict=false', ok: parseArgs(['--capture-only', '--label', 'base']).strict === false },
    { name: 'parseEvalJson extracts playwright-cli Result JSON', ok: parseEvalJson('### Result\n"{\"found\":true,\"columnCount\":1}"')?.found === true },
    { name: 'parseEvalJson ignores trailing Ran Playwright code js fence', ok: parseEvalJson('### Result\n"{\"headerTitle\":\"线束APS排产\"}"\n### Ran Playwright code\n```js\nawait page.evaluate("() => ({})");\n```')?.headerTitle === '线束APS排产' },
    { name: 'RED overlay validator rejects 2-column drawer', ok: validateOverlayLayout({ found: true, formArchetype: 'drawer', liveListBehind: true, backdropTranslucent: true, columnCount: 2 }).ok === false },
    { name: 'RED overlay validator rejects 2-column modal', ok: validateOverlayLayout({ found: true, formArchetype: 'modal', liveListBehind: true, backdropTranslucent: true, columnCount: 2 }).ok === false },
    { name: 'RED overlay validator rejects missing live list behind backdrop', ok: validateOverlayLayout({ found: true, formArchetype: 'modal', liveListBehind: false, backdropTranslucent: true, columnCount: 1 }).ok === false },
    { name: 'GREEN overlay validator accepts 1-column drawer over live list', ok: validateOverlayLayout({ found: true, formArchetype: 'drawer', liveListBehind: true, backdropTranslucent: true, columnCount: 1 }).ok === true },
    { name: 'GREEN overlay validator accepts 1-column modal over live list', ok: validateOverlayLayout({ found: true, formArchetype: 'modal', liveListBehind: true, backdropTranslucent: true, columnCount: 1 }).ok === true },
    { name: 'extractSnapshotYaml reads inline fenced yaml', ok: extractSnapshotYaml('### Snapshot\n```yaml\n- link "工作台" [ref=e1]:\n  - /url: /dashboard/\n```', '/tmp').yaml.includes('/dashboard/') },
    { name: 'extractSnapshotYaml reads raw accessibility yaml', ok: extractSnapshotYaml('- link "首页" [ref=e1]:\n  - /url: /home/', '/tmp').yaml.includes('/home/') },
    { name: 'RED h5 pre-audit catches empty activity, non-4-char title and raw camel keys', ok: (() => { const r = validateH5PreAudit({ headerTitle: '线束APS排产', headerOverflow: true, workbenchText: '动态数 0 当前暂无操作记录', approvalText: '发起人：系统用户 receiptNo callOrderNo waveNo 常规业务流转审批申请', l2TabBarVisible: true }); return !r.ok && r.issues.includes('h5_header_title_not_4_chars:7'); })() },
    { name: 'GREEN h5 pre-audit passes 4-char mobileName workbench and Chinese approval', ok: validateH5PreAudit({ headerTitle: '线束排产', headerOverflow: false, workbenchText: '待审批 4 总记录 24', approvalText: '签收单号 RC-01 叫料单号 CO-01 波次号 WV-01 审批决策 同意 驳回', l2TabBarVisible: false }).ok === true },
    { name: 'RED h5 pre-audit catches raw camel keys and fallback values on detail screen', ok: (() => { const r = validateH5PreAudit({ headerTitle: '线束排产', headerOverflow: false, workbenchText: '待审批 0 总记录 120', detailText: '产线与设备主档详情 dailyCapacityMinutes 300 equipmentState equipmentState-01', l2TabBarVisible: false }); return !r.ok && r.issues.some((i) => i.startsWith('detail_raw_camel_keys:')) && r.issues.some((i) => i.startsWith('detail_raw_fallback_values:')); })() },
    { name: 'RED cli.eval validator rejects IIFE and bare expressions', ok: validateCliEvalCalls(["cli", ".eval('(() => 1)()'); ", "cli", ".eval('JSON.stringify({})')"].join('')).ok === false },
    { name: 'GREEN cli.eval validator accepts all cli.eval calls in this script', ok: validateCliEvalCalls(fs.readFileSync(SCRIPT_PATH, 'utf8')).ok === true },
    {
      name: 'RED h5 pre-audit catches >4-char wrapped tile, non-6 foldable cols, pixel toolbar, right-panel reset/date, duplicate reset, missing dual-tab',
      ok: (() => {
        const r = validateH5PreAudit({
          headerTitle: '线束排产',
          tileMetrics: [{ text: '产线与设备主档', wrapped: true }],
          foldableGridCols: 4,
          toolbarText: '直板机 折叠屏 740 × 844 重置数据',
          rightPanelText: '计划员 2026-07-01 重置数据',
          resetButtonCount: 2,
          l2DualTab: { hasCreateTab: false, hasHistoryTab: false, canSwitchTabs: false },
          l2TabBarVisible: false,
        });
        return !r.ok &&
          r.issues.some((i) => i.startsWith('tile_label_gt4:')) &&
          r.issues.some((i) => i.startsWith('tile_label_wrapped:')) &&
          r.issues.includes('foldable_grid_cols_not_6:4') &&
          r.issues.includes('toolbar_shows_pixel_dimensions') &&
          r.issues.includes('right_panel_has_reset_button') &&
          r.issues.includes('right_panel_has_date_control') &&
          r.issues.includes('duplicate_reset_buttons:2') &&
          r.issues.includes('l2_missing_dual_tabs');
      })(),
    },
    {
      name: 'GREEN h5 pre-audit passes <=4-char single-line tiles, 6-col foldable, pixel-free toolbar, role-only right panel, single reset, dual-tab L2',
      ok: validateH5PreAudit({
        headerTitle: '线束排产',
        tileMetrics: [{ text: '产线设备', wrapped: false }, { text: '急单插单', wrapped: false }],
        foldableGridCols: 6,
        toolbarText: '直板机 折叠屏 重置数据',
        rightPanelText: '计划员 车间调度员 生产总监',
        resetButtonCount: 1,
        l2DualTab: { hasCreateTab: true, hasHistoryTab: true, canSwitchTabs: true },
        l2TabBarVisible: false,
      }).ok === true,
    },
    {
      name: 'RED Issue #80 detector catches raw camelCase and -01/-02 fake enums on workbench and detail text',
      ok: (() => {
        const wb = validateH5PreAudit({
          headerTitle: '线束排产',
          workbenchText: '待审批 4 dailyCapacityMinutes equipmentState-01',
          detailText: '产线详情 lineStatus-02 maxLoadRate 85%',
          l2TabBarVisible: false,
        });
        const liveDetail = detectH5Issue80Leaks('设备状态 equipmentState-01 日产能 dailyCapacityMinutes');
        return !wb.ok &&
          wb.issues.some((i) => i.startsWith('workbench_raw_camel_keys:')) &&
          wb.issues.some((i) => i.startsWith('workbench_raw_fallback_values:')) &&
          wb.issues.some((i) => i.startsWith('detail_raw_camel_keys:')) &&
          wb.issues.some((i) => i.startsWith('detail_raw_fallback_values:')) &&
          liveDetail.rawCamelKeys.includes('dailyCapacityMinutes') &&
          liveDetail.fakeEnumValues.includes('equipmentState-01');
      })(),
    },
    {
      name: 'GREEN Issue #80 detector passes clean Chinese workbench and detail text',
      ok: (() => {
        const r = validateH5PreAudit({
          headerTitle: '线束排产',
          workbenchText: '待审批 4 总记录 24 今日排产正常',
          detailText: '产线与设备主档详情 日产能 300 分钟 设备状态 正常运行',
          l2TabBarVisible: false,
        });
        const clean = detectH5Issue80Leaks('产线与设备主档详情 日产能 300 分钟 设备状态 正常运行');
        return r.ok && clean.rawCamelKeys.length === 0 && clean.fakeEnumValues.length === 0;
      })(),
    },
    {
      name: 'RED Client-Safe Tour rejects internal pitch terms, raw pixel dimensions, and out-of-range step counts',
      ok: (() => {
        const badTerms = validateClientSafeTour({
          overlayText: '演示者内部备注：本页核心卖点用于逼单和解决客户痛点',
          steps: [
            { title: '讲解词：切到手机端 390×844', surface: 'h5', targetRoute: '/workbench' },
            { title: '话术引导与demo脚本', surface: 'pc', targetRoute: '/dashboard', talkingPoint: '重点强调ROI' },
            { title: '桌面端 1440×900 总览', surface: 'pc', targetRoute: '/orders' },
          ],
        });
        const badCount = validateClientSafeTour({
          steps: [{ title: '单步预览', surface: 'pc', targetRoute: '/dashboard' }],
        });
        return !badTerms.ok &&
          badTerms.issues.some((i) => i.includes('话术')) &&
          badTerms.issues.some((i) => i.includes('讲解词')) &&
          badTerms.issues.some((i) => i.includes('卖点')) &&
          badTerms.issues.some((i) => i.includes('逼单')) &&
          badTerms.issues.some((i) => i.includes('痛点')) &&
          badTerms.issues.some((i) => i.includes('demo脚本')) &&
          badTerms.issues.some((i) => i.includes('内部备注')) &&
          badTerms.issues.some((i) => i.includes('演示者')) &&
          badTerms.issues.some((i) => i.startsWith('tour_raw_pixel_dimension:')) &&
          badTerms.issues.some((i) => i.startsWith('tour_forbidden_field:')) &&
          !badCount.ok &&
          badCount.issues.includes('tour_step_count_out_of_range:1');
      })(),
    },
    {
      name: 'GREEN Client-Safe Tour accepts clean 4-step tour with surface/dept/role switches and routes',
      ok: validateClientSafeTour({
        title: '双端业务体验导览',
        steps: [
          { title: '经营总览', surface: 'pc', dept: 'dept_sales', role: 'director', targetRoute: '/dashboard' },
          { title: '销售订单列表', surface: 'pc', dept: 'dept_sales', role: 'sales_rep', targetRoute: '/orders' },
          { title: '移动工作台', surface: 'h5', dept: 'dept_ops', role: 'operator', targetRoute: '/workbench' },
          { title: '审批中心', surface: 'h5', dept: 'dept_finance', role: 'approver', targetRoute: '/approvals' },
        ],
      }).ok === true,
    },
    {
      name: 'RED activeDept negative RBAC rejects allowed access, row leaks, or unblocked writes',
      ok: (() => {
        const allowed = validateDeptRbacNegative({
          activeDept: 'dept_sales',
          targetDept: 'dept_claims',
          allowed: true,
          unauthorizedRows: 0,
          unauthorizedWriteBlocked: true,
        });
        const leaked = validateDeptRbacNegative({
          activeDept: 'dept_sales',
          targetDept: 'dept_claims',
          allowed: false,
          unauthorizedRows: 3,
          unauthorizedWriteBlocked: true,
        });
        const unblocked = validateDeptRbacNegative({
          activeDept: 'dept_sales',
          targetDept: 'dept_claims',
          allowed: false,
          unauthorizedRows: 0,
          unauthorizedWriteBlocked: false,
        });
        return !allowed.ok && allowed.issues.includes('dept_rbac_access_not_denied') &&
          !leaked.ok && leaked.issues.includes('dept_rbac_row_leak:3') &&
          !unblocked.ok && unblocked.issues.includes('dept_rbac_write_not_blocked');
      })(),
    },
    {
      name: 'GREEN activeDept negative RBAC passes fail-closed cross-department denial',
      ok: validateDeptRbacNegative({
        activeDept: 'dept_sales',
        targetDept: 'dept_claims',
        allowed: false,
        unauthorizedRows: 0,
        unauthorizedWriteBlocked: true,
      }).ok === true,
    },
  ];

  const mockInstDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pwcli-eval-mockinst-'));
  try {
    const pcGen = path.join(mockInstDir, 'apps/pc-admin/src/generated');
    const h5Gen = path.join(mockInstDir, 'apps/h5-mobile/src/generated');
    const h5Assets = path.join(mockInstDir, 'apps/h5-mobile/dist/assets');
    fs.mkdirSync(pcGen, { recursive: true });
    fs.mkdirSync(h5Gen, { recursive: true });
    fs.mkdirSync(h5Assets, { recursive: true });
    const seedStub = 'import type { BlueprintSeedState } from "./types.gen";\nexport const INITIAL_SEED: BlueprintSeedState = { "sku": [{ "status": "在售" }] };\nexport function createInitialSeed() { return INITIAL_SEED; }\n';
    fs.writeFileSync(path.join(pcGen, 'mockSeed.gen.ts'), seedStub);
    fs.writeFileSync(path.join(h5Gen, 'mockSeed.gen.ts'), seedStub);
    const foundSeeds = findSeedFiles(mockInstDir).map((f) => path.relative(mockInstDir, f).replace(/\\/g, '/'));
    cases.push({
      name: 'findSeedFiles discovers apps/*/src/generated/mockSeed.gen.ts',
      ok: foundSeeds.includes('apps/pc-admin/src/generated/mockSeed.gen.ts') && foundSeeds.includes('apps/h5-mobile/src/generated/mockSeed.gen.ts'),
    });
    const parsedSeed = parseSeedFile(path.join(pcGen, 'mockSeed.gen.ts'));
    cases.push({
      name: 'parseSeedFile reads INITIAL_SEED from mockSeed.gen.ts',
      ok: Array.isArray(parsedSeed.sku) && parsedSeed.sku[0]?.status === '在售',
    });
    fs.writeFileSync(
      path.join(h5Assets, 'index-test.js'),
      'const r=[{path:"/audit"},{path:"/templates/agent-approvals"},{path:"/templates/billing-center"},{path:"/WCL-20261225-01/WCL-20261225-04"},{path:"/BOM-20261226-01"},{path:"/profile"},{path:"/approvals"}];',
    );
    const discoveredH5 = discoverH5RoutesFromBundle(path.join(mockInstDir, 'apps/h5-mobile/dist'));
    cases.push({
      name: 'discoverH5RoutesFromBundle excludes /templates/* showcase routes',
      ok: discoveredH5.includes('/audit') && discoveredH5.includes('/profile') && !discoveredH5.some((r) => r.startsWith('/templates')),
    });
    cases.push({
      name: 'discoverH5RoutesFromBundle filters uppercase tree seed paths',
      ok: !discoveredH5.includes('/WCL-20261225-01/WCL-20261225-04') && !discoveredH5.includes('/BOM-20261226-01') && !discoveredH5.some((r) => /[A-Z]/.test(r)),
    });
    cases.push({
      name: 'pickFormSubmitButton rejects numbered wizard step tabs',
      ok: isWizardStepButtonLabel('3 确认提交') === true && pickFormSubmitButton([{ label: '1 基本信息' }, { label: '3 确认提交' }]) === null && pickFormSubmitButton([{ label: '3 确认提交' }, { label: '确认提交' }])?.label === '确认提交',
    });
  } finally {
    fs.rmSync(mockInstDir, { recursive: true, force: true });
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pwcli-eval-selftest-'));
  try {
    const reportPath = path.join(tmpDir, 'report.json');
    const shotPath = path.join(tmpDir, 'shot.png');
    const receiptPath = path.join(tmpDir, 'receipt.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      label: 'self-test',
      runner: '@playwright/cli',
      passed: 15,
      failed: 0,
      dynamicActions: {
        filter: true,
        formSubmit: true,
        overlayLayout: true,
        workflowTransition: true,
        reloadPersistence: 'PERSISTED',
      },
      screenshots: [shotPath],
    }));
    fs.writeFileSync(shotPath, Buffer.alloc(2048, 1));
    fs.writeFileSync(receiptPath, JSON.stringify({
      generatorId: 'gen-1',
      evaluatorId: 'eval-pwcli-1',
      e2eReportPath: reportPath,
      screenshots: [shotPath],
      visualReviewed: true,
    }));
    execFileSync(process.execPath, [LOCK_SCRIPT, '--receipt', receiptPath], { stdio: 'pipe' });
    cases.push({ name: 'report.json passes verify-workflow-lock.mjs', ok: true });
  } catch (err) {
    cases.push({ name: 'report.json passes verify-workflow-lock.mjs', ok: false, detail: err.message });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  const domBadPc = validateDomStructureRedlines({
    surface: 'pc',
    nestedDialogCount: 1,
    hasFormAndTableTiledTogether: true,
    untabbedTableCount: 2,
    h5L2HasBottomTabBar: false,
    h5ResetButtonCount: 0,
  });
  const domBadH5 = validateDomStructureRedlines({
    surface: 'h5',
    nestedDialogCount: 0,
    hasFormAndTableTiledTogether: false,
    untabbedTableCount: 1,
    h5L2HasBottomTabBar: true,
    h5ResetButtonCount: 2,
  });
  cases.push({
    name: 'RED DOM structure redlines reject nested dialog, form+table tiling, untabbed dual tables, and H5 L2 tabbar/dup reset',
    ok: !domBadPc.ok
      && domBadPc.issues.some((i) => i.startsWith('dom_nested_dialog:'))
      && domBadPc.issues.includes('dom_form_table_tiled')
      && domBadPc.issues.some((i) => i.startsWith('dom_untabbed_dual_tables:'))
      && !domBadH5.ok
      && domBadH5.issues.includes('dom_h5_l2_bottom_tabbar')
      && domBadH5.issues.some((i) => i.startsWith('dom_h5_duplicate_reset:')),
  });
  const domGoodPc = validateDomStructureRedlines({
    surface: 'pc',
    nestedDialogCount: 0,
    hasFormAndTableTiledTogether: false,
    untabbedTableCount: 1,
    h5L2HasBottomTabBar: false,
    h5ResetButtonCount: 0,
  });
  const domGoodH5 = validateDomStructureRedlines({
    surface: 'h5',
    nestedDialogCount: 0,
    hasFormAndTableTiledTogether: false,
    untabbedTableCount: 1,
    h5L2HasBottomTabBar: false,
    h5ResetButtonCount: 1,
  });
  cases.push({
    name: 'GREEN DOM structure redlines accept clean PC and H5 snapshots',
    ok: domGoodPc.ok && domGoodH5.ok,
  });
  const crashYaml = '- heading "页面加载异常" [level=1]\n- paragraph: 请尝试重新加载当前页面\n- button "重新加载" [ref=e1]';
  const formCrashCheck = evaluateCreateFormOpen({ yaml: crashYaml, textboxesCount: 0, buttonsCount: 1, hasSubmitOrNext: false });
  const formEmptyCheck = evaluateCreateFormOpen({ yaml: '- main: 空白内容', textboxesCount: 0, buttonsCount: 0, hasSubmitOrNext: false });
  const detailCrashCheck = evaluateDetailViewOpen({ yaml: crashYaml });
  const formGoodCheck = evaluateCreateFormOpen({ yaml: '- heading "新建工序报工"\n- textbox "班次" [ref=e2]\n- button "提交保存" [ref=e3]', textboxesCount: 1, buttonsCount: 2, hasSubmitOrNext: true });
  const detailGoodCheck = evaluateDetailViewOpen({ yaml: '- heading "工序报工详情"\n- text: 工单编号 WO-2026-001 产线 A1 合格数量 120 报工状态 已提交' });
  cases.push({
    name: 'RED runtime crash oracle rejects ErrorBoundary on create form and detail view plus 0-control silent swallow',
    ok: !formCrashCheck.ok
      && formCrashCheck.reason === 'error_boundary_crash'
      && !formEmptyCheck.ok
      && formEmptyCheck.reason === 'empty_form_no_controls'
      && !detailCrashCheck.ok
      && detailCrashCheck.reason === 'error_boundary_crash',
  });
  cases.push({
    name: 'GREEN runtime crash oracle accepts healthy create form and detail view snapshots',
    ok: formGoodCheck.ok && detailGoodCheck.ok,
  });
  for (const fixture of ENGLISH_STATUS_LEAK_FIXTURES) {
    const leaked = detectLeakedEnglishStatusTokens(fixture.text);
    cases.push({ name: fixture.name, ok: fixture.expectEmpty ? leaked.length === 0 : fixture.expectTokens.every((t) => leaked.includes(t)) });
  }
  const qtyBad = checkSeedInvariants({ wave: [{ status: '待拣货', totalPlannedQty: 1, totalPickedQty: 11 }, { status: '拣货中', plannedQty: 5, actualQty: 8 }] }, 'wms');
  const ovBad = checkViewportOverflow({ scrollWidth: 420, clientWidth: 390, innerWidth: 390, clippedElements: [{ selector: '[data-testid="h5-reset-demo-data"]', label: '重置数据', right: 418, innerWidth: 390 }] });
  cases.push(
    { name: 'RED seed invariant catches totalPickedQty>totalPlannedQty and actualQty>plannedQty', ok: qtyBad.some((e) => e.includes('totalPickedQty(11)>totalPlannedQty(1)')) && qtyBad.some((e) => e.includes('actualQty(8)>plannedQty(5)')) },
    { name: 'GREEN seed invariant passes totalPickedQty<=totalPlannedQty', ok: checkSeedInvariants({ wave: [{ status: '待拣货', totalPlannedQty: 10, totalPickedQty: 8 }, { status: '已完成', plannedQty: 5, actualQty: 5 }] }, 'wms').length === 0 },
    { name: 'RED viewport overflow catches docOverflow and clipped reset button', ok: !ovBad.ok && ovBad.issues.includes('viewport_horizontal_overflow:30px') && ovBad.issues.some((i) => i.startsWith('element_right_edge_clipped:[data-testid="h5-reset-demo-data"]:重置数据:418>390')) },
    { name: 'GREEN viewport overflow passes clean viewport', ok: checkViewportOverflow({ scrollWidth: 390, clientWidth: 390, innerWidth: 390, clippedElements: [] }).ok === true },
  );

  let failed = 0;
  for (const c of cases) {
    console.log(`${c.ok ? 'PASS' : 'FAIL'} ${c.name}${c.detail ? ` — ${c.detail}` : ''}`);
    if (!c.ok) failed += 1;
  }
  if (failed > 0) {
    process.stderr.write(`pwcli-proofshot-eval self-test failed: ${failed}/${cases.length}\n`);
    process.exit(1);
  }
  console.log(`pwcli-proofshot-eval self-test passed: ${cases.length}/${cases.length}`);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH;
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    runSelfTest(args);
  } else {
    runEvaluation(args).catch((err) => {
      console.error(err.message || err);
      process.exit(1);
    });
  }
}
