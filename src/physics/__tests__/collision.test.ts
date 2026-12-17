import { describe, expect, it } from 'vitest';
import { circleVsCircle, circleVsRect } from '../collision';

const rect = { kind: 'rect', x: 0, y: 0, w: 100, h: 20 } as const;

describe('circleVsRect', () => {
  it('returns null when apart', () => {
    expect(circleVsRect(50, -30, 16, rect)).toBeNull();
  });

  it('pushes up from the top face', () => {
    const c = circleVsRect(50, -10, 16, rect)!;
    expect(c.normal).toEqual({ x: 0, y: -1 });
    expect(c.depth).toBeCloseTo(6);
  });

  it('gives a diagonal normal on a corner', () => {
    const c = circleVsRect(-5, -5, 16, rect)!;
    expect(c.normal.x).toBeCloseTo(-Math.SQRT1_2);
    expect(c.normal.y).toBeCloseTo(-Math.SQRT1_2);
  });

  it('leaves through the nearest edge when the centre is inside', () => {
    const c = circleVsRect(50, 18, 16, rect)!;
    expect(c.normal).toEqual({ x: 0, y: 1 });
    expect(c.depth).toBeCloseTo(18);
  });
});

describe('circleVsCircle', () => {
  it('detects overlap and normal', () => {
    const c = circleVsCircle(30, 0, 16, { kind: 'circle', x: 0, y: 0, r: 20 })!;
    expect(c.normal.x).toBeCloseTo(1);
    expect(c.depth).toBeCloseTo(6);
  });

  it('returns null when apart', () => {
    expect(circleVsCircle(40, 0, 16, { kind: 'circle', x: 0, y: 0, r: 20 })).toBeNull();
  });
});
