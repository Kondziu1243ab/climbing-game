import type { BubbleJetDef } from '../../../game/hazards/BubbleJet';
import type {
  AnglerDef,
  CheckpointDef,
  CrumbleFloorDef,
  DarknessStop,
  DecalDef,
  DepthStop,
  DoorDef,
  FallingRockDef,
  GiantJellyDef,
  IsopodDef,
  LureShoalDef,
  JellyfishDef,
  LevelDef,
  LightDef,
  SectionDef,
  ShrimpDef,
  SinkingCrateDef,
  SiphonophoreDef,
  SolidDef,
  SwingHookDef,
  ValveWheelDef,
} from '../../../game/level/LevelDef';
import type { BreakableGlassDef } from '../../../game/hazards/BreakableGlass';
import type { MovingPlatformDef } from '../../../game/hazards/MovingPlatform';
import type { RescueDef } from '../../../game/wreck/RescueRide';
import { TRENCH_CONSTANTS as T } from '../../../game/hazards/trenchConstants';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { CapsuleShape, RectShape, Vec2 } from '../../../physics/types';

/**
 * Level 2 — Ocean Trench (plans 09–10: Abyss → Wreck → Moray). Greybox data, bottom → top.
 *
 * Section 1 — the Abyss (2000 → 1750 m, from Y = ABYSS_START): open black water. The jellyfish
 * garden (sinking containers, giant jellyfish whose bells refill the ink), the shoal (lure fish:
 * little lights that bite), the rock chimney (slick walls, small knobs, a fall drops you to its
 * floor), the river (gravity turns sideways: a side-view stretch of bobbing jellyfish and cracking
 * shelves) and the living ladder. In open water a far fall costs 1 HP. Above, the keel.
 *
 * Section 2 — the Wreck of the ABYSS convoy (1750 → 1350 m): a ship from keel to mast, deck by deck.
 *   D: bilge (the first valve wheel) and engine room (crawlspace under the engine, isopods);
 *   C: the ladder shaft, and behind a bulkhead with portholes the lower hold;
 *   B: the junction — left: a bulkhead door (shut), middle: the captain's cabin through a porthole
 *      (a dead end with a secret), right: a hole down into the lower hold (hooks, a cracking
 *      catwalk, isopods; the valve wheel at the bottom opens the door and calls the crane lift);
 *   A: crew decks — the moray's eye in the portholes, then its strikes (quakes): the mess with
 *      sliding tables, the stairwell whose stairs collapse (the way round goes through a window and
 *      a cabin), a corridor of bulkheads closing in rhythm, tilted cabins, the bridge windows;
 *   the main deck and the mast (open water around it): it leans and holds, then the whole wreck
 *   topples; from its tip the hero jumps onto the probe of the depths hovering above (a miss and the
 *   wreck crushes them), and it carries them up toward the reef.
 *
 * World X: 0..450, Y grows downward, the climb goes toward negative Y.
 */

const W = C.WORLD_WIDTH;
const R = C.PLAYER_PHYSICS_R;
const UP: Vec2 = { x: 0, y: -1 };

export type Level2SectionId = 'abyss' | 'wreck';

/** Inner faces of the hull walls. */
export const HULL_L = 40;
export const HULL_R = 410;
/** Deck slab thickness. */
const DECK = 24;

// --- Key heights (bottom → top) -----------------------------------------------------------------

/** The keel of the wreck (lowest point of the hull, the breach); the Abyss ends just under it. */
export const KEEL_Y = -3000;
/** Where the hull walls start (the bilge plates meet them). */
const BILGE_WALL_Y = -3060;
/** Bottom face of the deck over the bilge (its hatch has the first valve). */
export const DECK_BILGE = -3620;
/** Bottom face of the deck over the engine room (an open hatch into the ladder shaft). */
export const DECK_ENGINE = -5020;
/** Bottom face of the junction floor (deck B). */
export const DECK_JUNCTION = -6060;
export const JUNCTION_FLOOR = DECK_JUNCTION - DECK;
/** Bottom face of deck A (the bulkhead door of route 1 is in it). */
export const DECK_A = -6520;
export const CREW_FLOOR = DECK_A - DECK;
const DECK_MESS = -7300;
export const MESS_FLOOR = DECK_MESS - DECK;
const DECK_STAIRS = -7900;
export const STAIRS_FLOOR = DECK_STAIRS - DECK;
const DECK_CORRIDOR = -8700;
const CORRIDOR_FLOOR = DECK_CORRIDOR - DECK;
const DECK_CABINS = -9700;
export const CABINS_FLOOR = DECK_CABINS - DECK;
const DECK_BRIDGE_FLOOR = -11300;
export const BRIDGE_FLOOR = DECK_BRIDGE_FLOOR - DECK;
/** Bottom face of the bridge roof (its windows are the way out onto the main deck). */
const DECK_BRIDGE_ROOF = -12060;
/**
 * The lying stretch (plan 11 C) starts on the bridge roof: past it the wreck rolls onto its side and
 * the superstructure runs `SIDE_LEN` further, then it rights itself and the main deck follows.
 */
export const SIDE_START = DECK_BRIDGE_ROOF - DECK;
export const SIDE_LEN = 2500;
export const MAIN_DECK = SIDE_START - SIDE_LEN;
/** Top of the level (the canyon above the wreck). */
const LEVEL_TOP = MAIN_DECK - 1516;
/** Section boundary: the Abyss ends just under the keel. */
const ABYSS_TOP = KEEL_Y + 50;
/** The bottom of the Abyss (the station's outflow valve): the level starts here (plan 10). */
/**
 * Extra length of the river (plan 10 follow-up): everything of the lower part of the route (the
 * start, the garden, the shoal, the chimney and the river's entrance) sits this many px lower than
 * it used to, which stretches the river between its entrance and the (unmoved) wreck.
 */
export const RIVER_EXTRA = 1800;
export const ABYSS_START = 3650 + RIVER_EXTRA;

const sections: SectionDef[] = [
  { id: 'abyss', bottom: ABYSS_START, top: ABYSS_TOP, spawn: { x: W / 2, y: ABYSS_START - R }, spawnNormal: UP },
  { id: 'wreck', bottom: ABYSS_TOP, top: LEVEL_TOP, spawn: { x: 90, y: -3260 - R }, spawnNormal: UP },
];
const depth: DepthStop[] = [
  { y: ABYSS_START, meters: 2000 },
  { y: ABYSS_TOP, meters: 1750 },
  { y: LEVEL_TOP, meters: 1350 },
];

// --- Helpers ------------------------------------------------------------------------------------

const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });
/** Hull plate with barnacles: SAFE_STICKY. */
const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
/** Oily machinery, slick containers, rusted plating, smooth rock: NON_STICKY. */
const G = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
/** Torn, jagged hull edges: HAZARD. */
const H = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'HAZARD' });
const capsule = (ax: number, ay: number, bx: number, by: number, r = 11): CapsuleShape => ({ kind: 'capsule', ax, ay, bx, by, r });

const solids: SolidDef[] = [];
const doors: DoorDef[] = [];
const shrimps: ShrimpDef[] = [];
const lights: LightDef[] = [];
const rocks: FallingRockDef[] = [];
const jets: BubbleJetDef[] = [];
const isopods: IsopodDef[] = [];
const jellyfish: JellyfishDef[] = [];
const anglers: AnglerDef[] = [];
const hooks: SwingHookDef[] = [];
const valves: ValveWheelDef[] = [];
const breakables: BreakableGlassDef[] = [];
const crumbles: CrumbleFloorDef[] = [];
const platforms: MovingPlatformDef[] = [];
const decals: DecalDef[] = [];
const giantJellies: GiantJellyDef[] = [];
const crates: SinkingCrateDef[] = [];
const siphonophores: SiphonophoreDef[] = [];
const shoals: LureShoalDef[] = [];
const schools: { x: number; y: number; r?: number }[] = [];

