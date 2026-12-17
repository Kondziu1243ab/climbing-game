import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../constants';
import { clampDirectionToHalfPlane, computePower, computePull, evaluateShot } from '../slingshot';

describe('computePull', () => {
  it('slingshot mode pulls opposite to the drag', () => {
    expect(computePull({ x: 0, y: 0 }, { x: 10, y: 50 }, 'slingshot')).toEqual({ x: -10, y: -50 });
  });
  it('direct mode follows the drag', () => {
    expect(computePull({ x: 0, y: 0 }, { x: 10, y: 50 }, 'direct')).toEqual({ x: 10, y: 50 });
  });
});

describe('computePower', () => {
  it('cancels inside the dead zone', () => {
    expect(computePower(C.MIN_DRAG_PX - 1, 140)).toBeNull();
  });
  it('is 0 at the dead zone edge and 1 at full pull', () => {
    expect(computePower(C.MIN_DRAG_PX, 140)).toBe(0);
    expect(computePower(140, 140)).toBe(1);
    expect(computePower(400, 140)).toBe(1);
  });
  it('uses the 0.85 curve (mid pull is stronger than linear)', () => {
    const p = computePower(C.MIN_DRAG_PX + (140 - C.MIN_DRAG_PX) / 2, 140)!;
    expect(p).toBeCloseTo(Math.pow(0.5, 0.85));
  });
});

describe('clampDirectionToHalfPlane', () => {
  const up = { x: 0, y: -1 };
  it('keeps directions away from the wall', () => {
    expect(clampDirectionToHalfPlane({ x: 0, y: -1 }, up)).toEqual({ x: 0, y: -1 });
  });
  it('presses directions into the wall onto the 10° limit', () => {
    const d = clampDirectionToHalfPlane({ x: 1, y: 0.5 }, up);
    const angle = Math.asin(-d.y) * (180 / Math.PI);
    expect(angle).toBeCloseTo(C.MIN_LAUNCH_ANGLE_FROM_WALL_DEG);
    expect(d.x).toBeGreaterThan(0);
  });
  it('falls back to the normal when pointing straight in', () => {
    expect(clampDirectionToHalfPlane({ x: 0, y: 1 }, up)).toEqual(up);
  });
});

describe('evaluateShot', () => {
  const base = { maxDrag: 140, attachedNormal: null };
  it('full pull costs INK_COST_MAX and gives MAX_IMPULSE', () => {
    const s = evaluateShot({ ...base, pull: { x: 0, y: -200 }, ink: 100 });
    expect(s.kind).toBe('launch');
    if (s.kind !== 'launch') return;
    expect(s.inkCost).toBeCloseTo(C.INK_COST_MAX);
    expect(Math.hypot(s.velocity.x, s.velocity.y)).toBeCloseTo(C.MAX_IMPULSE);
  });
  it('a full tank gives 4 short shots', () => {
    let ink = C.INK_MAX;
    for (let i = 0; i < 4; i++) {
      const s = evaluateShot({ ...base, pull: { x: 0, y: -(C.MIN_DRAG_PX + 0.01) }, ink });
      if (s.kind !== 'launch') throw new Error('expected launch');
      expect(s.weakened).toBe(false);
      ink -= s.inkCost;
    }
  });
  it('a full tank gives 2 full shots and a ~94% third one (spec: 3 x 34 > 100)', () => {
    let ink = C.INK_MAX;
    const speeds: number[] = [];
    for (let i = 0; i < 3; i++) {
      const s = evaluateShot({ ...base, pull: { x: 0, y: -200 }, ink });
      if (s.kind !== 'launch') throw new Error('expected launch');
      speeds.push(Math.hypot(s.velocity.x, s.velocity.y));
      ink -= s.inkCost;
    }
    expect(speeds[1]).toBeCloseTo(C.MAX_IMPULSE);
    expect(speeds[2] / C.MAX_IMPULSE).toBeCloseTo((C.INK_MAX - 2 * C.INK_COST_MAX) / C.INK_COST_MAX);
    expect(ink).toBeCloseTo(0);
  });
  it('forgiveness rule: weaker shot for the remaining ink', () => {
    const s = evaluateShot({ ...base, pull: { x: 0, y: -200 }, ink: 17 });
    if (s.kind !== 'launch') throw new Error('expected launch');
    expect(s.weakened).toBe(true);
    expect(s.inkCost).toBe(17);
    expect(Math.hypot(s.velocity.x, s.velocity.y)).toBeCloseTo(C.MAX_IMPULSE * (17 / C.INK_COST_MAX));
  });
  it('blocks the shot with no ink', () => {
    expect(evaluateShot({ ...base, pull: { x: 0, y: -200 }, ink: 0 }).kind).toBe('no-ink');
  });
  it('cancels inside the dead zone without needing ink', () => {
    expect(evaluateShot({ ...base, pull: { x: 0, y: -5 }, ink: 0 }).kind).toBe('cancelled');
  });
});
