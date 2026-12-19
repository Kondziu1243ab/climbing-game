import { Container, NineSliceSprite, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { SURFACE_SLICE, surfaceTextures, type SurfaceTextures } from '../art/surfaceTextures';
import { SURFACE_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { LevelDef, SolidDef } from '../../../game/level/LevelDef';
import type { Collider, RectShape, Shape } from '../../../physics/types';
import type { SurfacesArt } from '../../../render/contracts/surfacesArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { chunkOf, darkPanels, glints, padArrow, padSize, plateVariant, plates, rivets, seams, shelfShadow, spread, SHADE_INSET, wallShade, type WallShade } from './surfaceLayout';

/** World px of Y per detail chunk (rivets, plates, glints): one visibility switch per chunk. */
const CHUNK_PX = 512;
const GLINT_TEXTURE_LENGTH = 32;
/** Lengths of the textures scaled to a solid (`surface/seam`, `surface/shadow`). */
const SEAM_TEXTURE_LENGTH = 40;
const SHADOW_TEXTURE_WIDTH = 40;

interface Body {
  view: Container;
  top: number;
  bottom: number;
}

interface Pad {
  shape: Shape;
  rect: RectShape;
  body: NineSliceSprite;
  arrow: Sprite;
  state: { squash: number };
  phase: number;
}

/**
 * Lab surfaces in their art look (plan 03, J1, §3.2): every solid is a `NineSliceSprite` from the
 * `surfaces` atlas (sized by `width`/`height`, never `scale`), with rivets, ribbed plates and glass
 * glints as sprites of the same atlas, so the whole layer batches into one or two draw calls.
 *
 * Static parts are grouped in `CHUNK_PX` bands switched by the camera band (no `cacheAsTexture`:
 * the sprites already batch, and caching a 16 000 px tall level at DPR 2 would cost far more GPU
 * memory than it saves). Membranes breathe at rest and squash on a bounce (world clock).
 */
export class LabSurfacesView implements SurfacesArt {
  public readonly container = new Container({ label: 'lab-surfaces' });
  private readonly shadowsLayer = new Container({ label: 'shadows' });
  private readonly bodiesLayer = new Container({ label: 'bodies' });
  private readonly detailsLayer = new Container({ label: 'details' });
  private readonly padsLayer = new Container({ label: 'pads' });
  private readonly bodies: Body[] = [];
  private readonly chunks = new Map<number, Container>();
  private readonly pads: Pad[] = [];
  private readonly tex: SurfaceTextures;
  private time = 0;

  constructor(
    level: LevelDef,
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly worldWidth: number,
  ) {
    this.tex = surfaceTextures(textures);
    for (const solid of level.solids) {
      if (solid.shape.kind !== 'rect') continue; // The lab has rect solids only (greybox draws the rest).
      if (solid.surface === 'BOUNCE_PAD') this.addPad(solid, solid.shape);
      else this.addSolid(solid, solid.shape);
    }
    this.detailsLayer.addChild(...[...this.chunks.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c));
    this.container.addChild(this.shadowsLayer, this.bodiesLayer, this.detailsLayer, this.padsLayer);
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    for (const body of this.bodies) body.view.visible = inBand(band, body.top, body.bottom);
    for (const [index, chunk] of this.chunks) chunk.visible = inBand(band, index * CHUNK_PX, (index + 1) * CHUNK_PX);
    for (const pad of this.pads) {
      const on = inBand(band, pad.rect.y, pad.rect.y + pad.rect.h);
      pad.body.visible = on;
      pad.arrow.visible = on;
      if (!on) continue;
      const size = padSize(pad.rect, this.time, pad.state.squash, pad.phase);
      pad.body.setSize(size.width, size.height);
      pad.arrow.alpha = 0.7 + 0.2 * Math.sin(((this.time + pad.phase) / 2.4) * Math.PI * 2);
    }
  }

  /** A bounce: the cushion gives way and springs back past its rest size. */
  public pulsePad(collider: Collider): void {
    const pad = this.pads.find((p) => p.shape === collider.shape);
    if (!pad) return;
    this.clock.fromTo(pad.state, { squash: 1 }, { squash: 0, duration: 0.6, ease: 'elastic.out(1, 0.35)', overwrite: true });
  }

  public reset(): void {
    for (const pad of this.pads) pad.state.squash = 0;
  }

  public destroy(): void {
    // The textures belong to the factory's atlas: never destroy them with the sprites.
    this.container.destroy({ children: true });
  }

  private chunk(y: number): Container {
    const index = chunkOf(y, CHUNK_PX);
    let c = this.chunks.get(index);
    if (!c) {
      c = new Container();
      this.chunks.set(index, c);
    }
    return c;
  }

  private detail(texture: Sprite['texture'], x: number, y: number, rotation = 0, scaleY = 1, alpha = 1, scaleX = 1): Sprite {
    const s = new Sprite({ texture, anchor: 0.5, x, y, rotation, alpha });
    if (scaleY !== 1) s.scale.y = scaleY;
    if (scaleX !== 1) s.scale.x = scaleX;
    this.chunk(y).addChild(s);
    return s;
  }

  private addSolid(solid: SolidDef, r: RectShape): void {
    const body = new NineSliceSprite({
      texture: this.tex.body[solid.surface],
      leftWidth: SURFACE_SLICE,
      topHeight: SURFACE_SLICE,
      rightWidth: SURFACE_SLICE,
      bottomHeight: SURFACE_SLICE,
      width: r.w,
      height: r.h,
    });
    body.position.set(r.x, r.y);
    let view: Container = body;
    if (solid.surface === 'HAZARD') {
      // Safety stripes inside the red frame (a few hazard blocks at most: tiling does not batch).
      const group = new Container();
      const inset = 3;
      const stripes = new TilingSprite({ texture: this.tex.stripes, width: Math.max(1, r.w - inset * 2), height: Math.max(1, r.h - inset * 2) });
      stripes.position.set(r.x + inset, r.y + inset);
      stripes.alpha = 0.85;
      group.addChild(body, stripes);
      view = group;
    }
    this.bodiesLayer.addChild(view);
    this.bodies.push({ view, top: r.y, bottom: r.y + r.h });

    const shadow = shelfShadow(r);
    if (shadow) {
      const s = new Sprite({ texture: this.tex.shadow, x: shadow.x, y: shadow.y });
      s.scale.x = shadow.width / SHADOW_TEXTURE_WIDTH;
      // In the bodies' visibility switch: the shadow shows and hides with its shelf.
      const group = new Container();
      group.addChild(s);
      this.shadowsLayer.addChild(group);
      this.bodies.push({ view: group, top: r.y, bottom: r.y + r.h + 16 });
    }

    if (solid.surface === 'SAFE_STICKY') {
      this.addShading(r);
      for (const p of seams(r)) this.detail(this.tex.seam, p.x, p.y, p.rotation, 1, 1, p.length / SEAM_TEXTURE_LENGTH);
      plates(r).forEach((p, i) => this.detail(plateVariant(i) === 'hatch' ? this.tex.hatch : this.tex.plate, p.x, p.y, p.rotation));
      for (const p of rivets(r)) this.detail(this.tex.rivet, p.x, p.y);
    } else if (solid.surface === 'NON_STICKY') {
      for (const p of glints(r)) this.detail(this.tex.glint, p.x, p.y, p.rotation, p.length / GLINT_TEXTURE_LENGTH);
      // A few droplets, placed by a fixed pattern so the look is the same on every run.
      const horizontal = r.w >= r.h;
      const along = horizontal ? r.w : r.h;
      const across = horizontal ? r.h : r.w;
      spread(along, 37, 8).forEach((s, i) => {
        const c = across * (0.3 + 0.4 * (((i * 7) % 5) / 4));
        this.detail(this.tex.droplet, horizontal ? r.x + s : r.x + c, horizontal ? r.y + c : r.y + s, 0, 1, 0.8);
      });
    }
  }

  /** Every other panel a shade darker, then the shading across the wall (plan 06, etap 2). */
  private addShading(r: RectShape): void {
    const horizontal = r.w >= r.h;
    const dark = SURFACE_PALETTE.SAFE_STICKY.dark;
    // Over the body, under the details; one visibility switch with the wall (it may span chunks).
    const group = new Container();
    for (const p of darkPanels(r)) {
      const s = new Sprite({ texture: Texture.WHITE, tint: dark, alpha: 0.22 });
      if (horizontal) {
        s.position.set(p.from, r.y + SHADE_INSET);
        s.setSize(p.to - p.from, r.h - SHADE_INSET * 2);
      } else {
        s.position.set(r.x + SHADE_INSET, p.from);
        s.setSize(r.w - SHADE_INSET * 2, p.to - p.from);
      }
      group.addChild(s);
    }
    const shade = wallShade(r, this.worldWidth);
    if (shade) group.addChild(this.shadeSprite(shade));
    if (!group.children.length) return;
    this.bodiesLayer.addChild(group);
    this.bodies.push({ view: group, top: r.y, bottom: r.y + r.h });
  }

  private shadeSprite(shade: WallShade): Sprite {
    const s = new Sprite({ texture: this.tex.wallShade });
    if (shade.dark === 'bottom') {
      // Rotated a quarter turn: the texture's dark right edge lands at the bottom.
      s.rotation = Math.PI / 2;
      s.position.set(shade.x + shade.width, shade.y);
      s.setSize(shade.height, shade.width);
    } else {
      s.setSize(shade.width, shade.height);
      s.position.set(shade.x, shade.y);
      if (shade.dark === 'left') {
        s.scale.x *= -1;
        s.x = shade.x + shade.width;
      }
    }
    return s;
  }

  private addPad(solid: SolidDef, r: RectShape): void {
    const body = new NineSliceSprite({
      texture: this.tex.body.BOUNCE_PAD,
      leftWidth: SURFACE_SLICE,
      topHeight: SURFACE_SLICE,
      rightWidth: SURFACE_SLICE,
      bottomHeight: SURFACE_SLICE,
      width: r.w,
      height: r.h,
      anchor: 0.5,
    });
    body.position.set(r.x + r.w / 2, r.y + r.h / 2);
    const a = padArrow(r, solid.bounceDirection, this.worldWidth);
    const arrow = new Sprite({ texture: this.tex.padArrow, anchor: 0.5, x: a.x, y: a.y, rotation: a.rotation });
    this.padsLayer.addChild(body, arrow);
    this.pads.push({ shape: solid.shape, rect: r, body, arrow, state: { squash: 0 }, phase: this.pads.length * 0.7 });
  }
}
