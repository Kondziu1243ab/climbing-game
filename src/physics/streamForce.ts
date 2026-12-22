import type { StreamForceZone, Vec2 } from './types';

/** How water streams carry (plan 13 §3.6). */
export const STREAM = {
  /** How fast the body takes over the speed of the stream (1/s). */
  GRIP: 4,
  /** The same right after a shot, so that the hero can always leap out sideways. */
  SLIP_GRIP: 0.8,
  SLIP_S: 0.35,
  /** Then the stream takes hold again over this long. */
  REGRIP_S: 0.3,
  /** Pull toward the middle: px/s for each px off it. */
  CENTERING: 1.6,
} as const;

/** What the water does at a point: its velocity and how firmly it holds (0 at the edge, 1 inside). */
export interface StreamFlow {
  hold: number;
  x: number;
  y: number;
}

/** Grip `age` seconds after a shot. */
export function streamGrip(age: number): number {
  const u = Math.min(1, Math.max(0, (age - STREAM.SLIP_S) / STREAM.REGRIP_S));
  return STREAM.SLIP_GRIP + (STREAM.GRIP - STREAM.SLIP_GRIP) * u;
}

/** Flow of one stream at a point, or null outside it. */
export function flowIn(zone: StreamForceZone, p: Vec2): StreamFlow | null {
  if (!zone.enabled) return null;
  let best: { d: number; cx: number; cy: number; tx: number; ty: number } | null = null;
  for (let i = 0; i + 1 < zone.points.length; i++) {
    const a = zone.points[i];
    const b = zone.points[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) continue;
    const along = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (len * len);
    // Flat at both ends: past the last point the stream lets go, so it can drop the hero on a hold.
    if ((i === 0 && along < 0) || (i === zone.points.length - 2 && along > 1)) continue;
    const t = Math.min(1, Math.max(0, along));
    const cx = a.x + dx * t;
    const cy = a.y + dy * t;
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d < zone.halfWidth && (!best || d < best.d)) best = { d, cx, cy, tx: dx / len, ty: dy / len };
  }
  if (!best) return null;
  return {
    hold: Math.min(1, (zone.halfWidth - best.d) / zone.edge),
    x: best.tx * zone.speed + (best.cx - p.x) * STREAM.CENTERING,
    y: best.ty * zone.speed + (best.cy - p.y) * STREAM.CENTERING,
  };
}
