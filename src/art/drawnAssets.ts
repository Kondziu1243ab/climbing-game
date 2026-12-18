import { Graphics, Rectangle } from 'pixi.js';

/**
 * Hand-drawn replacements of the code-drawn art (plan 03, stage Q).
 *
 * A drawing is an SVG file in `assets/drawn/`, named after the texture key it replaces:
 * `assets/drawn/fauna/shrimp.svg` replaces `fauna/shrimp`. Adding the file is the whole swap: the
 * `TextureFactory` bakes the drawing instead of the code version, at the same resolution and anchor.
 *
 * Rules for a drawing (it is parsed by PixiJS `Graphics.svg()`, so it stays vector until baked):
 * - `viewBox` = the texture frame in drawing space, e.g. `viewBox="-23 -10 50 20"`; coordinates are
 *   the same as in the code version, so (0, 0) is the anchor and the swap does not move the element;
 * - only `path`, `rect`, `circle`, `ellipse`, `line`, `polygon`, `polyline`, `g`, gradients in `defs`,
 *   styling by attributes; no `transform`, `<style>`, `<text>`, `<image>`, masks or filters.
 */
const FILES = import.meta.glob<string>('../../assets/drawn/**/*.svg', { query: '?raw', import: 'default', eager: true });

/** Texture key of a drawing's file path (`…/assets/drawn/fauna/shrimp.svg` → `fauna/shrimp`). */
export function keyOfDrawnFile(path: string): string {
  return path.replace(/^.*assets\/drawn\//, '').replace(/\.svg$/, '');
}

/** The manifest: texture key → file of the drawing (relative to `assets/drawn/`). */
export const DRAWN_ASSETS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.keys(FILES).map((path) => [keyOfDrawnFile(path), `${keyOfDrawnFile(path)}.svg`]),
);

const MARKUP = new Map(Object.entries(FILES).map(([path, svg]) => [keyOfDrawnFile(path), svg]));

/** The frame a drawing declares in its `viewBox`, or null when it has none. */
export function parseViewBox(svg: string): Rectangle | null {
  const match = /<svg\b[^>]*\bviewBox\s*=\s*["']([^"']+)["']/i.exec(svg);
  if (!match) return null;
  const [x, y, width, height] = match[1].trim().split(/[\s,]+/).map(Number);
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return null;
  return new Rectangle(x, y, width, height);
}

/** How to draw `key` from its drawing (a builder for `TextureFactory`), or null while there is none. */
export function drawnSource(key: string): { build: () => Graphics; frame: Rectangle | null } | null {
  const svg = MARKUP.get(key);
  if (!svg) return null;
  return { build: () => new Graphics().svg(svg), frame: parseViewBox(svg) };
}

/** How many of `keys` already have a drawing. */
export function drawnCount(keys: readonly string[]): number {
  return keys.filter((key) => key in DRAWN_ASSETS).length;
}
