import { describe, expect, it } from 'vitest';
import { ALL_WORLD, inBand, visibleBand } from '../worldBand';

describe('visibleBand', () => {
  it('covers the screen around the camera at scale 1', () => {
    // Camera at y = -1000 drawn at 70 % of an 800 px tall screen.
    const band = visibleBand(-1000, 800, 1, 0.7, 0);
    expect(band.top).toBeCloseTo(-1560);
    expect(band.bottom).toBeCloseTo(-760);
  });

  it('shows more world when zoomed out and adds the margin', () => {
    const near = visibleBand(0, 800, 1, 0.5, 0);
    const far = visibleBand(0, 800, 0.5, 0.5, 0);
    expect(far.bottom - far.top).toBeCloseTo(2 * (near.bottom - near.top));
    const padded = visibleBand(0, 800, 1, 0.5, 100);
    expect(padded.top).toBeCloseTo(near.top - 100);
    expect(padded.bottom).toBeCloseTo(near.bottom + 100);
  });
});

describe('inBand', () => {
  const band = { top: -500, bottom: 0 };
  it('accepts points and extents touching the band, in any order', () => {
    expect(inBand(band, -250)).toBe(true);
    expect(inBand(band, 0)).toBe(true);
    expect(inBand(band, -800, -400)).toBe(true);
    expect(inBand(band, 100, -600)).toBe(true);
  });

  it('rejects extents fully above or below', () => {
    expect(inBand(band, -900, -501)).toBe(false);
    expect(inBand(band, 1, 50)).toBe(false);
  });

  it('ALL_WORLD contains everything', () => {
    expect(inBand(ALL_WORLD, -1e9, -1e9 + 1)).toBe(true);
  });
});
