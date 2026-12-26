export interface ChartThemeTokens {
  palette: string[];
  axis: string;
  grid: string;
  tooltipBg: string;
  tooltipBorder: string;
  textPrimary: string;
  textSecondary: string;
  surfaceCard: string;
  borderSplit: string;
  fontFamily: string;
}

const DEFAULT_FONT_FAMILY =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif";

const LIGHT_PALETTE_POOL = [
  '#1677ff',
  '#13c2c2',
  '#52c41a',
  '#faad14',
  '#722ed1',
  '#fa541c',
  '#eb2f96',
  '#2f54eb',
  '#f5222d',
  '#fa8c16'
];

const DARK_PALETTE_POOL = [
  '#4096ff',
  '#36cfc9',
  '#73d13d',
  '#ffc53d',
  '#9254de',
  '#ff7a45',
  '#f759ab',
  '#597ef7',
  '#ff4d4f',
  '#ffa940'
];

const MIN_HUE_DISTANCE = 22;

function normalizeHex(color: string): string {
  const trimmed = color.trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
  }
  return trimmed;
}

function hexToHue(color: string): number | null {
  const hex = normalizeHex(color);
  if (!/^#[0-9a-f]{6}$/.test(hex)) {
    return null;
  }
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) {
    return null;
  }
  let hue = 0;
  if (max === r) {
    hue = ((g - b) / delta) % 6;
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }
  const deg = hue * 60;
  return deg < 0 ? deg + 360 : deg;
}

function hueDistance(a: number, b: number): number {
  const diff = Math.abs(a - b);
  return Math.min(diff, 360 - diff);
}

function buildBrandAwarePalette(primaryColor: string, isDark: boolean): string[] {
  const pool = isDark ? DARK_PALETTE_POOL : LIGHT_PALETTE_POOL;
  const primaryHex = normalizeHex(primaryColor);
  const primaryHue = hexToHue(primaryHex);
  const remaining = pool.filter((candidate) => {
    const candidateHex = normalizeHex(candidate);
    if (candidateHex === primaryHex) {
      return false;
    }
    if (primaryHue !== null) {
      const candidateHue = hexToHue(candidateHex);
      if (candidateHue !== null && hueDistance(primaryHue, candidateHue) < MIN_HUE_DISTANCE) {
        return false;
      }
    }
    return true;
  });
  return [primaryColor.trim(), ...remaining.slice(0, 7)];
}

function readVar(styles: CSSStyleDeclaration, name: string, fallback: string): string {
  const value = styles.getPropertyValue(name).trim();
  return value || fallback;
}

export function readChartThemeTokens(): ChartThemeTokens {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      palette: buildBrandAwarePalette('#1677ff', false),
      axis: 'rgba(0, 0, 0, 0.45)',
      grid: '#f0f0f0',
      tooltipBg: '#ffffff',
      tooltipBorder: '#d9d9d9',
      textPrimary: 'rgba(0, 0, 0, 0.88)',
      textSecondary: 'rgba(0, 0, 0, 0.45)',
      surfaceCard: '#ffffff',
      borderSplit: '#f0f0f0',
      fontFamily: DEFAULT_FONT_FAMILY
    };
  }

  const rootStyles = window.getComputedStyle(document.documentElement);
  const bodyStyles = window.getComputedStyle(document.body);
  const isDark = document.documentElement.dataset.theme === 'dark';
  const primary = readVar(rootStyles, '--brand-primary', '#1677ff');
  const palette = buildBrandAwarePalette(primary, isDark);

  return {
    palette,
    axis: readVar(rootStyles, '--chart-axis', 'rgba(0, 0, 0, 0.45)'),
    grid: readVar(rootStyles, '--chart-grid', '#f0f0f0'),
    tooltipBg: readVar(rootStyles, '--chart-tooltip-bg', '#ffffff'),
    tooltipBorder: readVar(rootStyles, '--chart-tooltip-border', '#d9d9d9'),
    textPrimary: readVar(rootStyles, '--text-primary', 'rgba(0, 0, 0, 0.88)'),
    textSecondary: readVar(rootStyles, '--text-secondary', 'rgba(0, 0, 0, 0.45)'),
    surfaceCard: readVar(rootStyles, '--surface-card', '#ffffff'),
    borderSplit: readVar(rootStyles, '--border-split', '#f0f0f0'),
    fontFamily: bodyStyles.fontFamily || DEFAULT_FONT_FAMILY
  };
}

type ThemeListener = () => void;

const listeners = new Set<ThemeListener>();
let sharedObserver: MutationObserver | null = null;

function ensureObserver() {
  if (sharedObserver || typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
    return;
  }
  sharedObserver = new MutationObserver(() => {
    listeners.forEach((fn) => fn());
  });
  sharedObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-brand']
  });
}

function cleanupObserver() {
  if (listeners.size === 0 && sharedObserver) {
    sharedObserver.disconnect();
    sharedObserver = null;
  }
}

export function subscribeChartTheme(listener: ThemeListener): () => void {
  listeners.add(listener);
  ensureObserver();
  return () => {
    listeners.delete(listener);
    cleanupObserver();
  };
}
