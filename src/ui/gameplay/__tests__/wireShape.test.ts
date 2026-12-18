import { describe, expect, it } from 'vitest';
import { arcPoints, WIRE_MAX_BEND, wirePoints } from '../wireShape';

const pts = (n: number) => Array.from({ length: n }, () => ({ x: 0, y: 0 }));

describe('wire shape', () => {
  it('keeps both ends on the collider and bends at most WIRE_MAX_BEND', () => {
    const a = { x: 100, y: -500 };
    const b = { x: 100, y: -420 };
    for (const kind of ['hanging', 'gate', 'pendulum'] as const) {
      for (const time of [0, 0.7, 3.1]) {
        const out = pts(12);
        wirePoints(kind, a, b, time, 1.5, out);
        if (kind !== 'hanging') expect(out[0]).toEqual(a);
        expect(out[0].x).toBeCloseTo(a.x);
        expect(out[11].y).toBeCloseTo(b.y, 0);
        for (let i = 0; i < 12; i++) {
          const t = i / 11;
          const dist = Math.hypot(out[i].x - a.x, out[i].y - (a.y + 80 * t));
          expect(dist, `${kind} ${i}`).toBeLessThanOrEqual(WIRE_MAX_BEND + 0.01);
        }
      }
    }
  });

  it('an arc starts and ends on the cable ends and is repeatable per seed', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 0 };
    const arc = arcPoints(a, b, 8, 6, 42);
    expect(arc).toHaveLength(9);
    expect(arc[0]).toEqual(a);
    expect(arc[8]).toEqual(b);
    expect(arcPoints(a, b, 8, 6, 42)).toEqual(arc);
    for (const p of arc) expect(Math.abs(p.y)).toBeLessThanOrEqual(6);
  });
});
