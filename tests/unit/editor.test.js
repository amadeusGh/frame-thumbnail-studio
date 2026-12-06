import { describe, expect, it } from 'vitest';
import {
  applyTextStyle,
  cloneLayers,
  createImageLayer,
  createTextLayer,
  fitTextFontSize,
  hexToCss,
  normalizeBackground,
  normalizeCrop,
  normalizeTextStyle,
  pickTextStyle,
  selectionBounds,
  verticalAlignItems,
} from '../../src/lib/editor';

// jsdom has no 2D canvas backend; auto-fit falls back to the current size.
HTMLCanvasElement.prototype.getContext = () => null;

describe('text styles', () => {
  it('rejects a style without a name', () => {
    expect(normalizeTextStyle({ name: '   ' })).toBeNull();
    expect(normalizeTextStyle(null)).toBeNull();
  });

  it('clamps numeric values and normalizes colors', () => {
    const style = normalizeTextStyle({
      name: 'Hero',
      fontSize: 9999,
      fontWeight: 1234,
      letterSpacing: 900,
      color: '#ABC',
      verticalAlign: 'bottom',
    });
    expect(style.fontSize).toBe(400);
    expect(style.fontWeight).toBe(900);
    expect(style.letterSpacing).toBe(100);
    expect(style.color).toBe('#aabbcc');
    expect(style.verticalAlign).toBe('bottom');
  });

  it('picks only formatting keys and applies them to a text layer', () => {
    const layer = createTextLayer({ text: 'Hello' });
    const style = normalizeTextStyle({ name: 'Title', fontSize: 64, color: '#ff0000' });
    const next = applyTextStyle(layer, style);
    expect(next.fontSize).toBe(64);
    expect(next.color).toBe('#ff0000');
    expect(next.text).toBe('Hello');
    expect(next.id).toBe(layer.id);
  });

  it('keeps known vertical alignments only', () => {
    const style = normalizeTextStyle({ name: 'Layer', verticalAlign: 'nonsense' });
    expect(style.verticalAlign).toBe('middle');
    expect(verticalAlignItems({ verticalAlign: 'top' })).toBe('flex-start');
    expect(verticalAlignItems({ verticalAlign: 'bottom' })).toBe('flex-end');
    expect(verticalAlignItems({})).toBe('center');
  });
});

describe('layers', () => {
  it('clones a selection, offsets it and remaps group ids', () => {
    const a = createTextLayer({ groupId: 'group-1' });
    const b = createImageLayer('data:image/png;base64,abc', 400, 300, { groupId: 'group-1' });
    const copies = cloneLayers([a, b], { offset: 10 });
    expect(copies).toHaveLength(2);
    expect(copies[0].id).not.toBe(a.id);
    expect(copies[0].x).toBe(a.x + 10);
    expect(copies[0].groupId).toBe(copies[1].groupId);
    expect(copies[0].groupId).not.toBe('group-1');
  });

  it('computes a rotated selection bounding box', () => {
    const layer = createTextLayer({ x: 100, y: 100, w: 200, h: 100, rotation: 90 });
    const bounds = selectionBounds([layer]);
    expect(bounds.w).toBeCloseTo(100, 5);
    expect(bounds.h).toBeCloseTo(200, 5);
  });

  it('falls back gracefully when no canvas context is available', () => {
    const layer = createTextLayer({ text: 'Fitting text' });
    expect(fitTextFontSize(layer)).toBe(layer.fontSize);
  });
});

describe('normalizers', () => {
  it('normalizes colors and crops', () => {
    expect(hexToCss('abc')).toBe('#aabbcc');
    expect(hexToCss('nope')).toBe('#000000');
    expect(normalizeCrop({ x: 2, y: -1, w: 4, h: -5 })).toMatchObject({
      x: 0.99,
      y: 0,
    });
    const crop = normalizeCrop({ x: 2, y: -1, w: 4, h: -5 });
    expect(crop.w).toBeCloseTo(0.01, 5);
    expect(crop.h).toBeCloseTo(0.01, 5);
  });

  it('normalizes background values', () => {
    const bg = normalizeBackground({ type: 'solid', color: '#abc', angle: 900 });
    expect(bg.type).toBe('solid');
    expect(bg.color).toBe('#aabbcc');
    expect(bg.angle).toBe(360);
  });

  it('picks a stable subset of text style keys', () => {
    const picked = pickTextStyle({ name: 'x', fontSize: 42, text: 'ignored' });
    expect(picked.fontSize).toBe(42);
    expect(picked.text).toBeUndefined();
  });
});
