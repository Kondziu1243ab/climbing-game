import type { PatrolPath } from '../../entities/enemies/PatrolEnemy';
import type { PulseTiming } from '../../entities/enemies/PulsingHazard';
import type { RectShape, Shape, SurfaceType, Vec2 } from '../../physics/types';

/**
 * Physics sandbox test map, written as plain data so it is easy to tweak.
 * World X: 0..450 (WORLD_WIDTH). Y grows downward; the floor is at y = 0 and the
 * climb goes into negative Y. Each section tests one mechanic.
 */

export interface SolidDef {
  shape: Shape;
  surface: SurfaceType;
  bounceSpeed?: number;
}

export type ZoneDef =
  | { kind: 'directional'; rect: RectShape; force: Vec2 }
  | { kind: 'radial'; center: Vec2; radius: number; radialStrength: number; tangentialStrength: number };

export interface EnemyDef {
  path: PatrolPath;
  radius?: number;
}

export interface PulsingDef {
  shape: Shape;
  timing: PulseTiming;
}

export interface SectionDef {
  /** Short label key suffix used by i18n (`sandbox_section_<id>`). */
  id: string;
  /** Y of the section bottom (larger) and top (smaller). */
  bottom: number;
  top: number;
  /** Where the player respawns for this section (standing on a SAFE_STICKY surface). */
  spawn: Vec2;
  spawnNormal: Vec2;
}

export interface SandboxMapDef {
  solids: SolidDef[];
  zones: ZoneDef[];
  enemies: EnemyDef[];
  pulsing: PulsingDef[];
  shrimps: Vec2[];
  sections: SectionDef[];
  /** Finish ledge: touching it ends the run. */
  finish: RectShape;
  /** Lowest world Y the camera should show at the bottom of the screen. */
  floorY: number;
  topY: number;
}

const R = 16;
const UP = { x: 0, y: -1 };

function rect(x: number, y: number, w: number, h: number): RectShape {
  return { kind: 'rect', x, y, w, h };
}

const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
const N = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
const B = (x: number, y: number, w: number, h: number, bounceSpeed?: number): SolidDef => ({
  shape: rect(x, y, w, h),
  surface: 'BOUNCE_PAD',
  bounceSpeed,
});
const H = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'HAZARD' });

/** Side walls from `top` to `bottom` with the given surface. */
function walls(top: number, bottom: number, surface: 'SAFE_STICKY' | 'NON_STICKY'): SolidDef[] {
  const make = surface === 'SAFE_STICKY' ? S : N;
  return [make(-40, top, 40, bottom - top), make(450, top, 40, bottom - top)];
}

/** Spawn point standing on top of a ledge whose top edge is at `ledgeTop`. */
function onTop(x: number, ledgeTop: number): Vec2 {
  return { x, y: ledgeTop - R };
}

const FINISH = rect(130, -7200, 190, 24);

