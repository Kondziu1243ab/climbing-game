import type { SolidDef, StreamDef } from '../../../game/level/LevelDef';
import { slick } from '../../../game/level/mapKit';
import { canyon, ledge, shrimps, urchin, type Piece } from './pieces';

/**
 * 4. The River (−13000 → −16500): two currents side by side, a reef with windows between them.
 * Urchins plug one current or the other, so the hero has to leap through a window into the free one.
 * Two ledges to rest on; an urchin's sting puts the hero back on the last one. Then a quiet lagoon.
 */

export const CP9_Y = -13030;
export const CP10_Y = -16080;

/** Middles of the two channels. */
export const LANES = { left: 120, right: 330 } as const;
type Lane = keyof typeof LANES;

/** Big enough to plug a channel: there is no way past one. */
export const RIVER_URCHIN_R = 58;
/** A window in the middle reef, from the y of its urchin down to the window's sill and up to its top. */
export const WINDOW = { sill: 270, top: 80 } as const;

/** The ledges inside the river, bottom first. */
export const RIVER_LEDGES = [
  { x: 165, y: -14150, w: 120 },
  { x: 165, y: -15330, w: 120 },
];

/** One stretch of the river: from a ledge up to the next one. */
export interface Stretch {
  /** Where the currents start and where they turn in over the ledge at the end. */
  from: number;
  to: number;
  speed: number;
  urchins: { lane: Lane; y: number }[];
}

export const STRETCHES: Stretch[] = [
  { from: -13110, to: -14150, speed: 230, urchins: [{ lane: 'left', y: -13560 }, { lane: 'right', y: -13900 }] },
  {
    from: -14270,
    to: -15330,
    speed: 250,
    urchins: [{ lane: 'right', y: -14640 }, { lane: 'left', y: -14910 }, { lane: 'right', y: -15180 }],
  },
  { from: -15450, to: CP10_Y, speed: 280, urchins: [{ lane: 'left', y: -15690 }, { lane: 'right', y: -15960 }] },
];

const current = (s: Stretch, lane: Lane): StreamDef => {
  const x = LANES[lane];
  const inward = lane === 'left' ? 1 : -1;
  return {
    speed: s.speed,
    points: [
      { x, y: s.from },
      { x, y: s.to + 20 },
      { x: x + inward * 40, y: s.to - 70 },
      { x: x + inward * 70, y: s.to - 90 },
    ],
  };
};

export const STREAMS: StreamDef[] = STRETCHES.flatMap((s) => [current(s, 'left'), current(s, 'right')]);

/** The middle reef of a stretch: slick rock with a window below each urchin. */
function reef(s: Stretch): SolidDef[] {
  const out: SolidDef[] = [];
  let bottom = s.from - 80;
  for (const u of s.urchins) {
    const sill = u.y + WINDOW.sill;
    if (sill < bottom) out.push(slick(200, sill, 50, bottom - sill));
    bottom = Math.min(bottom, u.y + WINDOW.top);
  }
  const end = s.to + 90;
  if (end < bottom) out.push(slick(200, end, 50, bottom - end));
  return out;
}

export const CURRENTS: Piece = {
  solids: [
    ...canyon(-16500, -13000, 0, 450),
    // The river runs between two narrower walls
    slick(0, -16000, 40, 2900),
    slick(410, -16000, 40, 2900),
    ...STRETCHES.flatMap(reef),
    ...STRETCHES.flatMap((s) => s.urchins.map((u) => urchin(LANES[u.lane], u.y, RIVER_URCHIN_R))),
    ledge(40, CP9_Y, 140),
    ...RIVER_LEDGES.map((l) => ledge(l.x, l.y, l.w)),

    // 4C: the lagoon
    ledge(165, CP10_Y, 120),
    ledge(350, -16240, 100),
    ledge(0, -16410, 100),
  ],
  streams: STREAMS,
  abyss: [{ top: -16100, bottom: CP9_Y + 20, fall: 520 }],
  shrimps: shrimps([330, -13640], [120, -14720], [330, -15000], [120, -15840], [225, -14420]),
};
