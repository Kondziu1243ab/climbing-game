import { describe, expect, it } from 'vitest';
import { LEVEL1 } from '../../../levels/level1-laboratorium/data/level1Script';
import { LEVEL2 } from '../../../levels/level2-row-oceaniczny/data/level2Script';
import { LEVEL3 } from '../../../levels/level3-rafa/data/level3Script';
import { GhostRecorder, GhostTrack } from '../ghostTrack';
import { climbShare, rivalShare } from '../race';

describe('race bar', () => {
  it('measures every stage from its start to its finish', () => {
    for (const level of [LEVEL1, LEVEL2, LEVEL3]) {
      expect(climbShare(level, level.checkpoints[0].spawn.y)).toBe(0);
      expect(climbShare(level, level.topY)).toBe(1);
      const shares = level.checkpoints.map((c) => climbShare(level, c.spawn.y));
      expect(shares).toEqual([...shares].sort((a, b) => a - b));
      expect(shares[shares.length - 1]).toBeLessThan(1);
    }
  });

  it('follows a recording, falls included, and ends at the top', () => {
    const rec = new GhostRecorder();
    rec.record(0, { x: 0, y: -16 });
    rec.record(0.1, { x: 0, y: -9000 });
    rec.record(0.2, { x: 0, y: -4000 });
    const rival = { timeS: 0.25, track: GhostTrack.decode(rec.encode()) };
    expect(rivalShare(LEVEL1, rival, 0.1)).toBeGreaterThan(rivalShare(LEVEL1, rival, 0.2));
    expect(rivalShare(LEVEL1, rival, 0.25)).toBe(1);
  });

  it('keeps a steady pace without a recording', () => {
    expect(rivalShare(LEVEL1, { timeS: 200, track: null }, 50)).toBe(0.25);
    expect(rivalShare(LEVEL1, { timeS: 200, track: null }, 300)).toBe(1);
  });
});