/** Hull walls from `top` to `bottom` (grippy plate), with ribs. */
function hull(top: number, bottom: number): void {
  solids.push(S(-40, top, 40 + HULL_L, bottom - top), S(HULL_R, top, W + 40 - HULL_R, bottom - top));
  decals.push({ kind: 'ribs', x: HULL_L, w: HULL_R - HULL_L, top, bottom });
}

/**
 * A deck between two rooms: a slab whose bottom face is `bottom`, with openings (`[x, w]` pairs).
 * `door` closes the first opening (a valve opens it).
 */
/**
 * A ceiling plate shaken loose (plan 11 B): wide, with a longer warning; it covers part of the room
 * and always leaves a way past. `y` is the ceiling it hangs from.
 */
const plate = (x: number, y: number, w: number, fall: number): void =>
  void rocks.push({ x, y: y + 10, w, fall, warn: 1.4, kind: 'scrap', onQuake: true });
/** A pipe out of a wall that a quake bursts (plan 11 B): it blows across the room in pulses. */
const pipe = (y: number, side: 'left' | 'right', length: number): void =>
  void jets.push({
    origin: { x: side === 'left' ? HULL_L : HULL_R, y },
    axis: { x: side === 'left' ? 1 : -1, y: 0 },
    length,
    halfWidth: 34,
    strength: 900,
    centering: 3,
    pulse: { rest: 1.6, telegraph: 0.8, active: 1.4, recover: 0 },
    quake: true,
  });

/** How far above a weak floor the hero must climb before it gives way behind them. */
export const BEHIND_MARGIN = 220;

/** `weak` ([x, width]): a stretch of the deck that falls once the hero has left it behind (plan 11 B). */
function deck(bottom: number, openings: [number, number][], door?: { id: string; style?: DoorDef['style'] }, weak?: [number, number]): void {
  const y = bottom - DECK;
  let x = HULL_L;
  const gaps = weak ? [...openings, weak] : openings;
  if (weak) crumbles.push({ id: `weak-deck-${bottom}`, shape: rect(weak[0], y, weak[1], DECK), behindY: y - BEHIND_MARGIN });
  for (const [ox, ow] of [...gaps].sort((a, b) => a[0] - b[0])) {
    if (ox > x) solids.push(S(x, y, ox - x, DECK));
    x = ox + ow;
  }
  if (x < HULL_R) solids.push(S(x, y, HULL_R - x, DECK));
  if (door) {
    const [ox, ow] = openings[0];
    doors.push({ id: door.id, shape: rect(ox, y, ow, DECK), surface: 'SAFE_STICKY', open: false, style: door.style ?? 'slide' });
  }
}

const ledgeL = (y: number, w = 110): void => void solids.push(S(HULL_L, y, w, 18));
const ledgeR = (y: number, w = 110): void => void solids.push(S(HULL_R - w, y, w, 18));
const beam = (cx: number, y: number, w = 100, h = 18): void => void solids.push(S(cx - w / 2, y, w, h));
/** An emergency lamp (the only lights in the wreck: few, small, by the ways out). */
const lamp = (x: number, y: number, blink = false, r = 55): void => void lights.push({ x, y, r, strength: 0.6, blink });
/** `text` is an i18n key (`decal_*`), translated when drawn. */
const label = (text: string, x: number, y: number, size = 15): void => void decals.push({ kind: 'label', text, x, y, size });

/** A point `dist` px off a capsule, on its lower (`below`) or upper side, at `u` along it. */
function offCapsule(c: CapsuleShape, u: number, dist: number, below: boolean): Vec2 {
  const dx = c.bx - c.ax;
  const dy = c.by - c.ay;
  const len = Math.hypot(dx, dy);
  let nx = -dy / len;
  let ny = dx / len;
  if ((ny > 0) !== below) {
    nx = -nx;
    ny = -ny;
  }
  return { x: c.ax + dx * u + nx * (c.r + dist), y: c.ay + dy * u + ny * (c.r + dist) };
}

/** An isopod crawling along a part (`u0`..`u1`) of a slanted deck, under it or on top. */
function isopodOn(c: CapsuleShape, u0: number, u1: number, below: boolean, phase = 0): void {
  const a = offCapsule(c, u0, T.ISOPOD_R, below);
  const b = offCapsule(c, u1, T.ISOPOD_R, below);
  const n = { x: (a.x - (c.ax + (c.bx - c.ax) * u0)) / (c.r + T.ISOPOD_R), y: (a.y - (c.ay + (c.by - c.ay) * u0)) / (c.r + T.ISOPOD_R) };
  isopods.push({ a, b, phase, up: { x: Math.round(n.x * 1000) / 1000, y: Math.round(n.y * 1000) / 1000 } });
}

/** An isopod crawling on top of a flat surface (top face `y`) from `x0` to `x1`. */
const isopodTop = (x0: number, x1: number, y: number, phase = 0): void =>
  void isopods.push({ a: { x: x0, y: y - T.ISOPOD_R }, b: { x: x1, y: y - T.ISOPOD_R }, phase });

// ================================================================================================
// SECTION 1 — THE ABYSS (ABYSS_START → ABYSS_TOP)
// ================================================================================================
// Bottom → top (plan 10): the jellyfish garden, the lure-fish shoal, the rock chimney (a fall
// drops you to its bottom), the river (gravity turns sideways: a side-view stretch of bobbing
// jellyfish and cracking shelves) and the living ladder up to the keel of the wreck.

/** The ABYSS outflow valve the hero is spat out of (the intro slams it shut under them). */
export const ABYSS_VALVE = rect(165, ABYSS_START, 120, 16);
/** The first crate, out of the hero's light: the ink-flash tip points at it. */
export const FLASH_TIP_AT: Vec2 = { x: 295, y: ABYSS_START - 230 };
/** The first giant jellyfish (its tip). */
export const FIRST_JELLY: Vec2 = { x: 290, y: ABYSS_START - 650 };
/** The rock at the end of the garden (checkpoint), and where the shoal starts. */
export const GARDEN_ROCK = rect(260, 2200 + RIVER_EXTRA, 120, 28);
export const SHOAL_TIP_AT: Vec2 = { x: 225, y: 1930 + RIVER_EXTRA };
/** Where the moray's collar glints far away in the dark (a foreshadowing, no interaction). */
export const COLLAR_GLINT: Vec2 = { x: 390, y: 1650 + RIVER_EXTRA };
/** The rock chimney: inner walls, its floor (checkpoint) and where it ends. */
export const CHIMNEY = { x0: 110, x1: 340, floor: 1000 + RIVER_EXTRA, top: -300 + RIVER_EXTRA };
/** The chimney's first tip points at the knob at this height. */
export const CHIMNEY_TIP_Y = 840 + RIVER_EXTRA;
/** The ledge above the chimney where the river grabs the hero. */
export const RIVER_LEDGE = rect(110, -380 + RIVER_EXTRA, 130, 24);
/** The river: gravity pulls toward +X between these Y; its floor (X) and the shelves at both ends. */
export const RIVER = { bottom: -380 + RIVER_EXTRA, top: -2300, floorX: 430 };
/** The left edge of the river: every plate across it starts here, the slick rock ceiling (−X) is right behind it. */
export const RIVER_LEFT = -40;
/** The ceiling's underside (world X): worms crawl along it. */
export const RIVER_CEILING_X = 20;
export const RIVER_GATE_WALL = rect(125, RIVER.bottom - 240, 100, 24);
/** The rest of the ceiling over the ledge: solid and slick, so the hero can only cling above the ledge. */
export const RIVER_GATE_SIDES = [rect(RIVER_LEFT, RIVER.bottom - 240, 125 - RIVER_LEFT, 24), rect(225, RIVER.bottom - 240, 225, 24)];
/** The shelf that grows beside the ledge once the world has turned: the hero falls onto it (it is then beneath them). */
export const RIVER_START_SHELF = rect(300, RIVER.bottom - 90, 40, 140);
export const RIVER_EXIT_SHELF = rect(290, -2300, 40, 180);
/** Climbing above this, every light around goes out (something big is near). */
export const SILENCE_Y = -2700;

