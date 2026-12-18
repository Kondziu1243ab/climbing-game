import { describe, expect, it } from 'vitest';
import type { LevelDef } from '../../../../game/level/LevelDef';
import { LEVEL1_GAPS, LEVEL1_MAP } from '../level1Map';
import { makeShift, shiftLevel } from '../levelShift';

const tiny: LevelDef = {
  floorY: 60,
  topY: -1000,
  sections: [{ id: 'a', bottom: 0, top: -1000, spawn: { x: 225, y: -20 }, spawnNormal: { x: 0, y: -1 } }],
  checkpoints: [{ id: 'start', spawn: { x: 225, y: -20 }, spawnNormal: { x: 0, y: -1 }, activateY: 0 }],
  depth: [
    { y: 0, meters: 3000 },
    { y: -1000, meters: 2900 },
  ],
  shrimpRespawnS: null,
  solids: [
    { shape: { kind: 'rect', x: -40, y: -1000, w: 40, h: 1000 }, surface: 'SAFE_STICKY' },
    { shape: { kind: 'rect', x: 100, y: -300, w: 80, h: 18 }, surface: 'SAFE_STICKY' },
    { shape: { kind: 'rect', x: 100, y: -700, w: 80, h: 18 }, surface: 'SAFE_STICKY' },
  ],
  zones: [],
  enemies: [],
  pulsing: [],
  shrimps: [
    { x: 200, y: -200 },
    { x: 200, y: -600 },
  ],
  nets: [{ side: 'left', y: -800 }],
  wires: [{ kind: 'gate', a: { x: 0, y: -900 }, b: { x: 100, y: -900 } }],
};

describe('makeShift', () => {
  it('moves only what is above the gap', () => {
    const fn = makeShift([{ at: -500, add: 300 }]);
    expect(fn(-200)).toBe(-200);
    expect(fn(-500)).toBe(-500);
    expect(fn(-501)).toBe(-801);
    expect(fn(-1000)).toBe(-1300);
  });

  it('adds up several gaps', () => {
    const fn = makeShift([
      { at: -500, add: 300 },
      { at: -100, add: 50 },
    ]);
    expect(fn(-50)).toBe(-50);
    expect(fn(-300)).toBe(-350);
    expect(fn(-900)).toBe(-1250);
  });
});

describe('shiftLevel', () => {
  it('is the identity without gaps', () => {
    expect(shiftLevel(tiny, makeShift([]))).toEqual(tiny);
  });

  it('stretches what spans the gap and moves what is above it', () => {
    const out = shiftLevel(tiny, makeShift([{ at: -500, add: 300 }]));
    expect(out.topY).toBe(-1300);
    expect(out.sections[0].top).toBe(-1300);
    expect(out.depth[1].y).toBe(-1300);
    // The wall spans the gap: its bottom stays, its top moves.
    expect(out.solids[0].shape).toMatchObject({ y: -1300, h: 1300 });
    // The low ledge stays, the high one keeps its size and moves.
    expect(out.solids[1].shape).toMatchObject({ y: -300, h: 18 });
    expect(out.solids[2].shape).toMatchObject({ y: -1000, h: 18 });
    expect(out.shrimps).toEqual([
      { x: 200, y: -200 },
      { x: 200, y: -900 },
    ]);
    expect(out.nets?.[0].y).toBe(-1100);
    const wire = out.wires?.[0];
    expect(wire && wire.kind === 'gate' && wire.a.y).toBe(-1200);
  });
});

describe('shiftLevel: finish', () => {
  it('keeps the finish the same object as its door after shifting', () => {
    const finish = { kind: 'rect' as const, x: 100, y: -950, w: 100, h: 24 };
    const def: LevelDef = { ...tiny, finish, doors: [{ id: 'valve', shape: finish, surface: 'SAFE_STICKY' }] };
    const out = shiftLevel(def, makeShift([{ at: -500, add: 300 }]));
    expect(out.finish).toBe(out.doors?.[0].shape);
    expect(out.finish).toMatchObject({ y: -1250 });
  });
});

describe('Level 1 gaps', () => {
  it('every gap lies inside the level and adds height', () => {
    for (const gap of LEVEL1_GAPS) {
      expect(gap.add).toBeGreaterThan(0);
      expect(gap.at).toBeLessThan(0);
    }
  });

  it('the level is as long as its sections and gaps say', () => {
    const added = LEVEL1_GAPS.reduce((sum, g) => sum + g.add, 0);
    expect(LEVEL1_MAP.topY).toBe(-(16400 + added));
    expect(LEVEL1_MAP.sections[LEVEL1_MAP.sections.length - 1].top).toBe(LEVEL1_MAP.topY);
  });
});
