import { describe, expect, it } from 'vitest';
import { guardNoDownward, knockbackDirection } from '../knockback';

describe('knockback rules', () => {
  const n = { x: 0, y: 1 };
  it('normal uses the contact normal', () => {
    expect(knockbackDirection(undefined, n, { x: 100, y: 0 })).toEqual(n);
  });
  it('toward-center pushes to the middle of the channel', () => {
    expect(knockbackDirection({ kind: 'toward-center' }, n, { x: 40, y: 0 }).x).toBeGreaterThan(0);
    expect(knockbackDirection({ kind: 'toward-center' }, n, { x: 400, y: 0 }).x).toBeLessThan(0);
  });
  it('up-inward goes up and toward the middle', () => {
    const d = knockbackDirection({ kind: 'up-inward' }, n, { x: 400, y: 0 });
    expect(d.y).toBeLessThan(-0.7);
    expect(d.x).toBeLessThan(0);
  });
  it('the no-downward guard keeps an upward component and the horizontal side', () => {
    const d = guardNoDownward({ x: 0.6, y: 0.8 }, 0.35);
    expect(d.y).toBeLessThanOrEqual(-0.35 + 1e-9);
    expect(d.x).toBeGreaterThan(0);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
    const up = { x: 0, y: -1 };
    expect(guardNoDownward(up, 0.35)).toBe(up);
  });
});
