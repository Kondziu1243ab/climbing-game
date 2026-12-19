import { describe, expect, it } from 'vitest';
import { knockbackDirection } from '../knockback';

describe('sideways knockback (falling rocks)', () => {
  it('throws the hero away from the falling axis and a little up, never down', () => {
    const left = knockbackDirection({ kind: 'sideways' }, { x: -0.3, y: 0.9 }, { x: 100, y: 0 });
    const right = knockbackDirection({ kind: 'sideways' }, { x: 0.3, y: 0.9 }, { x: 300, y: 0 });
    expect(left.x).toBeLessThan(0);
    expect(right.x).toBeGreaterThan(0);
    expect(left.y).toBeLessThan(0);
    expect(right.y).toBeLessThan(0);
  });
  it('uses the nearer wall side when the rock lands dead centre', () => {
    const d = knockbackDirection({ kind: 'sideways' }, { x: 0, y: 1 }, { x: 100, y: 0 });
    expect(d.x).toBeGreaterThan(0);
  });
});
