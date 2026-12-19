import { TRENCH_CONSTANTS as T } from '../../../game/hazards/trenchConstants';
import type {
  AnglerDef,
  BubbleJetDef,
  CheckpointDef,
  DarknessStop,
  DepthStop,
  DoorDef,
  FallingRockDef,
  JellyfishDef,
  LevelDef,
  LightDef,
  MovingPlatformDef,
  SectionDef,
  SolidDef,
} from '../../../game/level/LevelDef';
import type { BreakableGlassDef } from '../../../game/hazards/BreakableGlass';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { RectShape, Vec2 } from '../../../physics/types';

/**
 * Level 2 — Ocean Trench (2000 m → 1000 m), greybox data.
 * Route from `designs/level2-row-oceaniczny/struktura-trasy-pacing-ekonomia.md`, built by plan 07.
 *
 * World X: 0..450, Y grows downward, the climb goes toward negative Y. Authored directly in final
 * coordinates. Every section starts on a landing ledge 40 px above its bottom (the previous section
 * ends there). Rules kept (checked by the tests): no dead ends (a bot that only shoots from sticky
 * surfaces, without shrimps, gets through), spawns away from hazards, 26 shrimps.
 */

const W = C.WORLD_WIDTH;
const R = C.PLAYER_PHYSICS_R;
const UP: Vec2 = { x: 0, y: -1 };

export type Level2SectionId = 'threshold' | 'wrecks' | 'lures' | 'vents' | 'canyon';

interface SectionSpec {
  id: Level2SectionId;
  height: number;
  /** Depth (m) at the top of the section. */
  depthTop: number;
}

const SECTION_SPECS: SectionSpec[] = [
  { id: 'threshold', height: 3000, depthTop: 1850 },
  { id: 'wrecks', height: 4600, depthTop: 1600 },
  { id: 'lures', height: 4600, depthTop: 1350 },
  { id: 'vents', height: 3400, depthTop: 1200 },
  { id: 'canyon', height: 5200, depthTop: 1000 },
];

const LANDING_Y_OFFSET = 40;

// --- Helpers ----------------------------------------------------------------------

const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });
/** Basalt and wreck hulls with barnacles: SAFE_STICKY. */
const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
/** Slick wreck plate and obsidian: NON_STICKY. */
const G = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
/** Sponge or buoy (BOUNCE_PAD), optionally angled. */
const P = (x: number, y: number, w: number, h: number, dir?: Vec2): SolidDef => ({
  shape: rect(x, y, w, h),
  surface: 'BOUNCE_PAD',
  bounceSpeed: T.SPONGE_SPEED,
  bounceDirection: dir && { x: dir.x / Math.hypot(dir.x, dir.y), y: dir.y / Math.hypot(dir.x, dir.y) },
});

const leftWall = (top: number, bottom: number, edge: number, slick = false): SolidDef => (slick ? G : S)(-40, top, 40 + edge, bottom - top);
const rightWall = (top: number, bottom: number, edge: number, slick = false): SolidDef => (slick ? G : S)(edge, top, W + 40 - edge, bottom - top);
const onTop = (x: number, ledgeTop: number): Vec2 => ({ x, y: ledgeTop - R });

// --- Sections and depth -----------------------------------------------------------

const sections: SectionDef[] = [];
const depth: DepthStop[] = [{ y: 0, meters: 2000 }];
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
const sec = (id: Level2SectionId): SectionDef => sections.find((s) => s.id === id)!;
const TOP_Y = sections[sections.length - 1].top;
const landing = (s: SectionDef): SolidDef => S(150, s.bottom - LANDING_Y_OFFSET, 150, 20);

/** The canyon's walls (a tighter channel than the rest of the level). */
export const CANYON_LEFT = 85;
export const CANYON_RIGHT = 365;

/** The grotto before the canyon: the checkpoint at its floor, the moray wakes above it. */
export const GROTTO_FLOOR_Y = -15120;
/** The moray starts hunting once the hero climbs above this Y. */
export const CHASE_TRIGGER_Y = -15750;
const CHASE_STOP_Y = TOP_Y + 200;
/** The ledge on the canyon's rim: reaching it ends the level. */
export const FINISH = rect(150, TOP_Y + 50, 150, 24);

