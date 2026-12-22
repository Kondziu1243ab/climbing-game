import type { CircleShape, RectShape, Vec2 } from '../../physics/types';

/**
 * A place that hides the hero's own light from the moray (plan 13 §3.2): a niche in the wall or a
 * column of smoke. An ink flash is never hidden, and the hero still glows up in it, only slower.
 */
export interface HideZone {
  kind: 'niche' | 'smoke';
  shape: RectShape | CircleShape;
  /** A bay the moray never reaches (a checkpoint in the chase): the hero does not glow up here. */
  safe?: boolean;
}

/** Whether a point (the hero's centre) is inside the zone. */
export function inHide(zone: HideZone, p: Vec2): boolean {
  const s = zone.shape;
  if (s.kind === 'circle') return (p.x - s.x) ** 2 + (p.y - s.y) ** 2 <= s.r * s.r;
  return p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h;
}
