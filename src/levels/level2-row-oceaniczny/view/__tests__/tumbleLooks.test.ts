import { describe, expect, it } from 'vitest';
import { SWING_S, TUMBLE_S, tumbleAlpha, tumbleOffset } from '../tumbleLooks';

describe('tumble of the loose things (plan 11 D)', () => {
  it('rolling over: they drop down the map first, then the side takes them', () => {
    const early = tumbleOffset('over', SWING_S.over * 0.8);
    expect(early.x).toBe(0);
    expect(early.y).toBeGreaterThan(0);
    const late = tumbleOffset('over', TUMBLE_S);
    expect(late.x).toBeGreaterThan(late.y);
  });

  it('righting: the other way round — to the old floor, then down', () => {
    const early = tumbleOffset('upright', SWING_S.upright * 0.8);
    expect(early.y).toBe(0);
    expect(early.x).toBeGreaterThan(0);
    const late = tumbleOffset('upright', TUMBLE_S);
    expect(late.y).toBeGreaterThan(late.x);
  });

  it('fades in, out and is gone', () => {
    expect(tumbleAlpha(-1)).toBe(0);
    expect(tumbleAlpha(1)).toBe(1);
    expect(tumbleAlpha(TUMBLE_S - 0.1)).toBeLessThan(0.3);
    expect(tumbleAlpha(TUMBLE_S)).toBe(0);
  });
});
