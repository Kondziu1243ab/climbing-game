import { describe, expect, it } from 'vitest';
import { chunkOf, darkPanels, glints, gripRuns, padArrow, padSize, plates, seams, SHADE_INSET, shelfShadow, splitBySections, spread, subtractSpans, wallShade } from '../surfaceLayout';

describe('surfaceLayout', () => {
  it('spreads evenly inside the margins', () => {
    expect(spread(100, 40, 10)).toEqual([10, 50, 90]);
    expect(spread(10, 40, 10)).toEqual([5]);
    expect(spread(0, 40, 10)).toEqual([]);
  });

  it('keeps every detail inside its solid', () => {
    const r = { kind: 'rect' as const, x: 30, y: -500, w: 60, h: 400 };
    for (const p of [...plates(r), ...glints(r)]) {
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

describe('wall modules (plan 06, P2)', () => {
  it('puts seams across long thick walls, between plates', () => {
    const wall = { kind: 'rect', x: 0, y: 0, w: 48, h: 800 } as const;
    const s = seams(wall);
    expect(s.length).toBe(plates(wall).length - 1);
    expect(s.every((p) => p.rotation === 0 && p.x === 24 && p.length === 42)).toBe(true);
    const platesY = plates(wall).map((p) => p.y);
    expect(s.every((p) => platesY.every((y) => Math.abs(y - p.y) > 14))).toBe(true);
  });

  it('leaves thin shelves without seams', () => {
    expect(seams({ kind: 'rect', x: 0, y: 0, w: 300, h: 14 })).toEqual([]);
  });

  it('puts grip mats only on edges that face open water', () => {
    const world = { left: -20, right: 470, top: -1020, bottom: 20 };
    const wall = { kind: 'rect' as const, x: -40, y: -1000, w: 80, h: 1000 };
    const shelf = { kind: 'rect' as const, x: 40, y: -500, w: 110, h: 18 };
    const floor = { kind: 'rect' as const, x: -40, y: 0, w: 530, h: 80 };
    const all = [wall, shelf, floor];
    // The wall's channel side is broken by the shelf; its outer side and its foot get nothing.
    const side = gripRuns(wall, all, world).filter((g) => g.rotation === Math.PI / 2);
    expect(side.map((g) => [g.x, g.y, g.length])).toEqual([[40, -1000, 500], [40, -482, 482]]);
    expect(gripRuns(wall, all, world).some((g) => g.rotation === Math.PI || g.rotation < 0)).toBe(false);
    // The shelf: top, underside and its free end (the end at the wall is covered).
    expect(gripRuns(shelf, all, world).map((g) => g.rotation)).toEqual([0, Math.PI, Math.PI / 2]);
    // The floor starts where the wall ends.
    expect(gripRuns(floor, all, world).map((g) => [g.x, g.length, g.rotation])).toEqual([[40, 450, 0]]);
  });

  it('subtracts overlapping spans', () => {
    expect(subtractSpans(0, 100, [[20, 40], [30, 50], [90, 200]])).toEqual([[0, 20], [50, 90]]);
    expect(subtractSpans(0, 100, [[-5, 105]])).toEqual([]);
  });

  it('cuts a tall wall at section borders and leaves shelves whole', () => {
    const sections = [{ id: 'a', bottom: 0, top: -100 }, { id: 'b', bottom: -100, top: -300 }];
    const parts = splitBySections({ kind: 'rect', x: 0, y: -200, w: 20, h: 200 }, sections);
    expect(parts.map((p) => [p.id, p.rect.y, p.rect.h])).toEqual([['b', -200, 100], ['a', -100, 100]]);
    expect(splitBySections({ kind: 'rect', x: 0, y: -110, w: 80, h: 18 }, sections)).toHaveLength(1);
    expect(splitBySections({ kind: 'rect', x: 0, y: 0, w: 80, h: 40 }, sections)[0].id).toBe('a');
  });

  it('casts a shadow only under shelves', () => {
    expect(shelfShadow({ kind: 'rect', x: 10, y: 100, w: 100, h: 14 })).toEqual({ x: 60, y: 114, width: 112 });
    expect(shelfShadow({ kind: 'rect', x: 0, y: 0, w: 48, h: 800 })).toBeNull();
  });
});

describe('wall shading (plan 06, etap 2)', () => {
  it('darkens the side of a wall that faces the screen edge', () => {
    expect(wallShade({ kind: 'rect', x: 0, y: 0, w: 48, h: 800 }, 450)?.dark).toBe('left');
    expect(wallShade({ kind: 'rect', x: 402, y: 0, w: 48, h: 800 }, 450)?.dark).toBe('right');
    expect(wallShade({ kind: 'rect', x: 0, y: 0, w: 450, h: 60 }, 450)?.dark).toBe('bottom');
  });

  it('leaves thin shelves unshaded and keeps the rim free', () => {
    expect(wallShade({ kind: 'rect', x: 0, y: 0, w: 120, h: 14 }, 450)).toBeNull();
    const s = wallShade({ kind: 'rect', x: 0, y: 0, w: 48, h: 800 }, 450)!;
    expect(s.x).toBe(SHADE_INSET);
    expect(s.width).toBe(48 - SHADE_INSET * 2);
  });

  it('darkens every other panel between the seams', () => {
    const wall = { kind: 'rect', x: 0, y: 0, w: 48, h: 1200 } as const;
    const cuts = seams(wall).map((p) => p.y);
    const panels = darkPanels(wall);
    expect(panels.length).toBe(Math.floor(cuts.length / 2) + (cuts.length % 2));
    expect(panels[0].from).toBe(cuts[0]);
  });
});
