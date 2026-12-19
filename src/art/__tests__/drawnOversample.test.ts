import { describe, expect, it } from 'vitest';
import { DRAWN_OVERSAMPLE, GPU_TEXTURE_MAX, drawnOversample } from '../drawnAssets';

describe('drawnOversample', () => {
  it('bakes small drawings at the full oversample', () => {
    expect(drawnOversample({ width: 50, height: 20 }, 2)).toBe(DRAWN_OVERSAMPLE);
  });

  it('keeps large drawings within the GPU texture limit', () => {
    const o = drawnOversample({ width: 104, height: 600 }, 2);
    expect(600 * 2 * o).toBeLessThanOrEqual(GPU_TEXTURE_MAX);
    expect(o).toBeGreaterThan(1);
  });

  it('never goes below 1', () => {
    expect(drawnOversample({ width: 10, height: 5000 }, 2)).toBe(1);
  });
});
