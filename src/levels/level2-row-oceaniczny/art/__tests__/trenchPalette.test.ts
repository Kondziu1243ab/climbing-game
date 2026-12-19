import { describe, expect, it } from 'vitest';
import { LEVEL2_ZONES } from '../../data/level2Look';
import { LEVEL2_MAP } from '../../data/level2Map';
import { ZONE_LOOKS, zoneAt, zoneLookAt } from '../trenchPalette';

const luma = (c: number) => 0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255);

describe('trench zones', () => {
  it('cover the whole route without gaps or overlaps', () => {
    for (let i = 0; i < LEVEL2_ZONES.length; i++) {
      const z = LEVEL2_ZONES[i];
      expect(z.bottom, z.id).toBeGreaterThan(z.top);
      if (i > 0) expect(z.bottom, z.id).toBe(LEVEL2_ZONES[i - 1].top);
    }
    const y0 = LEVEL2_MAP.sections[0].bottom;
    expect(LEVEL2_ZONES[0].bottom).toBeGreaterThanOrEqual(y0);
    expect(LEVEL2_ZONES[LEVEL2_ZONES.length - 1].top).toBeLessThanOrEqual(LEVEL2_MAP.topY ?? -1e9);
  });

  it('every zone has a look, and finds itself by its middle', () => {
    for (const z of LEVEL2_ZONES) {
      expect(ZONE_LOOKS[z.id]).toBeDefined();
      expect(zoneAt((z.top + z.bottom) / 2).id).toBe(z.id);
    }
  });

  it('keeps the water dark everywhere (the level is a gloom, plan 10 §1)', () => {
    for (const look of Object.values(ZONE_LOOKS)) {
      expect(luma(look.bgTop)).toBeLessThan(24);
      expect(luma(look.bgBottom)).toBeLessThan(32);
      expect(look.life).toBeGreaterThan(0);
      expect(look.life).toBeLessThanOrEqual(1);
    }
  });

  it('blends across a border and does not jump', () => {
    const border = LEVEL2_ZONES[1].top;
    const a = zoneLookAt(border + 400);
    const m = zoneLookAt(border);
    const b = zoneLookAt(border - 400);
    expect(a.accent).toBe(ZONE_LOOKS[LEVEL2_ZONES[1].id].accent);
    expect(b.accent).toBe(ZONE_LOOKS[LEVEL2_ZONES[2].id].accent);
    expect(m.accent).not.toBe(a.accent);
    expect(m.accent).not.toBe(b.accent);
  });
});
