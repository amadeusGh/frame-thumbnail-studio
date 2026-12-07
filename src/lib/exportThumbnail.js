import {
  CANVAS_H,
  CANVAS_W,
  hexToCss,
  imageFilterCss,
  imagePlacement,
  selectionArea,
  withAlpha,
} from './editor';

const INVALID_FILE_CHARS = /[\\/:*?"<>|]+/g;

export function defaultExportName(date = new Date()) {
  const day = Number.isNaN(date.getTime()) ? new Date() : date;
  return `frame-thumbnail-${day.toISOString().slice(0, 10)}`;
}

/** Sanitizes a user-entered download name and forces the chosen extension. */
export function normalizeExportFileName(input, format) {
  const ext = format === 'jpg' || format === 'jpeg' ? 'jpg' : format === 'webp' ? 'webp' : 'png';
  const base = String(input || '')
    .replace(/\.(png|jpe?g|webp)$/i, '')
    .replace(INVALID_FILE_CHARS, '-')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s-]+|[.\s-]+$/g, '')
    .trim()
    .slice(0, 90);
  return `${base || defaultExportName()}.${ext}`;
}

const IMAGE_CACHE_LIMIT = 48;
const imageCache = new Map();

export function loadImage(src) {
  if (imageCache.has(src)) {
    const cached = imageCache.get(src);
    // Refresh insertion order so the cache behaves like an LRU list.
    imageCache.delete(src);
    imageCache.set(src, cached);
    return cached;
  }
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error('Could not read image'));
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  while (imageCache.size > IMAGE_CACHE_LIMIT) {
    const oldest = imageCache.keys().next().value;
    imageCache.delete(oldest);
  }
  return promise;
}

/**
 * Rotates an image by 90° steps and returns a new data URL plus dimensions.
 * The result is re-encoded so it stays portable inside project files.
 */
export async function rotateImageData(src, direction = 1) {
  const img = await loadImage(src);
  const iw = img.naturalWidth || 1;
  const ih = img.naturalHeight || 1;
  const swap = Math.abs(direction) % 2 === 1;
  const canvas = document.createElement('canvas');
  canvas.width = swap ? ih : iw;
  canvas.height = swap ? iw : ih;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not rotate image');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((direction * Math.PI) / 2);
  ctx.drawImage(img, -iw / 2, -ih / 2);

  const keepAlpha = /^data:image\/(png|webp|gif)/i.test(src) || !/^data:image\//i.test(src);
  let output;
  try {
    output = canvas.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.92);
  } catch {
    throw new Error('This image cannot be rotated');
  }
  return { src: output, w: canvas.width, h: canvas.height };
}

