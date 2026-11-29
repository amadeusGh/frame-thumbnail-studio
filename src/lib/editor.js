export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const FONTS = [
  { name: 'Montserrat', label: 'Montserrat' },
  { name: 'Inter', label: 'Inter' },
  { name: 'Manrope', label: 'Manrope' },
  { name: 'Oswald', label: 'Oswald' },
  { name: 'Roboto Condensed', label: 'Roboto Condensed' },
  { name: 'Rubik', label: 'Rubik' },
  { name: 'Unbounded', label: 'Unbounded' },
  { name: 'Russo One', label: 'Russo One' },
  { name: 'Bebas Neue', label: 'Bebas Neue' },
  { name: 'Playfair Display', label: 'Playfair Display' },
  { name: 'Caveat', label: 'Caveat' },
  { name: 'Press Start 2P', label: 'Press Start 2P' },
];

export const FONT_WEIGHTS = [400, 500, 600, 700, 800, 900];

export const DEFAULT_FILTERS = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  hue: 0,
  blur: 0,
  grayscale: 0,
  sepia: 0,
};

export const DEFAULT_CROP = { x: 0, y: 0, w: 1, h: 1 };

export const CROP_RATIOS = [
  { value: 'free', label: 'Free' },
  { value: 1, label: '1:1' },
  { value: 4 / 5, label: '4:5' },
  { value: 16 / 9, label: '16:9' },
];

export const DEFAULT_BACKGROUND = {
  type: 'gradient',
  color: '#0b0c10',
  from: '#232a45',
  to: '#0b0c10',
  angle: 145,
};

export const GRADIENT_PRESETS = [
  { name: 'Dusk', from: '#232a45', to: '#0b0c10', angle: 145 },
  { name: 'Flame', from: '#ff512f', to: '#dd2476', angle: 135 },
  { name: 'Acid', from: '#d7ff3e', to: '#00c2a8', angle: 120 },
  { name: 'Ultraviolet', from: '#7f00ff', to: '#e100ff', angle: 135 },
  { name: 'Ocean', from: '#00c6ff', to: '#0072ff', angle: 135 },
  { name: 'Sunset', from: '#ffb347', to: '#ff5e62', angle: 120 },
  { name: 'Mint', from: '#d9f99d', to: '#34d399', angle: 135 },
  { name: 'Mono', from: '#f5f5f4', to: '#a8a29e', angle: 135 },
  { name: 'Berry', from: '#ff0f7b', to: '#f89b29', angle: 120 },
  { name: 'Noir', from: '#3a3f52', to: '#0a0b0f', angle: 145 },
];

export const SOLID_PRESETS = [
  '#0b0c10',
  '#17181d',
  '#ffffff',
  '#f4efe6',
  '#ff3b30',
  '#ffb800',
  '#d7ff3e',
  '#22c55e',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
];

let counter = 0;

export function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  counter += 1;
  return `layer-${Date.now().toString(36)}-${counter}`;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeCrop(crop) {
  if (!crop || typeof crop !== 'object') return { ...DEFAULT_CROP };
  const x = clamp(Number(crop.x) || 0, 0, 0.99);
  const y = clamp(Number(crop.y) || 0, 0, 0.99);
  const w = clamp(Number(crop.w) || 1, 0.01, 1 - x);
  const h = clamp(Number(crop.h) || 1, 0.01, 1 - y);
  return { x, y, w, h };
}

export function isCropped(layer) {
  if (!layer || !layer.crop) return false;
  const crop = layer.crop;
  return (
    (crop.x || 0) > 0.0001 ||
    (crop.y || 0) > 0.0001 ||
    (crop.w ?? 1) < 0.9999 ||
    (crop.h ?? 1) < 0.9999
  );
}

/**
 * Maps a (possibly cropped) image into a layer box using the layer fit mode.
 * Returns the position and size the full source image should be drawn at,
 * so the cropped region lands inside the layer box.
 */
