import type { CheckpointDef, DarknessStop, LevelDef, SectionDef, SolidDef } from '../../../game/level/LevelDef';
import { onTop, rect, slick, sticky, UP } from '../../../game/level/mapKit';

/**
 * Level 3 — the Coral Reef (plan 13 §2). World X 0..450, Y = 0 at the bottom, the climb goes up.
 *
 * Skeleton (stage A): the five sections with their real heights, depths, darkness and checkpoints,
 * and plain ledges in between. The sections' own places and creatures replace the ledges in later
 * stages, one section at a time.
 */

/** Y of each section's bottom, and the top of the level. */
export const Y3 = { lair: 0, rocks: -3800, garden: -7000, currents: -13400, gate: -17000, top: -21000 } as const;

/** Inner faces of the walls per section. */
const WATER: Record<string, [number, number]> = {
  lair: [60, 390],
  rocks: [95, 355],
  garden: [45, 405],
  currents: [0, 450],
  gate: [20, 430],
};

/** Ledge tops of the checkpoints (the first one is the floor of the level). */
const CHECKPOINT_YS = [0, -1200, -2900, -3800, -5800, -7000, -9300, -11100, -13400, -16500, -17600, -19000];
const FINISH = rect(130, -20900, 190, 20);
const LEDGE_STEP = 200;
const LEDGE_W = 90;

const SECTIONS: SectionDef[] = [
  ['lair', Y3.lair, Y3.rocks] as const,
  ['rocks', Y3.rocks, Y3.garden] as const,
  ['garden', Y3.garden, Y3.currents] as const,
  ['currents', Y3.currents, Y3.gate] as const,
  ['gate', Y3.gate, Y3.top] as const,
].map(([id, bottom, top]) => ({ id, bottom, top, spawn: onTop(225, bottom), spawnNormal: UP }));

const CHECKPOINTS: CheckpointDef[] = CHECKPOINT_YS.map((y, i) => ({ id: `cp${i + 1}`, spawn: onTop(225, y), spawnNormal: UP, activateY: y }));

function waterAt(y: number): [number, number] {
  const section = SECTIONS.find((s) => y <= s.bottom && y > s.top) ?? SECTIONS[SECTIONS.length - 1];
  return WATER[section.id];
}

/** Middle landings at every checkpoint and section start, zig-zag ledges on the walls between them. */
function ledges(): SolidDef[] {
  const out: SolidDef[] = [];
  const landings = [...new Set([...CHECKPOINT_YS, ...SECTIONS.map((s) => s.bottom)])].sort((a, b) => b - a);
  let left = true;
  landings.forEach((from, i) => {
    if (from !== 0) out.push(sticky(175, from, 100, 20));
    const to = landings[i + 1] ?? FINISH.y;
    const n = Math.ceil((from - to) / LEDGE_STEP);
    for (let k = 1; k < n; k++) {
      const y = Math.round(from - ((from - to) * k) / n);
      const [l, r] = waterAt(y);
      out.push(sticky(left ? l : r - LEDGE_W, y, LEDGE_W, 20));
      left = !left;
    }
  });
  return out;
}

function walls(): SolidDef[] {
  return SECTIONS.flatMap((s) => {
    const [l, r] = WATER[s.id];
    const h = s.bottom - s.top;
    return [slick(-40, s.top, l + 40, h), slick(r, s.top, 490 - r, h)];
  });
}

/** Dark in the moray's lair, clearing at the window of the Crags, dark again behind the reef gate. */
const darkness: DarknessStop[] = [
  { y: 0, opacity: 0.93 },
  { y: Y3.rocks, opacity: 0.93 },
  { y: -5800, opacity: 0.85 },
  { y: -6900, opacity: 0 },
  { y: -16900, opacity: 0 },
  { y: -17600, opacity: 0.88 },
  { y: -20200, opacity: 0.88 },
  { y: -20900, opacity: 0.2 },
];

export const LEVEL3_MAP: LevelDef = {
  floorY: 60,
  topY: Y3.top,
  finish: FINISH,
  sections: SECTIONS,
  checkpoints: CHECKPOINTS,
  depth: [
    { y: 0, meters: 1350 },
    { y: Y3.rocks, meters: 1180 },
    { y: Y3.garden, meters: 1000 },
    { y: Y3.currents, meters: 650 },
    { y: Y3.gate, meters: 350 },
    { y: Y3.top, meters: 200 },
  ],
  shrimpRespawnS: null,
  solids: [sticky(-40, 0, 530, 80), ...walls(), ...ledges(), { shape: FINISH, surface: 'SAFE_STICKY' }, slick(-40, Y3.top - 40, 530, 40)],
  zones: [],
  enemies: [],
  pulsing: [],
  shrimps: [],
  darkness,
};
