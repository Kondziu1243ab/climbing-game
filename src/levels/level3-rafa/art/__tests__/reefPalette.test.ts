import { describe, expect, it } from 'vitest';
import { REEF_ZONES, ZONE_BLEND, zoneMixAt } from '../../data/level3Look';
import { REEF_LOOKS, reefLookAt } from '../reefPalette';

/** Relative luminance contrast (WCAG), 1..21. */
function contrast(a: number, b: number): number {
  const lum = (c: number) =>
    [16, 8, 0].reduce((sum, shift, i) => {
      const v = ((c >> shift) & 0xff) / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('the reef palette', () => {
  it('a hold reads against the water and against its own rock in every place', () => {
    for (const [zone, look] of Object.entries(REEF_LOOKS)) {
      // The bright river has pale water at the top: there the rock under the crust carries the hold.
      const water = Math.max(contrast(look.crust, look.waterTop), contrast(look.rock, look.waterTop));
      expect(water, zone).toBeGreaterThan(1.6);
      expect(contrast(look.crust, look.waterBottom), zone).toBeGreaterThan(1.6);
      expect(contrast(look.crust, look.rock), zone).toBeGreaterThan(1.6);
    }
  });

  it('the zones cover the climb and flow into each other without a jump', () => {
    for (let i = 0; i + 1 < REEF_ZONES.length; i++) expect(REEF_ZONES[i].top).toBe(REEF_ZONES[i + 1].bottom);
    for (let y = 0; y > -20500; y -= 10) {
      const a = reefLookAt(y).waterTop;
      const b = reefLookAt(y - 10).waterTop;
      for (const shift of [16, 8, 0]) expect(Math.abs(((a >> shift) & 0xff) - ((b >> shift) & 0xff))).toBeLessThanOrEqual(6);
    }
    const border = REEF_ZONES[1].bottom;
    expect(zoneMixAt(border).mix).toBeCloseTo(0.5, 5);
    expect(zoneMixAt(border + ZONE_BLEND).mix).toBe(0);
  });
});
