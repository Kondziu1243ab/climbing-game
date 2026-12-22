import { describe, expect, it } from 'vitest';
import { depthAtY } from '../../game/level/depthMapping';
import { RESCUE } from '../level2-row-oceaniczny/data/level2Map';
import { LEVEL2 } from '../level2-row-oceaniczny/data/level2Script';
import { ROUTE_STAGES, routeFraction, STAGE_DEPTHS } from '../stageDepths';

describe('stage depths', () => {
  it('runs from the lab floor to the crown of the reef', () => {
    expect(routeFraction(0, 3000)).toBe(1);
    expect(routeFraction(2, 20)).toBe(0);
  });

  it('gives every stage an equal, connected part of the bar', () => {
    ROUTE_STAGES.forEach((s, i) => {
      expect(routeFraction(i, s.startDepthMeters) - routeFraction(i, s.endDepthMeters)).toBeCloseTo(1 / ROUTE_STAGES.length);
      if (i > 0) expect(routeFraction(i, s.startDepthMeters)).toBeCloseTo(routeFraction(i - 1, ROUTE_STAGES[i - 1].endDepthMeters));
    });
  });

  it('keeps a depth outside the stage at the end of its part', () => {
    expect(routeFraction(1, 150)).toBeCloseTo(routeFraction(1, 1350));
  });

  it('counts up to the foot of the reef while the probe carries the hero', () => {
    const { startDepthMeters } = STAGE_DEPTHS['level3-rafa'];
    expect(depthAtY(LEVEL2.depth, RESCUE.hover.y)).toBeCloseTo(STAGE_DEPTHS['level2-row-oceaniczny'].endDepthMeters, -1);
    expect(depthAtY(LEVEL2.depth, RESCUE.hover.y - RESCUE.rise)).toBeCloseTo(startDepthMeters);
  });
});