/** The ABYSS exhaust valve under the start ledge (the intro slams it shut). */
export const ABYSS_VALVE = rect(165, 0, 120, 16);
/** The rubble that seals the grotto behind the hero when the moray wakes. */
export const GROTTO_RUBBLE = rect(CANYON_LEFT, -15580, CANYON_RIGHT - CANYON_LEFT, 24);

const solids: SolidDef[] = [];
const shrimps: Vec2[] = [];
const jellyfish: JellyfishDef[] = [];
const anglers: AnglerDef[] = [];
const rocks: FallingRockDef[] = [];
const jets: BubbleJetDef[] = [];
const platforms: MovingPlatformDef[] = [];
const breakables: BreakableGlassDef[] = [];
const lights: LightDef[] = [];

/** A sticky ledge with a glowing barnacle at its tip (orientation in the dark). */
function ledge(x: number, y: number, w = 110, glow = true): void {
  solids.push(S(x, y, w, 18));
  if (glow) lights.push({ x: x < W / 2 ? x + w : x, y: y - 6, r: 34, strength: 0.5 });
}

/** A ledge hugging the left wall edge / the right wall edge. */
const ledgeL = (edge: number, y: number, w = 110, glow = true): void => ledge(edge, y, w, glow);
const ledgeR = (edge: number, y: number, w = 110, glow = true): void => ledge(edge - w, y, w, glow);

/** A small sticky island (centre x, top y). */
function island(cx: number, y: number, w = 100, glow = false): void {
  solids.push(S(cx - w / 2, y, w, 20));
  if (glow) lights.push({ x: cx, y: y - 6, r: 34, strength: 0.45 });
}

// --- Section 1: Threshold of the Abyss (0 → -3000) --------------------------------------
// The dome with the valve, a basalt channel with ledges, the first sponge, two jellyfish.

const S1_L = 65;
const S1_R = 385;
{
  solids.push(S(-40, 0, W + 80, 80), leftWall(-3000, 0, S1_L), rightWall(-3000, 0, S1_R));
  // A. Out of the dome: the first ledges lie beyond the hero's light (a shot lights them).
  ledgeL(S1_L, -300, 120);
  ledgeR(S1_R, -520, 120);
  // B. Basalt corridor: alternating ledges 190–230 px apart; two shrimps just outside the light.
  ledgeL(S1_L, -720);
  ledgeR(S1_R, -930);
  ledgeL(S1_L, -1130);
  // First sponge on the left wall, in the open, above a safe ledge.
  solids.push(P(S1_L, -1300, 22, 60, { x: 0.75, y: -0.65 }));
  ledgeR(S1_R, -1400);
  ledgeL(S1_L, -1590);
  shrimps.push({ x: 235, y: -640 }, { x: 150, y: -1010 });
  // C. First jellyfish: two in the middle of the channel, ledges both sides (≥ 100 px between tips).
  ledgeR(S1_R, -1790);
  ledgeL(S1_L, -1990);
  jellyfish.push({ x: 225, y: -1700, amp: 60, speed: 32 }, { x: 225, y: -2060, amp: 55, speed: 30, phase: 0.5 });
  shrimps.push({ x: 232, y: -1880 });
  // D. Dark crossing: a basalt island in the middle, visible only after a flash.
  ledgeR(S1_R, -2200);
  island(225, -2400, 110, true);
  ledgeL(S1_L, -2580);
  ledgeR(S1_R, -2780);
  shrimps.push({ x: 330, y: -2500 });
}

// --- Section 2: Wreck Graveyard (-3000 → -7600) -----------------------------------------
// A bathyscaphe on the wall, a belt of falling rocks, a hanging plate on a chain, a fork.

