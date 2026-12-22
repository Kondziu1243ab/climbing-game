import { describe, expect, it } from 'vitest';
import { loadSavedQuality, nextQuality, QUALITY_PRESETS } from '../quality';

describe('quality presets', () => {
  it('starts at high', () => {
    expect(loadSavedQuality()).toBe('high');
  });

  it('low is cheaper than high', () => {
    expect(QUALITY_PRESETS.low.maxResolution).toBeLessThan(QUALITY_PRESETS.high.maxResolution);
    expect(QUALITY_PRESETS.low.particles).toBeLessThan(QUALITY_PRESETS.high.particles);
  });

  it('switches between the two', () => {
    expect(nextQuality('high')).toBe('low');
    expect(nextQuality('low')).toBe('high');
  });
});
