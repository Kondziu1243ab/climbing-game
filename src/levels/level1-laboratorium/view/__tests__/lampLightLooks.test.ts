import { describe, expect, it } from 'vitest';
import { coneHalfAt, lampLight, SCATTER } from '../lampLightLooks';

const HALF = 70;
const LEN = 240;

describe('lampLight', () => {
  it('widens the cone with the distance', () => {
    expect(coneHalfAt(0, HALF, LEN)).toBe(0);
    expect(coneHalfAt(LEN, HALF, LEN)).toBe(HALF);
  });

  it('lands a pool on the nearest shelf under the lamp, cut to the cone', () => {
    const shelves = [
      { x: 0, y: 200, w: 450, h: 14 },
      { x: 100, y: 120, w: 200, h: 14 },
    ];
    const { pool } = lampLight(200, 0, shelves, HALF, LEN);
    expect(pool?.y).toBe(120);
    expect(pool?.width).toBeCloseTo(2 * coneHalfAt(120, HALF, LEN));
    expect(pool!.strength).toBeGreaterThan(0.6);
  });

  it('ignores the shelf the lamp hangs from and surfaces out of reach', () => {
    const { pool } = lampLight(200, 0, [{ x: 0, y: -14, w: 450, h: 14 }, { x: 0, y: 400, w: 450, h: 14 }], HALF, LEN);
    expect(pool).toBeNull();
  });

  it('washes a wall face the cone reaches, down to the floor', () => {
    const wall = { x: 0, y: -500, w: 48, h: 2000 };
    const floor = { x: 0, y: 200, w: 450, h: 14 };
    const { washes } = lampLight(80, 0, [wall, floor], HALF, LEN);
    expect(washes).toHaveLength(1);
    expect(washes[0].side).toBe('left');
    expect(washes[0].x).toBe(48);
    expect(washes[0].top).toBeCloseTo((32 / (HALF * SCATTER)) * LEN);
    expect(washes[0].bottom).toBe(200);
  });

  it('does not wash walls the cone never reaches', () => {
    const { washes } = lampLight(400, 0, [{ x: 0, y: -500, w: 48, h: 2000 }], HALF, LEN);
    expect(washes).toEqual([]);
  });
});
