import type {
  CheckpointDef,
  DarknessStop,
  DepthStop,
  DoorDef,
  FallingRockDef,
  IsopodDef,
  JellyfishDef,
  LevelDef,
  LightDef,
  SectionDef,
  SolidDef,
  SwingHookDef,
  ValveWheelDef,
} from '../../../game/level/LevelDef';
import type { BreakableGlassDef } from '../../../game/hazards/BreakableGlass';
import { TRENCH_CONSTANTS as T } from '../../../game/hazards/trenchConstants';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { CapsuleShape, RectShape, Vec2 } from '../../../physics/types';

/**
 * Level 2 — Ocean Trench, rebuilt in three sections (plan 08). Greybox data.
 *
 * Section 1 — the Wreck of the ABYSS convoy (2000 → 1700 m): the station's supply ship stuck
 * upright in the trench, stern down. The climb goes room by room through its inside:
 *   1. Stern breach — the outflow pipe spits the hero into the torn stern; the first valve wheel.
 *   2. Engine room — a crawlspace under the engine (ceilings!), the first isopod, an open hatch.
 *   3. Cargo hold — racks on the left, ABYSS containers, crane hooks swinging on chains.
 *   4. Tilted cabins — the ship lists: slanted decks in switchbacks, isopods on the ceilings,
 *      a jellyfish drifting in through a hole in the hull.
 *   5. Bridge — the wreck starts to slide; break the skylight and get out before it sinks.
 * Sections 2 (the open abyss) and 3 (the moray's lair) come next (plan 08 §3–4).
 *
 * World X: 0..450, Y grows downward, the climb goes toward negative Y. Decks between rooms are
 * horizontal slabs with a hatch (an opening, sometimes closed by a door a valve wheel opens).
 */

const W = C.WORLD_WIDTH;
const R = C.PLAYER_PHYSICS_R;
const UP: Vec2 = { x: 0, y: -1 };

export type Level2SectionId = 'wreck';

/** Inner faces of the hull walls. */
export const HULL_L = 40;
export const HULL_R = 410;
/** Deck slab thickness. */
const DECK = 24;

/** Bottom faces (ceilings of the room below) of the decks between the rooms, bottom → top. */
export const DECK_STERN = -1000;
export const DECK_ENGINE = -2400;
export const DECK_HOLD = -4200;
export const DECK_CABINS = -5800;
/** The bridge's ceiling with the skylight (the way out). */
export const DECK_BRIDGE = -6560;
/** Top of the section (the open water above the wreck). */
const WRECK_TOP = -7000;

const sections: SectionDef[] = [{ id: 'wreck', bottom: 0, top: WRECK_TOP, spawn: { x: W / 2, y: -R }, spawnNormal: UP }];
const depth: DepthStop[] = [
  { y: 0, meters: 2000 },
  { y: WRECK_TOP, meters: 1700 },
];

// --- Helpers ----------------------------------------------------------------------

const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });
/** Hull plate with barnacles: SAFE_STICKY. */
const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });
/** Oily machinery, slick containers: NON_STICKY. */
const G = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'NON_STICKY' });
/** Torn, jagged hull edges: HAZARD. */
const H = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'HAZARD' });
/** A slanted deck (the ship lists): a sticky capsule from a to b. */
const capsule = (ax: number, ay: number, bx: number, by: number, r = 11): CapsuleShape => ({ kind: 'capsule', ax, ay, bx, by, r });

const solids: SolidDef[] = [];
const doors: DoorDef[] = [];
const shrimps: Vec2[] = [];
const lights: LightDef[] = [];
const rocks: FallingRockDef[] = [];
const isopods: IsopodDef[] = [];
const jellyfish: JellyfishDef[] = [];
const hooks: SwingHookDef[] = [];
const valves: ValveWheelDef[] = [];
const breakables: BreakableGlassDef[] = [];

/** Hull walls from `top` to `bottom`. */
function hull(top: number, bottom: number): void {
  solids.push(S(-40, top, 40 + HULL_L, bottom - top), S(HULL_R, top, W + 40 - HULL_R, bottom - top));
}

/**
 * A deck between two rooms: a slab whose bottom face is `bottom`, with a hatch opening from
 * `hatchX` to `hatchX + hatchW`. With `door`, the hatch is closed by that door (a valve opens it).
 */
