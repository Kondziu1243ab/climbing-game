import type { MovingPlatformDef } from '../../../game/hazards/MovingPlatform';
import type { SolidDef } from '../../../game/level/LevelDef';
import type { Vec2 } from '../../../physics/types';
import { GAP_QUARANTINE } from './level1Gaps';

/**
 * Content of the stretches inserted by `LEVEL1_GAPS`, written in final coordinates (plan 05,
 * stage W). Every stretch obeys the section's rules: a route of sticky ledges that needs no
 * platform and no shrimp (the route bots only use sticky surfaces), extras on top of it.
 */

export interface Level1Extension {
  solids: SolidDef[];
  shrimps: Vec2[];
  platforms: MovingPlatformDef[];
}

const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: { kind: 'rect', x, y, w, h }, surface: 'SAFE_STICKY' });

/** Final Y of the stretch's bottom (where the old Section 1 ledges end). */
const Q0 = GAP_QUARANTINE.at;

/**
 * Quarantine, +1200 px (final y -1400 … -2600): the zig-zag goes on, and the first moving platform
 * appears in the open water: a shuttle across the channel between two ledges. It is a shortcut and
 * a place to catch shrimps, never required (the ledges form the whole route), and it stands far
 * from every hazard, so the lesson is safe.
 */
const quarantine: Level1Extension = {
  solids: [
    S(40, Q0 - 80, 110, 18), // L1, left
    S(300, Q0 - 260, 110, 18), // R1, right
    S(40, Q0 - 440, 110, 18), // L2, left
    S(300, Q0 - 640, 110, 18), // R2, right
    S(40, Q0 - 800, 110, 18), // L3, left
    S(300, Q0 - 960, 110, 18), // R3, right
    S(40, Q0 - 1120, 110, 18), // L4, left (the old -1480 ledge sits at Q0 - 1280)
  ],
  shrimps: [
    { x: 225, y: Q0 - 360 }, // on the flight from R1 to L2
    { x: 345, y: Q0 - 585 }, // above the shuttle's right end: reached by riding it
    { x: 225, y: Q0 - 880 }, // between L3 and R3
  ],
  platforms: [
    { id: 'quarantine-shuttle', kind: 'shuttle', from: { x: 150, y: Q0 - 550 }, to: { x: 250, y: Q0 - 550 }, w: 100, h: 16, travel: 2.4, dwell: 1.4 },
  ],
};

export const LEVEL1_EXTENSIONS: readonly Level1Extension[] = [quarantine];
