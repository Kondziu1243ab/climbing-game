import { Container, Graphics, Rectangle, Texture, type Renderer } from 'pixi.js';
import { packShelves } from './atlasPacking';
import { drawnOversample, drawnSource } from './drawnAssets';

/** A baked texture and the render texture it was made from (both owned by the factory). */
interface Baked {
  source: Texture;
  texture: Texture;
}

/**
 * Logical size limit of one atlas. At resolution 2 that is 4096 device px, the safe maximum on
 * phone GPUs (plan 03 §2.1).
 */
const ATLAS_MAX = 2048;

export interface AtlasEntry {
  key: string;
  /** Draws the piece (usually a `Graphics`). The container is destroyed after baking; anything outside `frame` is clipped. */
  build: () => Container;
  /** Region of the piece's local space to capture (must enclose everything drawn, glow included). */
  frame: Rectangle;
}

/**
 * Bakes procedural vector art into textures (plan 03, H2, rule 4).
 *
 * Shapes are drawn once with `Graphics` and rendered to a texture; views then show them with
 * sprites moved by transforms, instead of redrawing `Graphics` every frame.
 * - `bake(key, build, frame?)`: one texture per piece (large or unique art, e.g. a wall chunk).
 * - `atlas(name, entries)`: many small pieces in one texture source, so their sprites batch.
 *
 * The factory owns every texture it makes: callers never destroy them, and must not call
 * `destroy(true)` on sprites that show them (that would destroy the shared source for everyone).
 * `release` / `releaseAll` free them.
 *
 * Hand-drawn replacements (`art/drawnAssets`): when `assets/drawn/<key>.svg` exists, that drawing is
 * baked instead of `build`, in the same frame, so the anchor and the size stay the same.
 */
export class TextureFactory {
  private readonly baked = new Map<string, Baked>();
  private readonly atlases = new Map<string, { source: Texture; pieces: Map<string, Texture>; oversampled: Map<string, Baked> }>();

  /** @param resolution texture resolution; defaults to the renderer's (crisp at the screen's DPR). */
  constructor(
    private readonly renderer: Renderer,
    private readonly resolution?: number,
  ) {}

  /** Number of GPU textures owned (one per bake, one per atlas). */
  public get count(): number {
    return this.baked.size + this.atlases.size;
  }

  public has(key: string): boolean {
    return this.baked.has(key) || this.atlases.has(key);
  }

  /**
   * The texture baked under `key` (cached after the first call; `build` is not called again).
   * Its default anchor sits on the drawing's origin, so a sprite at (x, y) shows the art exactly
   * where the `Graphics` would have drawn it at (x, y).
   */
  public bake(key: string, build: () => Container, frame?: Rectangle): Texture {
    const cached = this.baked.get(key);
    if (cached) return cached.texture;
    const drawn = drawnSource(key);
    const baked = drawn ? this.renderDrawn(drawn.build, frame ?? drawn.frame ?? undefined) : this.render(build, frame);
    this.baked.set(key, baked);
    return baked.texture;
  }

  /** A drawing, baked sharper than code art but within the GPU's texture size (`drawnOversample`). */
  private renderDrawn(build: () => Container, frame: Rectangle | undefined): Baked {
    const resolution = this.resolution ?? this.renderer.resolution;
    return this.render(build, frame, frame ? drawnOversample(frame, resolution) : 1);
  }

  private render(build: () => Container, frame: Rectangle | undefined, oversample = 1): Baked {
    const target = build();
    // `frame` must be a Rectangle instance (a plain object throws at runtime).
    const region = frame ?? target.getLocalBounds().rectangle.clone();
    const source = this.renderer.generateTexture({
      target,
      frame: region,
      resolution: (this.resolution ?? this.renderer.resolution) * oversample,
      antialias: true,
    });
    target.destroy({ children: true });
    const texture = new Texture({
      source: source.source,
      frame: new Rectangle(0, 0, source.frame.width, source.frame.height),
      defaultAnchor: anchorFor(region),
    });
    return { source, texture };
  }