function deck(bottom: number, hatchX: number, hatchW: number, door?: string): void {
  const y = bottom - DECK;
  if (hatchX > HULL_L) solids.push(S(HULL_L, y, hatchX - HULL_L, DECK));
  if (hatchX + hatchW < HULL_R) solids.push(S(hatchX + hatchW, y, HULL_R - hatchX - hatchW, DECK));
  if (door) doors.push({ id: door, shape: rect(hatchX, y, hatchW, DECK), surface: 'SAFE_STICKY', open: false, style: 'slide' });
  // An emergency lamp just under every hatch: the way out of a room is always lit.
  lights.push({ x: hatchX + hatchW / 2, y: bottom + 14, r: 70, strength: 0.75, blink: !!door });
}

/** A ledge on the left wall / the right wall (top face at `y`). */
const ledgeL = (y: number, w = 110): void => void solids.push(S(HULL_L, y, w, 18));
const ledgeR = (y: number, w = 110): void => void solids.push(S(HULL_R - w, y, w, 18));
/** A sticky beam or pipe in the room (centre x, top y). */
const beam = (cx: number, y: number, w = 100, h = 18): void => void solids.push(S(cx - w / 2, y, w, h));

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

// --- Room 1: Stern breach (0 → -1000) -----------------------------------------------------
// The ABYSS outflow pipe ends in a rip in the stern. Dark: the first ledges lie outside the hero's
// light (a shot lights them). Jagged edges of the rip on the right. The first valve wheel opens
// the hatch to the engine room.

/** The ABYSS exhaust valve under the start ledge (the intro slams it shut). */
export const ABYSS_VALVE = rect(165, 0, 120, 16);
/** The first ledge the hero cannot see from the start: the ink-flash tip points at it. */
export const FLASH_TIP_AT: Vec2 = { x: 330, y: -460 };

{
  solids.push(S(-40, 0, W + 80, 80));
  hull(DECK_STERN, 0);
  ledgeL(-240, 120);
  ledgeR(-450, 120);
  // The rip in the hull: jagged edges, and the water of the trench glimmering outside.
  solids.push(H(HULL_R - 18, -700, 18, 150));
  lights.push({ x: HULL_R - 4, y: -625, r: 60, strength: 0.5 });
  ledgeL(-660, 130);
  beam(225, -830, 110);
  deck(DECK_STERN, 290, 90, 'hatch-stern');
  valves.push({ id: 'stern', x: HULL_R - T.VALVE_R, y: -900, door: 'hatch-stern' });
  shrimps.push({ x: 300, y: -330 }, { x: 150, y: -770 });
}

// --- Room 2: Engine room (-1024 → -2400) --------------------------------------------------
// The hatch comes up on the right. The engine block fills the middle: its sides are oily
// (slick), but its frame underneath is plate — the way on is a crawlspace under the engine,
// along the ceiling, to the left side. An isopod crawls on top of the engine.

export const ENGINE_TOP = -1500;
{
  hull(DECK_ENGINE, DECK_STERN - DECK);
  // The engine on its frame: slick block, sticky frame under it and a grating on top.
  solids.push(G(130, ENGINE_TOP + 20, 170, -1190 - (ENGINE_TOP + 20)));
  solids.push(S(130, -1190, 170, 20));
  solids.push(S(130, ENGINE_TOP, 170, 20));
  // A pipe bundle over the right corridor: no way straight up on the right.
  solids.push(S(300, -1330, HULL_R - 300, 26));
  // Left corridor: ledges on the left wall.
  ledgeL(-1300, 50);
  ledgeL(-1460, 50);
  isopods.push({ a: { x: 150, y: ENGINE_TOP - T.ISOPOD_R }, b: { x: 280, y: ENGINE_TOP - T.ISOPOD_R }, phase: 0.2 });
  // Upper engine room: pipes and ledges up to the open hatch on the left.
  ledgeR(-1700, 120);
  ledgeL(-1900, 120);
  isopods.push({ a: { x: HULL_R - T.ISOPOD_R, y: -2250 }, b: { x: HULL_R - T.ISOPOD_R, y: -1940 }, phase: 0.5, up: { x: -1, y: 0 } });
  beam(240, -2110, 100);
  ledgeL(-2270, 90);
  deck(DECK_ENGINE, 100, 90);
  lights.push({ x: 215, y: -1120, r: 60, strength: 0.6, blink: true }, { x: 350, y: -1690, r: 70, strength: 0.6 });
  shrimps.push({ x: 215, y: -1100 }, { x: 330, y: -1880 });
}

// --- Room 3: Cargo hold (-2424 → -4200) ---------------------------------------------------
// A tall hold. Left: racks (sticky shelves) — until the rack has collapsed halfway up.
// Right: stacked ABYSS containers (slick sides, a sticky roof). The middle: crane hooks swinging
// on chains — the way across the collapsed stretch. Scrap falls from the crane rail. A valve
// wheel by the hatch to the cabins.

