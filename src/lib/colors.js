import { hexToCss } from './editor';

const RECENT_KEY = 'frame.recentColors.v1';
const BRAND_KEY = 'frame.brandPalette.v1';

const listeners = new Set();

function hex(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return null;
  return hexToCss(trimmed);
}

function read(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? [...new Set(parsed.map(hex).filter(Boolean))] : [];
  } catch {
    return [];
  }
}

function write(key, colors) {
  try {
    localStorage.setItem(key, JSON.stringify(colors));
  } catch {
    /* storage may be full or blocked */
  }
  listeners.forEach((listener) => listener());
}

export function getRecentColors() {
  return read(RECENT_KEY);
}

export function pushRecentColor(color) {
  const value = hex(color);
  if (!value) return;
  const current = getRecentColors().filter((item) => item !== value);
  write(RECENT_KEY, [value, ...current].slice(0, 12));
}

export function getBrandPalette() {
  return read(BRAND_KEY);
}

export function saveBrandPalette(colors) {
  write(BRAND_KEY, colors.map(hex).filter(Boolean).slice(0, 16));
}

export function addBrandColor(color) {
  const value = hex(color);
  if (!value) return getBrandPalette();
  const next = [value, ...getBrandPalette().filter((item) => item !== value)].slice(0, 16);
  write(BRAND_KEY, next);
  return next;
}

export function removeBrandColor(color) {
  const next = getBrandPalette().filter((item) => item !== color);
  write(BRAND_KEY, next);
  return next;
}

export function subscribeColors(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