const S2_L = 45;
const S2_R = 405;
{
  const s = sec('wrecks');
  // The walls are sticky except for the slick stretch of the hanging plate (-5460..-6420).
  solids.push(landing(s), leftWall(-5460, s.bottom, S2_L), rightWall(-5460, s.bottom, S2_R));
  solids.push(leftWall(s.top, -6420, S2_L), rightWall(s.top, -6420, S2_R));
  // A. The bathyscaphe (-3000..-4100): a slick sphere in the left wall, a buoy under it that throws
  // the hero toward the sound hull on the right. The right side is a calmer path without the buoy.
  ledgeR(S2_R, -3240, 120);
  ledgeL(S2_L, -3450, 110);
  solids.push(G(S2_L, -3880, 100, 110));
  lights.push({ x: 150, y: -3820, r: 120, strength: 0.8, blink: true });
  solids.push(P(S2_L, -3340, 22, 70, { x: 0.65, y: -0.75 }));
  ledgeR(S2_R, -3660, 120);
  ledgeL(S2_L, -4010, 110);
  ledgeR(S2_R, -4100, 110);
  shrimps.push({ x: 300, y: -3560 });
  // B. Rockslide belt (-4100..-5500): three emitters over the middle lane, ledges on the sides
  // (a lane of ≥ 140 px stays clear), a shrimp in a side niche.
  ledgeL(S2_L, -4300, 120);
  ledgeR(S2_R, -4510, 120);
  ledgeL(S2_L, -4720, 120);
  ledgeR(S2_R, -4930, 120);
  ledgeL(S2_L, -5140, 120);
  ledgeR(S2_R, -5350, 120);
  rocks.push({ x: 225, y: -4620, fall: 800 }, { x: 225, y: -5000, fall: 800, offset: 1.4, kind: 'scrap' }, { x: 225, y: -5330, fall: 780, offset: 2.4 });
  shrimps.push({ x: 90, y: -4600 }, { x: 360, y: -5230 });
  // C. The hanging plate (-5500..-6400): slick plates for walls, so the only way up is the plate
  // riding a chain between two ledges. A rusty bulkhead covers a niche with a shrimp.
  solids.push(leftWall(-6420, -5460, S2_L, true), rightWall(-6420, -5460, S2_R, true));
  ledgeL(S2_L, -5480, 130);
  ledgeR(S2_R, -5480, 130);
  platforms.push({ id: 'wreck-plate', kind: 'shuttle', from: { x: 185, y: -5400 }, to: { x: 185, y: -6340 }, w: 80, h: 20, travel: 6, dwell: 1.2 });
  breakables.push({ shape: rect(345, -5950, 60, 110), hits: 2 });
  shrimps.push({ x: 392, y: -5895 });
  ledgeL(S2_L, -6420, 130);
  ledgeR(S2_R, -6420, 130);
  // D. The wreck fork (-6400..-7600): left through the hull (a 140 px lane, roofed), right through
  // the open rift (rocks, two buoys, two shrimps). Both end on the landing of the next section.
  solids.push(S(185, -7500, 40, 1060));
  solids.push(G(S2_L, -6990, 140, 18));
  ledgeL(S2_L, -6700, 90, false);
  ledgeL(S2_L, -7250, 90, false);
  shrimps.push({ x: 120, y: -7100 });
  solids.push(P(225, -6900, 20, 70, { x: 0.6, y: -0.8 }), P(225, -7300, 20, 70, { x: 0.6, y: -0.8 }));
  ledgeR(S2_R, -6600, 110);
  ledgeR(S2_R, -7050, 110);
  rocks.push({ x: 315, y: -6800, fall: 800, offset: 0.6 }, { x: 315, y: -7200, fall: 800, offset: 2.0, kind: 'scrap' });
  shrimps.push({ x: 330, y: -6950 }, { x: 330, y: -7400 });
}

// --- Section 3: Zone of False Lights (-7600 → -12200) ----------------------------------
// The darkest water: slick walls, sticky islands, jellyfish lanterns and anglerfish in the niches.

