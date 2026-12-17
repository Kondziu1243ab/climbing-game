import { describe, expect, it } from 'vitest';
import { TimeController } from '../TimeController';

describe('TimeController', () => {
  it('eases toward the target scale', () => {
    const t = new TimeController();
    t.target = 0.28;
    for (let i = 0; i < 60; i++) t.advance(1 / 60);
    expect(t.scale).toBeCloseTo(0.28, 2);
  });

  it('freezes the world during hitstop', () => {
    const t = new TimeController();
    t.triggerHitstop(0.045);
    expect(t.advance(1 / 60)).toBe(0);
    expect(t.advance(1 / 60)).toBe(0);
    expect(t.advance(1 / 60)).toBe(0);
    expect(t.advance(1 / 60)).toBeGreaterThan(0);
  });
});
