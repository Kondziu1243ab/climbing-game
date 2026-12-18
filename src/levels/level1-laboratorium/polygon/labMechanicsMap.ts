import { LAB_CONSTANTS as L } from '../../../game/hazards/labConstants';
import type { CheckpointDef, LevelDef, SectionDef, SolidDef } from '../../../game/level/LevelDef';
import type { RectShape, Vec2 } from '../../../physics/types';

/**
 * Level 1 mechanics polygon ("POLIGON ETAPU 1"): one section per laboratory mechanic from
 * `implementation-plans/02-poziom1-laboratorium.md` (stage B), so each can be tuned in isolation
 * before it is placed in the real level. Plain data, like the physics sandbox map.
 * World X: 0..450. The floor is at y = 0 and the climb goes into negative Y.
 * Every section is a checkpoint.
 */

const PX_PER_METER = 10;
const START_DEPTH_M = 3000;
const R = 16;
const UP = { x: 0, y: -1 };

function rect(x: number, y: number, w: number, h: number): RectShape {
  return { kind: 'rect', x, y, w, h };
}

const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
const N = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
/** Elastic membrane (BOUNCE_PAD with the lab bounce speed), optionally angled. */
const M = (x: number, y: number, w: number, h: number, bounceDirection?: Vec2): SolidDef => ({
  shape: rect(x, y, w, h),
  surface: 'BOUNCE_PAD',
  bounceSpeed: L.MEMBRANE_SPEED,
  bounceDirection,
});

function walls(top: number, bottom: number, surface: 'SAFE_STICKY' | 'NON_STICKY'): SolidDef[] {
  const make = surface === 'SAFE_STICKY' ? S : N;
  return [make(-40, top, 40, bottom - top), make(450, top, 40, bottom - top)];
}

function onTop(x: number, ledgeTop: number): Vec2 {
  return { x, y: ledgeTop - R };
}