{
  // The station's outflow pipe mouth: the rock the valve is set in.
  solids.push(S(-40, ABYSS_START, W + 80, 80));
  // No walls in the open water: invisible, slick edges of the channel (not along the chimney).
  solids.push(G(-40, CHIMNEY.floor + 30, 40, ABYSS_START - CHIMNEY.floor + 50), G(W, CHIMNEY.floor + 30, 40, ABYSS_START - CHIMNEY.floor + 50));
  solids.push(G(-40, BILGE_WALL_Y, 40, RIVER.top - BILGE_WALL_Y), G(W, BILGE_WALL_Y, 40, RIVER.top - BILGE_WALL_Y));

  // --- A. The jellyfish garden: drifting crates and the first giant jellyfish. ---
  const B = ABYSS_START;
  crates.push({ x: 250, y: B - 230, w: 90, h: 46 });
  crates.push({ x: 70, y: B - 430, w: 90, h: 46 });
  giantJellies.push({ x: 290, y: B - 650, amp: 45, period: 6.5 });
  giantJellies.push({ x: 140, y: B - 880, amp: 55, period: 6, phase: 0.5 });
  schools.push({ x: 340, y: B - 800, r: 90 });
  crates.push({ x: 300, y: B - 1080, w: 90, h: 46 });
  giantJellies.push({ x: 170, y: B - 1250, amp: 40, period: 7, phase: 0.3 });
  shrimps.push({ x: 225, y: B - 320 }, { x: 180, y: B - 540 }, { x: 230, y: B - 770 }, { x: 110, y: B - 1170 });
  // The rock at the garden's end (checkpoint): a slick spire under a grippy top.
  solids.push({ shape: GARDEN_ROCK, surface: 'SAFE_STICKY' }, G(GARDEN_ROCK.x + 30, GARDEN_ROCK.y + GARDEN_ROCK.h, 60, 220));

  const D = RIVER_EXTRA;
  // --- B. The shoal: rock spires in open water, little lights circling between them — every
  // light is a fish's lure, and every fish bites. A flash scatters them dark. ---
  const spire = (x: number, y: number, w: number): void =>
    void solids.push(S(x, y, w, 24), G(x + w / 2 - 12, y + 24, 24, 130));
  spire(130, 2010 + D, 80);
  spire(280, 1830 + D, 90);
  spire(120, 1650 + D, 80);
  spire(270, 1470 + D, 90);
  spire(150, 1310 + D, 80);
  spire(30, 1170 + D, 80);
  shoals.push({ x: 225, y: 1930 + D, rx: 150, ry: 70, count: 7, period: 8, seed: 1 });
  shoals.push({ x: 220, y: 1560 + D, rx: 160, ry: 80, count: 8, period: 7, seed: 2 });
  shoals.push({ x: 200, y: 1270 + D, rx: 140, ry: 60, count: 7, period: 6.5, seed: 3 });
  shrimps.push({ x: 225, y: 1740 + D }, { x: 330, y: 1380 + D });

  // --- C. The rock chimney: slick walls, small grippy knobs; one bad jump and it is all the way
  // down to its floor. You come in through a gap low on the left. ---
  const { x0, x1, floor, top } = CHIMNEY;
  solids.push(S(x0, floor, x1 - x0, 30));
  solids.push(G(-40, top, x0 + 40, floor - 120 - top));
  solids.push(G(x1, top, W + 40 - x1, floor + 30 - top));
  const knobL = (y: number): void => void solids.push(S(x0, y, 34, 16));
  const knobR = (y: number): void => void solids.push(S(x1 - 34, y, 34, 16));
  knobR(840 + D);
  knobL(680 + D);
  knobR(520 + D);
  solids.push(S(205, 370 + D, 40, 16));
  knobL(220 + D);
  knobR(60 + D);
  knobL(-100 + D);
  knobR(-260 + D);
  jellyfish.push({ x: 225, y: 600 + D, amp: 70, speed: 22 }, { x: 225, y: 120 + D, amp: 70, speed: 26 }, { x: 225, y: -180 + D, amp: 60, speed: 24 });
  shrimps.push({ x: 225, y: 450 + D }, { x: 225, y: -20 + D });
  lights.push({ x: x0 + 17, y: 222 + D, r: 40, strength: 0.5 }, { x: x1 - 17, y: -258 + D, r: 40, strength: 0.5 });

  // --- D. The river: above the chimney a heavy, salty current flows along the bottom of the
  // canyon and pulls everything sideways (+X). Seen turned: progress to the right, jellyfish
  // bobbing up and down, shelves that crack under the hero. ---
  solids.push({ shape: RIVER_LEDGE, surface: 'SAFE_STICKY' });
  // Ceiling (−X, slick rock) and floor (+X, slick silt) of the river bed.
  solids.push(G(RIVER_LEFT, RIVER.top, RIVER_CEILING_X - RIVER_LEFT, RIVER.bottom + 80 - RIVER.top), G(RIVER.floorX, RIVER.top, W + 40 - RIVER.floorX, RIVER.bottom - RIVER.top + 80));
  solids.push({ shape: RIVER_EXIT_SHELF, surface: 'SAFE_STICKY' });
  // The way in: a rotten wall across the whole way, above the ledge. Jump up, cling to it and it gives way; the hero drops back onto the ledge.
  crumbles.push({ id: 'river-gate-wall', shape: RIVER_GATE_WALL, holdS: 0.9, goneAbove: RIVER_LEDGE.y });
  // A long, hard river (plan 10 follow-up): a foothold every ~170 px from the landing shelf to the
  // exit chamber — jellies (domed bells that shed the hero, a sting on the whole underside, no ink
  // refill) and cracking shelves in a 2-1 rhythm. They get faster and wider the higher you go.
  // (Keep everything below the exit chamber: the hero falls there once the world is upright again.)
  const sideJelly = (x: number, y: number, amp: number, period: number, phase: number): void =>
    void giantJellies.push({ x, y, amp, period, phase, w: 110, side: true, slide: 70 });
  const shelf = (id: number, x: number, y: number, holdS: number): void =>
    void crumbles.push({ id: `river-shelf-${id}`, shape: rect(x, y, 14, 100), holdS, backS: 4 });
  // The plates over the ledge (and their crumbling wall) fill y = RIVER.bottom − 240 … −216 until the world has turned,
  // so nothing may bob there: a stepping shelf sits between the landing and the plates, the first jelly above them.
  shelf(0, 255, RIVER.bottom - 210, 0.9);
  const first = RIVER.bottom - 380;
  const last = -1985;
  const count = Math.round((first - last) / 170) + 1;
  const pitch = (first - last) / (count - 1);
  const jellyX = [230, 190, 215, 170];
  const shelfX = [270, 220, 260];
  let shelves = 0;
  let jellies = 0;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const y = first - pitch * i;
    if (i % 3 === 2) {
      shelf(++shelves, shelfX[shelves % shelfX.length], y - 50, 0.7 - 0.2 * t);
      if (shelves % 2 === 0) shrimps.push({ x: shelves % 4 === 0 ? 120 : 330, y: y - 20 });
    } else {
      // The first jelly is a little gentler.
      const k = i === 0 ? 0 : t;
      sideJelly(jellyX[jellies % jellyX.length], y, 70 + 40 * k, 3.9 - 1.3 * k, (jellies * 0.37) % 1);
      jellies++;
    }
  }

  // --- E. Out of the river: the living ladder up to the keel, small jellyfish on both sides. ---
  siphonophores.push({ x: 225, bottom: -2330, top: -2760, gap: 108, amp: 40, period: 5 });
  jellyfish.push({ x: 95, y: -2480, amp: 40, speed: 22 }, { x: 355, y: -2600, amp: 40, speed: 22 });
  shrimps.push({ x: 300, y: -2450 });
  // Silence before the wreck: a last jellyfish under the keel breach.
  giantJellies.push({ x: 225, y: -2830, amp: 25, period: 8, w: 110 });
}

