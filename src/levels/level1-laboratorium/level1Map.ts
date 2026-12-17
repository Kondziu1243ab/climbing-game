import type { CheckpointDef, DepthStop, LevelDef, SectionDef, SolidDef } from '../../game/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { RectShape, Vec2 } from '../../physics/types';

/**
 * Level 1 — Underwater Laboratory (3000 m → 2000 m), greybox data.
 * Sections follow `designs/level1-laboratorium/struktura-trasy-pacing-ekonomia.md`.
 *
 * Stage A of `implementation-plans/02-poziom1-laboratorium.md`: the shaft, sections,
 * depth milestones and checkpoints are real; the obstacles are a placeholder zig-zag of
 * sticky ledges that stage C replaces section by section.
 */

const W = C.WORLD_WIDTH;
const R = C.PLAYER_PHYSICS_R;
const UP: Vec2 = { x: 0, y: -1 };

export type Level1SectionId = 'quarantine' | 'aquariums' | 'filtration' | 'lockdown' | 'shaft';

interface SectionSpec {
  id: Level1SectionId;
  /** Length in world px (tuned for a 1.5–2 min clean run; target ~15 000 px in total). */
  height: number;
  /** Depth at the top of the section (story milestone). */
  depthTop: number;
}

/** Bottom → top. Depth milestones from the level narrative doc. */
const SECTION_SPECS: SectionSpec[] = [
  { id: 'quarantine', height: 1800, depthTop: 2850 },
  { id: 'aquariums', height: 3000, depthTop: 2600 },
  { id: 'filtration', height: 3000, depthTop: 2350 },
  { id: 'lockdown', height: 2200, depthTop: 2180 },
  { id: 'shaft', height: 2400, depthTop: 2000 },
];

const START_DEPTH_M = 3000;
/** Height of the landing ledge each section starts on. */
const LANDING_Y_OFFSET = 40;

function rect(x: number, y: number, w: number, h: number): RectShape {
  return { kind: 'rect', x, y, w, h };
}

const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: rect(x, y, w, h), surface: 'SAFE_STICKY' });

/** Spawn point standing on top of a ledge whose top edge is at `ledgeTop`. */
function onTop(x: number, ledgeTop: number): Vec2 {
  return { x, y: ledgeTop - R };
}

// --- Section layout -----------------------------------------------------------

const sections: SectionDef[] = [];
const depth: DepthStop[] = [{ y: 0, meters: START_DEPTH_M }];
{
  let bottom = 0;
  for (const spec of SECTION_SPECS) {
    const top = bottom - spec.height;
    // The level starts on the floor; later sections start on a central landing ledge.
    const spawn = bottom === 0 ? onTop(W / 2, 0) : onTop(W / 2, bottom - LANDING_Y_OFFSET);
    sections.push({ id: spec.id, bottom, top, spawn, spawnNormal: UP });
    depth.push({ y: top, meters: spec.depthTop });
    bottom = top;
  }
}

const TOP_Y = sections[sections.length - 1].top;
const sectionById = (id: Level1SectionId): SectionDef => sections.find((s) => s.id === id)!;

/** Placeholder valve platform near the top of the shaft (stage D turns it into the purge valve). */
const FINISH = rect(130, TOP_Y + 160, 190, 24);

// --- Geometry -----------------------------------------------------------------

/** Placeholder: alternating sticky ledges between `bottom` and `top`. */
function zigzag(bottom: number, top: number, startLeft: boolean): SolidDef[] {
  const solids: SolidDef[] = [];
  let left = startLeft;
  for (let y = bottom - 300; y > top + 160; y -= 260) {
    solids.push(left ? S(0, y, 140, 20) : S(W - 140, y, 140, 20));
    left = !left;
  }
  return solids;
}

const solids: SolidDef[] = [
  // Floor and sticky side walls along the whole shaft
  S(-40, 0, W + 80, 80),
  S(-40, TOP_Y, 40, -TOP_Y),
  S(W, TOP_Y, 40, -TOP_Y),
  // Ceiling above the valve
  S(-40, TOP_Y - 40, W + 80, 40),
  { shape: FINISH, surface: 'SAFE_STICKY' },
];

sections.forEach((section, i) => {
  if (i > 0) solids.push(S(150, section.bottom - LANDING_Y_OFFSET, 150, 20));
  solids.push(...zigzag(section.bottom - (i > 0 ? LANDING_Y_OFFSET : 0), section.top, i % 2 === 0));
});

// --- Checkpoints ----------------------------------------------------------------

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
  zones: [],
  enemies: [],
  pulsing: [],
  shrimps: [],
};
