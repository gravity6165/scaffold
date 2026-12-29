export interface DerivedEnumFilter {
  key: string;
  label: string;
  options: string[];
}

export interface DerivedDateFilter {
  key: string;
  label: string;
  anchorDate: string;
}

export interface DerivedListFilters {
  primaryEnum: DerivedEnumFilter | null;
  primaryDate: DerivedDateFilter | null;
  extraEnums: DerivedEnumFilter[];
}

export type DateQuickRange = '__all__' | '7d' | '30d' | 'month';

const EXCLUDED_ENUM_KEY_RE =
  /^(?:id|status|code|name|title|remark|notes|description|address|phone|mobile|email|avatar|url|image|photo)$/i;

const EXCLUDED_ENUM_SUFFIX_RE =
  /(?:id|code|no|number|phone|mobile|tel|email|remark|note|desc|summary|reason|comment|address|url|img|photo|content|detail|name|title)$/i;

const HIGH_PRIORITY_ENUM_RE =
  /(?:type|category|level|tier|grade|channel|source|mode|method|species|breed|dept|department|service|plan|package|priority|urgency|severity|bay|zone|area|stage|kind|class|group)$/i;

const DATE_KEY_RE = /(?:date|time|at|day)$/i;
const ISO_DATE_PREFIX_RE = /^(\d{4}-\d{2}-\d{2})/;
const PURE_NUMBER_RE = /^-?\d+(?:\.\d+)?$/;
const CODE_LIKE_VALUE_RE = /^[A-Z]{2,}-\d+/;

export function extractIsoDatePart(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const match = raw.trim().match(ISO_DATE_PREFIX_RE);
  return match ? match[1] : null;
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function deriveListFilters(
  fieldSchemas: Array<{ key: string; label: string; type: string }>,
  records: Array<Record<string, unknown>>
): DerivedListFilters {
  const dateCandidates: Array<{ key: string; label: string; anchorDate: string; score: number }> = [];
  const enumCandidates: Array<DerivedEnumFilter & { score: number }> = [];

  for (const field of fieldSchemas) {
    const key = field.key;
    if (!key || key === 'status') {
      continue;
    }

    const isoDates: string[] = [];
    for (const row of records) {
      const parsed = extractIsoDatePart(row[key]);
      if (parsed) {
        isoDates.push(parsed);
      }
    }

    const isDateField =
      field.type === 'date' ||
      field.type === 'datetime' ||
      (DATE_KEY_RE.test(key) && isoDates.length > 0);

    if (isDateField && isoDates.length > 0) {
      isoDates.sort();
      const anchorDate = isoDates[isoDates.length - 1];
      const isUpdatedAt = /^updated/i.test(key);
      const score = isUpdatedAt ? 1 : 2;
      dateCandidates.push({
        key,
        label: field.label || key,
        anchorDate,
        score
      });
      continue;
    }

    if (
      field.type === 'number' ||
      field.type === 'textarea' ||
      field.type === 'date' ||
      field.type === 'datetime' ||
      EXCLUDED_ENUM_KEY_RE.test(key) ||
      EXCLUDED_ENUM_SUFFIX_RE.test(key)
    ) {
      continue;
    }

    const uniqueValues = new Set<string>();
    let validValues = true;
    for (const row of records) {
      const raw = row[key];
      if (raw === null || raw === undefined || raw === '') {
        continue;
      }
      if (typeof raw !== 'string') {
        validValues = false;
        break;
      }
      const trimmed = raw.trim();
      if (!trimmed) {
        continue;
      }
      if (
        trimmed.length > 24 ||
        ISO_DATE_PREFIX_RE.test(trimmed) ||
        PURE_NUMBER_RE.test(trimmed) ||
        CODE_LIKE_VALUE_RE.test(trimmed)
      ) {
        validValues = false;
        break;
      }
      uniqueValues.add(trimmed);
      if (uniqueValues.size > 8) {
        validValues = false;
        break;
      }
    }

    if (!validValues || uniqueValues.size < 2) {
      continue;
    }

    const priorityBonus = HIGH_PRIORITY_ENUM_RE.test(key) ? 10 : 0;
    const reuseBonus = records.length > uniqueValues.size ? 3 : 0;
    const compactnessBonus = uniqueValues.size <= 5 ? 2 : 0;
    enumCandidates.push({
      key,
      label: field.label || key,
      options: Array.from(uniqueValues),
      score: priorityBonus + reuseBonus + compactnessBonus
    });
  }

  enumCandidates.sort((a, b) => b.score - a.score || a.options.length - b.options.length);

  if (dateCandidates.length === 0) {
    for (const [fallbackKey, fallbackLabel] of [
      ['createdAt', '创建时间'],
      ['updatedAt', '更新时间']
    ] as const) {
      const isoDates: string[] = [];
      for (const row of records) {
        const parsed = extractIsoDatePart(row[fallbackKey]);
        if (parsed) {
          isoDates.push(parsed);
        }
      }
      if (isoDates.length > 0) {
        isoDates.sort();
        dateCandidates.push({
          key: fallbackKey,
          label: fallbackLabel,
          anchorDate: isoDates[isoDates.length - 1],
          score: 1
        });
        break;
      }
    }
  }

  dateCandidates.sort((a, b) => b.score - a.score);

  const primaryEnum = enumCandidates[0]
    ? {
        key: enumCandidates[0].key,
        label: enumCandidates[0].label,
        options: enumCandidates[0].options
      }
    : null;

  const extraEnums = enumCandidates.slice(1, 5).map((item) => ({
    key: item.key,
    label: item.label,
    options: item.options
  }));

  const primaryDate = dateCandidates[0]
    ? {
        key: dateCandidates[0].key,
        label: dateCandidates[0].label,
        anchorDate: dateCandidates[0].anchorDate
      }
    : null;

  return {
    primaryEnum,
    primaryDate,
    extraEnums
  };
}

export function matchesDateFilter(
  raw: unknown,
  quickRange: DateQuickRange,
  dateFrom: string,
  dateTo: string,
  anchorDate: string
): boolean {
  if (quickRange === '__all__' && !dateFrom && !dateTo) {
    return true;
  }
  const iso = extractIsoDatePart(raw);
  if (!iso) {
    return false;
  }
  if (dateFrom && iso < dateFrom) {
    return false;
  }
  if (dateTo && iso > dateTo) {
    return false;
  }
  if (quickRange === '7d') {
    const start = shiftIsoDate(anchorDate, -6);
    return iso >= start && iso <= anchorDate;
  }
  if (quickRange === '30d') {
    const start = shiftIsoDate(anchorDate, -29);
    return iso >= start && iso <= anchorDate;
  }
  if (quickRange === 'month') {
    return iso.slice(0, 7) === anchorDate.slice(0, 7);
  }
  return true;
}
