export const RUNTIME_CRASH_PATTERNS = [
  { id: 'error_boundary_cn', re: /页面加载异常/ },
  { id: 'error_boundary_reload', re: /请尝试重新加载当前页面/ },
  { id: 'react_minified_error', re: /Minified React error/i },
  { id: 'next_app_error', re: /Application error:\s*a client-side exception/i },
  { id: 'unhandled_runtime_error', re: /Unhandled Runtime Error/i }
];

const RAW_SNAKE_KEY_RE = /\b[a-z]{3,}_[a-z0-9_]{2,}\b/g;
const RAW_CAMEL_KEY_RE = /\b[a-z]{3,}[A-Z][a-zA-Z0-9]{2,}\b/g;

const ALLOWED_ENGLISH_TOKENS = new Set([
  'playWright',
  'nextJs',
  'cloudflarePages',
  'auto_parts',
  'scaffold_preview',
  'demoFactory',
  'localStorage',
  'sessionStorage'
]);

export function detectRuntimeCrashMarkers(yamlOrText) {
  const text = String(yamlOrText || '');
  const markers = [];
  for (const p of RUNTIME_CRASH_PATTERNS) {
    if (p.re.test(text)) markers.push(p.id);
  }
  return { crashed: markers.length > 0, markers };
}

export function detectRawEnglishKeyLeak(visibleText) {
  const cleaned = String(visibleText || '')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, ' ')
    .replace(/\b[A-Z]{2,6}-\d{2,4}(?:-\d{1,6})?\b/g, ' ');
  const leaks = new Set();
  for (const re of [RAW_SNAKE_KEY_RE, RAW_CAMEL_KEY_RE]) {
    const matches = cleaned.match(re) || [];
    for (const m of matches) {
      if (!ALLOWED_ENGLISH_TOKENS.has(m)) {
        leaks.add(m);
      }
    }
  }
  const list = Array.from(leaks).slice(0, 12);
  return { leaked: list.length > 0, keys: list };
}

export function evaluateCreateFormOpen({ yaml, textboxesCount = 0, buttonsCount = 0, hasSubmitOrNext = false }) {
  const crash = detectRuntimeCrashMarkers(yaml);
  if (crash.crashed) {
    return { ok: false, reason: 'error_boundary_crash', markers: crash.markers };
  }
  if (textboxesCount === 0 && !hasSubmitOrNext) {
    return { ok: false, reason: 'empty_form_no_controls', markers: [] };
  }
  if (buttonsCount === 0 && textboxesCount === 0) {
    return { ok: false, reason: 'empty_form_no_controls', markers: [] };
  }
  return { ok: true, reason: 'ok', markers: [] };
}

export function evaluateDetailViewOpen({ yaml }) {
  const crash = detectRuntimeCrashMarkers(yaml);
  if (crash.crashed) {
    return { ok: false, reason: 'error_boundary_crash', markers: crash.markers };
  }
  if (!yaml || String(yaml).trim().length < 40) {
    return { ok: false, reason: 'empty_detail_snapshot', markers: [] };
  }
  return { ok: true, reason: 'ok', markers: [] };
}

export function evaluateLivePageHealth({
  httpStatus = 200,
  bodyText = '',
  rootHeight = 0,
  routePath = '/',
  isCreateForm = false,
  textboxesCount = 0
}) {
  const failures = [];
  if (httpStatus !== 200) {
    failures.push(`http_status_${httpStatus}`);
  }
  const crash = detectRuntimeCrashMarkers(bodyText);
  if (crash.crashed) {
    failures.push(`runtime_crash:${crash.markers.join(',')}`);
  }
  if (Number(rootHeight) <= 200) {
    failures.push(`blank_or_collapsed_root:height=${rootHeight}`);
  }
  const leak = detectRawEnglishKeyLeak(bodyText);
  if (leak.leaked) {
    failures.push(`raw_english_key_leak:${leak.keys.slice(0, 5).join(',')}`);
  }
  if (isCreateForm && Number(textboxesCount) < 1) {
    failures.push(`create_form_missing_inputs:count=${textboxesCount}`);
  }
  return {
    ok: failures.length === 0,
    routePath,
    failures
  };
}

export function evaluateRollbackCircuitBreaker({
  failedSha = '',
  lastRollbackSha = '',
  lastRollbackIso = '',
  nowMs = Date.now(),
  cooldownMs = 30 * 60 * 1000
}) {
  const normFailed = String(failedSha || '').trim();
  const normLast = String(lastRollbackSha || '').trim();
  if (normFailed && normLast && normFailed === normLast) {
    return {
      allowRollback: false,
      reason: 'same_sha_already_rolled_back'
    };
  }
  if (lastRollbackIso) {
    const lastMs = Date.parse(lastRollbackIso);
    if (Number.isFinite(lastMs)) {
      const elapsedMs = nowMs - lastMs;
      if (elapsedMs >= 0 && elapsedMs < cooldownMs) {
        return {
          allowRollback: false,
          reason: 'cooldown_active',
          remainingSec: Math.ceil((cooldownMs - elapsedMs) / 1000)
        };
      }
    }
  }
  return {
    allowRollback: true,
    reason: 'allowed'
  };
}