const S3_L = 35;
const S3_R = 415;
{
  const s = sec('lures');
  solids.push(landing(s), leftWall(s.top, s.bottom, S3_L, true), rightWall(s.top, s.bottom, S3_R, true));
  // The chain of islands (centre x, top y): ≤ 230 px between neighbours.
  const chain: Array<[number, number]> = [
    [110, -7850], [330, -8060], [200, -8270], [350, -8480], [120, -8690],
    [330, -8900], [150, -9110], [310, -9320], [120, -9530], [300, -9740], [160, -9950], [320, -10160],
    [225, -10390], [110, -10600], [330, -10800], [225, -11000], [110, -11200], [330, -11420], [190, -11630], [340, -11840], [225, -12040],
  ];
  for (const [x, y] of chain) island(x, y, 100);
  // A. First anglerfish, 150 px from the safe wall; a golden lure next to a real shrimp.
  anglers.push({ x: 40, y: -8150, facing: 1 });
  shrimps.push({ x: 330, y: -7960 }, { x: 200, y: -8180 });
  // B. Jellyfish gallery: a pair in counter-phase, two anglers in the side niches guarding shrimps.
  jellyfish.push({ x: 70, y: -9300, amp: 50, speed: 34 }, { x: 380, y: -9060, amp: 50, speed: 34, phase: 0.5 }, { x: 90, y: -9800, amp: 45, speed: 30, phase: 0.25 });
  anglers.push({ x: 45, y: -9760, facing: 1 }, { x: 410, y: -10020, facing: -1 });
  shrimps.push({ x: 95, y: -9700 }, { x: 395, y: -9950 });
  // C. Dark crossing: a slick obsidian island beside the chain, an angler under one island.
  solids.push(G(285, -11230, 90, 20));
  anglers.push({ x: 410, y: -10600, facing: -1 });
  jellyfish.push({ x: 340, y: -10480, amp: 50, speed: 32, phase: 0.5 });
  // D. The false lantern: a lure in a niche, the real shrimp on the safe island above.
  anglers.push({ x: 40, y: -11960, facing: 1 });
  shrimps.push({ x: 335, y: -12010 }, { x: 225, y: -11500 });
}

// --- Section 4: Hydrothermal Vents (-12200 → -15600) ----------------------------------
// Warm currents lift the hero (optional boosts beside sticky walls), pulsed vents, a rock under
// an overhang and the grotto before the canyon.