export const HOLD_FLOOR = DECK_ENGINE - DECK;
{
  // The hull: rusted, oily plating along the hooks' stretch (slick) — no climbing the walls past
  // the collapse, the hooks are the way across. Grippy below the racks' top and by the hatch.
  const slickL = { bottom: -3070, top: -4062 };
  const slickR = { bottom: -2820, top: -3862 };
  solids.push(
    S(-40, slickL.bottom, 40 + HULL_L, HOLD_FLOOR - slickL.bottom),
    G(-40, slickL.top, 40 + HULL_L, slickL.bottom - slickL.top),
    S(-40, DECK_HOLD, 40 + HULL_L, slickL.top - DECK_HOLD),
    S(HULL_R, slickR.bottom, W + 40 - HULL_R, HOLD_FLOOR - slickR.bottom),
    G(HULL_R, slickR.top, W + 40 - HULL_R, slickR.bottom - slickR.top),
    S(HULL_R, DECK_HOLD, W + 40 - HULL_R, slickR.top - DECK_HOLD),
  );
  // Containers on the right: two stacked, slick sides, the roof is grippy.
  solids.push(G(290, -2800, HULL_R - 290, HOLD_FLOOR - -2800));
  solids.push(S(290, -2820, HULL_R - 290, 20));
  // Racks on the left wall, up to the collapse.
  ledgeL(-2650, 110);
  ledgeL(-2860, 110);
  ledgeL(-3070, 120);
  // The collapsed rack: twisted, slick shelving.
  solids.push(G(HULL_L, -3400, 60, 18), G(HULL_L, -3560, 40, 18));
  // Crane hooks: a diagonal chain, each a long but easy shot from the one before.
  hooks.push({ id: 'hook-a', pivot: { x: 190, y: -3380 }, length: 180, amp: 34, period: 3.1, phase: 0 });
  hooks.push({ id: 'hook-b', pivot: { x: 295, y: -3600 }, length: 200, amp: 24, period: 3.4, phase: 0.35 });
  hooks.push({ id: 'hook-c', pivot: { x: 175, y: -3850 }, length: 200, amp: 30, period: 3.0, phase: 0.7 });
  // After the hooks: shelves on the right wall and the left one by the hatch.
  ledgeR(-3880, 120);
  ledgeL(-4080, 120);
  deck(DECK_HOLD, 60, 90, 'hatch-hold');
  valves.push({ id: 'hold', x: HULL_L + T.VALVE_R, y: -4140, door: 'hatch-hold' });
  // Scrap from the crane rail (never over the shelves you rest on).
  rocks.push({ x: 230, y: -3140, fall: 300, kind: 'scrap', offset: 0.4 });
  rocks.push({ x: 240, y: -3990, fall: 330, kind: 'scrap', offset: 1.6 });
  lights.push(
    { x: 190, y: -3380, r: 70, strength: 0.6 },
    { x: 295, y: -3600, r: 70, strength: 0.6, blink: true },
    { x: 175, y: -3850, r: 70, strength: 0.6 },
    { x: 350, y: -2830, r: 60, strength: 0.5 },
  );
  shrimps.push({ x: 340, y: -2470 }, { x: 245, y: -3310 }, { x: 240, y: -3540 }, { x: 235, y: -3790 });
}

// --- Room 4: Tilted cabins (-4224 → -5800) ------------------------------------------------
// The ship lists here: the cabin decks are slanted and run in switchbacks. Each slanted deck
// leaves a gap at one end; the way up goes along the wedge between two decks (on the lower one or
// under the upper one) to the next gap. Isopods crawl on the ceilings; a jellyfish has drifted in
// through a hole in the hull.

export const CABINS_FLOOR = DECK_HOLD - DECK;
/** The slanted decks, bottom → top (gaps alternate: right, left, right, left, right). */
export const TILTED: CapsuleShape[] = [
  capsule(HULL_L, -4420, 315, -4535),
  capsule(135, -4810, HULL_R, -4695),
  capsule(HULL_L, -4960, 315, -5075),
  capsule(135, -5340, HULL_R, -5225),
  capsule(HULL_L, -5490, 315, -5605),
];
{
  hull(DECK_CABINS, CABINS_FLOOR);
  for (const c of TILTED) solids.push({ shape: c, surface: 'SAFE_STICKY' });
  // Isopods on the ceilings (under the 2nd and 4th decks) and one on top of the 3rd.
  isopodOn(TILTED[1], 0.25, 0.75, true, 0.1);
  isopodOn(TILTED[2], 0.2, 0.7, false, 0.6);
  isopodOn(TILTED[3], 0.3, 0.8, true, 0.4);
  // The hole in the hull, and the jellyfish that drifted in through it.
  solids.push(H(HULL_R - 14, -5420, 14, 70));
  lights.push({ x: HULL_R - 6, y: -5385, r: 70, strength: 0.55 });
  jellyfish.push({ x: 225, y: -5420, amp: 36, speed: 26 });
  // A perch under the last hatch.
  beam(245, -5680, 80);
  deck(DECK_CABINS, 60, 90);
  lights.push({ x: 380, y: -4600, r: 60, strength: 0.5, blink: true }, { x: 80, y: -5150, r: 60, strength: 0.5 });
  shrimps.push({ x: 200, y: -4610 }, { x: 260, y: -5160 }, { x: 110, y: -5560 });
}