// ================================================================================================
// SECTION 2 — THE WRECK OF THE ABYSS CONVOY (ABYSS_TOP → LEVEL_TOP)
// ================================================================================================

// --- D: bilge (KEEL_Y → DECK_BILGE) -------------------------------------------------------------
// The keel breach: two bottom plates sloping up from the keel to the hull sides, a gap between
// them at the keel. The first valve wheel opens the hatch to the engine room.

export const BREACH = { x0: 197, x1: 253, y: KEEL_Y };
{
  solids.push({ shape: capsule(HULL_L, BILGE_WALL_Y, 185, KEEL_Y, 12), surface: 'SAFE_STICKY' });
  solids.push({ shape: capsule(HULL_R, BILGE_WALL_Y, 265, KEEL_Y, 12), surface: 'SAFE_STICKY' });
  hull(DECK_BILGE, BILGE_WALL_Y);
  ledgeL(-3260, 110);
  ledgeR(-3420, 110);
  beam(190, -3540, 90);
  deck(DECK_BILGE, [[290, 90]], { id: 'hatch-bilge' });
  valves.push({ id: 'bilge', x: HULL_R - T.VALVE_R, y: -3540, door: 'hatch-bilge' });
  lamp(HULL_R - 8, -3540, true, 40);
  label('decal_eels', 225, -3160);
  decals.push({ kind: 'porthole', x: HULL_L + 8, y: -3400 }, { kind: 'porthole', x: HULL_R - 8, y: -3250 });
  shrimps.push({ x: 300, y: -3300 });
}

// --- D: engine room (DECK_BILGE → DECK_ENGINE) --------------------------------------------------
// The hatch comes up on the right. The engine block fills the middle: oily (slick) sides, a plate
// frame underneath — the way on is a crawlspace under the engine. An isopod crawls on the engine's
// top grating (land on its back), another one on the right wall (a flash chases it off).

const E = -2620;
export const ENGINE_TOP = -1500 + E;
/** The oily engine block filling the engine room (the art view draws it as such). */
export const ENGINE_BLOCK = rect(130, ENGINE_TOP + 20, 170, -1190 + E - (ENGINE_TOP + 20));
{
  hull(DECK_ENGINE, DECK_BILGE - DECK);
  solids.push({ shape: ENGINE_BLOCK, surface: 'NON_STICKY' });
  solids.push(S(130, -1190 + E, 170, 20));
  solids.push(S(130, ENGINE_TOP, 170, 20));
  solids.push(S(300, -1330 + E, HULL_R - 300, 26));
  ledgeL(-1300 + E, 50);
  ledgeL(-1460 + E, 50);
  isopodTop(150, 280, ENGINE_TOP, 0.2);
  ledgeR(-1700 + E, 120);
  ledgeL(-1900 + E, 120);
  isopods.push({ a: { x: HULL_R - T.ISOPOD_R, y: -2250 + E }, b: { x: HULL_R - T.ISOPOD_R, y: -1940 + E }, phase: 0.5, up: { x: -1, y: 0 } });
  beam(240, -2110 + E, 100);
  ledgeL(-2270 + E, 90);
  deck(DECK_ENGINE, [[50, 90]]);
  lamp(95, DECK_ENGINE + 14);
  label('decal_engineRoom', 225, -3760);
  decals.push({ kind: 'pipe', points: [HULL_L + 6, -3700, HULL_L + 6, -4500, 120, -4500], w: 6 });
  shrimps.push({ x: 215, y: -1100 + E }, { x: 330, y: -1880 + E });
}

// --- C: the ladder shaft (left) and the lower hold (right) --------------------------------------
// A bulkhead divides deck C: the narrow ladder shaft (x 40..160) is the way up; through portholes
// in the bulkhead the lower hold shows on the right — swinging hooks, jellyfish, the red lamp of a
// valve wheel at the bottom. The hold is reached from above (the hole in the junction floor).

const BULKHEAD_X = 160;
const BULKHEAD_W = 16;
/** The lower hold: inner faces of its walls. */
export const BAY = { x0: BULKHEAD_X + BULKHEAD_W, x1: HULL_R, top: DECK_JUNCTION, bottom: DECK_ENGINE - DECK };
/** The valve wheel at the bottom of the lower hold: it opens the bulkhead door of route 1. */
export const BAY_VALVE: Vec2 = { x: BAY.x0 + T.VALVE_R, y: -5250 };
{
  const top = DECK_JUNCTION;
  const bottom = DECK_ENGINE - DECK;
  // Left hull (grippy) and the bulkhead: its shaft face grippy, its hold face rusted and slick.
  solids.push(S(-40, top, 40 + HULL_L, bottom - top));
  solids.push(S(BULKHEAD_X, top, 8, bottom - top), G(BULKHEAD_X + 8, top, BULKHEAD_W - 8, bottom - top));
  // The hold's hull side: slick rusted plating (no sliding down the walls: the holds are the way).
  solids.push(G(HULL_R, top, W + 40 - HULL_R, bottom - top));
  decals.push({ kind: 'ribs', x: HULL_L, w: BULKHEAD_X - HULL_L, top, bottom });
  // The shaft: two rungs on the left wall.
  ledgeL(-5330, 40);
  ledgeL(-5700, 40);
  for (const y of [-5300, -5560, -5820]) decals.push({ kind: 'porthole', x: BULKHEAD_X + BULKHEAD_W / 2, y, r: 9 });
  label('decal_deckC', 100, -5150, 12);

  // The lower hold, from the hole in the junction floor down to the wheel.
  hooks.push({ id: 'bay-hook-1', pivot: { x: 255, y: DECK_JUNCTION }, length: 170, amp: 16, period: 3.2 });
  crumbles.push({ id: 'bay-catwalk', shape: rect(190, -5730, 90, 14), holdS: 0.9, backS: 5 });
  solids.push(S(250, -5560, 80, 18));
  isopodTop(262, 318, -5560, 0.3);
  hooks.push({ id: 'bay-hook-2', pivot: { x: 228, y: -5540 }, length: 160, amp: 18, period: 3.4, phase: 0.4 });
  jellyfish.push({ x: 300, y: -5430, amp: 35, speed: 22 });
  // The wheel's ledge against the bulkhead, an isopod crawling down the bulkhead toward it.
  solids.push(S(BAY.x0, -5200, 90, 18));
  valves.push({
    id: 'bay',
    x: BAY_VALVE.x,
    y: BAY_VALVE.y,
    door: 'door-bulkhead',
    holdS: 1.2,
  });
  isopods.push({ a: { x: BAY.x0 + T.ISOPOD_R, y: -5300 }, b: { x: BAY.x0 + T.ISOPOD_R, y: -5520 }, phase: 0.6, up: { x: 1, y: 0 } });
  lamp(BAY_VALVE.x + 12, BAY_VALVE.y - 26, true, 45);
  // The jellyfish soup at the bottom (falling far into it puts you back, 1 HP lost).
  jellyfish.push(
    { x: 235, y: -5085, amp: 12, speed: 10 },
    { x: 305, y: -5090, amp: 12, speed: 10, phase: 0.5 },
    { x: 375, y: -5085, amp: 12, speed: 10, phase: 0.25 },
  );
  // The crane lift: the wheel calls it; it carries the hero back up through the hole.
  platforms.push({ id: 'bay-lift', kind: 'lift', from: { x: 342, y: -5150 }, to: { x: 342, y: JUNCTION_FLOOR }, w: 64, h: 14, travel: 4.5 });
  label('decal_hold2', 300, -5960, 13);
  // The control pipe from the bulkhead door (route 1) down to the wheel: the only hint.
  decals.push({
    kind: 'pipe',
    points: [62, DECK_A, 62, JUNCTION_FLOOR - 14, 326, JUNCTION_FLOOR - 14, 326, DECK_JUNCTION + 10, BAY.x0 + 6, DECK_JUNCTION + 10, BAY.x0 + 6, BAY_VALVE.y - T.VALVE_R],
    w: 5,
  });
  shrimps.push({ x: 200, y: -5640 }, { x: 300, y: -5300 });
}

