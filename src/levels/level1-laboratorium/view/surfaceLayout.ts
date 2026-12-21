import type { RectShape } from '../../../physics/types';

/**
 * Layout of the surface details (plan 03, J1), as pure functions: where fittings, seams, grip
 * mats, glass glints and the pad arrow go on a solid, and how a membrane breathes and squashes.
 * Everything follows the solid's long axis, so walls, shelves and posts get the same language.
 */

export interface Placement {
  x: number;
  y: number;
  /** Radians. */
  rotation: number;
}

export const PLATE_SPACING = 170;
export const PLATE_MIN_THICKNESS = 26;
export const GLINT_SPACING = 150;
/** Seal and bevel of a pane, which the gloss leaves free. */
export const GLASS_EDGE = 3;

const horizontal = (r: RectShape) => r.w >= r.h;

/** Evenly spread positions along a length, at most every `spacing` px, never at the very ends. */
export function spread(length: number, spacing: number, margin: number): number[] {
  const usable = length - margin * 2;
  if (usable <= 0) return length > 0 ? [length / 2] : [];
  const count = Math.max(1, Math.floor(usable / spacing) + 1);
  if (count === 1) return [length / 2];
  const step = usable / (count - 1);
  const out: number[] = [];
  for (let i = 0; i < count; i++) out.push(margin + i * step);
  return out;
}

/** Fittings set into thick steel, one per panel, centred across, rotated with the long axis. */
export function plates(r: RectShape): Placement[] {
  const along = horizontal(r) ? r.w : r.h;
  const across = horizontal(r) ? r.h : r.w;
  if (across < PLATE_MIN_THICKNESS || along < PLATE_SPACING * 0.6) return [];
  const rotation = horizontal(r) ? 0 : Math.PI / 2;
  return spread(along, PLATE_SPACING, PLATE_SPACING * 0.4).map((s) =>
    horizontal(r) ? { x: r.x + s, y: r.y + across / 2, rotation } : { x: r.x + across / 2, y: r.y + s, rotation },
  );
}

export const SEAM_MIN_LENGTH = 200;

export interface Seam extends Placement {
  /** Length of the seam across the solid (the texture is scaled to it). */
  length: number;
}

/**
 * Panel seams across long thick steel (plan 06, P2): the wall reads as bolted modules, one fitting
 * per panel, instead of one slab. A seam sits halfway between two neighbouring plates,
 * so it never cuts through one.
 */
export function seams(r: RectShape): Seam[] {
  const along = horizontal(r) ? r.w : r.h;
  const across = horizontal(r) ? r.h : r.w;
  if (along < SEAM_MIN_LENGTH) return [];
  const at = plates(r).map((p) => (horizontal(r) ? p.x : p.y));
  const length = across - 6;
  const rotation = horizontal(r) ? Math.PI / 2 : 0;
  const out: Seam[] = [];
  for (let i = 1; i < at.length; i++) {
    const m = (at[i - 1] + at[i]) / 2;
    out.push(horizontal(r) ? { x: m, y: r.y + across / 2, rotation, length } : { x: r.x + across / 2, y: m, rotation, length });
  }
  return out;
}

/** Inset of the wall shading from the solid's edge, so the lit rubber rim stays readable. */
export const SHADE_INSET = 3;

export interface WallShade {
  x: number;
  y: number;
  width: number;
  height: number;
  /** The side that turns away from the light (the channel and the lamps): it gets the dark. */
  dark: 'left' | 'right' | 'bottom';
}

/**
 * Shading across a thick steel solid (plan 06, etap 2): walls are lit from the channel and fall
 * into shadow toward the screen edge; thick floors and ceilings are lit from above. Thin shelves
 * and posts get none.
 */
export function wallShade(r: RectShape, worldWidth: number): WallShade | null {
  const across = horizontal(r) ? r.h : r.w;
  if (across < PLATE_MIN_THICKNESS) return null;
  const rect = { x: r.x + SHADE_INSET, y: r.y + SHADE_INSET, width: r.w - SHADE_INSET * 2, height: r.h - SHADE_INSET * 2 };
  if (horizontal(r)) return { ...rect, dark: 'bottom' };
  return { ...rect, dark: r.x + r.w / 2 < worldWidth / 2 ? 'left' : 'right' };
}

/**
 * Panels between seams, every other one a shade darker, so a long wall reads as separate bolted
 * plates (start and end along the solid's long axis, world px).
 */
export function darkPanels(r: RectShape): { from: number; to: number }[] {
  const cuts = seams(r).map((s) => (horizontal(r) ? s.x : s.y));
  if (!cuts.length) return [];
  const start = horizontal(r) ? r.x : r.y;
  const end = horizontal(r) ? r.x + r.w : r.y + r.h;
  const bounds = [start, ...cuts, end];
  const out: { from: number; to: number }[] = [];
  for (let i = 1; i < bounds.length - 1; i += 2) out.push({ from: bounds[i], to: bounds[i + 1] });
  return out;
}

/**
 * Soft contact shadow under a shelf (plan 06, P2): only thin horizontal solids hanging in the water
 * (posts and walls have none), centred under the bottom edge.
 */
export function shelfShadow(r: RectShape): { x: number; y: number; width: number } | null {
  if (!horizontal(r) || r.h > 40 || r.w < 24) return null;
  return { x: r.x + r.w / 2, y: r.y + r.h, width: r.w + 12 };
}