function norm(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

const TOP_Y = -8000;
const FINISH = rect(130, -7900, 190, 24);
/** Machine group of the group-sensor station (arms + suction). */
export const LAB_MACHINES_GROUP = 'polygon-machines';

const SECTIONS: SectionDef[] = [
  { id: 'jets', bottom: 0, top: -760, spawn: onTop(225, 0), spawnNormal: UP },
  { id: 'membranes', bottom: -760, top: -1520, spawn: onTop(225, -800), spawnNormal: UP },
  { id: 'wires', bottom: -1520, top: -2280, spawn: onTop(225, -1560), spawnNormal: UP },
  { id: 'nets', bottom: -2280, top: -3040, spawn: onTop(225, -2320), spawnNormal: UP },
  { id: 'clamps', bottom: -3040, top: -3800, spawn: onTop(225, -3080), spawnNormal: UP },
  { id: 'blackout', bottom: -3800, top: -4560, spawn: onTop(225, -3840), spawnNormal: UP },
  { id: 'chase', bottom: -4560, top: -5800, spawn: onTop(225, -4600), spawnNormal: UP },
  { id: 'machines', bottom: -5800, top: -6800, spawn: onTop(225, -5840), spawnNormal: UP },
  { id: 'platforms', bottom: -6800, top: -7600, spawn: onTop(225, -6840), spawnNormal: UP },
  { id: 'finish', bottom: -7600, top: TOP_Y, spawn: onTop(225, -7640), spawnNormal: UP },
];

const CHECKPOINTS: CheckpointDef[] = SECTIONS.map((s) => ({
  id: s.id,
  spawn: s.spawn,
  spawnNormal: s.spawnNormal,
  activateY: s.bottom,
}));

/** Index of the blackout section (the polygon scene turns the lights off there). */
export const LAB_BLACKOUT_SECTION = SECTIONS.findIndex((s) => s.id === 'blackout');

export const LAB_MECHANICS_MAP: LevelDef = {
  floorY: 60,
  topY: TOP_Y,
  finish: FINISH,
  sections: SECTIONS,
  checkpoints: CHECKPOINTS,
  depth: [
    { y: 0, meters: START_DEPTH_M },
    { y: TOP_Y, meters: START_DEPTH_M + TOP_Y / PX_PER_METER },
  ],
  shrimpRespawnS: null,

  solids: [
    // 1. Bubble jets: a constant column on the left, a pulsing one on the right
    S(-40, 0, 530, 80),
    ...walls(-760, 0, 'SAFE_STICKY'),
    S(20, -620, 110, 20),
    S(320, -700, 110, 20),

    // 2. Elastic membranes (glass walls, no ink refill until the sticky ledge on top)
    S(150, -800, 150, 20),
    ...walls(-1520, -760, 'NON_STICKY'),
    M(40, -920, 130, 14),
    M(280, -1080, 140, 14, norm(-0.5, -0.87)),
    N(140, -1230, 120, 20),
    M(434, -1420, 16, 150, norm(-0.6, -0.8)),

    // 3. Live wires: hanging, gate and pendulum
    S(150, -1560, 150, 20),
    ...walls(-2280, -1520, 'SAFE_STICKY'),
    S(30, -1660, 100, 20),
    S(175, -1820, 100, 20),
    S(330, -1860, 100, 20),
    S(30, -2040, 100, 20),
    S(300, -2200, 70, 20),

    // 4. Net arms with ink-blindable sensors
    S(150, -2320, 150, 20),
    ...walls(-3040, -2280, 'SAFE_STICKY'),
    S(175, -2560, 100, 20),
    S(175, -2800, 100, 20),

    // 5. Ventilation shaft: a central jet and lock clamps
    S(150, -3080, 150, 20),
    ...walls(-3800, -3040, 'SAFE_STICKY'),
    S(20, -3720, 90, 20),
    S(340, -3720, 90, 20),

    // 6. Blackout: zig-zag ledges in the dark, lit hazards stay visible
    S(150, -3840, 150, 20),
    ...walls(-4560, -3800, 'SAFE_STICKY'),
    S(40, -4020, 120, 20),
    S(290, -4220, 120, 20),
    S(40, -4420, 120, 20),

    // 7. Mini chase: closing bulkheads from below, zig-zag up to the safe pocket
    S(150, -4600, 150, 20),
    ...walls(-5800, -4560, 'SAFE_STICKY'),
    S(30, -4800, 120, 20),
    S(300, -5000, 120, 20),
    S(30, -5200, 120, 20),
    S(300, -5400, 120, 20),
    S(130, -5620, 190, 20),

    // 8. Machine hall in miniature: a group sensor on the left shelf switches off every arm and
    // the downward suction (Level 1 section 3b)
    S(150, -5840, 150, 20),
    ...walls(-6800, -5800, 'SAFE_STICKY'),
    S(0, -6100, 90, 20),
    S(330, -6200, 120, 20),
    S(170, -6420, 110, 20),
    S(0, -6600, 90, 20),
    S(340, -6700, 110, 20),

    // 9. Moving platforms: a shuttle across the channel, a ledge on the right, a vertical shuttle
    S(150, -6840, 150, 20),
    ...walls(-7600, -6800, 'SAFE_STICKY'),
    S(340, -7260, 110, 20),
    S(0, -7400, 90, 20),

    // 10. Finish
    S(150, -7640, 150, 20),
    ...walls(TOP_Y, -7600, 'SAFE_STICKY'),
    S(-40, TOP_Y - 40, 530, 40),
    { shape: FINISH, surface: 'SAFE_STICKY' },
  ],

  zones: [
    { kind: 'directional', rect: rect(0, -6760, 450, 880), force: { x: 0, y: 260 }, group: LAB_MACHINES_GROUP },
  ],
  sensors: [{ id: 'polygon-sensor', pos: { x: 38, y: -6145 }, group: LAB_MACHINES_GROUP }],
  enemies: [],
  pulsing: [],
  shrimps: [],

  jets: [
    { origin: { x: 90, y: 0 }, length: 560 },
    { origin: { x: 370, y: 0 }, length: 640, pulse: true },
    { origin: { x: 225, y: -3080 }, length: 560 },
  ],

  wires: [
    { kind: 'hanging', anchor: { x: 225, y: -1800 }, length: 110 },
    { kind: 'gate', a: { x: 0, y: -1970 }, b: { x: 170, y: -1970 }, offset: 0.8 },
    { kind: 'pendulum', anchor: { x: 335, y: -2180 }, length: 100, amplitude: 0.7, period: 2.6, offset: 0.4 },
    // Blackout: a gate above the right ledge
    { kind: 'gate', a: { x: 300, y: -4320 }, b: { x: 450, y: -4320 }, offset: 1.2 },
  ],

  nets: [
    { side: 'left', y: -2460, sensor: true },
    { side: 'right', y: -2680, sensor: true, offset: 1.1 },
    { side: 'left', y: -2900, offset: 0.5 },
    // Blackout
    { side: 'right', y: -4080, sensor: true },
    // Machine station: slick casings, all in one group
    { side: 'left', y: -6000, group: LAB_MACHINES_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -6000, offset: 1.95, group: LAB_MACHINES_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -6330, offset: 1.0, group: LAB_MACHINES_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'left', y: -6500, offset: 2.0, group: LAB_MACHINES_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -6600, offset: 2.8, group: LAB_MACHINES_GROUP, housingSurface: 'NON_STICKY' },
  ],

  clamps: [
    { y: -3300, height: 36, gap: 120 },
    { y: -3520, height: 36, gap: 96, offset: 1.4 },
  ],

  platforms: [
    // Across the channel above the landing; stands 1.2 s at each end and trembles before it leaves
    { id: 'polygon-shuttle', kind: 'shuttle', from: { x: 60, y: -7060 }, to: { x: 280, y: -7060 }, w: 110, h: 16, travel: 2.2, dwell: 1.2 },
    // Up and down between the ledges near the top
    { id: 'polygon-elevator', kind: 'shuttle', from: { x: 170, y: -7330 }, to: { x: 170, y: -7520 }, w: 110, h: 16, travel: 2, dwell: 1.4, offset: 1.1 },
  ],

  chase: { triggerY: -4680, stopY: -5600 },
  noDownwardKnockback: [{ top: -5800, bottom: -4560 }],
};