// --- B: the junction (DECK_JUNCTION → DECK_A) ---------------------------------------------------
// Three ways out. Left: a short ladder to the bulkhead door (shut until the wheel below is turned).
// Middle: through a porthole into the captain's cabin (a dead end: the log, an aquarium, shrimps).
// Right: the hole down into the lower hold.

export const JUNCTION_HOLE = { x: 330, w: HULL_R - 330 };
export const CABIN = { x0: 170, x1: 310, top: DECK_A, floor: -6380 };
export const CAPTAIN_LOG: Vec2 = { x: 270, y: -6470 };
/** The aquarium with the little octopus (views). */
export const AQUARIUM: Vec2 = { x: 205, y: -6455 };
{
  hull(DECK_A, DECK_JUNCTION - DECK);
  // The floor: the shaft opens on the left, the hole on the right.
  solids.push(S(BULKHEAD_X, JUNCTION_FLOOR, JUNCTION_HOLE.x - BULKHEAD_X, DECK));
  // Route 1: the ladder to the door.
  ledgeL(-6250, 70);
  lamp(95, DECK_A + 16, true, 40);
  label('decal_bulkhead3', 95, DECK_A + 40, 11);
  // Route 2: the captain's cabin, hanging from the ceiling, a narrow porthole in its floor.
  const holeX = 222;
  const holeW = 40;
  solids.push(S(CABIN.x0, CABIN.floor, holeX - CABIN.x0, 16), S(holeX + holeW, CABIN.floor, CABIN.x1 - holeX - holeW, 16));
  solids.push(S(CABIN.x0, CABIN.top, 12, CABIN.floor - CABIN.top), S(CABIN.x1 - 12, CABIN.top, 12, CABIN.floor - CABIN.top));
  beam(300, -6220, 70);
  label('decal_captainCabin', 240, CABIN.floor + 34, 10);
  shrimps.push({ x: 200, y: -6410 }, { x: 240, y: -6490 }, { x: 285, y: -6410 });
  // Route 3: the hole down.
  label('↓', JUNCTION_HOLE.x + JUNCTION_HOLE.w / 2, JUNCTION_FLOOR - 30, 16);
  deck(DECK_A, [[50, 90]], { id: 'door-bulkhead', style: 'wings' });
}

// --- A1: crew corridor (CREW_FLOOR → DECK_MESS) -------------------------------------------------
// The wreck starts to give: the hull tears open along a row of portholes, then the first strike.

const PORTHOLE_ROW: Vec2[] = [-6650, -6800, -6950, -7120].map((y) => ({ x: HULL_R - 6, y }));
/** Climbing above this cracks the hull and starts the escape (just past the bulkhead door). */
export const HULL_CRACK_Y = CREW_FLOOR - 80;
/** The tear up the right wall, past the portholes. */
export const HULL_CRACK = { from: { x: HULL_R - 22, y: CREW_FLOOR - 90 }, to: { x: HULL_R - 64, y: DECK_MESS + 60 } } as const;
/**
 * The wreck's hidden collapse clock (plan 11): seconds (Normal) each stretch gets before its decks
 * cave in — from the first strike to the stairwell, from the stairwell to the bridge, from the bridge
 * until the wreck rolls over, and from there along the lying stretch out onto the main deck. Never shown; felt through faster, harder strikes. Tune in playtests.
 */
export const COLLAPSE_S = { crew: 75, stairs: 160, bridge: 60, side: 90 } as const;
{
  hull(DECK_MESS, CREW_FLOOR);
  for (const p of PORTHOLE_ROW) decals.push({ kind: 'porthole', x: p.x, y: p.y, r: 13 });
  ledgeR(-6720, 100);
  ledgeL(-6900, 100);
  beam(250, -7080, 100);
  ledgeR(-7200, 80);
  plate(180, DECK_MESS, 150, 300);
  pipe(-6990, 'left', 230);
  deck(DECK_MESS, [[300, 90]], undefined, [200, 100]);
  label('decal_deckACrew', 225, CREW_FLOOR - 40, 11);
  lamp(345, DECK_MESS + 14);
  shrimps.push({ x: 160, y: -6800 });
}

// --- A2: the mess (MESS_FLOOR → DECK_STAIRS) ----------------------------------------------------
// Tables are grippy tops; a strike sends them sliding down the listing floor. Chairs fall.
{
  hull(DECK_STAIRS, MESS_FLOOR);
  platforms.push({ id: 'table-1', kind: 'lift', quake: true, from: { x: 250, y: -7480 }, to: { x: 140, y: -7510 }, w: 100, h: 14, travel: 0.9 });
  platforms.push({ id: 'table-2', kind: 'lift', quake: true, from: { x: 70, y: -7660 }, to: { x: 190, y: -7690 }, w: 100, h: 14, travel: 0.9 });
  ledgeR(-7700, 80);
  ledgeL(-7840, 90);
  plate(250, DECK_STAIRS, 150, 390);
  pipe(-7590, 'right', 220);
  rocks.push({ x: 110, y: DECK_STAIRS + 10, fall: 200, kind: 'scrap', onQuake: true });
  deck(DECK_STAIRS, [[60, 90]], undefined, [244, 56]);
  label('decal_mess', 225, MESS_FLOOR - 40);
  lamp(105, DECK_STAIRS + 14, true);
  shrimps.push({ x: 300, y: -7580 });
}

// --- A3: the stairwell (STAIRS_FLOOR → DECK_CORRIDOR) -------------------------------------------
// The stairs go up to the hatch — and collapse at the first strike. The way round: through a
// window in the partition, into a cabin, up its bunks and out through its broken ceiling.

