import { describe, expect, it } from 'vitest';
import { depthAtY } from '../../../../game/level/depthMapping';
import { validateLevel } from '../../../../game/level/levelValidation';
import { LEVELS } from '../../../registry';
import { LEVEL3 } from '../level3Script';

describe('Level 3 map', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(LEVEL3)).toEqual([]);
  });

  it('has five sections and twelve checkpoints, from where Level 2 ends up to 200 m', () => {
    expect(LEVEL3.sections.map((s) => s.id)).toEqual(['lair', 'rocks', 'garden', 'currents', 'gate']);
    expect(LEVEL3.checkpoints).toHaveLength(12);
    const [, level2, level3] = LEVELS;
    expect(level3.metadata.startDepthMeters).toBe(level2.metadata.endDepthMeters);
    expect(depthAtY(LEVEL3.depth, 0)).toBe(level3.metadata.startDepthMeters);
    expect(depthAtY(LEVEL3.depth, LEVEL3.topY)).toBe(level3.metadata.endDepthMeters);
  });

  it('is open to the tools but not to players', () => {
    const level3 = LEVELS[2];
    expect(level3.available).toBe(false);
    expect(level3.preview).toBe(true);
  });
});
