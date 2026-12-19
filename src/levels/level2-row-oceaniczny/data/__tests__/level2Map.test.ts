import { describe, expect, it } from 'vitest';
import { depthAtY } from '../../../../game/level/depthMapping';
import { validateLevel } from '../../../../game/level/levelValidation';
import { LEVEL2 as MAP } from '../level2Script';

describe('level 2 map: structure', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('has the five sections from the plan, bottom to top', () => {
    expect(MAP.sections.map((s) => s.id)).toEqual(['threshold', 'wrecks', 'lures', 'vents', 'canyon']);
  });

  it('maps section boundaries to the depth milestones (2000 → 1000 m)', () => {
    const milestones = [1850, 1600, 1350, 1200, 1000];
    expect(depthAtY(MAP.depth, 0)).toBe(2000);
    MAP.sections.forEach((s, i) => expect(depthAtY(MAP.depth, s.top)).toBeCloseTo(milestones[i]));
  });

  it('has four checkpoints (start, lures, vents, grotto) and 26 shrimps', () => {
    expect(MAP.checkpoints.map((c) => c.id)).toEqual(['start', 'cp1-lures', 'cp2-vents', 'cp3-grotto']);
    expect(MAP.shrimps.length).toBeGreaterThanOrEqual(26);
  });

  it('uses the moray chase, armed by the script', () => {
    expect(MAP.chase?.look).toBe('moray');
    expect(MAP.chase?.requiresArm).toBe(true);
  });

  it('has creatures, lights and darkness', () => {
    expect(MAP.jellyfish?.length).toBeGreaterThan(0);
    expect(MAP.anglers?.length).toBeGreaterThan(0);
    expect(MAP.rocks?.length).toBeGreaterThan(0);
    expect(MAP.darkness?.length).toBeGreaterThan(1);
  });
});
