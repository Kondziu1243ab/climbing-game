import { LAB_CONSTANTS as L } from '../../entities/hazards/labConstants';
import type { CheckpointDef, DepthStop, DoorDef, LevelDef, SectionDef, SolidDef } from '../../game/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { RectShape, Vec2 } from '../../physics/types';

/**
 * Level 1 — Underwater Laboratory (3000 m → 2000 m), greybox data.
 * Route from `designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md`, built in stage C
 * of `implementation-plans/02-poziom1-laboratorium.md`.
 *
 * World X: 0..450, Y grows downward, the climb goes toward negative Y. Every section starts on a
 * central landing ledge 40 px above its bottom (the previous section ends there).
 * Rules kept in every section (checked by the tests): no dead ends (a bot that only shoots from
 * sticky surfaces, without shrimps, gets through), spawns away from hazards, clamps leave a gap.
 */

const W = C.WORLD_WIDTH;
const R = C.PLAYER_PHYSICS_R;
const UP: Vec2 = { x: 0, y: -1 };

export type Level1SectionId = 'quarantine' | 'aquariums' | 'filtration' | 'lockdown' | 'shaft';

interface SectionSpec {
  id: Level1SectionId;
  /** Length in world px. */
  height: number;
  /** Depth at the top of the section (story milestone). */
  depthTop: number;
}

/** Bottom → top. Depth milestones from the level narrative doc. */
/**
 * Extra shaft length added after playtests ("the chase was over too fast"): a mirrored copy of the
 * first shaft stretch (jets, gates, membranes, clamps) is inserted before the final run to the valve.
 */
const SHAFT_EXTRA = 1600;

const SECTION_SPECS: SectionSpec[] = [
  { id: 'quarantine', height: 1800, depthTop: 2850 },
  { id: 'aquariums', height: 3000, depthTop: 2600 },
  { id: 'filtration', height: 3000, depthTop: 2350 },
  { id: 'lockdown', height: 2200, depthTop: 2180 },
  { id: 'shaft', height: 2400 + SHAFT_EXTRA, depthTop: 2000 },
];

const START_DEPTH_M = 3000;
/** Height of the landing ledge each section starts on. */
const LANDING_Y_OFFSET = 40;

// --- Helpers ----------------------------------------------------------------------

function rect(x: number, y: number, w: number, h: number): RectShape {
  return { kind: 'rect', x, y, w, h };
}

/** Steel: SAFE_STICKY. */
const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
/** Armoured glass: NON_STICKY. */
const G = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
/** Elastic membrane (BOUNCE_PAD, lab bounce speed), optionally angled ("flipper"). */
const M = (x: number, y: number, w: number, h: number, dir?: Vec2): SolidDef => ({
  shape: rect(x, y, w, h),
  surface: 'BOUNCE_PAD',
  bounceSpeed: L.MEMBRANE_SPEED,
  bounceDirection: dir,
});

