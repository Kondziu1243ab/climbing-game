import { describe, expect, it } from 'vitest';
import { RAYS, rayLook, seeded, snowY, wrap } from '../atmosphereLooks';

describe('atmosphereLooks', () => {
  it('spreads the shafts across the channel, leaning the same way', () => {
    const looks = RAYS.map((_, i) => rayLook(i, 450, 3));
    expect(looks.every((l) => l.x > 0 && l.x < 450)).toBe(true);
    expect(looks.every((l) => l.rotation < 0)).toBe(true);
    expect(looks.every((l) => l.alpha > 0 && l.alpha <= 1)).toBe(true);
  });

  it('holds the shafts still under reduced motion', () => {
    expect(rayLook(1, 450, 0, true)).toEqual(rayLook(1, 450, 77, true));
  });

  it('keeps every fleck inside the band', () => {
    for (let i = 0; i < 50; i++) {
      const y = snowY(seeded(i, 1), 900, -12345 * i, 0.7, i * 3.3, 11);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(900);
    }
  });

  it('moves near flecks faster with the camera than far ones', () => {
    const near = snowY(0.5, 900, 0, 0.7, 0, 0) - snowY(0.5, 900, -100, 0.7, 0, 0);
    const far = snowY(0.5, 900, 0, 0.35, 0, 0) - snowY(0.5, 900, -100, 0.35, 0, 0);
    expect(Math.abs(near)).toBeGreaterThan(Math.abs(far));
  });

  it('wraps negatives', () => {
    expect(wrap(-10, 100)).toBe(90);
  });
});
