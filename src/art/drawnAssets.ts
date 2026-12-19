import { Container, Rectangle, Sprite, Texture } from 'pixi.js';

/**
 * Hand-drawn replacements of the code-drawn art (plan 03, stage Q).
 *
 * A drawing is an SVG file in `assets/drawn/`, named after the texture key it replaces:
 * `assets/drawn/fauna/shrimp.svg` replaces `fauna/shrimp`. Adding the file is the whole swap.
 *
 * - The file's `viewBox` is the texture frame in drawing space (the same frame as the code version,
 *   so (0, 0) stays the anchor and the element does not move).
 * - The SVG is rasterised by the browser at its own size (`width`/`height` attributes) into a canvas,
 *   so filters, clips, gradients and `<use>` all work. `preloadDrawnAssets()` does this once, from
 *   the preloader; the factory then bakes it like any other piece.
 * - Until a drawing is loaded (or if it fails to load) its key falls back to the code version.
 */
/**
 * Extra resolution for baking a drawing (on top of the renderer's). The code art is vector at the
 * screen's density; a drawing is a bitmap, so it is baked sharper, to stay crisp at the Studio's 8×.
 */
export const DRAWN_OVERSAMPLE = 4;

/** Longest side of a texture in device px that every phone GPU takes (S20 FE and older). */
export const GPU_TEXTURE_MAX = 4096;

/**
 * Oversample for baking a drawing of `frame` at `resolution`: `DRAWN_OVERSAMPLE`, lowered so the
 * baked texture stays within `GPU_TEXTURE_MAX` device px (large drawings such as trusses or wall
 * modules would not fit at ×4), never below 1.
 */
export function drawnOversample(frame: { width: number; height: number }, resolution: number): number {
  const longest = Math.max(frame.width, frame.height, 1) * resolution;
  return Math.max(1, Math.min(DRAWN_OVERSAMPLE, GPU_TEXTURE_MAX / longest));
}

const ENABLED_KEY = 'ucieczka_z_glebin_drawn_assets';

/**
 * Whether drawings are used (Playground → Ustawienia → Grafika, saved on the device). Off: every
 * key keeps its code version, so the two looks can be compared on the phone. Default on.
 */
export function drawnAssetsEnabled(): boolean {
  try {
    return window.localStorage.getItem(ENABLED_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setDrawnAssetsEnabled(on: boolean): void {
  try {
    window.localStorage.setItem(ENABLED_KEY, on ? 'on' : 'off');
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

const RAW = import.meta.glob<string>('../../assets/drawn/**/*.svg', { query: '?raw', import: 'default', eager: true });
const URLS = import.meta.glob<string>('../../assets/drawn/**/*.svg', { query: '?url', import: 'default', eager: true });

/** Texture key of a drawing's file path (`…/assets/drawn/fauna/shrimp.svg` → `fauna/shrimp`). */
export function keyOfDrawnFile(path: string): string {
  return path.replace(/^.*assets\/drawn\//, '').replace(/\.svg$/, '');
}

/** The manifest: texture key → file of the drawing (relative to `assets/drawn/`). */
export const DRAWN_ASSETS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.keys(RAW).map((path) => [keyOfDrawnFile(path), `${keyOfDrawnFile(path)}.svg`]),
);

/** The frame a drawing declares in its `viewBox`, or null when it has none. */
export function parseViewBox(svg: string): Rectangle | null {
  const match = /<svg\b[^>]*\bviewBox\s*=\s*["']([^"']+)["']/i.exec(svg);
  if (!match) return null;
  const [x, y, width, height] = match[1].trim().split(/[\s,]+/).map(Number);
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) return null;
  return new Rectangle(x, y, width, height);
}

/** The frame of the drawing for `key` (from its viewBox), or null while there is none. */
export function drawnFrame(key: string): Rectangle | null {
  const path = Object.keys(RAW).find((p) => keyOfDrawnFile(p) === key);
  return path ? parseViewBox(RAW[path]) : null;
}

const loaded = new Map<string, Texture>();

/** Rasterises one SVG file at its own size (browser SVG rendering, full feature set). */
async function rasterize(url: string): Promise<Texture> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('no 2D canvas context');
  context.drawImage(image, 0, 0);
  return Texture.from(canvas);
}

/**
 * Loads every drawing as a texture (preloader step). A file that fails to load is skipped, so its
 * key keeps the code version. Safe to call again: loaded drawings are not loaded twice.
 */
export async function preloadDrawnAssets(): Promise<void> {
  if (!drawnAssetsEnabled()) return;
  await Promise.all(
    Object.keys(URLS).map(async (path) => {
      const key = keyOfDrawnFile(path);
      if (loaded.has(key)) return;
      try {
        loaded.set(key, await rasterize(URLS[path]));
      } catch (error) {
        console.warn(`Rysunek ${key} nie wczytał się, gra używa wersji z kodu.`, error);
      }
    }),
  );
}

/** The loaded drawing texture for `key`, or null while there is none. */
export function drawnTexture(key: string): Texture | null {
  return loaded.get(key) ?? null;
}

/**
 * How to draw `key` from its drawing, for `TextureFactory`: a builder that places the loaded texture
 * in the drawing's frame, and the frame itself. Null while the drawing is not loaded.
 */
export function drawnSource(key: string): { build: () => Container; frame: Rectangle | null } | null {
  const texture = drawnTexture(key);
  if (!texture) return null;
  const frame = drawnFrame(key);
  return {
    frame,
    build: () => {
      const container = new Container();
      // The drawing's viewBox is its frame: the texture is stretched to it, origin at the frame origin.
      const sprite = new Sprite({ texture, x: frame?.x ?? 0, y: frame?.y ?? 0 });
      if (frame) sprite.setSize(frame.width, frame.height);
      container.addChild(sprite);
      return container;
    },
  };
}

/** How many of `keys` already have a drawing. */
export function drawnCount(keys: readonly string[]): number {
  return keys.filter((key) => key in DRAWN_ASSETS).length;
}