export const SANDBOX_MAP: SandboxMapDef = {
  floorY: 60,
  topY: -7340,
  finish: FINISH,

  sections: [
    { id: 'start', bottom: 0, top: -560, spawn: onTop(225, 0), spawnNormal: UP },
    { id: 'ledges', bottom: -560, top: -1160, spawn: onTop(120, -600), spawnNormal: UP },
    { id: 'glass', bottom: -1160, top: -1940, spawn: onTop(275, -1180), spawnNormal: UP },
    { id: 'bounce', bottom: -1940, top: -2640, spawn: onTop(225, -1960), spawnNormal: UP },
    { id: 'shrimps', bottom: -2640, top: -3660, spawn: onTop(330, -2660), spawnNormal: UP },
    { id: 'forces', bottom: -3660, top: -4560, spawn: onTop(225, -3680), spawnNormal: UP },
    { id: 'hazards', bottom: -4560, top: -5340, spawn: onTop(245, -4580), spawnNormal: UP },
    { id: 'enemies', bottom: -5340, top: -6240, spawn: onTop(230, -5360), spawnNormal: UP },
    { id: 'tunnel', bottom: -6240, top: -6860, spawn: onTop(365, -6260), spawnNormal: UP },
    { id: 'finish', bottom: -6860, top: -7340, spawn: onTop(225, -6880), spawnNormal: UP },
  ],

  solids: [
    // 1. Start — sticky floor and walls
    S(-40, 0, 530, 80),
    ...walls(-1300, 0, 'SAFE_STICKY'),
    S(40, -250, 130, 20),
    S(280, -420, 130, 20),

    // 2. Zig-zag ledges (shoot from walls, ceilings and ledge corners)
    S(60, -600, 120, 20),
    S(270, -800, 140, 20),
    S(40, -1000, 140, 20),
    S(200, -1180, 150, 20),

    // 3. Glass (NON_STICKY): bounces, no ink refill until the sticky ledge at the top
    ...walls(-2000, -1300, 'NON_STICKY'),
    N(130, -1420, 190, 22),
    N(0, -1600, 140, 22),
    N(310, -1600, 140, 22),
    N(170, -1780, 110, 22),
    S(150, -1960, 150, 24),

    // 4. Bounce pads (floor pads and a pad on the right wall)
    ...walls(-2700, -2000, 'SAFE_STICKY'),
    B(60, -2080, 110, 16),
    B(260, -2250, 120, 16, 1050),
    B(434, -2420, 16, 160, 800),
    S(40, -2500, 120, 20),
    S(250, -2660, 160, 20),

    // 5. Open shaft with shrimps (glass walls, mid-water dashes + slow-motion aim)
    ...walls(-3700, -2700, 'NON_STICKY'),
    S(140, -3680, 170, 24),

    // 6. Force zones
    ...walls(-4600, -3700, 'SAFE_STICKY'),
    S(300, -3900, 120, 20),
    S(30, -4480, 120, 20),
    S(170, -4580, 150, 20),

    // 7. Hazards: spikes on walls and ledges
    ...walls(-5400, -4600, 'SAFE_STICKY'),
    H(0, -4900, 14, 120),
    H(436, -5120, 14, 120),
    S(40, -4760, 140, 20),
    H(130, -4772, 50, 12),
    S(280, -4960, 140, 20),
    H(280, -4940, 140, 10),
    S(160, -5360, 140, 20),

    // 8. Patrolling enemies
    ...walls(-6300, -5400, 'SAFE_STICKY'),
    S(300, -5700, 130, 20),
    S(30, -6000, 110, 20),
    S(300, -6260, 130, 20),

    // 9. Tunnelling test: land on the max-speed pad, it fires you into a 4 px glass ceiling
    ...walls(-6900, -6300, 'SAFE_STICKY'),
    B(40, -6300, 170, 14, 1250),
    N(30, -6700, 230, 4),
    S(150, -6880, 150, 20),

    // 10. Finish
    ...walls(-7340, -6900, 'SAFE_STICKY'),
    S(-40, -7380, 530, 40),
    { shape: FINISH, surface: 'SAFE_STICKY' },
  ],

  zones: [
    // Bubble jet pushing up along the left wall
    { kind: 'directional', rect: rect(0, -4320, 110, 600), force: { x: 0, y: -1150 } },
    // Side current
    { kind: 'directional', rect: rect(110, -4170, 340, 140), force: { x: 750, y: 0 } },
    // Vortex
    { kind: 'radial', center: { x: 310, y: -4330 }, radius: 130, radialStrength: -250, tangentialStrength: 1100 },
  ],

  pulsing: [
    // Laser barrier across the hazards section: warning 0.6 s → active 1 s → off 1.4 s
    { shape: rect(60, -5160, 330, 10), timing: { warning: 0.6, active: 1.0, off: 1.4 } },
    { shape: rect(170, -4720, 10, 120), timing: { warning: 0.6, active: 1.0, off: 1.4, offset: 1.5 } },
  ],

  enemies: [
    { path: { kind: 'line', from: { x: 60, y: -5550 }, to: { x: 390, y: -5550 }, speed: 140 } },
    { path: { kind: 'line', from: { x: 120, y: -5650 }, to: { x: 120, y: -5900 }, speed: 110 } },
    { path: { kind: 'orbit', center: { x: 300, y: -5860 }, radius: 70, angularSpeed: 1.6 } },
    { path: { kind: 'line', from: { x: 40, y: -6120 }, to: { x: 410, y: -6120 }, speed: 220 }, radius: 14 },
  ],

  shrimps: [
    { x: 225, y: -2850 },
    { x: 150, y: -3000 },
    { x: 300, y: -3150 },
    { x: 225, y: -3300 },
    { x: 130, y: -3450 },
    { x: 320, y: -3560 },
    // A few elsewhere
    { x: 225, y: -1650 },
    { x: 380, y: -4300 },
    { x: 225, y: -5450 },
  ],
};
