import { describe, expect, it } from 'vitest';
import { depthAtY } from '../../../../game/level/depthMapping';
import { validateLevel } from '../../../../game/level/levelValidation';
import { COLLAPSE_Y, ESCAPE_Y, SKYLIGHT } from '../level2Map';
import { LEVEL2 as MAP } from '../level2Script';

describe('level 2 map: the wreck (plan 08, section 1)', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('has the wreck section from 2000 m to 1700 m', () => {
    expect(MAP.sections.map((s) => s.id)).toEqual(['wreck']);
    expect(depthAtY(MAP.depth, 0)).toBe(2000);
    expect(depthAtY(MAP.depth, MAP.sections[0].top)).toBeCloseTo(1700);
  });

  it('has checkpoints in the hold, the cabins and on the bridge', () => {
    expect(MAP.checkpoints.map((c) => c.id)).toEqual(['start', 'cp-hold', 'cp-cabins', 'cp-bridge']);
    const ys = MAP.checkpoints.map((c) => c.spawn.y);
    expect([...ys].sort((a, b) => b - a)).toEqual(ys);
  });

  it('has the wreck mechanics: hooks, valves, isopods, scrap, a breakable skylight', () => {
    expect(MAP.hooks?.length).toBeGreaterThanOrEqual(3);
    expect(MAP.valves?.length).toBeGreaterThanOrEqual(2);
    expect(MAP.isopods?.length).toBeGreaterThanOrEqual(4);
    expect(MAP.rocks?.length).toBeGreaterThan(0);
    expect(MAP.breakables?.some((g) => g.id === 'skylight')).toBe(true);
    expect(MAP.darkness?.length).toBeGreaterThan(1);
    expect(MAP.shrimps.length).toBeGreaterThanOrEqual(12);
  });

  it('every valve opens an existing closed hatch', () => {
    const doors = new Map((MAP.doors ?? []).map((d) => [d.id, d]));
    for (const v of MAP.valves ?? []) {
      const door = doors.get(v.door);
      expect(door, v.door).toBeDefined();
      expect(door?.open ?? false).toBe(false);
      // The wheel hangs below its hatch.
      expect(v.y).toBeGreaterThan(door!.shape.kind === 'rect' ? door!.shape.y : -Infinity);
    }
  });

  it('the collapse starts on the bridge, below the skylight, and the escape is above it', () => {
    const bridge = MAP.checkpoints[MAP.checkpoints.length - 1].spawn.y;
    expect(COLLAPSE_Y).toBeLessThan(bridge);
    expect(COLLAPSE_Y).toBeGreaterThan(SKYLIGHT.y);
    expect(ESCAPE_Y).toBeLessThan(SKYLIGHT.y);
    const ids = (MAP.script ?? []).map((s) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['intro', 'collapse', 'escape']));
  });
});
