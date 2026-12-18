import { LAB_CONSTANTS as L } from '../../../game/hazards/labConstants';
import type { CheckpointDef, DepthStop, DoorDef, LevelDef, SectionDef, SolidDef } from '../../../game/level/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { RectShape, Vec2 } from '../../../physics/types';
import { LEVEL1_GAPS } from './level1Gaps';
import { LEVEL1_EXTENSIONS } from './level1Extensions';
import { makeShift, shiftLevel } from './levelShift';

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

export type Level1SectionId = 'quarantine' | 'aquariums' | 'filtration' | 'machine-hall' | 'lockdown' | 'shaft';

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

/** One full cycle of the standard net rhythm (pairs alternate at half of it). */
const NET_CYCLE = L.NET_TIMING.rest + L.NET_TIMING.telegraph + L.NET_TIMING.active + L.NET_TIMING.recover;

/** Section 2 group sensor: on the left shelf under the alternating pair (`opis-przeciwnikow.md` §2). */
export const LAB_GROUP = 'aquarium-lab';
const RAW_LAB_SENSOR = { x: 48, y: -3282 };

/** Section 3b (machine hall) length: an airlock at the bottom, then the hall itself. */
const HALL_HEIGHT = 2400;

const SECTION_SPECS: SectionSpec[] = [
  { id: 'quarantine', height: 1800, depthTop: 2850 },
  { id: 'aquariums', height: 3000, depthTop: 2600 },
  { id: 'filtration', height: 3000, depthTop: 2350 },
  // Extension: the airlock and the machine hall (`struktura-trasy-pacing-ekonomia.md`, sekcja 3b)
  { id: 'machine-hall', height: HALL_HEIGHT, depthTop: 2270 },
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
const RAW_TANK = { left: 150, right: 300, top: -130 };

/** Bulkhead above the safe pocket: closed until the lockdown opens the shaft. */
const RAW_SHAFT_DOOR_Y = -12600;

/**
 * Event 2b: the half-dark stretch in the middle of section 4 (used by the level script in
 * stage D). It contains only hazard types the player has already met.
 */
const RAW_LEVEL1_BLACKOUT_ZONE = { top: -11960, bottom: -10840 };

/** Where the bulkhead chase starts (once the lockdown armed it) and where it stops (the valve). */
const RAW_CHASE_TRIGGER_Y = -12660;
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
  S(RAW_TANK.left, RAW_TANK.top, 12, -RAW_TANK.top),
  S(RAW_TANK.right - 12, RAW_TANK.top, 12, -RAW_TANK.top),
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

// --- Section 3b: Airlock and machine hall (-7800 → -10200) ---------------------------
// The airlock closes behind the player and opens into a tall hall full of robotic net arms with a
// downward suction current (machine-driven): a missed jump easily drops you back to the airlock.
// A group sensor at 2/3 of the height shuts every arm and the current down when hit with ink.

/** Airlock chamber: walls, the lower door (open, closes behind the player) and the upper door. */
/** Top of the quarantine shaft (raw): the hatch into the aquariums. */
const RAW_QUARANTINE_HATCH_Y = -1814;

const RAW_AIRLOCK = { left: 90, right: 360, bottom: -7800, top: -8180 };
/**
 * The airlock cycle starts once the player is inside, clear of the lower door (its spawn on the
 * landing is past it: a restart at the airlock checkpoint finds the airlock already cycled).
 */
const RAW_AIRLOCK_TRIGGER_Y = -7830;
/** Hall interior (above the airlock). */
const RAW_HALL = { top: -10200, bottom: RAW_AIRLOCK.top };
/** Group of everything the hall sensor controls (nets and the suction current). */
export const HALL_GROUP = 'hall';
/** Hall sensor: on the left wall over a shelf, at about 2/3 of the hall's height. */
const RAW_HALL_SENSOR = { x: 38, y: -9585 };
/** Downward suction in the hall while the machines run (gravity in water is 420). */
const HALL_SUCTION = 260;

const sectionMachineHall: SolidDef[] = [
  landing(sectionById('machine-hall')),
  // Airlock walls (sticky); the doors are in `doors`
  leftWall(RAW_AIRLOCK.top, RAW_AIRLOCK.bottom, RAW_AIRLOCK.left),
  rightWall(RAW_AIRLOCK.top, RAW_AIRLOCK.bottom, RAW_AIRLOCK.right),
  // Hall walls
  leftWall(RAW_HALL.top, RAW_HALL.bottom),
  rightWall(RAW_HALL.top, RAW_HALL.bottom),
  // Ledges: centre islands and wall shelves, alternating
  S(180, -8380, 90, 18),
  S(0, -8600, 80, 18),
  S(370, -8640, 80, 18),
  S(170, -8840, 110, 18),
  S(0, -9060, 80, 18),
  S(370, -9100, 80, 18),
  S(180, -9300, 90, 18),
  // The sensor shelf (left) and its neighbours
  S(0, -9540, 110, 18),
  S(370, -9560, 80, 18),
  S(170, -9760, 110, 18),
  S(0, -9960, 90, 18),
  S(360, -9990, 90, 18),
];

// --- Section 4: Lockdown junction (-10200 → -12400) ----------------------------------
// Mixed zone (glass, pendulum wire, net, a shrimp), net slalom, bounce cascade in the
// blackout, the safe pocket with checkpoint 2.

const section4: SolidDef[] = [
  landing(sectionById('lockdown')),
  // A. Mixed zone
  leftWall(-10900, -10200, 0, true),
  rightWall(-10900, -10200),
  S(330, -10440, 120, 18),
  S(160, -10580, 100, 20),
  G(0, -10700, 100, 18),
  S(330, -10800, 120, 18),
  // B. Net slalom
  leftWall(-11400, -10900),
  rightWall(-11400, -10900),
  S(180, -10960, 90, 18),
  S(0, -11170, 60, 18),
  S(390, -11170, 60, 18),
  S(180, -11360, 90, 18),
  // C. Bounce cascade along the red lamps (blackout)
  leftWall(-12000, -11400),
  rightWall(-12000, -11400),
  M(30, -11500, 120, 14, norm(0.4, -0.92)),
  M(300, -11730, 120, 14, norm(-0.4, -0.92)),
  S(0, -11620, 40, 18),
  S(410, -11600, 40, 18),
  S(400, -11840, 50, 18),
  S(0, -11860, 50, 18),
  // D. Safe pocket: narrower, all sticky, shrimps (checkpoint 2 on the shaft landing)
  leftWall(-12400, -12000, 50),
  rightWall(-12400, -12000, 400),
  S(50, -12100, 100, 18),
  S(300, -12260, 100, 18),
];

// --- Section 5: Ventilation shaft (-12400 → TOP_Y, 4000 px with SHAFT_EXTRA) ---------
// Narrow, almost all sticky; regular jets and wall membranes; wires with long safe windows,
// clamps with a clear gap; the bulkhead chase; a final long stream into the valve.

const section5: SolidDef[] = [
  landing(sectionById('shaft')),
  leftWall(TOP_Y, -12400, SHAFT_LEFT),
  rightWall(TOP_Y, -12400, SHAFT_RIGHT),
  // Ceiling with the valve hatch (a door) in the middle
  S(-40, TOP_Y - 40, HATCH.x + 40, 40),
  S(HATCH.x + HATCH.w, TOP_Y - 40, W + 40 - HATCH.x - HATCH.w, 40),
  M(SHAFT_LEFT, -13100, 14, 120, norm(0.45, -0.89)),
  M(SHAFT_RIGHT - 14, -13730, 14, 120, norm(-0.45, -0.89)),
  S(SHAFT_LEFT, -13460, 50, 18),
  S(SHAFT_RIGHT - 50, -14020, 50, 18),
  // Second stretch (mirrored copy of the first one, see SHAFT_EXTRA)
  S(150, -12440 - SHAFT_EXTRA, 150, 20),
  M(SHAFT_RIGHT - 14, -13100 - SHAFT_EXTRA, 14, 120, norm(-0.45, -0.89)),
  S(SHAFT_RIGHT - 50, -13460 - SHAFT_EXTRA, 50, 18),
  M(SHAFT_LEFT, -13730 - SHAFT_EXTRA, 14, 120, norm(0.45, -0.89)),
  // The original last ledge moves up with the final run
  S(SHAFT_RIGHT - 50, -14020 - SHAFT_EXTRA, 50, 18),
];

const doors: DoorDef[] = [
  { id: 'tank-lid', shape: rect(RAW_TANK.left + 12, RAW_TANK.top, RAW_TANK.right - RAW_TANK.left - 24, 12), surface: 'NON_STICKY', style: 'lid' },
  // Transition Quarantine → Aquariums (plan 05, T2): the hatch at the top of the quarantine shaft is
  // open and slams shut under the player once they reach the aquariums landing (no way back).
  { id: 'quarantine-hatch', shape: rect(40, RAW_QUARANTINE_HATCH_Y, 370, 14), surface: 'SAFE_STICKY', style: 'slide', open: true },
  { id: 'shaft-door', shape: rect(SHAFT_LEFT, RAW_SHAFT_DOOR_Y, SHAFT_RIGHT - SHAFT_LEFT, 20), surface: 'NON_STICKY', style: 'slide' },
  { id: 'valve', shape: FINISH, surface: 'SAFE_STICKY', style: 'wings' },
  { id: 'valve-hatch', shape: HATCH, surface: 'SAFE_STICKY', style: 'wings' },
  // Airlock: the lower door starts open and closes behind the player, the upper one opens after.
  {
    id: 'airlock-low',
    shape: rect(RAW_AIRLOCK.left, RAW_AIRLOCK.bottom, RAW_AIRLOCK.right - RAW_AIRLOCK.left, 14),
    surface: 'NON_STICKY',
    style: 'slide',
    open: true,
  },
  { id: 'airlock-high', shape: rect(RAW_AIRLOCK.left, RAW_AIRLOCK.top, RAW_AIRLOCK.right - RAW_AIRLOCK.left, 16), surface: 'NON_STICKY', style: 'slide' },
];

const solids: SolidDef[] = [...section1, ...section2, ...section3, ...sectionMachineHall, ...section4, ...section5];

// --- Checkpoints ----------------------------------------------------------------------

const filtration = sectionById('filtration');
const hall = sectionById('machine-hall');
const lockdown = sectionById('lockdown');
const shaft = sectionById('shaft');

/**
 * Start, CP1 at the start of section 3 (after the glass and net lessons), CP2 in the safe pocket
 * at the end of section 4, right before the bulkhead chase (`opis-eventow-mechanik.md` §4).
 */
const checkpoints: CheckpointDef[] = [
  { id: 'start', spawn: sections[0].spawn, spawnNormal: UP, activateY: 0 },
  { id: 'cp1-filtration', spawn: filtration.spawn, spawnNormal: UP, activateY: filtration.bottom },
  // Before and after the machine hall: inside the airlock, and at the start of section 4.
  { id: 'cp-airlock', spawn: hall.spawn, spawnNormal: UP, activateY: hall.bottom },
  { id: 'cp-after-hall', spawn: lockdown.spawn, spawnNormal: UP, activateY: lockdown.bottom },
  { id: 'cp2-safe-pocket', spawn: shaft.spawn, spawnNormal: UP, activateY: shaft.bottom },
];

const RAW_MAP: LevelDef = {
  floorY: 60,
  topY: TOP_Y,
  finish: FINISH,
  sections,
  checkpoints,
  depth,
  shrimpRespawnS: null,
  solids,
  doors,
  zones: [
    // Machine hall suction (machine-driven: the hall sensor switches it off)
    { kind: 'directional', rect: rect(0, RAW_HALL.top + 50, W, RAW_HALL.bottom - RAW_HALL.top - 60), force: { x: 0, y: HALL_SUCTION }, group: HALL_GROUP },
  ],
  sensors: [
    { id: 'lab-sensor', pos: RAW_LAB_SENSOR, group: LAB_GROUP },
    { id: 'hall-sensor', pos: RAW_HALL_SENSOR, group: HALL_GROUP },
  ],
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
    // S3b: two in the machine hall (one on the way to the sensor shelf)
    { x: 225, y: -8700 },
    { x: 120, y: -9440 },
    // S4: one in the middle of the mixed zone, two in the safe pocket
    { x: 225, y: -10720 },
    { x: 225, y: -12160 },
    { x: 260, y: -12320 },
    // S5: sprint without attaching
    { x: 225, y: -13280 },
    { x: 225, y: -13880 },
    // second stretch + final run
    { x: 225, y: -13280 - SHAFT_EXTRA },
    { x: 225, y: -13880 - SHAFT_EXTRA },
    { x: 225, y: -14380 - SHAFT_EXTRA },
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
    { origin: { x: 225, y: -11500 }, length: 300 },
    // S5: regular rising streams and the final stream into the valve
    { origin: { x: 225, y: -12460 }, length: 380 },
    { origin: { x: 225, y: -13360 }, length: 360 },
    { origin: { x: 225, y: -12460 - SHAFT_EXTRA }, length: 380 },
    { origin: { x: 225, y: -13360 - SHAFT_EXTRA }, length: 360 },
    { origin: { x: 225, y: -14160 - SHAFT_EXTRA }, length: 460 },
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
    { kind: 'pendulum', anchor: { x: 210, y: -10560 }, length: 120, amplitude: 0.75, period: 2.8 },
    // S4 C: a hanging wire in the blackout (known type)
    { kind: 'hanging', anchor: { x: 410, y: -11840 }, length: 60, offset: 0.3 },
    // S5: long safe windows
    { kind: 'gate', a: { x: SHAFT_LEFT, y: -12920 }, b: { x: 170, y: -12920 }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 } },
    { kind: 'gate', a: { x: 280, y: -13580 }, b: { x: SHAFT_RIGHT, y: -13580 }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 }, offset: 1.3 },
    // second stretch (mirrored)
    { kind: 'gate', a: { x: 450 - 170, y: -12920 - SHAFT_EXTRA }, b: { x: SHAFT_RIGHT, y: -12920 - SHAFT_EXTRA }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 }, offset: 0.7 },
    { kind: 'gate', a: { x: SHAFT_LEFT, y: -13580 - SHAFT_EXTRA }, b: { x: 450 - 280, y: -13580 - SHAFT_EXTRA }, timing: { rest: 2.6, telegraph: 0.8, active: 0.8, recover: 0 }, offset: 2.0 },
  ],

  nets: [
    // S2 B: the first net, alone, then an alternating pair
    { side: 'left', y: -2900 },
    // S2 B/C: the pair and the next net belong to the lab group: one sensor shuts all three down
    { side: 'left', y: -3330, group: LAB_GROUP },
    { side: 'right', y: -3330, offset: NET_CYCLE / 2, group: LAB_GROUP },
    { side: 'right', y: -3700, group: LAB_GROUP },
    // S2 D: the safe track's only net
    { side: 'left', y: -4380, reach: 120 },
    // S3 C: equalisation chamber
    { side: 'left', y: -7240, offset: 0.8 },
    { side: 'right', y: -7460, offset: 2.4 },
    // S3b: machine hall — staggered pairs up the whole hall (all in the hall group). Housings are
    // slick machine casings (NON_STICKY): nothing to cling to near the arms, ledges only.
    { side: 'left', y: -8480, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -8480, offset: NET_CYCLE / 2, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -8740, offset: 2.5, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'left', y: -8950, offset: 1.0, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -9200, offset: 0.4, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'left', y: -9200, offset: 0.4 + NET_CYCLE / 2, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'left', y: -9420, offset: 1.4, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -9660, offset: 0.8, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'left', y: -9860, offset: 2.0, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    { side: 'right', y: -10070, offset: 3.0, group: HALL_GROUP, housingSurface: 'NON_STICKY' },
    // S4 A: rhythm net in the mixed zone
    { side: 'right', y: -10660, offset: 1.0 },
    // S4 B: slalom
    { side: 'left', y: -11040 },
    { side: 'right', y: -11170, offset: 1.3 },
    { side: 'left', y: -11300, offset: 2.6 },
  ],

  clamps: [
    { y: -13220, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT },
    { y: -13860, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT, offset: 1.6 },
    { y: -13220 - SHAFT_EXTRA, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT, offset: 0.8 },
    { y: -13860 - SHAFT_EXTRA, height: 36, gap: 110, left: SHAFT_LEFT, right: SHAFT_RIGHT, offset: 2.0 },
  ],

  chase: { triggerY: RAW_CHASE_TRIGGER_Y, stopY: CHASE_STOP_Y, requiresArm: true },
  noDownwardKnockback: [{ top: TOP_Y, bottom: -12400 }],
};

