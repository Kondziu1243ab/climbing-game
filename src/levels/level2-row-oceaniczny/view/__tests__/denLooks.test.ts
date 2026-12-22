import { describe, expect, it } from 'vitest';
import { DEN_SNAP_S, denEyes, denStrike } from '../denLooks';

describe('the den', () => {
  it('opens its eyes as the hero comes near', () => {
    expect(denEyes(500)).toBe(0);
    expect(denEyes(300)).toBeGreaterThan(0);
    expect(denEyes(100)).toBe(1);
  });

  it('lunges with open jaws, shuts them on the hero and slides back', () => {
    expect(denStrike(0)).toMatchObject({ gape: 1 });
    expect(denStrike(0)!.back).toBeLessThan(-200);
    expect(denStrike(DEN_SNAP_S)!.back).toBeCloseTo(0);
    expect(denStrike(DEN_SNAP_S)!.gape).toBe(0);
    expect(denStrike(1)!.back).toBeLessThan(-50);
    expect(denStrike(2)).toBeNull();
  });
});
