import { describe, expect, it } from 'vitest';
import { TRENCH_CONSTANTS as T } from '../../hazards/trenchConstants';
import { auraRadius, blinkLevel, darknessAt, flashRadius, flashStrength } from '../LightField';

describe('darknessAt', () => {
  const stops = [
    { y: 0, opacity: 0.8 },
    { y: -1000, opacity: 0.9 },
    { y: -2000, opacity: 0.2 },
  ];
  it('clamps at both ends and interpolates between stops', () => {
    expect(darknessAt(stops, 500)).toBe(0.8);
    expect(darknessAt(stops, -5000)).toBe(0.2);
    expect(darknessAt(stops, -500)).toBeCloseTo(0.85, 5);
    expect(darknessAt(stops, -1500)).toBeCloseTo(0.55, 5);
  });
  it('is clear without stops', () => {
    expect(darknessAt([], -100)).toBe(0);
  });
});

describe('hero aura', () => {
  it('is full above 35 % ink, shrinks below it and never goes out', () => {
    expect(auraRadius(1)).toBe(T.AURA_MAX);
    expect(auraRadius(0.35)).toBe(T.AURA_MAX);
    expect(auraRadius(0)).toBe(T.AURA_MIN);
    expect(auraRadius(0.175)).toBeGreaterThan(T.AURA_MIN);
    expect(auraRadius(0.175)).toBeLessThan(T.AURA_MAX);
  });
});

describe('ink flash', () => {
  it('swells in 0.15 s, then fades and ends after INK_FLASH_S', () => {
    expect(flashRadius(0)).toBe(0);
    expect(flashRadius(T.INK_FLASH_GROW_S)).toBeCloseTo(T.INK_FLASH_RADIUS, 5);
    expect(flashRadius(1)).toBe(T.INK_FLASH_RADIUS);
    expect(flashRadius(T.INK_FLASH_S)).toBe(0);
    expect(flashStrength(0)).toBe(1);
    expect(flashStrength(T.INK_FLASH_S / 2)).toBeCloseTo(0.5, 5);
    expect(flashStrength(T.INK_FLASH_S)).toBe(0);
  });
});

describe('blinking lamp', () => {
  it('dips briefly now and then', () => {
    let dips = 0;
    for (let i = 0; i < 60 * 20; i++) if (blinkLevel(i / 60, 3) < 1) dips++;
    expect(dips).toBeGreaterThan(0);
    expect(dips / 60).toBeLessThan(2);
  });
});
