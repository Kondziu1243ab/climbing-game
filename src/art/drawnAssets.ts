import type { Texture } from 'pixi.js';

/**
 * Hand-drawn replacements of the code-drawn art (plan 03, stage Q; planned for the next big version).
 *
 * The manifest maps a texture key (the same key the `TextureFactory` bakes under) to the file of the
 * drawing. It is empty for now: the game uses the procedural art, and the Studio shows a placeholder
 * in "Drawn" mode. A drawing must keep the origin of the code version (anchor at the drawing origin).
 */
export const DRAWN_ASSETS: Readonly<Record<string, string>> = {};

/** The hand-drawn texture for `key`, or `null` while there is none. */
export function drawnTexture(key: string): Texture | null {
  void key;
  return null;
}

/** How many of `keys` already have a drawing. */
export function drawnCount(keys: readonly string[]): number {
  return keys.filter((key) => key in DRAWN_ASSETS).length;
}
