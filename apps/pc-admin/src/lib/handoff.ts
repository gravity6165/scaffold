export interface HandoffPayload {
  sourceRoute?: string;
  entityType?: string;
  entityId?: string;
  recordCode?: string;
  status?: string;
  tab?: string;
  keyword?: string;
  returnTo?: string;
  extra?: Record<string, string | number | boolean | undefined>;
}

const RESERVED_KEYS = new Set([
  'sourceRoute',
  'entityType',
  'entityId',
  'recordCode',
  'status',
  'tab',
  'keyword',
  'returnTo'
]);

export function buildHandoffUrl(targetPath: string, payload: HandoffPayload): string {
  const [basePath, existingQuery] = targetPath.split('?');
  const params = new URLSearchParams(existingQuery || '');

  const assign = (key: string, value: string | undefined) => {
    if (value !== undefined && value.trim().length > 0) {
      params.set(key, value.trim());
    }
  };

  assign('sourceRoute', payload.sourceRoute);
  assign('entityType', payload.entityType);
  assign('entityId', payload.entityId);
  assign('recordCode', payload.recordCode);
  assign('status', payload.status);
  assign('tab', payload.tab);
  assign('keyword', payload.keyword);
  assign('returnTo', payload.returnTo);

  if (payload.extra) {
    for (const [key, value] of Object.entries(payload.extra)) {
      if (value !== undefined && value !== null) {
        const serialized = String(value).trim();
        if (serialized.length > 0 && !RESERVED_KEYS.has(key)) {
          params.set(key, serialized);
        }
      }
    }
  }

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

type SearchParamsInput =
  | URLSearchParams
  | { get: (name: string) => string | null }
  | Record<string, string | string[] | undefined>;

function readParam(source: SearchParamsInput, key: string): string | undefined {
  if (typeof (source as URLSearchParams).get === 'function') {
    const val = (source as URLSearchParams).get(key);
    return val !== null && val.trim().length > 0 ? val.trim() : undefined;
  }
  const raw = (source as Record<string, string | string[] | undefined>)[key];
  if (Array.isArray(raw)) {
    const first = raw[0];
    return typeof first === 'string' && first.trim().length > 0 ? first.trim() : undefined;
  }
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : undefined;
}

export function parseHandoffParams(searchParams: SearchParamsInput): HandoffPayload {
  const payload: HandoffPayload = {
    sourceRoute: readParam(searchParams, 'sourceRoute'),
    entityType: readParam(searchParams, 'entityType'),
    entityId: readParam(searchParams, 'entityId'),
    recordCode: readParam(searchParams, 'recordCode'),
    status: readParam(searchParams, 'status'),
    tab: readParam(searchParams, 'tab'),
    keyword: readParam(searchParams, 'keyword'),
    returnTo: readParam(searchParams, 'returnTo')
  };

  const extra: Record<string, string> = {};
  if (searchParams instanceof URLSearchParams) {
    searchParams.forEach((val, key) => {
      if (!RESERVED_KEYS.has(key) && val.trim().length > 0) {
        extra[key] = val.trim();
      }
    });
  } else if (typeof (searchParams as URLSearchParams).get !== 'function') {
    for (const [key, raw] of Object.entries(searchParams)) {
      if (RESERVED_KEYS.has(key)) {
        continue;
      }
      const val = Array.isArray(raw) ? raw[0] : raw;
      if (typeof val === 'string' && val.trim().length > 0) {
        extra[key] = val.trim();
      }
    }
  }

  if (Object.keys(extra).length > 0) {
    payload.extra = extra;
  }

  return payload;
}