  /**
   * Bakes all `entries` into one texture source and returns a texture per entry key.
   * Cached by `name`; asking again returns the same pieces.
   */
  public atlas(name: string, entries: readonly AtlasEntry[]): Map<string, Texture> {
    const cached = this.atlases.get(name);
    if (cached) return cached.pieces;

    // Hand-drawn pieces are baked on their own at a higher resolution; the rest share the atlas.
    const oversampled = new Map<string, Baked>();
    const packable: AtlasEntry[] = [];
    for (const entry of entries) {
      const drawn = drawnSource(entry.key);
      if (drawn) oversampled.set(entry.key, this.renderDrawn(drawn.build, entry.frame));
      else packable.push(entry);
    }

    const packed = packShelves(
      packable.map((e) => ({ key: e.key, width: e.frame.width, height: e.frame.height })),
      ATLAS_MAX,
      ATLAS_MAX,
    );
    const sheet = new Container();
    for (const entry of packable) {
      const slot = packed.rects.get(entry.key)!;
      const piece = entry.build();
      // The piece's frame origin lands on its slot.
      const holder = new Container();
      holder.position.set(slot.x - entry.frame.x, slot.y - entry.frame.y);
      holder.addChild(piece);
      // Clipped to its frame, so nothing drawn outside it bleeds into a neighbour's slot.
      const clip = new Graphics().rect(slot.x, slot.y, Math.ceil(entry.frame.width), Math.ceil(entry.frame.height)).fill({ color: 0xffffff });
      holder.mask = clip;
      sheet.addChild(clip, holder);
    }
    const source = this.renderer.generateTexture({
      target: sheet,
      frame: new Rectangle(0, 0, Math.max(1, packed.width), Math.max(1, packed.height)),
      resolution: this.resolution ?? this.renderer.resolution,
      antialias: true,
    });
    sheet.destroy({ children: true });

    const pieces = new Map<string, Texture>();
    for (const [key, baked] of oversampled) pieces.set(key, baked.texture);
    for (const entry of packable) {
      const slot = packed.rects.get(entry.key)!;
      pieces.set(
        entry.key,
        new Texture({
          source: source.source,
          frame: new Rectangle(slot.x, slot.y, Math.ceil(entry.frame.width), Math.ceil(entry.frame.height)),
          // Sprites placed at the drawing origin line up with where the piece was drawn.
          defaultAnchor: anchorFor(entry.frame),
        }),
      );
    }
    this.atlases.set(name, { source, pieces, oversampled });
    return pieces;
  }

  /** Frees one bake or one whole atlas. Sprites still showing it must be gone first. */
  public release(key: string): void {
    const baked = this.baked.get(key);
    if (baked) {
      baked.texture.destroy(false);
      baked.source.destroy(true);
      this.baked.delete(key);
    }
    const atlas = this.atlases.get(key);
    if (atlas) {
      for (const [pieceKey, piece] of atlas.pieces) {
        if (!atlas.oversampled.has(pieceKey)) piece.destroy(false);
      }
      for (const baked of atlas.oversampled.values()) {
        baked.texture.destroy(false);
        baked.source.destroy(true);
      }
      atlas.source.destroy(true);
      this.atlases.delete(key);
    }
  }

  /** Frees every key starting with `prefix` (e.g. a level's `lab/`), or everything. */
  public releaseAll(prefix = ''): void {
    for (const key of [...this.baked.keys(), ...this.atlases.keys()]) {
      if (key.startsWith(prefix)) this.release(key);
    }
  }
}

/** Anchor that puts the drawing's local (0, 0) at the sprite's position. */
export function anchorFor(frame: { x: number; y: number; width: number; height: number }): { x: number; y: number } {
  return {
    x: frame.width > 0 ? -frame.x / Math.ceil(frame.width) + 0 : 0,
    y: frame.height > 0 ? -frame.y / Math.ceil(frame.height) + 0 : 0,
  };
}