export const STAIRS = capsule(HULL_L + 10, -8000, 285, -8330, 11);
const PARTITION_X = 300;
{
  hull(DECK_CORRIDOR, STAIRS_FLOOR);
  crumbles.push({ id: 'stairs', shape: STAIRS, quake: true, holdS: 99 });
  solids.push(S(200, -8480, 100, 16));
  // The partition with a window low in it; the cabin behind it with bunks.
  const winTop = -8190;
  const winBottom = -8110;
  solids.push(S(PARTITION_X, DECK_CORRIDOR, 16, winTop - DECK_CORRIDOR), S(PARTITION_X, winBottom, 16, STAIRS_FLOOR - winBottom));
  solids.push(S(330, -8000, 80, 14), S(330, -8250, 80, 14), S(330, -8480, 80, 14));
  label('decal_cabin7', 370, -8060, 10);
  rocks.push({ x: 240, y: DECK_CORRIDOR + 10, fall: 180, kind: 'scrap', onQuake: true });
  deck(DECK_CORRIDOR, [[120, 90], [330, 80]], undefined, [230, 80]);
  label('decal_stairwell', 160, STAIRS_FLOOR - 40, 11);
  lamp(165, DECK_CORRIDOR + 14);
  shrimps.push({ x: 370, y: -8360 });
}

// --- A4: corridor of bulkheads (CORRIDOR_FLOOR → DECK_CABINS) -----------------------------------
// The main corridor (left) is cut by three bulkheads that close and open in rhythm. The side
// column (right, through windows) is slower but safe: small ledges and an isopod.

const SIDE_X = 290;
{
  hull(DECK_CABINS, CORRIDOR_FLOOR);
  // Partition with an entry window low and an exit window high.
  solids.push(S(SIDE_X, -9640, 16, -8850 - -9640), S(SIDE_X, -8770, 16, CORRIDOR_FLOOR - -8770), S(SIDE_X, DECK_CABINS, 16, -9700 + 60 - DECK_CABINS));
  const bulkheads: [number, number, number][] = [
    [-9000, 140, 0],
    [-9250, 60, 1.3],
    [-9500, 170, 2.6],
  ];
  bulkheads.forEach(([y, gx, offset], i) => {
    if (gx > HULL_L) solids.push(S(HULL_L, y, gx - HULL_L, 18));
    if (gx + 90 < SIDE_X) solids.push(S(gx + 90, y, SIDE_X - gx - 90, 18));
    doors.push({
      id: `bulkhead-${i + 1}`,
      shape: rect(gx, y, 90, 18),
      surface: 'SAFE_STICKY',
      open: true,
      style: 'slide',
      cycle: { rest: 1.8, telegraph: 0.6, active: 1.6, recover: 0.3, offset },
    });
  });
  // The side column.
  for (const y of [-8930, -9130, -9330, -9530]) solids.push(S(HULL_R - 40, y, 40, 14));
  isopods.push({ a: { x: HULL_R - T.ISOPOD_R, y: -9050 }, b: { x: HULL_R - T.ISOPOD_R, y: -9450 }, phase: 0.2, up: { x: -1, y: 0 } });
  plate(140, DECK_CABINS, 130, 320);
  deck(DECK_CABINS, [[60, 140]]);
  label('decal_bulkheadCorridor', 160, CORRIDOR_FLOOR - 40, 11);
  lamp(130, DECK_CABINS + 14, true);
  shrimps.push({ x: 350, y: -9230 });
}

// --- A5: tilted cabins (CABINS_FLOOR → DECK_BRIDGE_FLOOR) ---------------------------------------
// The ship lists: slanted decks in switchbacks, isopods on them, a jellyfish drifting in through a
// hole in the hull. Strikes shake scrap off the ceilings; planks across the gaps crack.

const K = -5500;
export const TILTED: CapsuleShape[] = [
  capsule(HULL_L, -4420 + K, 315, -4535 + K),
  capsule(135, -4810 + K, HULL_R, -4695 + K),
  capsule(HULL_L, -4960 + K, 315, -5075 + K),
  capsule(135, -5340 + K, HULL_R, -5225 + K),
  capsule(HULL_L, -5490 + K, 315, -5605 + K),
];
{
  hull(DECK_BRIDGE_FLOOR, CABINS_FLOOR);
  for (const c of TILTED) solids.push({ shape: c, surface: 'SAFE_STICKY' });
  isopodOn(TILTED[1], 0.25, 0.75, true, 0.1);
  isopodOn(TILTED[2], 0.2, 0.7, false, 0.6);
  isopodOn(TILTED[3], 0.3, 0.8, true, 0.4);
  solids.push(H(HULL_R - 14, -5420 + K, 14, 70));
  jellyfish.push({ x: 225, y: -5420 + K, amp: 36, speed: 26 });
  // Cracking planks: shortcuts across two gaps (they come back after a while).
  crumbles.push({ id: 'plank-1', shape: rect(330, -10120, 70, 12), quake: true, backS: 6 });
  crumbles.push({ id: 'plank-2', shape: rect(50, -10650, 70, 12), quake: true, backS: 6 });
  plate(220, DECK_BRIDGE_FLOOR, 130, 160);
  pipe(-10500, 'right', 230);
  rocks.push({ x: 300, y: -10500, fall: 180, kind: 'scrap', onQuake: true });
  beam(245, -5680 + K, 80);
  deck(DECK_BRIDGE_FLOOR, [[60, 90]], undefined, [290, 90]);
  label('decal_officerCabins', 225, CABINS_FLOOR - 40, 11);
  lamp(HULL_R - 10, -10900, true);
  shrimps.push({ x: 200, y: -4610 + K }, { x: 110, y: -5560 + K });
}

// --- A6: the bridge (BRIDGE_FLOOR → DECK_BRIDGE_ROOF) -------------------------------------------
// The bridge windows face the open water above: two hard hits break them — out onto the main deck.

export const BRIDGE_WINDOWS = rect(160, DECK_BRIDGE_ROOF - DECK, 130, DECK);
{
  hull(DECK_BRIDGE_ROOF - DECK, BRIDGE_FLOOR);
  solids.push(S(290, -11550, HULL_R - 290, 30));
  ledgeL(-11730, 100);
  beam(225, -11880, 110, 20);
  solids.push(
    S(HULL_L, BRIDGE_WINDOWS.y, BRIDGE_WINDOWS.x - HULL_L, DECK),
    S(BRIDGE_WINDOWS.x + BRIDGE_WINDOWS.w, BRIDGE_WINDOWS.y, HULL_R - BRIDGE_WINDOWS.x - BRIDGE_WINDOWS.w, DECK),
  );
  breakables.push({ id: 'bridge-windows', shape: BRIDGE_WINDOWS, hits: 2 });
  rocks.push({ x: 90, y: DECK_BRIDGE_ROOF + 10, fall: 250, kind: 'scrap', onQuake: true });
  rocks.push({ x: 360, y: DECK_BRIDGE_ROOF + 10, fall: 420, kind: 'scrap', onQuake: true });
  label('decal_bridge', 225, BRIDGE_FLOOR - 40);
  lamp(225, DECK_BRIDGE_ROOF + 20, true, 70);
  shrimps.push({ x: 120, y: -11830 });
}

