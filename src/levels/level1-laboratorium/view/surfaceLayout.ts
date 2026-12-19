import type { RectShape } from '../../../physics/types';

/**
 * Layout of the surface details (plan 03, J1), as pure functions: where rivets, ribbed plates,
 * glass glints and the pad arrow go on a solid, and how a membrane breathes and squashes.
 * Everything follows the solid's long axis, so walls, shelves and posts get the same language.
 */

export interface Placement {
  x: number;
  y: number;
  /** Radians. */
  rotation: number;
}

export const RIVET_SPACING = 46;
export const RIVET_INSET = 5;
/** Below this thickness a solid gets one row of rivets along its middle. */
export const TWO_ROWS_FROM = 24;
export const PLATE_SPACING = 170;
export const PLATE_MIN_THICKNESS = 26;
export const GLINT_SPACING = 64;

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

/** Rivets along both long edges (one middle row on thin solids). */
export function rivets(r: RectShape): Placement[] {
  const along = horizontal(r) ? r.w : r.h;
  const across = horizontal(r) ? r.h : r.w;
  const rows = across >= TWO_ROWS_FROM ? [RIVET_INSET, across - RIVET_INSET] : [across / 2];
  const out: Placement[] = [];
  for (const s of spread(along, RIVET_SPACING, 12)) {
    for (const c of rows) out.push(horizontal(r) ? { x: r.x + s, y: r.y + c, rotation: 0 } : { x: r.x + c, y: r.y + s, rotation: 0 });
  }
  return out;
}

/** Ribbed plates on thick steel, centred across, rotated with the long axis. */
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
/** How many ribbed plates come before an access hatch (wall modules, plan 06 P2). */
export const HATCH_EVERY = 3;

export interface Seam extends Placement {
  /** Length of the seam across the solid (the texture is scaled to it). */
  length: number;
}

/**
 * Panel seams across long thick steel (plan 06, P2): the wall reads as bolted modules, one plate
 * (or hatch) per panel, instead of one slab. A seam sits halfway between two neighbouring plates,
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

/** Which module goes in a plate's place: every `HATCH_EVERY`-th (from the second) is a hatch. */
export function plateVariant(index: number): 'plate' | 'hatch' {
  return index % HATCH_EVERY === 1 ? 'hatch' : 'plate';
}

/**
 * Soft contact shadow under a shelf (plan 06, P2): only thin horizontal solids hanging in the water
 * (posts and walls have none), centred under the bottom edge.
 */
export function shelfShadow(r: RectShape): { x: number; y: number; width: number } | null {
  if (!horizontal(r) || r.h > 40 || r.w < 24) return null;
  return { x: r.x + r.w / 2, y: r.y + r.h, width: r.w + 12 };
}

/** Diagonal glints across a glass pane; the streak is scaled to fit the pane's thickness. */
export function glints(r: RectShape): (Placement & { length: number })[] {
  const along = horizontal(r) ? r.w : r.h;
  const across = horizontal(r) ? r.h : r.w;
  const length = Math.max(6, across - 6);
  return spread(along, GLINT_SPACING, 14).map((s, i) => {
    // Alternate a long and a short streak, so the gloss does not look stamped.
    const l = i % 2 === 0 ? length : length * 0.6;
    return horizontal(r)
      ? { x: r.x + s, y: r.y + across / 2, rotation: 0.5, length: l }
      : { x: r.x + across / 2, y: r.y + s, rotation: Math.PI / 2 + 0.5, length: l };
  });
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
