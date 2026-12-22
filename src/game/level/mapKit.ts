import type { RectShape, Vec2 } from '../../physics/types';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { LAB_CONSTANTS as L } from '../hazards/labConstants';
import type { SolidDef } from './LevelDef';

/** Short builders the level and sandbox maps are written with (each map imports them under its own one-letter names). */

export const PLAYER_R = C.PLAYER_PHYSICS_R;
export const UP: Vec2 = { x: 0, y: -1 };

export const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });

/** Holds the hero. */
export const sticky = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
/** The hero slides off. */
export const slick = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
/** Hurts. */
export const hazard = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'HAZARD' });
/** Elastic membrane (BOUNCE_PAD with the lab bounce speed), optionally angled ("flipper"). */
export const membrane = (x: number, y: number, w: number, h: number, bounceDirection?: Vec2): SolidDef => ({
  shape: rect(x, y, w, h),
  surface: 'BOUNCE_PAD',
  bounceSpeed: L.MEMBRANE_SPEED,
  bounceDirection,
});

/** Both side walls of the channel, from `top` to `bottom`. */
export function sideWalls(top: number, bottom: number, surface: 'SAFE_STICKY' | 'NON_STICKY'): SolidDef[] {
  const make = surface === 'SAFE_STICKY' ? sticky : slick;
  return [make(-40, top, 40, bottom - top), make(C.WORLD_WIDTH, top, 40, bottom - top)];
}

/** Hero's centre when standing on a ledge whose top edge is at `ledgeTop`. */
export const onTop = (x: number, ledgeTop: number): Vec2 => ({ x, y: ledgeTop - PLAYER_R });

/** Unit vector along (x, y). */
export function norm(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}