const S4_L = 60;
const S4_R = 390;
{
  const s = sec('vents');
  solids.push(landing(s), leftWall(s.top, s.bottom, S4_L), rightWall(s.top, s.bottom, S4_R));
  // A. First vents (-12200..-13500): the first stream is harmless, the second carries the hero
  // next to a rock lane (correct the flight with a shot).
  ledgeL(S4_L, -12430, 120);
  ledgeR(S4_R, -12640, 120);
  solids.push(S(85, -12880, 60, 20));
  jets.push({ origin: { x: 115, y: -12880 }, length: 330, halfWidth: T.VENT_HALF_WIDTH, strength: T.VENT_STRENGTH, centering: T.VENT_CENTERING });
  ledgeL(S4_L, -13200, 140);
  ledgeR(S4_R, -13050, 120);
  solids.push(S(305, -13300, 60, 20));
  jets.push({ origin: { x: 335, y: -13300 }, length: 330, halfWidth: T.VENT_HALF_WIDTH, strength: T.VENT_STRENGTH, centering: T.VENT_CENTERING });
  rocks.push({ x: 300, y: -13700, fall: 700, offset: 0.9 });
  ledgeL(S4_L, -13500, 120);
  lights.push({ x: 115, y: -12900, r: 70, strength: 0.6 }, { x: 335, y: -13320, r: 70, strength: 0.6 });
  shrimps.push({ x: 120, y: -13100 }, { x: 330, y: -13820 });
  // B. Cascade (-13500..-14600): two pulsed vents in turn, a buoy, an anglerfish at the exit.
  ledgeR(S4_R, -13760, 120);
  ledgeL(S4_L, -13960, 120);
  solids.push(S(85, -14100, 60, 20));
  jets.push({ origin: { x: 115, y: -14100 }, length: 320, halfWidth: T.VENT_HALF_WIDTH, strength: T.VENT_STRENGTH, centering: T.VENT_CENTERING, pulse: T.VENT_PULSE });
  ledgeR(S4_R, -14180, 120);
  solids.push(S(305, -14420, 60, 20));
  jets.push({ origin: { x: 335, y: -14420 }, length: 320, halfWidth: T.VENT_HALF_WIDTH, strength: T.VENT_STRENGTH, centering: T.VENT_CENTERING, pulse: { ...T.VENT_PULSE, offset: 2.0 } });
  solids.push(P(S4_L, -14300, 22, 60, { x: 0.75, y: -0.65 }));
  ledgeL(S4_L, -14520, 120);
  anglers.push({ x: 350, y: -14560, facing: -1 });
  lights.push({ x: 115, y: -14120, r: 70, strength: 0.5 }, { x: 335, y: -14440, r: 70, strength: 0.5 });
  shrimps.push({ x: 120, y: -14330 }, { x: 200, y: -14700 });
  // C. A vent under an overhang (-14600..-15100): leave the stream sideways before the rock falls.
  ledgeR(S4_R, -14780, 120);
  solids.push(S(225 - 25, -14960, 50, 20));
  jets.push({ origin: { x: 225, y: -14960 }, length: 330, halfWidth: T.VENT_HALF_WIDTH, strength: T.VENT_STRENGTH, centering: T.VENT_CENTERING });
  rocks.push({ x: 225, y: -15330, fall: 700, offset: 1.6 });
  solids.push(S(S4_L, -15220, 120, 24));
  lights.push({ x: 225, y: -14980, r: 70, strength: 0.6 });
  // D. The grotto: a floor ledge (checkpoint), sticky walls, warm crystals, two shrimps.
  solids.push(S(150, GROTTO_FLOOR_Y, 150, 20));
  ledgeL(S4_L, -15300, 110, false);
  ledgeR(S4_R, -15430, 110, false);
  lights.push({ x: 110, y: -15250, r: 110, strength: 0.7 }, { x: 340, y: -15380, r: 110, strength: 0.7 }, { x: 225, y: -15500, r: 90, strength: 0.5 });
  shrimps.push({ x: 120, y: -15330 }, { x: 330, y: -15450 });
}

// --- Section 5: Moray Canyon (-15600 → -20800) ----------------------------------------
// A narrow sticky canyon, the moray chasing from below; sponges and currents every ~450 px.

{
  const s = sec('canyon');
  solids.push(landing(s), leftWall(s.top, s.bottom, CANYON_LEFT), rightWall(s.top, s.bottom, CANYON_RIGHT));
  // Sponges alternate with vents; a few ledges on the way; jellyfish at the edges, two rockslides.
  const pad = (side: 'L' | 'R', y: number) =>
    solids.push(side === 'L' ? P(CANYON_LEFT, y, 22, 70, { x: 0.75, y: -0.65 }) : P(CANYON_RIGHT - 22, y, 22, 70, { x: -0.75, y: -0.65 }));
  const vent = (x: number, y: number) => {
    solids.push(S(x - 25, y, 50, 20));
    jets.push({ origin: { x, y }, length: 340, halfWidth: T.VENT_HALF_WIDTH, strength: T.VENT_STRENGTH, centering: T.VENT_CENTERING });
    lights.push({ x, y: y - 20, r: 70, strength: 0.6 });
  };
  ledgeR(CANYON_RIGHT, -15900, 100, false);
  pad('L', -16120);
  ledgeR(CANYON_RIGHT, -16380, 100, false);
  vent(150, -16620);
  ledgeL(CANYON_LEFT, -17000, 100, false);
  pad('R', -17240);
  jellyfish.push({ x: 140, y: -17450, amp: 55, speed: 30 });
  ledgeR(CANYON_RIGHT, -17600, 100, false);
  vent(300, -17840);
  ledgeL(CANYON_LEFT, -18200, 100, false);
  rocks.push({ x: 225, y: -18700, fall: 800, offset: 0.5 });
  pad('L', -18400);
  jellyfish.push({ x: 310, y: -18760, amp: 55, speed: 30, phase: 0.5 });
  ledgeR(CANYON_RIGHT, -18900, 100, false);
  vent(160, -19160);
  ledgeL(CANYON_LEFT, -19500, 100, false);
  rocks.push({ x: 225, y: -19950, fall: 800, offset: 1.8, kind: 'scrap' });
  pad('R', -19700);
  ledgeR(CANYON_RIGHT, -20100, 100, false);
  vent(290, -20350);
  // The rim: a mighty current and a last sponge throw the hero onto the edge.
  pad('L', -20560);
  solids.push(FINISH ? { shape: FINISH, surface: 'SAFE_STICKY' } : S(0, 0, 0, 0));
  shrimps.push(
    { x: 240, y: -16000 },
    { x: 140, y: -16700 },
    { x: 300, y: -17300 },
    { x: 150, y: -18100 },
    { x: 300, y: -19200 },
    { x: 200, y: -20150 },
  );
  lights.push({ x: 225, y: -20700, r: 200, strength: 0.9 });
}

