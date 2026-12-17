import { PHYSICS_CONSTANTS as C } from './constants';
import type { Vec2 } from './types';

/**
 * Pure slingshot math from `designs/physics-main-mechanics.md` §5–§6.
 */

/**
 * `slingshot`: pull back like a slingshot (drag down → shoot up).
 * `direct`: drag toward where you want to go (accessibility option, §5.1).
 */
export type AimMode = 'slingshot' | 'direct';

export function computePull(dragStart: Vec2, dragCurrent: Vec2, mode: AimMode): Vec2 {
  const dx = dragStart.x - dragCurrent.x;
  const dy = dragStart.y - dragCurrent.y;
  return mode === 'slingshot' ? { x: dx, y: dy } : { x: -dx, y: -dy };
}

/** §5.2: full pull = 35% of the viewport width. */
export function maxDragPx(viewportWidth: number): number {
  return Math.max(C.MIN_DRAG_PX + 1, viewportWidth * C.MAX_DRAG_FACTOR);
}

/** §5.2: returns null inside the dead zone (shot cancelled), otherwise power in [0, 1]. */
export function computePower(pullLength: number, maxDrag: number): number | null {
  if (pullLength < C.MIN_DRAG_PX) return null;
  const raw = Math.min(Math.max((pullLength - C.MIN_DRAG_PX) / (maxDrag - C.MIN_DRAG_PX), 0), 1);
  return Math.pow(raw, C.POWER_CURVE_EXPONENT);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function launchSpeed(power: number): number {
  return lerp(C.MIN_IMPULSE, C.MAX_IMPULSE, power);
}

/** §6.1: ink cost scales with power. */
export function inkCost(power: number): number {
  return lerp(C.INK_COST_MIN, C.INK_COST_MAX, power);
}

/**
 * §5.3: while ATTACHED the launch direction must leave the wall at least
 * MIN_LAUNCH_ANGLE_FROM_WALL_DEG away from its plane. Directions pointing into the wall
 * are pressed onto that limit (keeping their side) instead of being rejected.
 */
export function clampDirectionToHalfPlane(dir: Vec2, normal: Vec2): Vec2 {
  const minSin = Math.sin((C.MIN_LAUNCH_ANGLE_FROM_WALL_DEG * Math.PI) / 180);
  const dot = dir.x * normal.x + dir.y * normal.y;
  if (dot >= minSin) return { x: dir.x, y: dir.y };

  let tx = dir.x - dot * normal.x;
  let ty = dir.y - dot * normal.y;
  const tLen = Math.hypot(tx, ty);
  if (tLen < 1e-6) return { x: normal.x, y: normal.y };
  tx /= tLen;
  ty /= tLen;
  const cos = Math.sqrt(1 - minSin * minSin);
  return { x: tx * cos + normal.x * minSin, y: ty * cos + normal.y * minSin };
}

export type ShotOutcome =
  | { kind: 'cancelled' }
  | { kind: 'no-ink' }
  | {
      kind: 'launch';
      power: number;
      direction: Vec2;
      velocity: Vec2;
      inkCost: number;
      /** True when the forgiveness rule weakened the shot. */
      weakened: boolean;
    };

export interface ShotInput {
  pull: Vec2;
  maxDrag: number;
  ink: number;
  /** Surface normal while ATTACHED; null in open water. */
  attachedNormal: Vec2 | null;
  impulseMultiplier?: number;
  infiniteInk?: boolean;
}

/**
 * Evaluates a release of the slingshot: dead zone, power curve, direction limit,
 * ink cost and the forgiveness rule (§6.1).
 */
export function evaluateShot(input: ShotInput): ShotOutcome {
  const length = Math.hypot(input.pull.x, input.pull.y);
  const power = computePower(length, input.maxDrag);
  if (power === null) return { kind: 'cancelled' };
  if (!input.infiniteInk && input.ink <= 0) return { kind: 'no-ink' };

  let direction = { x: input.pull.x / length, y: input.pull.y / length };
  if (input.attachedNormal) {
    direction = clampDirectionToHalfPlane(direction, input.attachedNormal);
  }

  let speed = launchSpeed(power) * (input.impulseMultiplier ?? 1);
  let cost = inkCost(power);
  let weakened = false;

  if (!input.infiniteInk && input.ink < cost) {
    // Forgiveness rule: a proportionally weaker last shot for everything that is left.
    speed *= input.ink / cost;
    cost = input.ink;
    weakened = true;
  }

  return {
    kind: 'launch',
    power,
    direction,
    velocity: { x: direction.x * speed, y: direction.y * speed },
    inkCost: input.infiniteInk ? 0 : cost,
    weakened,
  };
}
