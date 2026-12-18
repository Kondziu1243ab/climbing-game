import type { Vec2 } from '../../physics/types';

/**
 * Visual shape of a live cable (plan 03, K5), pure: the collider is a straight capsule from `a`
 * to `b`; the picture bends it a little so it reads as a cable in water. The ends always sit on
 * `a` and `b`, so what you see never leaves the hitbox by more than the bend.
 */
export type WireKind = 'hanging' | 'gate' | 'pendulum';

/** Largest bend away from the straight line (px). */
export const WIRE_MAX_BEND = 6;

/**
 * Writes `out.length` points from `a` to `b` into `out`.
 * - hanging: sways, more at the free end (a slow wave in the water);
 * - gate: sags a little in the middle and trembles;
 * - pendulum: trails behind the swing (`swing` = angular velocity, rad/s).
 */
export function wirePoints(kind: WireKind, a: Vec2, b: Vec2, time: number, swing: number, out: { x: number; y: number }[]): void {
  const n = out.length;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // Unit normal to the cable.
  const nx = -dy / len;
  const ny = dx / len;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    let bend = 0;
    if (kind === 'hanging') {
      bend = Math.sin(time * 1.3 + t * 2.2 + a.x * 0.01) * WIRE_MAX_BEND * t;
    } else if (kind === 'gate') {
      bend = (4 * t * (1 - t)) * (WIRE_MAX_BEND * 0.8 + Math.sin(time * 9 + t * 7) * 0.6);
    } else {
      bend = Math.max(-1, Math.min(1, -swing * 0.6)) * WIRE_MAX_BEND * Math.sin(Math.PI * t);
    }
    // A gate sags downward whichever way its normal points.
    const sx = kind === 'gate' ? 0 : nx * bend;
    const sy = kind === 'gate' ? Math.abs(bend) : ny * bend;
    out[i].x = a.x + dx * t + sx;
    out[i].y = a.y + dy * t + sy;
  }
}

/** A jagged lightning polyline from `a` to `b` (`segments` + 1 points), seeded per frame. */
export function arcPoints(a: Vec2, b: Vec2, segments: number, jag: number, seed: number): Vec2[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const pts: Vec2[] = [];
  let s = seed >>> 0 || 1;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const off = i === 0 || i === segments ? 0 : (rnd() * 2 - 1) * jag;
    pts.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off });
  }
  return pts;
}
