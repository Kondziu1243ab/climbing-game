import type { CapsuleShape, CircleShape, Contact, RectShape, Shape, Vec2 } from './types';

/**
 * Pure collision helpers for the player's circle against rectangles and circles.
 * Every function is deterministic and allocation-light so it can run many times per step.
 */

export function circleVsRect(cx: number, cy: number, r: number, rect: RectShape): Contact | null {
  const qx = Math.min(Math.max(cx, rect.x), rect.x + rect.w);
  const qy = Math.min(Math.max(cy, rect.y), rect.y + rect.h);
  const dx = cx - qx;
  const dy = cy - qy;
  const distSq = dx * dx + dy * dy;

  if (distSq > 0) {
    if (distSq >= r * r) return null;
    const dist = Math.sqrt(distSq);
    return {
      normal: { x: dx / dist, y: dy / dist },
      depth: r - dist,
      point: { x: qx, y: qy },
    };
  }

  // Centre is inside the rectangle: leave through the nearest edge.
  const left = cx - rect.x;
  const right = rect.x + rect.w - cx;
  const top = cy - rect.y;
  const bottom = rect.y + rect.h - cy;
  const min = Math.min(left, right, top, bottom);

  if (min === top) return { normal: { x: 0, y: -1 }, depth: r + top, point: { x: cx, y: rect.y } };
  if (min === bottom) {
    return { normal: { x: 0, y: 1 }, depth: r + bottom, point: { x: cx, y: rect.y + rect.h } };
  }
  if (min === left) return { normal: { x: -1, y: 0 }, depth: r + left, point: { x: rect.x, y: cy } };
  return { normal: { x: 1, y: 0 }, depth: r + right, point: { x: rect.x + rect.w, y: cy } };
}

export function circleVsCircle(cx: number, cy: number, r: number, circle: CircleShape): Contact | null {
  const dx = cx - circle.x;
  const dy = cy - circle.y;
  const sum = r + circle.r;
  const distSq = dx * dx + dy * dy;
  if (distSq >= sum * sum) return null;

  const dist = Math.sqrt(distSq);
  const normal = dist > 1e-9 ? { x: dx / dist, y: dy / dist } : { x: 0, y: -1 };
  return {
    normal,
    depth: sum - dist,
    point: { x: circle.x + normal.x * circle.r, y: circle.y + normal.y * circle.r },
  };
}

/** Closest point on segment A–B to P, as the segment parameter t in [0, 1]. */
export function closestSegmentT(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq <= 1e-12) return 0;
  return Math.min(1, Math.max(0, ((px - ax) * abx + (py - ay) * aby) / lenSq));
}

export function circleVsCapsule(cx: number, cy: number, r: number, capsule: CapsuleShape): Contact | null {
  const t = closestSegmentT(cx, cy, capsule.ax, capsule.ay, capsule.bx, capsule.by);
  const qx = capsule.ax + (capsule.bx - capsule.ax) * t;
  const qy = capsule.ay + (capsule.by - capsule.ay) * t;
  return circleVsCircle(cx, cy, r, { kind: 'circle', x: qx, y: qy, r: capsule.r });
}

export function circleVsShape(cx: number, cy: number, r: number, shape: Shape): Contact | null {
  switch (shape.kind) {
    case 'rect':
      return circleVsRect(cx, cy, r, shape);
    case 'circle':
      return circleVsCircle(cx, cy, r, shape);
    case 'capsule':
      return circleVsCapsule(cx, cy, r, shape);
  }
}

export function circleOverlapsShape(center: Vec2, r: number, shape: Shape): boolean {
  return circleVsShape(center.x, center.y, r, shape) !== null;
}
