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

export const VERTICAL_ALIGNMENTS = ['top', 'middle', 'bottom'];

export const STROKE_PRESETS = [
  { name: 'None', patch: { strokeEnabled: false } },
  { name: 'Thin', patch: { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 2 } },
  { name: 'Bold', patch: { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 6 } },
  { name: 'White', patch: { strokeEnabled: true, strokeColor: '#ffffff', strokeWidth: 4 } },
  { name: 'Accent', patch: { strokeEnabled: true, strokeColor: '#d7ff3e', strokeWidth: 5 } },
];

export const SHADOW_PRESETS = [
  { name: 'None', patch: { shadowEnabled: false } },
  {
    name: 'Soft',
    patch: {
      shadowEnabled: true,
      shadowColor: '#000000',
      shadowOpacity: 0.45,
      shadowBlur: 24,
      shadowX: 0,
      shadowY: 8,
    },
  },
  {
    name: 'Hard',
    patch: {
      shadowEnabled: true,
      shadowColor: '#000000',
      shadowOpacity: 0.85,
      shadowBlur: 0,
      shadowX: 6,
      shadowY: 6,
    },
  },
  {
    name: 'Glow',
    patch: {
      shadowEnabled: true,
      shadowColor: '#d7ff3e',
      shadowOpacity: 0.8,
      shadowBlur: 26,
      shadowX: 0,
      shadowY: 0,
    },
  },
  {
    name: 'Lift',
    patch: {
      shadowEnabled: true,
      shadowColor: '#000000',
      shadowOpacity: 0.55,
      shadowBlur: 40,
      shadowX: 0,
      shadowY: 18,
    },
  },
];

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

export const STICKER_LIBRARY = [
  {
    id: 'arrow',
    name: 'Arrow',
    category: 'Shapes',
    width: 360,
    height: 180,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180"><path d="M18 82h238V34l86 56-86 56v-48H18z" fill="#d7ff3e" stroke="#0b0c10" stroke-width="10" stroke-linejoin="round"/></svg>',
  },
  {
    id: 'circle',
    name: 'Circle',
    category: 'Shapes',
    width: 220,
    height: 220,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220"><circle cx="110" cy="110" r="88" fill="#ff3b30" stroke="#fff" stroke-width="12"/></svg>',
  },
  {
    id: 'frame',
    name: 'Frame',
    category: 'Shapes',
    width: 360,
    height: 220,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220"><rect x="16" y="16" width="328" height="188" rx="18" fill="none" stroke="#d7ff3e" stroke-width="14"/><rect x="42" y="42" width="276" height="136" rx="10" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/></svg>',
  },
  {
    id: 'badge',
    name: 'Badge',
    category: 'Shapes',
    width: 300,
    height: 180,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 180"><path d="M54 12h192l42 78-42 78H54L12 90z" fill="#ffb800" stroke="#0b0c10" stroke-width="10" stroke-linejoin="round"/></svg>',
  },
  {
    id: 'new',
    name: 'NEW',
    category: 'Labels',
    width: 300,
    height: 130,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 130"><rect x="6" y="6" width="288" height="118" rx="22" fill="#d7ff3e" stroke="#0b0c10" stroke-width="10"/><text x="150" y="87" text-anchor="middle" font-family="Arial,sans-serif" font-size="66" font-weight="900" fill="#0b0c10">NEW</text></svg>',
  },
  {
    id: 'live',
    name: 'LIVE',
    category: 'Labels',
    width: 300,
    height: 130,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 130"><rect x="6" y="6" width="288" height="118" rx="22" fill="#ff3b30" stroke="#fff" stroke-width="8"/><circle cx="54" cy="65" r="15" fill="#fff"/><text x="178" y="87" text-anchor="middle" font-family="Arial,sans-serif" font-size="60" font-weight="900" fill="#fff">LIVE</text></svg>',
  },
  {
    id: 'top',
    name: 'TOP',
    category: 'Labels',
    width: 300,
    height: 130,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 130"><rect x="6" y="6" width="288" height="118" rx="22" fill="#06b6d4" stroke="#0b0c10" stroke-width="10"/><text x="150" y="88" text-anchor="middle" font-family="Arial,sans-serif" font-size="64" font-weight="900" fill="#fff">TOP</text></svg>',
  },
  {
    id: '24-7',
    name: '24/7',
    category: 'Labels',
    width: 300,
    height: 130,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 130"><rect x="6" y="6" width="288" height="118" rx="22" fill="#7f00ff" stroke="#fff" stroke-width="8"/><text x="150" y="88" text-anchor="middle" font-family="Arial,sans-serif" font-size="62" font-weight="900" fill="#fff">24/7</text></svg>',
  },
  {
    id: 'emoji-fire',
    name: 'Fire',
    category: 'Emoji',
    width: 220,
    height: 220,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220"><text x="110" y="170" text-anchor="middle" font-size="170">🔥</text></svg>',
  },
  {
    id: 'emoji-wow',
    name: 'Wow',
    category: 'Emoji',
    width: 220,
    height: 220,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220"><text x="110" y="170" text-anchor="middle" font-size="170">🤯</text></svg>',
  },
  {
    id: 'burst',
    name: 'Burst',
    category: 'Accents',
    width: 300,
    height: 300,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><path d="m150 5 27 61 50-45-9 67 67-9-45 50 61 27-61 27 45 50-67-9 9 67-50-45-27 61-27-61-50 45 9-67-67 9 45-50-61-27 61-27-45-50 67 9-9-67 50 45z" fill="#ffb800" stroke="#0b0c10" stroke-width="9" stroke-linejoin="round"/></svg>',
  },
  {
    id: 'accent',
    name: 'Accent',
    category: 'Accents',
    width: 360,
    height: 100,
    svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 100"><path d="M8 70 38 18h314l-30 52z" fill="#d7ff3e" stroke="#0b0c10" stroke-width="8" stroke-linejoin="round"/></svg>',
  },
];