/** Gloss bands across a glass pane, each as wide as the pane's thickness (`length`), clear of its ends. */
export function glints(r: RectShape): (Placement & { length: number })[] {
  const along = horizontal(r) ? r.w : r.h;
  const across = (horizontal(r) ? r.h : r.w) - GLASS_EDGE * 2;
  // A band is about 1.5 times as long as the pane is thick.
  const margin = across * 0.8 + GLASS_EDGE;
  if (across <= 0 || along < margin * 2) return [];
  return spread(along, Math.max(GLINT_SPACING, across * 2.4), margin).map((s) =>
    horizontal(r) ? { x: r.x + s, y: r.y + r.h / 2, rotation: Math.PI / 2, length: across } : { x: r.x + r.w / 2, y: r.y + s, rotation: 0, length: across },
  );
}

/** The arrow on a membrane points along its launch direction (the surface normal by default). */
export function padArrow(r: RectShape, direction: { x: number; y: number } | undefined, worldWidth: number): Placement {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  let dir = direction;
  if (!dir) {
    // Default: up for a shelf, towards the channel centre for a post.
    dir = horizontal(r) ? { x: 0, y: -1 } : { x: cx < worldWidth / 2 ? 1 : -1, y: 0 };
  }
  return { x: cx, y: cy, rotation: Math.atan2(dir.y, dir.x) };
}

export const BREATH_PERIOD_S = 2.4;
export const BREATH_PX = 1.2;
/** How much of the thickness a full bounce squash takes away. */
export const SQUASH_DEPTH = 0.42;

/**
 * Size of a membrane: breathing at rest (thickness ±`BREATH_PX`) and a squash on a bounce
 * (`squash` 1 → 0): thinner across, a little longer along, as if the cushion gave way.
 */
export function padSize(r: RectShape, time: number, squash: number, phase = 0): { width: number; height: number } {
  const breath = Math.sin(((time + phase) / BREATH_PERIOD_S) * Math.PI * 2) * BREATH_PX;
  const across = horizontal(r) ? r.h : r.w;
  const along = horizontal(r) ? r.w : r.h;
  const a = Math.max(2, across * (1 - SQUASH_DEPTH * squash) + breath);
  const l = along * (1 + 0.06 * squash);
  return horizontal(r) ? { width: l, height: a } : { width: a, height: l };
}

/** Index of the detail chunk (`size` px of world Y) a point belongs to. */
export function chunkOf(y: number, size: number): number {
  return Math.floor(y / size);
}

/** A run of a solid's edge you can touch: the mat lies along it, `rotation` turns its +y into the solid. */
export interface GripRun {
  x: number;
  y: number;
  length: number;
  rotation: number;
}

/** Edges shorter than this get no mat. */
export const GRIP_MIN = 10;

/** `[from, to]` minus the given spans. */
export function subtractSpans(from: number, to: number, spans: readonly (readonly [number, number])[]): [number, number][] {
  let runs: [number, number][] = [[from, to]];
  for (const [a, b] of spans) {
    runs = runs.flatMap(([p, q]): [number, number][] => {
      if (b <= p || a >= q) return [[p, q]];
      const out: [number, number][] = [];
      if (a > p) out.push([p, a]);
      if (b < q) out.push([b, q]);
      return out;
    });
  }
  return runs;
}

/**
 * The parts of a solid's edges that face open water inside `world` (plan 12, F): what another solid
 * covers, or what looks out of the level, is no place to stick to, so it gets no mat.
 */
export function gripRuns(r: RectShape, others: readonly RectShape[], world: { left: number; right: number; top: number; bottom: number }): GripRun[] {
  const out: GripRun[] = [];
  const right = r.x + r.w;
  const bottom = r.y + r.h;
  const spansX = (y: number) => others.filter((o) => o !== r && o.y < y && o.y + o.h > y).map((o) => [o.x, o.x + o.w] as const);
  const spansY = (x: number) => others.filter((o) => o !== r && o.x < x && o.x + o.w > x).map((o) => [o.y, o.y + o.h] as const);
  const long = ([a, b]: [number, number]) => b - a >= GRIP_MIN;
  if (r.y > world.top) for (const [a, b] of subtractSpans(r.x, right, spansX(r.y - 1)).filter(long)) out.push({ x: a, y: r.y, length: b - a, rotation: 0 });
  if (bottom < world.bottom) for (const [a, b] of subtractSpans(r.x, right, spansX(bottom + 1)).filter(long)) out.push({ x: b, y: bottom, length: b - a, rotation: Math.PI });
  if (r.x > world.left) for (const [a, b] of subtractSpans(r.y, bottom, spansY(r.x - 1)).filter(long)) out.push({ x: r.x, y: b, length: b - a, rotation: -Math.PI / 2 });
  if (right < world.right) for (const [a, b] of subtractSpans(r.y, bottom, spansY(right + 1)).filter(long)) out.push({ x: right, y: a, length: b - a, rotation: Math.PI / 2 });
  return out;
}

/** Cuts a tall solid at the section borders, so each piece wears its own section's material. */
export function splitBySections(r: RectShape, sections: readonly { id: string; bottom: number; top: number }[]): { id: string; rect: RectShape }[] {
  const mid = r.y + r.h / 2;
  const at = (y: number) => (sections.find((s) => y <= s.bottom && y > s.top) ?? (sections.length ? (y > sections[0].bottom ? sections[0] : sections[sections.length - 1]) : undefined))?.id ?? '';
  if (horizontal(r)) return [{ id: at(mid), rect: r }];
  const cuts = sections.map((s) => s.top).filter((y) => y > r.y && y < r.y + r.h).sort((a, b) => a - b);
  const bounds = [r.y, ...cuts, r.y + r.h];
  return bounds.slice(1).map((end, i) => ({ id: at((bounds[i] + end) / 2), rect: { ...r, y: bounds[i], h: end - bounds[i] } }));
}