// --- Room 5: Bridge (-5824 → -6560) -------------------------------------------------------
// The bridge, bow up: the windows face the open water above. When the hero comes in, the wreck
// lurches and starts to slide — a countdown. Two hard hits break the skylight; out through it.

export const BRIDGE_FLOOR = DECK_CABINS - DECK;
/** The skylight in the bridge's ceiling (breakable, two hard hits from below). */
export const SKYLIGHT = rect(160, DECK_BRIDGE - DECK, 130, DECK);
/** Climbing above this starts the collapse (just inside the bridge). */
export const COLLAPSE_Y = BRIDGE_FLOOR - 60;
/** Flying above this (out through the broken skylight) ends the section. */
export const ESCAPE_Y = DECK_BRIDGE - DECK - 30;
{
  hull(DECK_BRIDGE - DECK, BRIDGE_FLOOR);
  // Consoles, a ledge, the chart table under the skylight.
  solids.push(S(290, -6050, HULL_R - 290, 30));
  ledgeL(-6230, 100);
  beam(225, -6380, 110, 20);
  // The ceiling around the skylight (the skylight itself is breakable glass).
  solids.push(S(HULL_L, SKYLIGHT.y, SKYLIGHT.x - HULL_L, DECK), S(SKYLIGHT.x + SKYLIGHT.w, SKYLIGHT.y, HULL_R - SKYLIGHT.x - SKYLIGHT.w, DECK));
  breakables.push({ id: 'skylight', shape: SKYLIGHT, hits: 2 });
  // Loose scrap shaken off the ceiling, not over the chart table.
  rocks.push({ x: 90, y: DECK_BRIDGE + 10, fall: 250, kind: 'scrap', offset: 0.8, rest: 1.8 });
  rocks.push({ x: 360, y: DECK_BRIDGE + 10, fall: 420, kind: 'scrap', offset: 2.0, rest: 1.8 });
  lights.push({ x: 225, y: DECK_BRIDGE + 20, r: 90, strength: 0.7, blink: true }, { x: 350, y: -6070, r: 60, strength: 0.6 });
  shrimps.push({ x: 120, y: -6330 });
}

// --- Checkpoints, darkness, level ----------------------------------------------------------

const onTop = (x: number, top: number): Vec2 => ({ x, y: top - R });

const checkpoints: CheckpointDef[] = [
  { id: 'start', spawn: sections[0].spawn, spawnNormal: UP, activateY: 0 },
  { id: 'cp-hold', spawn: onTop(300, HOLD_FLOOR), spawnNormal: UP, activateY: HOLD_FLOOR },
  { id: 'cp-cabins', spawn: onTop(260, CABINS_FLOOR), spawnNormal: UP, activateY: CABINS_FLOOR },
  { id: 'cp-bridge', spawn: onTop(250, BRIDGE_FLOOR), spawnNormal: UP, activateY: BRIDGE_FLOOR },
];

doors.unshift({ id: 'abyss-valve', shape: ABYSS_VALVE, surface: 'SAFE_STICKY', open: true, style: 'lid' });

/** Darkness by height (bottom → top): the station's glow fades below, the wreck is dark inside. */
const darkness: DarknessStop[] = [
  { y: 0, opacity: 0.72 },
  { y: -600, opacity: 0.8 },
  { y: HOLD_FLOOR, opacity: 0.8 },
  { y: -3000, opacity: 0.84 },
  { y: CABINS_FLOOR, opacity: 0.84 },
  { y: BRIDGE_FLOOR, opacity: 0.82 },
  { y: WRECK_TOP, opacity: 0.88 },
];

export const LEVEL2_MAP: LevelDef = {
  floorY: 60,
  topY: WRECK_TOP,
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
  rocks,
  isopods,
  hooks,
  valves,
  lights,
  darkness,
};