// --- The wreck on its side (SIDE_START → MAIN_DECK, plan 11 C) ----------------------------------
// Past the bridge roof the wreck rolls over and gravity pulls toward +X: the superstructure lies
// flat, seen as a side view (progress to the right, −X is the top of the screen). The right hull
// side is the floor, with two breaches into open water; pieces tear off the ceiling and fall across.
// At the far end the hero clings to a ledge, the wreck rights itself and they drop onto the plate
// that shuts beneath them, then climb out onto the main deck.

/** Progress along the lying stretch → world Y. */
const along = (u: number): number => SIDE_START - u;
/** A ledge of the lying stretch: a level foothold on screen, `len` long from `u` on. */
const sideLedge = (x: number, u: number, len = 90): RectShape => rect(x, along(u + len), 14, len);
export const SIDE_LEDGES: readonly RectShape[] = [
  sideLedge(300, 200),
  sideLedge(210, 500),
  sideLedge(290, 680, 80),
  sideLedge(180, 860),
  sideLedge(320, 1050, 100),
  sideLedge(230, 1240, 80),
  sideLedge(170, 1400),
  sideLedge(300, 1580),
  sideLedge(200, 1870),
  sideLedge(290, 2050, 80),
];
/** Where the roll-over catches the hero: on the bridge roof, beside the broken windows. */
export const SIDE_PERCH: Vec2 = { x: BRIDGE_WINDOWS.x - 40, y: SIDE_START - R };
/** The plate of the floor the hero drops onto when gravity turns. */
export const SIDE_LANDING = rect(HULL_R - 26, along(96), 26, 96);
/** The ledge at the far end: clinging to it rights the wreck. */
export const SIDE_EXIT = sideLedge(300, 2200, 120);
/** The window shuts behind the hero; the plate under the exit ledge shuts once the wreck is upright. */
export const SIDE_SEAL = BRIDGE_WINDOWS;
export const SIDE_EXIT_SEAL = rect(-40, MAIN_DECK + 350, W + 80, 20);
/** Floor breaches (progress from, to). */
export const SIDE_BREACHES: readonly (readonly [number, number])[] = [
  [560, 760],
  [1280, 1520],
];
/** Where pieces tear off the lying wreck: progress and plate width (0: a small piece). */
export const SIDE_FALLS: readonly (readonly [number, number])[] = [
  [150, 0],
  [340, 80],
  [460, 0],
  [640, 0],
  [800, 0],
  [1000, 70],
  [1190, 0],
  [1360, 0],
  [1520, 0],
  [1720, 70],
  [1830, 0],
  [2000, 0],
];
{
  const chamber = MAIN_DECK + 350;
  // The "ceiling" (−X) and the "floor" (+X) of the lying stretch: slick, the floor broken twice.
  solids.push(G(-40, chamber, 40 + HULL_L, SIDE_START - chamber));
  let from = 0;
  for (const [a, b] of SIDE_BREACHES) {
    solids.push(G(HULL_R, along(a), W + 40 - HULL_R, a - from));
    from = b;
  }
  solids.push(G(HULL_R, chamber, W + 40 - HULL_R, along(from) - chamber));
  decals.push({ kind: 'ribs', x: HULL_L, w: HULL_R - HULL_L, top: chamber, bottom: SIDE_START });
  solids.push({ shape: SIDE_LANDING, surface: 'SAFE_STICKY' }, { shape: SIDE_EXIT, surface: 'SAFE_STICKY' });
  for (const shape of SIDE_LEDGES) solids.push({ shape, surface: 'SAFE_STICKY' });
  // Lying bulkheads: walls across the way, rising from the floor or hanging from the ceiling.
  solids.push(S(260, along(420), HULL_R - 260, 16));
  solids.push(S(HULL_L, along(1060), 170 - HULL_L, 16));
  solids.push(S(230, along(1780), HULL_R - 230, 16));
  SIDE_FALLS.forEach(([u, w], i) =>
    rocks.push({ x: HULL_L + 6, y: along(u), side: true, fall: HULL_R - HULL_L - 36, w: w || undefined, warn: w ? 1.4 : undefined, delay: (i % 3) * 0.6, kind: 'scrap', onQuake: true }),
  );
  shrimps.push({ x: 230, y: along(600) }, { x: 150, y: along(1150) }, { x: 250, y: along(1950) });
  lamp(HULL_R - 10, along(45), true, 40);
  lamp(HULL_R - 10, along(900), true, 45);
  lamp(HULL_R - 10, along(1650), false, 45);
  // The chamber at the end, upright again: two ledges up to the hatch of the main deck.
  hull(MAIN_DECK, chamber);
  solids.push(S(HULL_L, MAIN_DECK + 230, 90, 18), S(HULL_R - 90, MAIN_DECK + 120, 90, 18));
  deck(MAIN_DECK + DECK, [[BRIDGE_WINDOWS.x, BRIDGE_WINDOWS.w]]);
  lamp(HULL_L + 20, MAIN_DECK + 260, false, 55);
}

// --- The main deck and the mast (MAIN_DECK → LEVEL_TOP) -----------------------------------------
// Open water above and on both sides: only the mast. Halfway up the moray coils round its foot: the
// mast leans to the left and holds, groaning, then the whole wreck topples over with it. Climb to its
// tip and jump to the probe of the depths hovering above it: a miss (or too slow) and the wreck
// crushes the hero.

export const MAST_BASE: Vec2 = { x: 380, y: MAIN_DECK };
/** Climbing above this (just past the first yard) starts the mast's fall. */
export const MAST_FALL_Y = MAIN_DECK - 380;
/**
 * The probe of the depths (the explorer seen in the far background of the whole level): it glides in
 * from the right when the mast starts to fall and hovers above the leaned mast's tip. Its back is
 * grippy: whoever lands on it is carried up toward the reef.
 */
export const RESCUE: RescueDef = {
  start: { x: 720, y: MAIN_DECK - 1180 },
  hover: { x: 85, y: MAIN_DECK - 1090 },
  rise: 1900,
  driftX: 235,
  approachS: 3,
  rideS: 8.5,
};
/** Seconds of the ride from boarding to the end of the level. */
export const RESCUE_RIDE_S = RESCUE.rideS ?? 8.5;
/** The coral reef far above the end of the ride (it glows in the distance while the probe rises). */
export const REEF_Y = LEVEL_TOP - 2300;
/** Hatch of the main deck: shut until the wreck is upright, shut again when the mast starts to fall. */
const BRIDGE_HATCH = rect(BRIDGE_WINDOWS.x, MAIN_DECK - 8, BRIDGE_WINDOWS.w, 8);
{
  // A deck house on the left to stand on (the checkpoint).
  solids.push(S(HULL_L, MAIN_DECK - 40, 60, 40));
  doors.push({ id: 'bridge-hatch', shape: BRIDGE_HATCH, surface: 'SAFE_STICKY', open: false, style: 'lid' });
  label('decal_mainDeck', 225, MAIN_DECK + 20, 11);
  lamp(MAST_BASE.x, MAIN_DECK - 960, true, 60);
  // Two shrimps beside the mast (Easy, Normal), one on Hard: a refill on the way up.
  shrimps.push({ x: 300, y: MAIN_DECK - 400 }, { x: 295, y: MAIN_DECK - 690, maxDifficulty: 1 });
}

// --- Checkpoints, darkness, level ---------------------------------------------------------------

const onTop = (x: number, top: number): Vec2 => ({ x, y: top - R });

/**
 * Worms (isopods) on the river's ceiling (−X): one on Easy, two on Normal, three on Hard. They crawl back and
 * forth along the rock; a sling against their back curls them up, a second hit sends the ball rolling and it
 * dies when it falls onto something. (The middle one is always there, the next ones add to it.)
 */