function roundRectPath(ctx, x, y, w, h, radius) {
  const r = Math.max(0, Math.min(radius || 0, w / 2, h / 2));
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, bg) {
  if (!bg || bg.type === 'solid') {
    ctx.fillStyle = hexToCss(bg?.color || '#0b0c10');
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    return;
  }
  const angle = Number.isFinite(Number(bg.angle)) ? Number(bg.angle) : 145;
  const rad = ((angle - 90) * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const length = Math.abs(CANVAS_W * dx) + Math.abs(CANVAS_H * dy);
  const cx = CANVAS_W / 2;
  const cy = CANVAS_H / 2;
  try {
    const gradient = ctx.createLinearGradient(
      cx - (dx * length) / 2,
      cy - (dy * length) / 2,
      cx + (dx * length) / 2,
      cy + (dy * length) / 2,
    );
    gradient.addColorStop(0, hexToCss(bg.from));
    gradient.addColorStop(1, hexToCss(bg.to));
    ctx.fillStyle = gradient;
  } catch {
    // A malformed project must never block export.
    ctx.fillStyle = hexToCss(bg.from);
  }
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function splitLongWord(ctx, word, maxWidth) {
  const chunks = [];
  let chunk = '';
  for (const char of word) {
    const next = chunk + char;
    if (chunk && ctx.measureText(next).width > maxWidth) {
      chunks.push(chunk);
      chunk = char;
    } else {
      chunk = next;
    }
  }
  if (chunk) chunks.push(chunk);
  return chunks.length ? chunks : [''];
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  const paragraphs = text.split('\n');
  for (const paragraph of paragraphs) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }
    const words = paragraph.split(' ').filter(Boolean);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (!current || ctx.measureText(candidate).width <= maxWidth) {
        const chunks = splitLongWord(ctx, word, maxWidth);
        if (!current && chunks.length > 1) {
          for (let i = 0; i < chunks.length - 1; i += 1) lines.push(chunks[i]);
          current = chunks[chunks.length - 1];
        } else {
          current = candidate;
        }
      } else {
        lines.push(current);
        const chunks = splitLongWord(ctx, word, maxWidth);
        if (chunks.length > 1) {
          for (let i = 0; i < chunks.length - 1; i += 1) lines.push(chunks[i]);
          current = chunks[chunks.length - 1];
        } else {
          current = word;
        }
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawTextLayer(ctx, layer) {
  const padding = layer.bgEnabled
    ? Math.max(0, Math.min(layer.bgPadding, layer.w / 2 - 1, layer.h / 2 - 1))
    : 0;
  const contentWidth = Math.max(1, layer.w - padding * 2);
  const fontSize = Math.max(1, layer.fontSize);

  ctx.font = `${layer.italic ? 'italic ' : ''}${layer.fontWeight} ${fontSize}px "${layer.fontFamily}", sans-serif`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${layer.letterSpacing}px`;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  const content = layer.uppercase ? (layer.text || '').toUpperCase() : layer.text || '';
  const lines = wrapText(ctx, content, contentWidth);
  const lineHeight = fontSize * layer.lineHeight;
  const textHeight = Math.max(1, lines.length) * lineHeight;
  const widths = lines.map((line) => ctx.measureText(line).width);
  const maxWidth = Math.max(0, ...widths);
  const plateWidth = Math.min(layer.w, Math.ceil(maxWidth) + padding * 2);
  const plateHeight = textHeight + padding * 2;
  const plateX =
    layer.align === 'center'
      ? (layer.w - plateWidth) / 2
      : layer.align === 'right'
        ? layer.w - plateWidth
        : 0;
  const verticalAlign = layer.verticalAlign || 'middle';
  const plateY =
    verticalAlign === 'top'
      ? 0
      : verticalAlign === 'bottom'
        ? layer.h - plateHeight
        : (layer.h - plateHeight) / 2;

  if (layer.bgEnabled) {
    ctx.fillStyle = withAlpha(layer.bgColor, layer.bgOpacity);
    roundRectPath(ctx, plateX, plateY, plateWidth, plateHeight, layer.bgRadius);
    ctx.fill();
  }

  ctx.textAlign = layer.align === 'center' ? 'center' : layer.align === 'right' ? 'right' : 'left';
  let textX = plateX + padding;
  if (layer.align === 'center') textX = plateX + plateWidth / 2;
  else if (layer.align === 'right') textX = plateX + plateWidth - padding;

  const drawLines = (mode) => {
    lines.forEach((line, index) => {
      const lineY = plateY + padding + index * lineHeight + lineHeight / 2;
      if (!line) return;
      if (mode === 'stroke') ctx.strokeText(line, textX, lineY);
      else ctx.fillText(line, textX, lineY);
    });
  };

  const hasShadow =
    layer.shadowEnabled &&
    layer.shadowOpacity > 0 &&
    (layer.shadowBlur > 0 || layer.shadowX !== 0 || layer.shadowY !== 0);

  ctx.fillStyle = layer.color;
  if (hasShadow) {
    ctx.save();
    ctx.shadowColor = withAlpha(layer.shadowColor, layer.shadowOpacity);
    ctx.shadowBlur = layer.shadowBlur;
    ctx.shadowOffsetX = layer.shadowX;
    ctx.shadowOffsetY = layer.shadowY;
    drawLines('fill');
    ctx.restore();
  }

  if (layer.strokeEnabled && layer.strokeWidth > 0) {
    ctx.strokeStyle = layer.strokeColor;
    ctx.lineWidth = layer.strokeWidth;
    drawLines('stroke');
  }

  drawLines('fill');
}

function drawImageLayer(ctx, layer, img) {
  const placement = imagePlacement(layer);
  ctx.save();
  roundRectPath(ctx, 0, 0, layer.w, layer.h, layer.radius);
  ctx.clip();
  ctx.filter = imageFilterCss(layer);
  ctx.translate(layer.w / 2, layer.h / 2);
  ctx.scale(layer.flipH ? -1 : 1, layer.flipV ? -1 : 1);
  ctx.translate(-layer.w / 2, -layer.h / 2);
  ctx.drawImage(img, placement.left, placement.top, placement.width, placement.height);
  ctx.filter = 'none';

  if (layer.overlayOpacity > 0) {
    ctx.fillStyle = withAlpha(layer.overlayColor, layer.overlayOpacity);
    ctx.fillRect(0, 0, layer.w, layer.h);
  }
  ctx.restore();
}

function applyLayerTransform(ctx, layer) {
  const cx = layer.x + layer.w / 2;
  const cy = layer.y + layer.h / 2;
  ctx.translate(cx, cy);
  ctx.rotate((layer.rotation * Math.PI) / 180);
  ctx.translate(-layer.w / 2, -layer.h / 2);
}

async function ensureFonts(layers) {
  if (typeof document === 'undefined' || !document.fonts) return;
  const loads = [];
  for (const layer of layers) {
    if (layer.type !== 'text' || layer.hidden) continue;
    loads.push(
      document.fonts
        .load(
          `${layer.italic ? 'italic ' : ''}${layer.fontWeight} ${Math.max(
            12,
            layer.fontSize,
          )}px "${layer.fontFamily}"`,
        )
        .catch(() => null),
    );
  }
  await Promise.all(loads);
  // Wait for fonts to be ready with a generous timeout (max 500ms)
  const fontReady = await Promise.race([
    document.fonts.ready,
    new Promise((resolve) => setTimeout(resolve, 500)),
  ]);
  try {
    await fontReady;
  } catch {
    /* noop - fonts may be already active */
  }
}

const FORMAT_TYPES = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
};

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not create image'))),
      type,
      quality,
    );
  });
}

export async function renderThumbnail(doc, options = {}) {
  const format = FORMAT_TYPES[options.format] ? options.format : 'png';
  const type = FORMAT_TYPES[format];
  const requestedScale = Number(options.scale);
  const scale = Number.isFinite(requestedScale) ? Math.min(4, Math.max(0.05, requestedScale)) : 1;
  const selectedIds = new Set(options.selectedIds || []);
  const wantsSelection = Boolean(options.selectedOnly);
  const visibleSelected = doc.layers.filter((layer) => selectedIds.has(layer.id) && !layer.hidden);
  if (wantsSelection && !visibleSelected.length) {
    throw new Error('Nothing visible is selected');
  }
  const selectedOnly = Boolean(wantsSelection && selectedIds.size);
  const layers = selectedOnly ? visibleSelected : doc.layers.filter((layer) => !layer.hidden);
  const area = (selectedOnly && selectionArea(layers)) || {
    x: 0,
    y: 0,
    w: CANVAS_W,
    h: CANVAS_H,
  };

  await ensureFonts(layers);
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const canvas = document.createElement('canvas');
  canvas.width = area.w * scale;
  canvas.height = area.h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.scale(scale, scale);
  ctx.translate(-area.x, -area.y);

  if (!selectedOnly) {
    drawBackground(ctx, doc.background);
  } else {
    // Selections can sit on top of transparency. JPEG cannot store an alpha
    // channel, so it gets an opaque fill (white unless the user chooses otherwise).
    const background = options.background;
    let fill = null;
    if (background?.mode === 'custom') fill = hexToCss(background.color || '#ffffff');
    else if (background?.mode === 'white') fill = '#ffffff';
    else if (!background && format === 'jpg') fill = '#ffffff';
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(area.x, area.y, area.w, area.h);
    }
  }

  const images = new Map();
  await Promise.all(
    layers
      .filter((layer) => layer.type === 'image')
      .map(async (layer) => {
        try {
          images.set(layer.id, await loadImage(layer.src));
        } catch {
          /* skip broken image */
        }
      }),
  );

  await new Promise((resolve) => setTimeout(resolve, 100));

  for (const layer of layers) {
    if (layer.type === 'image') {
      const img = images.get(layer.id);
      if (!img) continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      applyLayerTransform(ctx, layer);
      drawImageLayer(ctx, layer, img);
      ctx.restore();
    } else if (layer.type === 'text') {
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      applyLayerTransform(ctx, layer);
      drawTextLayer(ctx, layer);
      ctx.restore();
    }
  }

  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return canvasBlob(canvas, type, Math.max(0.1, Math.min(1, options.quality ?? 0.92)));
}

export async function downloadThumbnail(doc, options = {}) {
  const format = FORMAT_TYPES[options.format] ? options.format : 'png';
  const blob = await renderThumbnail(doc, { ...options, format });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const suffix = options.selectedOnly ? 'selection' : 'thumbnail';
  const scaleSuffix = options.scale === 2 ? '@2x' : '';
  const fallback = `frame-${suffix}${scaleSuffix}-${new Date().toISOString().slice(0, 10)}`;
  link.download = normalizeExportFileName(options.fileName || fallback, format);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function copyThumbnail(doc, options = {}) {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard images are not supported');
  }
  const blob = await renderThumbnail(doc, { ...options, format: 'png' });
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