// --- Gaps and final coordinates ------------------------------------------------------
// Everything above is authored in raw (original) coordinates. A gap inserts extra height at a raw
// Y (`levelShift.ts`): the content above moves up, walls and zones that span it stretch, and the
// new stretch is then filled with ledges and hazards authored in final coordinates (`Y`).
// With no gaps the level is exactly the original one (a test pins that down).

export { LEVEL1_GAPS };

/** Raw Y → final Y. Use it for every position written as a literal outside this file (the script). */
export const Y = makeShift(LEVEL1_GAPS);

const yTop = (r: { top: number }): number => Y(r.top);

export const TANK = { left: RAW_TANK.left, right: RAW_TANK.right, top: yTop(RAW_TANK) };
export const LAB_SENSOR = { x: RAW_LAB_SENSOR.x, y: Y(RAW_LAB_SENSOR.y) };
export const HALL_SENSOR = { x: RAW_HALL_SENSOR.x, y: Y(RAW_HALL_SENSOR.y) };
export const AIRLOCK = { left: RAW_AIRLOCK.left, right: RAW_AIRLOCK.right, bottom: Y(RAW_AIRLOCK.bottom), top: Y(RAW_AIRLOCK.top) };
export const AIRLOCK_TRIGGER_Y = Y(RAW_AIRLOCK_TRIGGER_Y);
export const HALL = { top: Y(RAW_HALL.top), bottom: Y(RAW_HALL.bottom) };
export const SHAFT_DOOR_Y = Y(RAW_SHAFT_DOOR_Y);
export const LEVEL1_BLACKOUT_ZONE = { top: Y(RAW_LEVEL1_BLACKOUT_ZONE.top), bottom: Y(RAW_LEVEL1_BLACKOUT_ZONE.bottom) };
export const CHASE_TRIGGER_Y = Y(RAW_CHASE_TRIGGER_Y);