const WORM_X = RIVER_CEILING_X + T.ISOPOD_R;
const worm = (from: number, to: number, speed: number, minDifficulty: 0 | 1 | 2, phase: number): IsopodDef => ({
  a: { x: WORM_X, y: from },
  b: { x: WORM_X, y: to },
  speed,
  phase,
  up: { x: 1, y: 0 },
  minDifficulty,
});
const riverWorms: IsopodDef[] = [
  worm(RIVER.bottom - 650, RIVER.bottom - 1350, 60, 0, 0.1),
  worm(RIVER.bottom - 100, RIVER.bottom - 600, 70, 1, 0.5),
  worm(RIVER.bottom - 1500, RIVER.bottom - 2150, 80, 2, 0.8),
];
isopods.push(...riverWorms);

const checkpoints: CheckpointDef[] = [
  { id: 'start', spawn: sections[0].spawn, spawnNormal: UP, activateY: ABYSS_START },
  { id: 'cp-shoal', spawn: onTop(330, GARDEN_ROCK.y), spawnNormal: UP, activateY: GARDEN_ROCK.y },
  { id: 'cp-chimney', spawn: onTop(250, CHIMNEY.floor), spawnNormal: UP, activateY: CHIMNEY.floor },
  {
    id: 'cp-river',
    spawn: { x: RIVER_START_SHELF.x - R, y: RIVER_START_SHELF.y + 70 },
    spawnNormal: { x: -1, y: 0 },
    activateY: RIVER.bottom,
  },
  { id: 'cp-wreck', spawn: sections[1].spawn, spawnNormal: UP, activateY: -3260 },
  { id: 'cp-junction', spawn: onTop(240, JUNCTION_FLOOR), spawnNormal: UP, activateY: JUNCTION_FLOOR },
  { id: 'cp-crew', spawn: onTop(250, CREW_FLOOR), spawnNormal: UP, activateY: CREW_FLOOR },
  { id: 'cp-stairs', spawn: onTop(220, STAIRS_FLOOR), spawnNormal: UP, activateY: STAIRS_FLOOR },
  { id: 'cp-bridge', spawn: onTop(250, BRIDGE_FLOOR), spawnNormal: UP, activateY: BRIDGE_FLOOR },
  { id: 'cp-side', spawn: { x: SIDE_LANDING.x - R, y: SIDE_START - 56 }, spawnNormal: { x: -1, y: 0 }, activateY: SIDE_START - 12 },
  { id: 'cp-deck', spawn: onTop(70, MAIN_DECK - 40), spawnNormal: UP, activateY: MAIN_DECK - 40 },
];

// Closes behind the hero when the river turns the world, so there is no way back to the old orientation.
export const RIVER_SEAL = rect(RIVER_LEFT, RIVER.bottom + 6, 490 - RIVER_LEFT, 24);
// The way in is shut by rock plates over the ledge (the middle one crumbles); they break once the world is
// on its side. The landing shelf grows beside the ledge at that moment.
RIVER_GATE_SIDES.forEach((shape, i) => doors.push({ id: `river-gate-${i}`, shape, surface: 'NON_STICKY', style: 'slide' }));
doors.push({ id: 'river-shelf', shape: RIVER_START_SHELF, surface: 'SAFE_STICKY', open: true, style: 'slide' });
doors.push({ id: 'river-seal', shape: RIVER_SEAL, surface: 'NON_STICKY', open: true, style: 'slide' });
// The river's far end is walled off (a rock plate) until the world has turned back upright, so the
// exit shelf cannot be flown past; once it turns, the plate breaks open and a second plate grows
// under the shelf — there is no way back down into the river either.
export const RIVER_CAP = rect(RIVER_LEFT, RIVER.top - 24, 490 - RIVER_LEFT, 24);
export const RIVER_EXIT_SEAL = rect(RIVER_LEFT, RIVER_EXIT_SHELF.y + RIVER_EXIT_SHELF.h + 30, 490 - RIVER_LEFT, 24);
doors.push({ id: 'river-cap', shape: RIVER_CAP, surface: 'NON_STICKY', style: 'slide' });
doors.push({ id: 'river-exit-seal', shape: RIVER_EXIT_SEAL, surface: 'SAFE_STICKY', open: true, style: 'slide' });
doors.push({ id: 'side-seal', shape: SIDE_SEAL, surface: 'NON_STICKY', open: true, style: 'slide' });
doors.push({ id: 'side-exit-seal', shape: SIDE_EXIT_SEAL, surface: 'SAFE_STICKY', open: true, style: 'slide' });
doors.unshift({ id: 'abyss-valve', shape: ABYSS_VALVE, surface: 'SAFE_STICKY', open: true, style: 'lid' });

/** Real darkness (plan 09 §1): nearly black everywhere; the ink flash is how you look around. */
const darkness: DarknessStop[] = [
  { y: ABYSS_START, opacity: 0.93 },
  { y: ABYSS_START - 400, opacity: 0.97 },
  { y: RIVER.bottom, opacity: 0.96 },
  { y: KEEL_Y, opacity: 0.97 },
  { y: DECK_A, opacity: 0.96 },
  { y: MAIN_DECK, opacity: 0.96 },
  { y: LEVEL_TOP, opacity: 0.95 },
];

export const LEVEL2_MAP: LevelDef = {
  floorY: ABYSS_START + 60,
  topY: LEVEL_TOP,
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
  breakables,
  jellyfish,
  anglers,
  rocks,
  jets,
  isopods,
  hooks,
  valves,
  crumbles,
  platforms,
  lights,
  darkness,
  decals,
  giantJellies,
  crates,
  siphonophores,
  schools,
  shoals,
  quake: { period: 7, telegraph: 1.1, range: 650 },
  mast: {
    id: 'mast',
    base: MAST_BASE,
    length: 950,
    leanDeg: -19.7,
    yards: [
      { at: 260, half: 60 },
      { at: 520, half: 70 },
      { at: 760, half: 60 },
      { at: 930, half: 40 },
    ],
    fallDeg: -100,
    leanS: 3,
    holdS: 0.5,
    toppleS: 2.4,
    failFall: 360,
  },
  rescue: RESCUE,
  secrets: [{ id: 'captain-log', x: CAPTAIN_LOG.x, y: CAPTAIN_LOG.y }],
  abyss: [
    // Open water: the garden and the shoal; the ladder under the wreck (from the river's exit).
    { top: CHIMNEY.floor + 100, bottom: ABYSS_START + 400, fall: 420 },
    { top: ABYSS_TOP, bottom: RIVER.bottom, fall: 320 },
    // The river (sideways): sinking toward its floor brings you back to the last hold.
    // Sinking to the floor puts the hero back at the START of the river (on its landing shelf).
    {
      top: RIVER.top,
      bottom: RIVER.bottom + 40,
      fall: 0,
      side: true,
      deep: RIVER.floorX - 35,
      restartAt: { x: RIVER_START_SHELF.x - R, y: RIVER_START_SHELF.y + 70, normal: { x: -1, y: 0 } },
    },
    // The lying stretch: through a breach in the floor and you are back on the last ledge.
    { top: MAIN_DECK, bottom: SIDE_START, fall: 0, side: true, deep: HULL_R + 14 },
    // The lower hold: only sinking into the jellyfish soup under the wheel's ledge brings the hero back (a fall
    // past the hooks toward the wheel is the way, not a mistake).
    { top: JUNCTION_FLOOR - 30, bottom: BAY.bottom, fall: 0, deep: BAY.bottom - 60 },
  ],
};
