import type { LevelDef, SolidDef } from '../../../game/level/LevelDef';
import { membrane, rect, slick, sticky } from '../../../game/level/mapKit';
import type { Vec2 } from '../../../physics/types';

/** A part of the level: any of its lists. `join` puts the parts together. */
export type Piece = Partial<Omit<LevelDef, 'floorY' | 'topY' | 'finish' | 'sections' | 'checkpoints' | 'depth' | 'shrimpRespawnS'>>;

/** Lists are chained, the moray's lists too. */
export function join(...pieces: Piece[]): Piece {
  const out: Record<string, unknown> = {};
  for (const piece of pieces) {
    for (const [key, value] of Object.entries(piece)) {
      const had = out[key];
      if (had === undefined) out[key] = value;
      else if (Array.isArray(value)) out[key] = [...(had as unknown[]), ...value];
      else out[key] = join(had as Piece, value as Piece);
    }
  }
  return out as Piece;
}

/** Y of each section's bottom, and the top of the level. */
export const Y3 = { lair: 0, rocks: -4000, garden: -6800, currents: -13000, gate: -16500, top: -20500 } as const;

export const LEDGE_H = 20;
/** Rock reaches this far out of the 450 px channel. */
const OUT = 40;

export interface Pocket {
  side: 'left' | 'right';
  top: number;
  bottom: number;
  depth: number;
}

/** Both slick walls of a stretch, by their inner faces, with pockets cut into them. */
export function canyon(top: number, bottom: number, left: number, right: number, pockets: Pocket[] = []): SolidDef[] {
  const wall = (side: Pocket['side']): SolidDef[] => {
    const x0 = side === 'left' ? -OUT : right;
    const w = side === 'left' ? left + OUT : 450 + OUT - right;
    const cuts = pockets.filter((p) => p.side === side).sort((a, b) => b.bottom - a.bottom);
    const out: SolidDef[] = [];
    let from = bottom;
    for (const c of cuts) {
      out.push(slick(x0, c.bottom, w, from - c.bottom));
      out.push(slick(side === 'left' ? x0 : x0 + c.depth, c.top, w - c.depth, c.bottom - c.top));
      out.push(sticky(side === 'left' ? left - c.depth : right, c.bottom, c.depth, LEDGE_H));
      from = c.top;
    }
    out.push(slick(x0, top, w, from - top));
    return out;
  };
  return [...wall('left'), ...wall('right')];
}

/** A hold: left edge, top edge and width. */
export const ledge = (x: number, top: number, w = 90): SolidDef => sticky(x, top, w, LEDGE_H);

/** An anemone: throws the hero up. */
export const anemone = (x: number, top: number, w = 80): SolidDef => membrane(x, top, w, 16);

/** A sea urchin or a head of fire coral: hurts. */
export const urchin = (x: number, y: number, r = 15): SolidDef => ({ shape: { kind: 'circle', x, y, r }, surface: 'HAZARD' });

/** Shrimps by position. */
export const shrimps = (...points: [number, number][]): Vec2[] => points.map(([x, y]) => ({ x, y }));

export { rect };
