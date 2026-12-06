import { beforeEach, describe, expect, it } from 'vitest';
import {
  addBrandColor,
  getBrandPalette,
  getRecentColors,
  pushRecentColor,
  removeBrandColor,
  saveBrandPalette,
} from '../../src/lib/colors';

beforeEach(() => {
  localStorage.clear();
});

describe('color memory', () => {
  it('deduplicates recent colors and keeps the newest first', () => {
    pushRecentColor('#ff0000');
    pushRecentColor('#00ff00');
    pushRecentColor('#ff0000');
    expect(getRecentColors()).toEqual(['#ff0000', '#00ff00']);
  });

  it('ignores invalid colors', () => {
    pushRecentColor('not-a-color');
    expect(getRecentColors()).toEqual([]);
  });

  it('saves, adds and removes brand colors', () => {
    saveBrandPalette(['#112233', '#445566']);
    expect(getBrandPalette()).toEqual(['#112233', '#445566']);
    addBrandColor('#778899');
    expect(getBrandPalette()[0]).toBe('#778899');
    removeBrandColor('#112233');
    expect(getBrandPalette()).toEqual(['#778899', '#445566']);
  });
});
