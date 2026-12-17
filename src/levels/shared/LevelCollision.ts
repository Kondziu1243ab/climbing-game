import type { Vec2 } from '../../physics/types';

export interface AabbRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ObbRect {
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  angleRad: number;
}

export interface CollisionContact {
  hit: boolean;
  contactPoint: Vec2;
  normal: Vec2;
  penetration: number;
}

export interface SegmentDistanceResult {
  dist: number;
  closest: Vec2;
  normal: Vec2;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Resolves circle vs axis-aligned bounding box (AABB).
 */
export function resolveCircleAabb(
  center: Vec2,
  radius: number,
  rect: AabbRect,
): CollisionContact | null {
  const closestX = clamp(center.x, rect.x, rect.x + rect.w);
  const closestY = clamp(center.y, rect.y, rect.y + rect.h);

  const dx = center.x - closestX;
  const dy = center.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq > radius * radius) {
    return null;
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    return {
      hit: true,
      contactPoint: { x: closestX, y: closestY },
      normal: { x: dx / dist, y: dy / dist },
      penetration: radius - dist,
    };
  }

  // Circle center is inside the rectangle: push out along nearest edge
  const leftDist = center.x - rect.x;
  const rightDist = rect.x + rect.w - center.x;
  const topDist = center.y - rect.y;
  const bottomDist = rect.y + rect.h - center.y;
  const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);

  if (minDist === leftDist) {
    return {
      hit: true,
      contactPoint: { x: rect.x, y: center.y },
      normal: { x: -1, y: 0 },
      penetration: radius + leftDist,
    };
  }
  if (minDist === rightDist) {
    return {
      hit: true,
      contactPoint: { x: rect.x + rect.w, y: center.y },
      normal: { x: 1, y: 0 },
      penetration: radius + rightDist,
    };
  }
  if (minDist === topDist) {
    return {
      hit: true,
      contactPoint: { x: center.x, y: rect.y },
      normal: { x: 0, y: -1 },
      penetration: radius + topDist,
    };
  }
  return {
    hit: true,
    contactPoint: { x: center.x, y: rect.y + rect.h },
    normal: { x: 0, y: 1 },
    penetration: radius + bottomDist,
  };
}

/**
 * Resolves circle vs oriented bounding box (OBB, e.g. 45 deg bounce membranes).
 */
export function resolveCircleObb(
  center: Vec2,
  radius: number,
  obb: ObbRect,
): CollisionContact | null {
  const cos = Math.cos(obb.angleRad);
  const sin = Math.sin(obb.angleRad);
  const relX = center.x - obb.cx;
  const relY = center.y - obb.cy;

  // Transform circle center into OBB local space
  const localX = relX * cos + relY * sin;
  const localY = -relX * sin + relY * cos;

  const localContact = resolveCircleAabb(
    { x: localX, y: localY },
    radius,
    {
      x: -obb.halfW,
      y: -obb.halfH,
      w: obb.halfW * 2,
      h: obb.halfH * 2,
    },
  );

  if (!localContact) {
    return null;
  }

  // Rotate contact point and normal back to world space
  const worldContactX =
    obb.cx + localContact.contactPoint.x * cos - localContact.contactPoint.y * sin;
  const worldContactY =
    obb.cy + localContact.contactPoint.x * sin + localContact.contactPoint.y * cos;
  const worldNormX = localContact.normal.x * cos - localContact.normal.y * sin;
  const worldNormY = localContact.normal.x * sin + localContact.normal.y * cos;

  return {
    hit: true,
    contactPoint: { x: worldContactX, y: worldContactY },
    normal: { x: worldNormX, y: worldNormY },
    penetration: localContact.penetration,
  };
}

/**
 * Computes shortest distance and outward normal from a line segment AB to point P.
 */
export function distancePointToSegment(p: Vec2, a: Vec2, b: Vec2): SegmentDistanceResult {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abLenSq = abx * abx + aby * aby;

  let t = 0;
  if (abLenSq > 0.0001) {
    t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby) / abLenSq, 0, 1);
  }

  const closestX = a.x + abx * t;
  const closestY = a.y + aby * t;
  const dx = p.x - closestX;
  const dy = p.y - closestY;
  const dist = Math.hypot(dx, dy);

  if (dist > 0.0001) {
    return {
      dist,
      closest: { x: closestX, y: closestY },
      normal: { x: dx / dist, y: dy / dist },
    };
  }

  // Point lies on the segment: choose perpendicular upward-biased normal
  const segLen = Math.sqrt(abLenSq) || 1;
  let nx = -aby / segLen;
  let ny = abx / segLen;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  return {
    dist: 0,
    closest: { x: closestX, y: closestY },
    normal: { x: nx, y: ny },
  };
}

/**
 * Computes shortest distance from a polyline to point P.
 */
export function distancePointToPolyline(
  p: Vec2,
  points: readonly Vec2[],
): SegmentDistanceResult | null {
  if (points.length === 0) return null;
  if (points.length === 1) {
    const dx = p.x - points[0].x;
    const dy = p.y - points[0].y;
    const dist = Math.hypot(dx, dy);
    return {
      dist,
      closest: { ...points[0] },
      normal: dist > 0.0001 ? { x: dx / dist, y: dy / dist } : { x: 0, y: -1 },
    };
  }

  let best: SegmentDistanceResult | null = null;
  for (let i = 0; i < points.length - 1; i++) {
    const res = distancePointToSegment(p, points[i], points[i + 1]);
    if (!best || res.dist < best.dist) {
      best = res;
    }
  }
  return best;
}
