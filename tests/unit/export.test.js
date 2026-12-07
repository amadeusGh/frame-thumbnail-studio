import { describe, expect, it } from 'vitest';
import { selectionArea } from '../../src/lib/editor';
import { defaultExportName, normalizeExportFileName } from '../../src/lib/exportThumbnail';

describe('selection export area', () => {
  it('rounds a selection to whole pixels the same way the renderer does', () => {
    const area = selectionArea([{ x: 10.2, y: 20.8, w: 100.4, h: 50.2, rotation: 0 }]);
    expect(area).toEqual({ x: 10, y: 20, w: 101, h: 51 });
  });

  it('returns null when nothing is selected', () => {
    expect(selectionArea([])).toBeNull();
  });

  it('includes rotation in the exported area', () => {
    const area = selectionArea([{ x: 100, y: 100, w: 200, h: 100, rotation: 90 }]);
    expect(area).toEqual({ x: 150, y: 50, w: 100, h: 200 });
  });
});

describe('export file names', () => {
  it('uses the chosen extension and replaces an existing one', () => {
    expect(normalizeExportFileName('my cover.PNG', 'jpg')).toBe('my cover.jpg');
    expect(normalizeExportFileName('my cover.webp', 'png')).toBe('my cover.png');
  });

  it('removes unsafe path and file-system characters', () => {
    expect(normalizeExportFileName('a/b:c*?"<>|d', 'webp')).toBe('a-b-c-d.webp');
  });

  it('falls back to a dated name when the field is blank', () => {
    expect(normalizeExportFileName('   ', 'png')).toMatch(
      /^frame-thumbnail-\d{4}-\d{2}-\d{2}\.png$/,
    );
  });

  it('builds a stable default base name', () => {
    expect(defaultExportName(new Date('2026-12-07T12:00:00Z'))).toBe('frame-thumbnail-2026-12-07');
  });
});
