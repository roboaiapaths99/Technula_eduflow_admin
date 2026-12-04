/**
 * School-scoped theme helper using CSS variables on :root.
 * Computes accessible contrast text and derived hover/light/border tokens.
 */

const DEFAULT_COLOR = '#635bff';

function normalizeHex(hex) {
  if (!hex || typeof hex !== 'string') return DEFAULT_COLOR;
  let clean = hex.trim();
  if (!clean.startsWith('#')) clean = `#${clean}`;
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    clean = `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return /^#[0-9a-fA-F]{6}$/.test(clean) ? clean.toLowerCase() : DEFAULT_COLOR;
}

function hexToRgb(hex) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function getContrastTextColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.45 ? '#0f172a' : '#ffffff';
}

function darkenHex(hex, amount = 18) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r - amount)}${toHex(g - amount)}${toHex(b - amount)}`;
}

export function applySchoolTheme(brandColor) {
  if (typeof document === 'undefined') return;
  const primary = normalizeHex(brandColor);
  const { r, g, b } = hexToRgb(primary);
  const root = document.documentElement.style;
  root.setProperty('--primary', primary);
  root.setProperty('--primary-hover', darkenHex(primary, 18));
  root.setProperty('--primary-light', `rgba(${r}, ${g}, ${b}, 0.09)`);
  root.setProperty('--primary-border', `rgba(${r}, ${g}, ${b}, 0.24)`);
  root.setProperty('--primary-contrast', getContrastTextColor(primary));
}

export function resetSchoolTheme() {
  applySchoolTheme(DEFAULT_COLOR);
}