// --- Doors, checkpoints, darkness, level -------------------------------------------------

const doors: DoorDef[] = [
  { id: 'abyss-valve', shape: ABYSS_VALVE, surface: 'SAFE_STICKY', open: true, style: 'lid' },
  { id: 'grotto-rubble', shape: GROTTO_RUBBLE, surface: 'SAFE_STICKY', open: true, style: 'slide' },
];

const checkpoints: CheckpointDef[] = [
  { id: 'start', spawn: sections[0].spawn, spawnNormal: UP, activateY: 0 },
  { id: 'cp1-lures', spawn: sec('lures').spawn, spawnNormal: UP, activateY: sec('lures').bottom - LANDING_Y_OFFSET },
  { id: 'cp2-vents', spawn: sec('vents').spawn, spawnNormal: UP, activateY: sec('vents').bottom - LANDING_Y_OFFSET },
  { id: 'cp3-grotto', spawn: onTop(225, GROTTO_FLOOR_Y), spawnNormal: UP, activateY: GROTTO_FLOOR_Y },
];

/** Darkness by height (bottom → top): thick in the wrecks, blackest in the lights' zone, clearing at the rim. */
const darkness: DarknessStop[] = [
  { y: 0, opacity: 0.78 },
  { y: -3000, opacity: 0.8 },
  { y: -7600, opacity: 0.82 },
  { y: -7900, opacity: 0.88 },
  { y: -12100, opacity: 0.88 },
  { y: -12500, opacity: 0.8 },
  { y: -19900, opacity: 0.8 },
  { y: -20700, opacity: 0.25 },
  { y: TOP_Y, opacity: 0.25 },
];

export const LEVEL2_MAP: LevelDef = {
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
  shrimps,
  jets,
  platforms,
  breakables,
  jellyfish,
  anglers,
  rocks,
  lights,
  darkness,
  chase: {
    triggerY: CHASE_TRIGGER_Y,
    stopY: CHASE_STOP_Y,
    requiresArm: true,
    look: 'moray',
    baseSpeed: T.MORAY_BASE_SPEED,
    startGap: T.MORAY_START_GAP,
    farGap: T.MORAY_FAR_GAP,
    catchupPerPx: T.MORAY_CATCHUP_PER_PX,
    maxSpeed: T.MORAY_MAX_SPEED,
    mercyGap: T.MORAY_MERCY_GAP,
    mercyS: T.MORAY_MERCY_S,
    mercyFactor: T.MORAY_MERCY_FACTOR,
    hitSlowFactor: T.MORAY_MERCY_FACTOR,
    hitSlowS: T.MORAY_MERCY_S,
    lunge: { ...T.MORAY_LUNGE },
  },
  noDownwardKnockback: [{ top: TOP_Y, bottom: CHASE_TRIGGER_Y }],
};