export function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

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
  let value = String(hex || '#000000')
    .replace('#', '')
    .trim();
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

/**
 * Normalizes a HEX color to the 6-digit form expected by native color inputs
 * and canvas APIs. Invalid values fall back to black.
 */
export function hexToCss(hex) {
  let value = String(hex || '')
    .trim()
    .replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(value)) {
    value = value
      .split('')
      .map((char) => char + char)
      .join('');
  }
  return /^[0-9a-f]{6}$/i.test(value) ? `#${value.toLowerCase()}` : '#000000';
}

export function normalizeBackground(input) {
  const bg = {
    ...DEFAULT_BACKGROUND,
    ...(input && typeof input === 'object' ? input : {}),
  };
  bg.type = bg.type === 'solid' ? 'solid' : 'gradient';
  bg.color = hexToCss(bg.color);
  bg.from = hexToCss(bg.from);
  bg.to = hexToCss(bg.to);
  bg.angle = clamp(
    Number.isFinite(Number(bg.angle)) ? Number(bg.angle) : DEFAULT_BACKGROUND.angle,
    0,
    360,
  );
  return bg;
}

export function backgroundCss(bg) {
  if (!bg || bg.type === 'solid') return hexToCss(bg?.color || DEFAULT_BACKGROUND.color);
  return `linear-gradient(${clamp(Number(bg.angle) || 0, 0, 360)}deg, ${hexToCss(bg.from)}, ${hexToCss(bg.to)})`;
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
    layer.shadowOpacity,
  )}`;
}

let measureCanvas = null;

function getMeasureContext() {
  if (typeof document === 'undefined') return null;
  if (!measureCanvas) measureCanvas = document.createElement('canvas');
  return measureCanvas.getContext('2d');
}

function textFont(layer, size) {
  return `${layer.italic ? 'italic ' : ''}${layer.fontWeight || 400} ${size}px "${layer.fontFamily || 'sans-serif'}", sans-serif`;
}

function lineWidth(ctx, line, spacing) {
  const extra = Math.max(0, line.length - 1) * spacing;
  return ctx.measureText(line).width + extra;
}

/** Word-wraps text for measuring/auto-fitting, mirroring the canvas renderer. */
export function wrapTextForFit(ctx, text, maxWidth, spacing = 0) {
  const lines = [];
  const paragraphs = String(text || '').split('\n');
  for (const paragraph of paragraphs) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }
    const words = paragraph.split(' ').filter(Boolean);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || lineWidth(ctx, candidate, spacing) <= maxWidth) {
        if (!current && lineWidth(ctx, word, spacing) > maxWidth) {
          let chunk = '';
          for (const char of word) {
            if (chunk && lineWidth(ctx, chunk + char, spacing) > maxWidth) {
              lines.push(chunk);
              chunk = char;
            } else {
              chunk += char;
            }
          }
          current = chunk;
        } else {
          current = candidate;
        }
      } else {
        lines.push(current);
        if (lineWidth(ctx, word, spacing) > maxWidth) {
          let chunk = '';
          for (const char of word) {
            if (chunk && lineWidth(ctx, chunk + char, spacing) > maxWidth) {
              lines.push(chunk);
              chunk = char;
            } else {
              chunk += char;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    lines.push(current);
  }
  return lines.length ? lines : [''];
}

/**
 * Finds the largest font size at which the text still fits inside its layer
 * box (accounting for background padding and stroke). Used by the “Fit to box”
 * action and by the optional auto-fit mode.
 */
export function fitTextFontSize(layer, options = {}) {
  if (!layer || layer.type !== 'text') return layer?.fontSize || 92;
  const ctx = getMeasureContext();
  const fallback = clamp(Number(layer.fontSize) || 92, 8, 400);
  if (!ctx) return fallback;

  const padding = layer.bgEnabled
    ? Math.max(0, Math.min(layer.bgPadding || 0, layer.w / 2 - 1, layer.h / 2 - 1))
    : 0;
  const stroke = layer.strokeEnabled ? layer.strokeWidth || 0 : 0;
  const maxWidth = Math.max(1, layer.w - padding * 2 - stroke);
  const maxHeight = Math.max(1, layer.h - padding * 2 - stroke);
  const text = layer.uppercase ? String(layer.text || '').toUpperCase() : String(layer.text || '');
  const spacing = Number(layer.letterSpacing) || 0;
  const lineHeight = Number(layer.lineHeight) || 1;

  const fits = (size) => {
    ctx.font = textFont(layer, size);
    const lines = wrapTextForFit(ctx, text, maxWidth, spacing);
    const widest = Math.max(0, ...lines.map((line) => lineWidth(ctx, line, spacing)));
    const height = lines.length * size * lineHeight;
    return widest <= maxWidth + 0.5 && height <= maxHeight + 0.5;
  };

  let low = options.min ?? 8;
  let high = options.max ?? Math.min(400, Math.max(low, layer.h * 1.5));
  if (!fits(low)) return low;
  if (fits(high)) return Math.round(high);

  for (let i = 0; i < 18; i += 1) {
    const mid = (low + high) / 2;
    if (fits(mid)) low = mid;
    else high = mid;
  }
  return Math.max(8, Math.round(low));
}

/** CSS `align-items` value for the vertical text alignment of a layer. */
export function verticalAlignItems(layer) {
  const value = layer?.verticalAlign;
  if (value === 'top') return 'flex-start';
  if (value === 'bottom') return 'flex-end';
  return 'center';
}

/** Deep-copies a layer so clipboard/paste and duplicate never share objects. */
export function cloneLayer(layer, overrides = {}) {
  if (!layer) return null;
  return {
    ...layer,
    ...overrides,
    id: overrides.id || uid(),
    filters: layer.filters ? { ...layer.filters } : undefined,
    crop: layer.crop ? { ...layer.crop } : undefined,
    groupId: overrides.groupId !== undefined ? overrides.groupId : layer.groupId,
  };
}

/** Duplicates a set of layers, remapping group ids so copies form their own group. */
export function cloneLayers(layers, { offset = 28, groupRemap = true } = {}) {
  const groupMap = new Map();
  if (groupRemap) {
    for (const layer of layers) {
      if (layer.groupId && !groupMap.has(layer.groupId)) groupMap.set(layer.groupId, uid());
    }
  }
  return layers.map((layer) =>
    cloneLayer(layer, {
      x: layer.x + offset,
      y: layer.y + offset,
      groupId: layer.groupId ? groupMap.get(layer.groupId) || null : null,
    }),
  );
}

export function layerLabel(layer) {
  if (!layer) return '';
  const custom = (layer.customName || '').trim();
  if (custom) return custom;
  if (layer.type === 'text') {
    const text = (layer.text || '').replace(/\s+/g, ' ').trim();
    return text ? text.slice(0, 30) : 'Text';
  }
  return layer.name || 'Image';
}

export function layerBounds(layer) {
  const rotation = ((layer.rotation || 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rotation));
  const sin = Math.abs(Math.sin(rotation));
  const width = layer.w * cos + layer.h * sin;
  const height = layer.w * sin + layer.h * cos;
  const cx = layer.x + layer.w / 2;
  const cy = layer.y + layer.h / 2;
  return { x: cx - width / 2, y: cy - height / 2, w: width, h: height };
}

export function selectionBounds(layers) {
  if (!layers.length) return null;
  const bounds = layers.map(layerBounds);
  const left = Math.min(...bounds.map((item) => item.x));
  const top = Math.min(...bounds.map((item) => item.y));
  const right = Math.max(...bounds.map((item) => item.x + item.w));
  const bottom = Math.max(...bounds.map((item) => item.y + item.h));
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/** Rounds a selection to the exact pixel area used by the export renderer. */
export function selectionArea(layers) {
  const bounds = selectionBounds(layers);
  if (!bounds) return null;
  return {
    x: Math.floor(bounds.x),
    y: Math.floor(bounds.y),
    w: Math.max(1, Math.ceil(bounds.x + bounds.w) - Math.floor(bounds.x)),
    h: Math.max(1, Math.ceil(bounds.y + bounds.h) - Math.floor(bounds.y)),
  };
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
    locked: false,
    groupId: null,
    customName: '',
    text: 'YOUR HEADLINE',
    fontFamily: 'Montserrat',
    fontSize: 92,
    fontWeight: 900,
    italic: false,
    align: 'center',
    verticalAlign: 'middle',
    autoFit: false,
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
    locked: false,
    groupId: null,
    customName: '',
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

// Text Style model
export const DEFAULT_TEXT_STYLE = {
  fontFamily: 'Montserrat',
  fontSize: 92,
  fontWeight: 900,
  italic: false,
  align: 'center',
  verticalAlign: 'middle',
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
};

export function createTextStyle(overrides = {}) {
  return {
    id: uid(),
    name: 'Untitled Style',
    ...DEFAULT_TEXT_STYLE,
    ...overrides,
  };
}

/** Returns only the formatting keys that belong to a text style. */
export function pickTextStyle(source = {}) {
  const style = {};
  for (const key of Object.keys(DEFAULT_TEXT_STYLE)) {
    if (source && source[key] !== undefined) style[key] = source[key];
  }
  return style;
}

function styleString(value, fallback, maxLength = 80) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, maxLength) : fallback;
}

function styleNumber(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? clamp(number, min, max) : fallback;
}

function styleBoolean(value, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
}

/** Validates and sanitizes a text style coming from storage or an import. */
export function normalizeTextStyle(input) {
  if (!input || typeof input !== 'object') return null;
  const name = styleString(input.name, '', 50);
  if (!name) return null;

  const style = pickTextStyle(input);
  const base = DEFAULT_TEXT_STYLE;
  const align = ['left', 'center', 'right'].includes(style.align) ? style.align : base.align;
  const fontWeight =
    Math.round(styleNumber(style.fontWeight, base.fontWeight, 100, 900) / 100) * 100;

  return {
    id: styleString(input.id, uid(), 120),
    name,
    fontFamily: styleString(style.fontFamily, base.fontFamily, 80),
    fontSize: Math.round(styleNumber(style.fontSize, base.fontSize, 8, 400)),
    fontWeight: clamp(fontWeight, 100, 900),
    italic: styleBoolean(style.italic, base.italic),
    align,
    verticalAlign: VERTICAL_ALIGNMENTS.includes(style.verticalAlign)
      ? style.verticalAlign
      : base.verticalAlign,
    color: hexToCss(style.color || base.color),
    lineHeight: styleNumber(style.lineHeight, base.lineHeight, 0.5, 3),
    letterSpacing: styleNumber(style.letterSpacing, base.letterSpacing, -50, 100),
    uppercase: styleBoolean(style.uppercase, base.uppercase),
    bgEnabled: styleBoolean(style.bgEnabled, base.bgEnabled),
    bgColor: hexToCss(style.bgColor || base.bgColor),
    bgOpacity: styleNumber(style.bgOpacity, base.bgOpacity, 0, 1),
    bgPadding: styleNumber(style.bgPadding, base.bgPadding, 0, 200),
    bgRadius: styleNumber(style.bgRadius, base.bgRadius, 0, 200),
    strokeEnabled: styleBoolean(style.strokeEnabled, base.strokeEnabled),
    strokeColor: hexToCss(style.strokeColor || base.strokeColor),
    strokeWidth: styleNumber(style.strokeWidth, base.strokeWidth, 0, 40),
    shadowEnabled: styleBoolean(style.shadowEnabled, base.shadowEnabled),
    shadowColor: hexToCss(style.shadowColor || base.shadowColor),
    shadowOpacity: styleNumber(style.shadowOpacity, base.shadowOpacity, 0, 1),
    shadowBlur: styleNumber(style.shadowBlur, base.shadowBlur, 0, 120),
    shadowX: styleNumber(style.shadowX, base.shadowX, -120, 120),
    shadowY: styleNumber(style.shadowY, base.shadowY, -120, 120),
  };
}

export function applyTextStyle(layer, style) {
  if (!layer || !style || layer.type !== 'text') return layer;
  return { ...layer, ...pickTextStyle(style) };
}

// Layout Template model
export function createLayoutTemplate(overrides = {}) {
  return {
    id: uid(),
    name: 'Untitled Template',
    thumb: '', // data:image/png;base64
    layers: [],
    background: { ...DEFAULT_BACKGROUND },
    ...overrides,
  };
}

// Generate thumbnail for a template (160x90)
export async function generateTemplateThumb(doc) {
  const { renderThumbnail } = await import('./exportThumbnail.js');
  let blob;
  try {
    blob = await renderThumbnail(doc, { format: 'webp', scale: 0.125, quality: 0.82 });
  } catch {
    blob = await renderThumbnail(doc, { format: 'png', scale: 0.125 });
  }
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}