const SHIFTED_MAP = shiftLevel(RAW_MAP, Y);

type ExtraKey = 'platforms' | 'breakables' | 'nets' | 'wires' | 'jets' | 'clamps' | 'doors' | 'zones' | 'sensors';

function extra<K extends ExtraKey>(key: K): NonNullable<LevelDef[K]> {
  const out: unknown[] = [];
  for (const e of LEVEL1_EXTENSIONS) out.push(...(e[key] ?? []));
  return out as NonNullable<LevelDef[K]>;
}

/** The shifted map plus the content of every inserted stretch (final coordinates). */
export const LEVEL1_MAP: LevelDef = {
  ...SHIFTED_MAP,
  solids: [...SHIFTED_MAP.solids, ...LEVEL1_EXTENSIONS.flatMap((e) => e.solids)],
  shrimps: [...SHIFTED_MAP.shrimps, ...LEVEL1_EXTENSIONS.flatMap((e) => e.shrimps)],
  zones: [...SHIFTED_MAP.zones, ...extra('zones')],
  platforms: [...(SHIFTED_MAP.platforms ?? []), ...extra('platforms')],
  breakables: [...(SHIFTED_MAP.breakables ?? []), ...extra('breakables')],
  nets: [...(SHIFTED_MAP.nets ?? []), ...extra('nets')],
  wires: [...(SHIFTED_MAP.wires ?? []), ...extra('wires')],
  jets: [...(SHIFTED_MAP.jets ?? []), ...extra('jets')],
  clamps: [...(SHIFTED_MAP.clamps ?? []), ...extra('clamps')],
  doors: [...(SHIFTED_MAP.doors ?? []), ...extra('doors')],
  sensors: [...(SHIFTED_MAP.sensors ?? []), ...extra('sensors')],
  // Extra checkpoints stand on top of ledges of the new stretches; the list stays ordered bottom → top.
  checkpoints: [
    ...SHIFTED_MAP.checkpoints,
    ...LEVEL1_EXTENSIONS.flatMap((e) => e.checkpoints ?? []).map((c) => ({ id: c.id, spawn: onTop(c.x, c.ledgeTop), spawnNormal: UP, activateY: c.ledgeTop })),
  ].sort((a, b) => b.activateY - a.activateY),
};
