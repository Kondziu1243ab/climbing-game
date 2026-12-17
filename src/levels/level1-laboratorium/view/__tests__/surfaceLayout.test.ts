import { describe, expect, it } from 'vitest';
import { chunkOf, glints, padArrow, padSize, plates, rivets, spread } from '../surfaceLayout';

describe('surfaceLayout', () => {
  it('spreads evenly inside the margins', () => {
    expect(spread(100, 40, 10)).toEqual([10, 50, 90]);
    expect(spread(10, 40, 10)).toEqual([5]);
    expect(spread(0, 40, 10)).toEqual([]);
  });

  it('puts rivets in two rows on thick solids and one on thin ones', () => {
    const thick = rivets({ kind: 'rect', x: 0, y: 0, w: 200, h: 40 });
    expect(new Set(thick.map((p) => p.y))).toEqual(new Set([5, 35]));
    const thin = rivets({ kind: 'rect', x: 0, y: 0, w: 200, h: 14 });
    expect(new Set(thin.map((p) => p.y))).toEqual(new Set([7]));
    const wall = rivets({ kind: 'rect', x: 0, y: -1000, w: 20, h: 1000 });
    expect(wall.every((p) => p.x === 10 && p.y > -1000 && p.y < 0)).toBe(true);
  });

  it('keeps every detail inside its solid', () => {
    const r = { kind: 'rect' as const, x: 30, y: -500, w: 60, h: 400 };
    for (const p of [...rivets(r), ...plates(r), ...glints(r)]) {
      expect(p.x).toBeGreaterThanOrEqual(r.x);
      expect(p.x).toBeLessThanOrEqual(r.x + r.w);
      expect(p.y).toBeGreaterThanOrEqual(r.y);
      expect(p.y).toBeLessThanOrEqual(r.y + r.h);
    }
  });

  it('plates only on thick, long steel, rotated with the long axis', () => {
    expect(plates({ kind: 'rect', x: 0, y: 0, w: 300, h: 14 })).toEqual([]);
    const post = plates({ kind: 'rect', x: 0, y: 0, w: 30, h: 600 });
    expect(post.length).toBeGreaterThan(1);
    expect(post[0].rotation).toBeCloseTo(Math.PI / 2);
  });

  it('points the pad arrow along the launch direction or the channel', () => {
    expect(padArrow({ kind: 'rect', x: 0, y: 0, w: 120, h: 14 }, { x: 0.6, y: -0.8 }, 450).rotation).toBeCloseTo(Math.atan2(-0.8, 0.6));
    expect(padArrow({ kind: 'rect', x: 0, y: 0, w: 120, h: 14 }, undefined, 450).rotation).toBeCloseTo(-Math.PI / 2);
    expect(padArrow({ kind: 'rect', x: 400, y: 0, w: 14, h: 120 }, undefined, 450).rotation).toBeCloseTo(Math.PI);
  });

  it('breathes a little and squashes across the membrane on a bounce', () => {
    const r = { kind: 'rect' as const, x: 0, y: 0, w: 120, h: 14 };
    const rest = padSize(r, 0, 0);
    expect(rest).toEqual({ width: 120, height: 14 });
    const hit = padSize(r, 0, 1);
    expect(hit.height).toBeLessThan(10);
    expect(hit.width).toBeGreaterThan(120);
    const post = padSize({ kind: 'rect', x: 0, y: 0, w: 14, h: 120 }, 0, 1);
    expect(post.width).toBeLessThan(10);
  });

  it('chunks by world Y, also above zero', () => {
    expect(chunkOf(10, 512)).toBe(0);
    expect(chunkOf(-10, 512)).toBe(-1);
    expect(chunkOf(-512, 512)).toBe(-1);
  });
});
