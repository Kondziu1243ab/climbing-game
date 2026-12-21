import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { KnockbackRule, Vec2 } from '../../physics/types';

function normalize(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}

/**
 * Knockback direction for a hazard hit (§3.7 of the Level 1 plan).
 * @param contactNormal points from the hazard toward the player.
 */
export function knockbackDirection(rule: KnockbackRule | undefined, contactNormal: Vec2, playerPos: Vec2): Vec2 {
  const towardCenter = playerPos.x <= C.WORLD_WIDTH / 2 ? 1 : -1;
  switch (rule?.kind ?? 'normal') {
    case 'toward-center':
      return normalize(towardCenter, -0.35);
    case 'up-inward':
      return normalize(towardCenter * 0.6, -1);
    case 'sideways': {
      const side = Math.sign(contactNormal.x) || towardCenter;
      return normalize(side, -0.45);
    }
    case 'sideways-y': {
      const along = Math.sign(contactNormal.y) || -1;
      return normalize(-0.45, along);
    }
    case 'fixed':
      return normalize((rule as { dir: Vec2 }).dir.x, (rule as { dir: Vec2 }).dir.y);
    default:
      return contactNormal;
  }
}

/** Keeps at least `minUp` of upward component (Y is negative upward) — never toward a chase below. */
export function guardNoDownward(dir: Vec2, minUp: number): Vec2 {
  if (dir.y <= -minUp) return dir;
  const horizontal = Math.sqrt(Math.max(0, 1 - minUp * minUp));
  const sx = Math.sign(dir.x) || 1;
  // Keep the horizontal side, clamp the vertical part upward.
  return normalize(sx * Math.min(Math.abs(dir.x), horizontal), -minUp);
}
