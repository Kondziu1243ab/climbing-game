import type { RectShape, Vec2 } from '../../physics/types';

/** The rectangle grown by `margin` on every side (negative = shrunk). */
export function grow(r: RectShape, margin: number): RectShape {
  return { kind: 'rect', x: r.x - margin, y: r.y - margin, w: r.w + margin * 2, h: r.h + margin * 2 };
}

export function inside(r: RectShape, p: Vec2): boolean {
  return p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
}

/** The nearest point inside the rectangle. */
export function clampInto(r: RectShape, p: Vec2): Vec2 {
  return { x: Math.min(r.x + r.w, Math.max(r.x, p.x)), y: Math.min(r.y + r.h, Math.max(r.y, p.y)) };
}

/** Where the segment a→b crosses the rectangle: the shares (0..1) of entry and exit, or null. */
export function crossing(r: RectShape, a: Vec2, b: Vec2): { enter: number; leave: number } | null {
  let enter = 0;
  let leave = 1;
  const axes: [number, number, number, number][] = [
    [a.x, b.x - a.x, r.x, r.x + r.w],
    [a.y, b.y - a.y, r.y, r.y + r.h],
  ];
  for (const [from, d, lo, hi] of axes) {
    if (Math.abs(d) < 1e-9) {
      if (from <= lo || from >= hi) return null;
      continue;
    }
    const t1 = (lo - from) / d;
    const t2 = (hi - from) / d;
    enter = Math.max(enter, Math.min(t1, t2));
    leave = Math.min(leave, Math.max(t1, t2));
  }
  return enter < leave ? { enter, leave } : null;
}

/** Pushes a point out of the rectangle through its nearest side that stays inside `bounds`. */
export function pushOut(r: RectShape, p: Vec2, bounds: RectShape): void {
  if (!inside(r, p)) return;
  const exits: Vec2[] = [
    { x: r.x, y: p.y },
    { x: r.x + r.w, y: p.y },
    { x: p.x, y: r.y },
    { x: p.x, y: r.y + r.h },
  ];
  let best: Vec2 | null = null;
  const far = (e: Vec2) => Math.hypot(e.x - p.x, e.y - p.y);
  for (const e of exits) {
    const c = clampInto(bounds, e);
    if (Math.abs(c.x - e.x) > 1e-6 || Math.abs(c.y - e.y) > 1e-6) continue;
    if (!best || far(e) < far(best)) best = e;
  }
  if (!best) return;
  p.x = best.x;
  p.y = best.y;
}