function norm(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

/** Left wall block from outside the world to `edge`, between `top` and `bottom`. */
function leftWall(top: number, bottom: number, edge = 0, glass = false): SolidDef {
  return (glass ? G : S)(-40, top, 40 + edge, bottom - top);
}

/** Right wall block from `edge` to outside the world. */
function rightWall(top: number, bottom: number, edge: number = W, glass = false): SolidDef {
  return (glass ? G : S)(edge, top, W + 40 - edge, bottom - top);
}

function onTop(x: number, ledgeTop: number): Vec2 {
  return { x, y: ledgeTop - R };
}

// --- Sections and depth -----------------------------------------------------------

const sections: SectionDef[] = [];
const depth: DepthStop[] = [{ y: 0, meters: START_DEPTH_M }];
{
  let bottom = 0;
  for (const spec of SECTION_SPECS) {
    const top = bottom - spec.height;
    const spawn = bottom === 0 ? onTop(W / 2, 0) : onTop(W / 2, bottom - LANDING_Y_OFFSET);
    sections.push({ id: spec.id, bottom, top, spawn, spawnNormal: UP });
    depth.push({ y: top, meters: spec.depthTop });
    bottom = top;
  }
}

const TOP_Y = sections[sections.length - 1].top;
const sectionById = (id: Level1SectionId): SectionDef => sections.find((s) => s.id === id)!;

/** Landing ledge at the start of every section after the first. */
const landing = (section: SectionDef): SolidDef => S(150, section.bottom - LANDING_Y_OFFSET, 150, 20);

/** Bulkhead chase shaft walls (section 5 is narrower than the rest of the level). */
export const SHAFT_LEFT = 90;
export const SHAFT_RIGHT = 360;

/**
 * Emergency purge valve: the finish at the top of the shaft (a door: the finale opens it).
 * The final jet carries the player into it from below.
 */
const FINISH = rect(SHAFT_LEFT + 45, TOP_Y + 150, SHAFT_RIGHT - SHAFT_LEFT - 90, 24);
/** Outer hatch in the shaft ceiling, right above the valve (opens with it in the finale). */
const HATCH = rect(SHAFT_LEFT + 30, TOP_Y - 40, SHAFT_RIGHT - SHAFT_LEFT - 60, 40);

/** Prologue tank (between its two walls) and the lid the intro cutscene opens. */
export const TANK = { left: 150, right: 300, top: -130 };

/** Bulkhead above the safe pocket: closed until the lockdown opens the shaft. */
export const SHAFT_DOOR_Y = -10200;

/**
 * Event 2b: the half-dark stretch in the middle of section 4 (used by the level script in
 * stage D). It contains only hazard types the player has already met.
 */
export const LEVEL1_BLACKOUT_ZONE = { top: -9560, bottom: -8440 };

/** Where the bulkhead chase starts (once the lockdown armed it) and where it stops (the valve). */
export const CHASE_TRIGGER_Y = -10260;
const CHASE_STOP_Y = TOP_Y + 260;

// --- Section 1: Quarantine (0 → -1800) ----------------------------------------------
// Prologue tank, two sticky walls with alternating ledges, shrimps on the flight lines,
// the first (safe) bubble jet and the first wire on a central island.

const S1_EDGE_L = 40;
const S1_EDGE_R = 410;

const section1: SolidDef[] = [
  S(-40, 0, W + 80, 80),
  leftWall(-1800, 0, S1_EDGE_L),
  rightWall(-1800, 0, S1_EDGE_R),
  // Prologue tank (the lid is a door)
  S(TANK.left, TANK.top, 12, -TANK.top),
  S(TANK.right - 12, TANK.top, 12, -TANK.top),
  // Alternating ledges
  S(S1_EDGE_L, -330, 120, 18),
  S(290, -520, 120, 18),
  S(S1_EDGE_L, -720, 120, 18),
  S(290, -920, 120, 18),
  // First jet: nozzle block in the middle, open water above
  S(195, -880, 60, 20),
  S(S1_EDGE_L, -1110, 110, 18),
  S(300, -1300, 110, 18),
  S(S1_EDGE_L, -1480, 110, 18),
  // Central island with the first wire under it
  S(175, -1620, 100, 20),
  S(300, -1680, 110, 18),
];

// --- Section 2: Aquariums (-1800 → -4800) -------------------------------------------
// Glass vs steel, first net, an alternating pair, the sensor lesson and the fork.

const section2: SolidDef[] = [
  landing(sectionById('aquariums')),
  // A. Glass lesson: glass left wall with aquarium tanks, steel right wall, steel island
  leftWall(-2700, -1800, 0, true),
  rightWall(-2700, -1800),
  G(0, -2180, 120, 110),
  S(330, -2040, 120, 18),
  S(195, -2420, 60, 200),
  G(0, -2560, 110, 120),
  S(330, -2560, 120, 18),
  // B. Nets: single, then an alternating pair
  leftWall(-3900, -2700),
  rightWall(-3900, -2700),
  S(180, -2780, 90, 18),
  S(330, -2990, 120, 18),
  S(0, -3060, 110, 18),
  S(190, -3440, 80, 18),
  S(0, -3230, 70, 18),
  S(380, -3230, 70, 18),
  // C. Sensor lesson: a ledge right under the net, the lens just above it
  S(330, -3600, 120, 18),
  S(0, -3640, 110, 18),
  S(160, -3820, 110, 18),
  // D. Fork: safe steel track on the left, fast glass track on the right
  leftWall(-4800, -3900),
  rightWall(-4800, -3900, W, true),
  S(205, -4660, 20, 660),
  G(225, -4660, 20, 660),
  S(0, -4050, 90, 18),
  S(115, -4250, 90, 18),
  S(0, -4520, 90, 18),
  // Fork exit
  S(0, -4700, 120, 18),
];

// --- Section 3: Filtration tower (-4800 → -7800) ------------------------------------
// Membrane "flippers" over horizontal wires, jets with a wire above one stream,
// the equalisation chamber with pulsing jets and nets.

const section3: SolidDef[] = [
  landing(sectionById('filtration')),
  leftWall(-7800, -4800),
  rightWall(-7800, -4800),
  // A. Flippers (angled membranes) and a sticky ladder beside them
  M(20, -5010, 120, 14, norm(0.55, -0.83)),
  M(310, -5270, 120, 14, norm(-0.55, -0.83)),
  M(20, -5530, 120, 14, norm(0.55, -0.83)),
  S(400, -5020, 50, 18),
  S(0, -5260, 50, 18),
  S(400, -5520, 50, 18),
  S(160, -5780, 130, 18),
  // B. Jets; the right stream has a sparking wire above it
  S(70, -5960, 80, 18),
  S(300, -6000, 80, 18),
  S(0, -6250, 60, 18),
  S(180, -6420, 90, 18),
  S(300, -6720, 90, 20),
  S(0, -6620, 110, 18),
  // C. Equalisation chamber: pulsing jets and nets, a lot of room
  S(190, -6860, 70, 18),
  S(0, -7040, 80, 18),
  S(370, -7180, 80, 18),
  S(180, -7360, 90, 18),
  S(0, -7560, 90, 18),
  S(360, -7600, 90, 18),
];

// --- Section 4: Lockdown junction (-7800 → -10000) ----------------------------------
// Mixed zone (glass, pendulum wire, net, a shrimp), net slalom, bounce cascade in the
// blackout, the safe pocket with checkpoint 2.

const section4: SolidDef[] = [
  landing(sectionById('lockdown')),
  // A. Mixed zone
  leftWall(-8500, -7800, 0, true),
  rightWall(-8500, -7800),
  S(330, -8040, 120, 18),
  S(160, -8180, 100, 20),
  G(0, -8300, 100, 18),
  S(330, -8400, 120, 18),
  // B. Net slalom
  leftWall(-9000, -8500),
  rightWall(-9000, -8500),
  S(180, -8560, 90, 18),
  S(0, -8770, 60, 18),
  S(390, -8770, 60, 18),
  S(180, -8960, 90, 18),
  // C. Bounce cascade along the red lamps (blackout)
  leftWall(-9600, -9000),
  rightWall(-9600, -9000),
  M(30, -9100, 120, 14, norm(0.4, -0.92)),
  M(300, -9330, 120, 14, norm(-0.4, -0.92)),
  S(0, -9220, 40, 18),
  S(410, -9200, 40, 18),
  S(400, -9440, 50, 18),
  S(0, -9460, 50, 18),
  // D. Safe pocket: narrower, all sticky, shrimps (checkpoint 2 on the shaft landing)
  leftWall(-10000, -9600, 50),
  rightWall(-10000, -9600, 400),
  S(50, -9700, 100, 18),
  S(300, -9860, 100, 18),
];

// --- Section 5: Ventilation shaft (-10000 → -12400) ---------------------------------
// Narrow, almost all sticky; regular jets and wall membranes; wires with long safe windows,
// clamps with a clear gap; the bulkhead chase; a final long stream into the valve.

const section5: SolidDef[] = [
  landing(sectionById('shaft')),
  leftWall(TOP_Y, -10000, SHAFT_LEFT),
  rightWall(TOP_Y, -10000, SHAFT_RIGHT),
  // Ceiling with the valve hatch (a door) in the middle
  S(-40, TOP_Y - 40, HATCH.x + 40, 40),
  S(HATCH.x + HATCH.w, TOP_Y - 40, W + 40 - HATCH.x - HATCH.w, 40),
  M(SHAFT_LEFT, -10700, 14, 120, norm(0.45, -0.89)),
  M(SHAFT_RIGHT - 14, -11330, 14, 120, norm(-0.45, -0.89)),
  S(SHAFT_LEFT, -11060, 50, 18),
  S(SHAFT_RIGHT - 50, -11620, 50, 18),
  // Second stretch (mirrored copy of the first one, see SHAFT_EXTRA)
  S(150, -10040 - SHAFT_EXTRA, 150, 20),
  M(SHAFT_RIGHT - 14, -10700 - SHAFT_EXTRA, 14, 120, norm(-0.45, -0.89)),
  S(SHAFT_RIGHT - 50, -11060 - SHAFT_EXTRA, 50, 18),
  M(SHAFT_LEFT, -11330 - SHAFT_EXTRA, 14, 120, norm(0.45, -0.89)),
  // The original last ledge moves up with the final run
  S(SHAFT_RIGHT - 50, -11620 - SHAFT_EXTRA, 50, 18),
];

const doors: DoorDef[] = [
  { id: 'tank-lid', shape: rect(TANK.left + 12, TANK.top, TANK.right - TANK.left - 24, 12), surface: 'NON_STICKY', style: 'lid' },
  { id: 'shaft-door', shape: rect(SHAFT_LEFT, SHAFT_DOOR_Y, SHAFT_RIGHT - SHAFT_LEFT, 20), surface: 'NON_STICKY', style: 'slide' },
  { id: 'valve', shape: FINISH, surface: 'SAFE_STICKY', style: 'wings' },
  { id: 'valve-hatch', shape: HATCH, surface: 'SAFE_STICKY', style: 'wings' },
];

const solids: SolidDef[] = [...section1, ...section2, ...section3, ...section4, ...section5];

// --- Checkpoints ----------------------------------------------------------------------

const filtration = sectionById('filtration');
const shaft = sectionById('shaft');

/**
 * Start, CP1 at the start of section 3 (after the glass and net lessons), CP2 in the safe pocket
 * at the end of section 4, right before the bulkhead chase (`opis-eventow-mechanik.md` §4).
 */
const checkpoints: CheckpointDef[] = [
  { id: 'start', spawn: sections[0].spawn, spawnNormal: UP, activateY: 0 },
  { id: 'cp1-filtration', spawn: filtration.spawn, spawnNormal: UP, activateY: filtration.bottom },
  { id: 'cp2-safe-pocket', spawn: shaft.spawn, spawnNormal: UP, activateY: shaft.bottom },
];

export const LEVEL1_MAP: LevelDef = {
  floorY: 60,
  topY: TOP_Y,
  finish: FINISH,
  sections,
  checkpoints,
  depth,
  shrimpRespawnS: null,
  solids,
  doors,
  zones: [],
  enemies: [],
  pulsing: [],

  shrimps: [
    // S1: on the flight lines between the ledges
    { x: 225, y: -430 },
    { x: 200, y: -640 },
    { x: 120, y: -1230 },
    { x: 300, y: -1440 },
    // S2: beside the glass, the fork's fast track
    { x: 120, y: -2330 },
    { x: 260, y: -3130 },
    { x: 340, y: -4100 },
    { x: 330, y: -4330 },
    { x: 340, y: -4560 },
    // S3: dash chains over the jets
    { x: 225, y: -5150 },
    { x: 110, y: -6380 },
    { x: 225, y: -6560 },
    { x: 260, y: -7240 },
    // S4: one in the middle of the mixed zone, two in the safe pocket
    { x: 225, y: -8320 },
    { x: 225, y: -9760 },
    { x: 260, y: -9920 },
    // S5: sprint without attaching
    { x: 225, y: -10880 },
    { x: 225, y: -11480 },
    // second stretch + final run
    { x: 225, y: -10880 - SHAFT_EXTRA },
    { x: 225, y: -11480 - SHAFT_EXTRA },
    { x: 225, y: -11980 - SHAFT_EXTRA },
  ],

  jets: [
    // S1: the first jet, safe outlet (nothing above its reach)
    { origin: { x: 225, y: -880 }, length: 300 },
    // S3 B: left stream; right stream with the wire above it
    { origin: { x: 110, y: -5960 }, length: 360 },
    { origin: { x: 340, y: -6000 }, length: 420 },
    // S3 C: equalisation chamber, alternating pulsing jets
    { origin: { x: 110, y: -6900 }, length: 380, pulse: true },
    { origin: { x: 340, y: -7180 + 18 }, length: 380, pulse: true, offset: 1.95 },
    // S4 C: the cascade's continuous jet
    { origin: { x: 225, y: -9100 }, length: 300 },
    // S5: regular rising streams and the final stream into the valve
    { origin: { x: 225, y: -10060 }, length: 380 },
    { origin: { x: 225, y: -10960 }, length: 360 },
    { origin: { x: 225, y: -10060 - SHAFT_EXTRA }, length: 380 },
    { origin: { x: 225, y: -10960 - SHAFT_EXTRA }, length: 360 },
    { origin: { x: 225, y: -11760 - SHAFT_EXTRA }, length: 460 },
  ],

  wires: [
    // S1: the first wire, under the central island (lots of room on both sides)
    { kind: 'hanging', anchor: { x: 225, y: -1600 }, length: 70 },
    // S2 D: gate across the fast track
    { kind: 'gate', a: { x: 245, y: -4420 }, b: { x: 450, y: -4420 } },
    // S3 A: horizontal wires under the flipper arcs
    { kind: 'gate', a: { x: 170, y: -5090 }, b: { x: 280, y: -5090 }, offset: 0.6 },
    { kind: 'gate', a: { x: 170, y: -5370 }, b: { x: 280, y: -5370 }, offset: 1.4 },
    // S3 B: sparking wire above the right stream
    { kind: 'hanging', anchor: { x: 345, y: -6700 }, length: 80, offset: 0.9 },
    // S4 A: pendulum from the ceiling block
    { kind: 'pendulum', anchor: { x: 210, y: -8160 }, length: 120, amplitude: 0.75, period: 2.8 },
    // S4 C: a hanging wire in the blackout (known type)
    { kind: 'hanging', anchor: { x: 410, y: -9440 }, length: 60, offset: 0.3 },
    // S5: long safe windows
    { kind: 'gate', a: { x: SHAFT_LEFT, y: -10520 }, b: { x: 170, y: -10520 }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 } },
    { kind: 'gate', a: { x: 280, y: -11180 }, b: { x: SHAFT_RIGHT, y: -11180 }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 }, offset: 1.3 },
    // second stretch (mirrored)
    { kind: 'gate', a: { x: 450 - 170, y: -10520 - SHAFT_EXTRA }, b: { x: SHAFT_RIGHT, y: -10520 - SHAFT_EXTRA }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 }, offset: 0.7 },
    { kind: 'gate', a: { x: SHAFT_LEFT, y: -11180 - SHAFT_EXTRA }, b: { x: 450 - 280, y: -11180 - SHAFT_EXTRA }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 }, offset: 2.0 },
  ],

  nets: [
    // S2 B: the first net, alone, then an alternating pair
    { side: 'left', y: -2900 },
    { side: 'left', y: -3330 },
    { side: 'right', y: -3330, offset: (L.NET_TIMING.rest + L.NET_TIMING.telegraph + L.NET_TIMING.active + L.NET_TIMING.recover) / 2 },
    // S2 C: net with a sensor right above the ledge
    { side: 'right', y: -3700, sensor: { x: 438, y: -3630 } },
    // S2 D: the safe track's only net
    { side: 'left', y: -4380, reach: 120 },
    // S3 C: equalisation chamber
    { side: 'left', y: -7240, offset: 0.8 },
    { side: 'right', y: -7460, offset: 2.4 },
    // S4 A: rhythm net in the mixed zone
    { side: 'right', y: -8260, offset: 1.0 },
    // S4 B: slalom
    { side: 'left', y: -8640 },
    { side: 'right', y: -8770, offset: 1.3 },
    { side: 'left', y: -8900, offset: 2.6 },
  ],

  clamps: [
    { y: -10820, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT },
    { y: -11460, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT, offset: 1.6 },
    { y: -10820 - SHAFT_EXTRA, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT, offset: 0.8 },
    { y: -11460 - SHAFT_EXTRA, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT, offset: 2.4 },
  ],

  chase: { triggerY: CHASE_TRIGGER_Y, stopY: CHASE_STOP_Y, requiresArm: true },
  noDownwardKnockback: [{ top: TOP_Y, bottom: -10000 }],
};
