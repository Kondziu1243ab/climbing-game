import type { CircleShape, RectShape, Vec2 } from '../../physics/types';

/**
 * A place that hides the hero's own light from the moray (plan 13 §3.2): a niche in the wall or a
 * column of smoke. An ink flash is never hidden.
 */
export interface HideZone {
  kind: 'niche' | 'smoke';
  shape: RectShape | CircleShape;
}

/** Whether a point (the hero's centre) is inside the zone. */
export function inHide(zone: HideZone, p: Vec2): boolean {
  const s = zone.shape;
  if (s.kind === 'circle') return (p.x - s.x) ** 2 + (p.y - s.y) ** 2 <= s.r * s.r;
  return p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h;
}
