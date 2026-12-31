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

const ENGLISH_STATUS_SNAKE_RE = /\b(?:under|in|on|pending|trial|credit|near|snapshot|triage|partial|checked|awaiting|waiting)_[a-z]+(?:_[a-z]+)*\b/g;
const ENGLISH_STATUS_WORD_RE = /\b(?:operating|commissioning|decommissioned|suspended|superseded|hidden|discontinued|quarantine|scrapped|retired|obsolete|deprecated|direct_grid|sub_metered|electricity_passthrough|service_fee_share)\b/g;
const BENIGN_ENGLISH_TOKENS = new Set(['node_modules', 'scaffold_preview']);

export function detectLeakedEnglishStatusTokens(text) {
  const cleaned = String(text || '')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, ' ')
    .replace(/(?:[A-Za-z0-9][A-Za-z0-9._/-]*\d[A-Za-z0-9._/-]*)/g, ' ');
  const leaks = new Set();
  for (const m of cleaned.match(ENGLISH_STATUS_SNAKE_RE) || []) {
    if (!BENIGN_ENGLISH_TOKENS.has(m)) leaks.add(m);
  }
  for (const m of cleaned.match(ENGLISH_STATUS_WORD_RE) || []) {
    leaks.add(m);
  }
  return Array.from(leaks).sort();
}

const H5_ALLOWED_CAMEL_KEYS = new Set(['localStorage', 'sessionStorage', 'dataUrl', 'appId', 'userId', 'kW', 'kWh', 'mV', 'Ah']);
const H5_RAW_CAMEL_RE = /[a-z][a-z0-9]+[A-Z][a-zA-Z0-9]+/g;
const H5_FAKE_ENUM_RE = /[a-zA-Z]+-0\d\b/g;

export function detectH5Issue80Leaks(text) {
  const src = String(text || '');
  if (!src) return { rawCamelKeys: [], fakeEnumValues: [] };
  const camelMatches = src.match(H5_RAW_CAMEL_RE) || [];
  const rawCamelKeys = Array.from(new Set(camelMatches.filter((k) => !H5_ALLOWED_CAMEL_KEYS.has(k))));
  const enumMatches = src.match(H5_FAKE_ENUM_RE) || [];
  const fakeEnumValues = Array.from(new Set(enumMatches));
  return { rawCamelKeys, fakeEnumValues };
}

export const ENGLISH_STATUS_LEAK_FIXTURES = [
  { name: 'RED leaked English status tokens catch snake_case ids and standalone status words', text: 'under_maintenance suspended pending_approval', expectTokens: ['pending_approval', 'suspended', 'under_maintenance'] },
  { name: 'GREEN leaked English status tokens exempt codes, units, brands, admin role/entity ids and CJK status', text: 'ST-SZ-001 40kW P0 SKU-MOD-40KW CRM ERP Ctrl K audit_director planner_admin node_hierarchy 正式运营 检修中 暂停营业', expectEmpty: true }
];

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
