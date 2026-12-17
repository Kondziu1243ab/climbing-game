import { describe, expect, it } from 'vitest';
import { depthAtY } from '../../../game/depthMapping';
import { validateLevel } from '../../../game/levelValidation';
import { LEVEL1_MAP } from '../level1Map';

describe('level 1 map', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(LEVEL1_MAP)).toEqual([]);
  });

  it('has the five sections from the design, bottom to top', () => {
    expect(LEVEL1_MAP.sections.map((s) => s.id)).toEqual(['quarantine', 'aquariums', 'filtration', 'lockdown', 'shaft']);
  });

  it('maps section boundaries to the story depth milestones (3000 → 2000 m)', () => {
    const milestones = [2850, 2600, 2350, 2180, 2000];
    expect(depthAtY(LEVEL1_MAP.depth, 0)).toBe(3000);
    LEVEL1_MAP.sections.forEach((section, i) => {
      expect(depthAtY(LEVEL1_MAP.depth, section.top)).toBeCloseTo(milestones[i]);
    });
  });

  it('places CP1 at the start of section 3 and CP2 right before the chase section', () => {
    const [start, cp1, cp2] = LEVEL1_MAP.checkpoints;
    expect(start.spawn.y).toBeLessThanOrEqual(0);
    expect(cp1.activateY).toBe(LEVEL1_MAP.sections[2].bottom);
    expect(cp2.activateY).toBe(LEVEL1_MAP.sections[4].bottom);
    expect(LEVEL1_MAP.checkpoints).toHaveLength(3);
  });

  it('keeps eaten shrimps eaten until a restart', () => {
    expect(LEVEL1_MAP.shrimpRespawnS).toBeNull();
  });
});