export function imagePlacement(layer) {
  const crop = normalizeCrop(layer.crop);
  const naturalW = Math.max(1, layer.naturalW || layer.w || 1);
  const naturalH = Math.max(1, layer.naturalH || layer.h || 1);
  const cropW = Math.max(1, crop.w * naturalW);
  const cropH = Math.max(1, crop.h * naturalH);

  let scaleX;
  let scaleY;
  if (layer.fit === 'fill') {
    scaleX = layer.w / cropW;
    scaleY = layer.h / cropH;
  } else {
    const scale =
      layer.fit === 'contain'
        ? Math.min(layer.w / cropW, layer.h / cropH)
        : Math.max(layer.w / cropW, layer.h / cropH);
    scaleX = scale;
    scaleY = scale;
  }

  const width = naturalW * scaleX;
  const height = naturalH * scaleY;
  const drawnW = cropW * scaleX;
  const drawnH = cropH * scaleY;
  const dx = (layer.w - drawnW) / 2;
  const dy = (layer.h - drawnH) / 2;

  return {
    left: dx - crop.x * naturalW * scaleX,
    top: dy - crop.y * naturalH * scaleY,
    width,
    height,
    drawnW,
    drawnH,
    dx,
    dy,
  };
}

export function hexToRgb(hex) {
  let value = String(hex || '#000000').replace('#', '').trim();
  if (value.length === 3) {
    value = value
      .split('')
      .map((char) => char + char)
      .join('');
  }
  if (!/^[0-9a-f]{6}$/i.test(value)) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

export function withAlpha(hex, alpha = 1) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export function hexToCss(hex) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(hex || '')) ? hex : '#000000';
}

export function backgroundCss(bg) {
  if (!bg || bg.type === 'solid') return bg?.color || '#0b0c10';
  return `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})`;
}

export function imageFilterCss(layer) {
  const f = layer.filters || DEFAULT_FILTERS;
  return [
    `brightness(${f.brightness}%)`,
    `contrast(${f.contrast}%)`,
    `saturate(${f.saturation}%)`,
    `hue-rotate(${f.hue}deg)`,
    `blur(${f.blur}px)`,
    `grayscale(${f.grayscale}%)`,
    `sepia(${f.sepia}%)`,
  ].join(' ');
}

export function textShadowCss(layer) {
  if (!layer.shadowEnabled) return 'none';
  return `${layer.shadowX || 0}px ${layer.shadowY || 0}px ${layer.shadowBlur || 0}px ${withAlpha(
    layer.shadowColor,
    layer.shadowOpacity
  )}`;
}

export function layerLabel(layer) {
  if (!layer) return '';
  if (layer.type === 'text') {
    const text = (layer.text || '').replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, 30) : 'Text';
  }
  return layer.name || 'Image';
}

export function createTextLayer(overrides = {}) {
  return {
    id: uid(),
    type: 'text',
    name: 'Text',
    x: Math.round((CANVAS_W - 940) / 2),
    y: Math.round((CANVAS_H - 220) / 2),
    w: 940,
    h: 220,
    rotation: 0,
    opacity: 1,
    hidden: false,
    text: 'YOUR HEADLINE',
    fontFamily: 'Montserrat',
    fontSize: 92,
    fontWeight: 900,
    italic: false,
    align: 'center',
    color: '#ffffff',
    lineHeight: 1.05,
    letterSpacing: -1,
    uppercase: false,
    bgEnabled: false,
    bgColor: '#d7ff3e',
    bgOpacity: 1,
    bgPadding: 24,
    bgRadius: 16,
    strokeEnabled: false,
    strokeColor: '#000000',
    strokeWidth: 2,
    shadowEnabled: true,
    shadowColor: '#000000',
    shadowOpacity: 0.5,
    shadowBlur: 26,
    shadowX: 0,
    shadowY: 10,
    ...overrides,
  };
}

export function createImageLayer(src, naturalW, naturalH, overrides = {}) {
  const layer = {
    id: uid(),
    type: 'image',
    name: 'Image',
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
    rotation: 0,
    opacity: 1,
    hidden: false,
    src,
    naturalW: naturalW || CANVAS_W,
    naturalH: naturalH || CANVAS_H,
    fit: 'cover',
    radius: 0,
    crop: { ...DEFAULT_CROP },
    overlayColor: '#000000',
    overlayOpacity: 0,
    flipH: false,
    flipV: false,
    ...overrides,
  };
  layer.crop = normalizeCrop(layer.crop);
  layer.filters = { ...DEFAULT_FILTERS, ...(overrides.filters || {}) };
  return layer;
}

export function initialDoc() {
  return { background: { ...DEFAULT_BACKGROUND }, layers: [] };
}
