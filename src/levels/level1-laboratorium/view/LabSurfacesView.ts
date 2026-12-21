import { Container, NineSliceSprite, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { GLOSS, PAD_SLICE, SURFACE_SLICE, surfaceTextures, type SurfaceTextures } from '../art/surfaceTextures';
import { MAT_LENGTH, MATERIAL_SLICE, materialTextures, MODULE_W, SHELF_SLICE_X, SHELF_SLICE_Y, type MaterialSet, type MaterialTextures } from '../art/materialTextures';
import { WALL_MATERIALS, type SectionId } from '../art/labPalette';
import { seeded } from './atmosphereLooks';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { LevelDef, SolidDef } from '../../../game/level/LevelDef';
import type { Collider, RectShape, Shape } from '../../../physics/types';
import type { SurfacesArt } from '../../../render/contracts/surfacesArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { chunkOf, darkPanels, glints, gripRuns, padArrow, padSize, plates, seams, shelfShadow, splitBySections, spread, SHADE_INSET, wallShade, type WallShade } from './surfaceLayout';

/** World px of Y per detail chunk (rivets, plates, glints): one visibility switch per chunk. */
const CHUNK_PX = 512;
/** Lengths of the textures scaled to a solid (`surface/seam`, `surface/shadow`). */
const SEAM_TEXTURE_LENGTH = 40;
const SHADOW_TEXTURE_WIDTH = 40;

/** Below this thickness a solid is a shelf or a post: no fittings. */
const THIN_PX = 26;
/** Room a fitting leaves for the grip mat and the wall's lips. */
const MAT_ROOM = 14;
/** Dims the mat under a shelf (a multiplier, not a colour of its own). */
const UNDERSIDE_TINT = 0x8a8a8a;
const MAX_FITTING_SCALE = 1.7;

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
  private readonly materials: MaterialSet;
  private readonly rects: readonly RectShape[];
  private time = 0;

  constructor(
    private readonly level: LevelDef,
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly worldWidth: number,
  ) {
    this.tex = surfaceTextures(textures);
    this.materials = materialTextures(textures);
    this.rects = level.solids.flatMap((s) => (s.shape.kind === 'rect' ? [s.shape] : []));
    for (const solid of level.solids) {
      if (solid.shape.kind !== 'rect') continue; // The lab has rect solids only (greybox draws the rest).
      if (solid.surface === 'BOUNCE_PAD') this.addPad(solid, solid.shape);
      else if (solid.surface === 'SAFE_STICKY') this.addSteel(solid.shape);
      else this.addSolid(solid.surface, solid.shape);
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
      if (pad.body.rotation === 0) pad.body.setSize(size.width, size.height);
      else pad.body.setSize(size.height, size.width);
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

  private addSolid(surface: 'NON_STICKY' | 'HAZARD', r: RectShape): void {
    const body = new NineSliceSprite({
      texture: this.tex.body[surface],
      leftWidth: SURFACE_SLICE,
      topHeight: SURFACE_SLICE,
      rightWidth: SURFACE_SLICE,
      bottomHeight: SURFACE_SLICE,
      width: r.w,
      height: r.h,
    });
    body.position.set(r.x, r.y);
    let view: Container = body;
    if (surface === 'HAZARD') {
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

    this.addShadow(r);
    if (surface === 'NON_STICKY') {
      for (const p of glints(r)) this.detail(this.tex.glint, p.x, p.y, p.rotation, p.length / GLOSS, 1, p.length / GLOSS);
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

  /** Steel you can stick to: the section's material, its fittings and the grip mat on open edges. */
  private addSteel(solid: RectShape): void {
    this.addShadow(solid);
    for (const { id, rect: r } of splitBySections(solid, this.level.sections)) {
      const section: SectionId = id in WALL_MATERIALS ? (id as SectionId) : 'quarantine';
      const m = this.materials.sections[section];
      const thin = Math.min(r.w, r.h) < THIN_PX;
      const shelf = thin && r.w >= r.h;
      const body = new NineSliceSprite({
        texture: shelf ? m.shelf : m.wall,
        leftWidth: shelf ? SHELF_SLICE_X : MATERIAL_SLICE,
        topHeight: shelf ? SHELF_SLICE_Y : MATERIAL_SLICE,
        rightWidth: shelf ? SHELF_SLICE_X : MATERIAL_SLICE,
        bottomHeight: shelf ? SHELF_SLICE_Y : MATERIAL_SLICE,
        width: r.w,
        height: r.h,
      });
      body.position.set(r.x, r.y);
      this.bodiesLayer.addChild(body);
      this.bodies.push({ view: body, top: r.y, bottom: r.y + r.h });
      this.addShading(r, WALL_MATERIALS[section].dark);
      for (const p of seams(r)) this.detail(this.tex.seam, p.x, p.y, p.rotation, 1, 1, p.length / SEAM_TEXTURE_LENGTH);
      if (shelf) {
        // Off the middle and different from shelf to shelf, below the mat.
        if (r.w >= 60) this.detail(m.mark, r.x + r.w * (0.35 + 0.3 * seeded(Math.round(r.y), 1)), r.y + r.h * 0.6);
      } else if (!thin) this.addFittings(r, m);
    }
    const world = { left: 0, right: this.worldWidth, top: this.level.topY, bottom: this.level.floorY };
    const edges = { left: world.left - 20, right: world.right + 20, top: world.top - 20, bottom: world.bottom + 20 };
    for (const run of gripRuns(solid, this.rects, edges)) {
      const n = Math.max(1, Math.round(run.length / MAT_LENGTH));
      const step = run.length / n;
      // A shelf wears the mat on top only: its ends have none and its underside a thin, dim one, so
      // it never looks outlined.
      const shelf = solid.h < THIN_PX;
      if (shelf && Math.abs(run.rotation) === Math.PI / 2) continue;
      const under = shelf && run.rotation === Math.PI;
      for (let i = 0; i < n; i++) {
        const s = new Sprite({ texture: this.materials.mat, rotation: run.rotation });
        s.position.set(run.x + Math.cos(run.rotation) * step * i, run.y + Math.sin(run.rotation) * step * i);
        s.scale.set(step / MAT_LENGTH, under ? 0.45 : 1);
        if (under) s.tint = UNDERSIDE_TINT;
        this.chunk(s.y).addChild(s);
      }
    }
  }

  /** Hatches, grilles, pipes and wear on a thick wall, centred on the part inside the channel's view. */
  private addFittings(r: RectShape, m: MaterialTextures): void {
    const left = Math.max(r.x, 0);
    const right = Math.min(r.x + r.w, this.worldWidth);
    const seen = right - left;
    const cx = seen > MODULE_W * 0.8 ? (left + right) / 2 : r.x + r.w / 2;
    const wide = Math.min(seen > MODULE_W * 0.8 ? seen : r.w, r.h) - MAT_ROOM;
    const scale = Math.min(MAX_FITTING_SCALE, wide / MODULE_W);
    if (r.w >= r.h) {
      for (const p of plates(r)) this.detail(m.modules[1], p.x, p.y, Math.PI / 2, 0.8, 1, 0.8);
      return;
    }
    plates(r).forEach((p, i) => {
      const pick = Math.floor(seeded(Math.round(p.y), 3) * (m.modules.length + 1));
      // Every few panels stay plain: a wall of fittings is as monotonous as a wall without them.
      if (pick < m.modules.length) this.detail(m.modules[pick], cx, p.y, 0, scale, 1, scale);
      if (seeded(i, Math.round(-p.y)) < 0.6) {
        const s = new Sprite({ texture: m.stain, x: left + seen * (0.25 + 0.5 * seeded(i, 11)), y: Math.max(r.y + 6, p.y - 84) });
        s.anchor.set(0.5, 0);
        s.scale.set(scale);
        this.chunk(s.y).addChildAt(s, 0);
      }
    });
  }

  private addShadow(r: RectShape): void {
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
  }

  /** Every other panel a shade darker, then the shading across the wall (plan 06, etap 2). */
  private addShading(r: RectShape, dark: number): void {
    const horizontal = r.w >= r.h;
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
      leftWidth: PAD_SLICE.x,
      topHeight: PAD_SLICE.y,
      rightWidth: PAD_SLICE.x,
      bottomHeight: PAD_SLICE.y,
      width: Math.max(r.w, r.h),
      height: Math.min(r.w, r.h),
      anchor: 0.5,
    });
    // Drawn lying down: a pad on a wall is turned.
    if (r.h > r.w) body.rotation = Math.PI / 2;
    body.position.set(r.x + r.w / 2, r.y + r.h / 2);
    const a = padArrow(r, solid.bounceDirection, this.worldWidth);
    const arrow = new Sprite({ texture: this.tex.padArrow, anchor: 0.5, x: a.x, y: a.y, rotation: a.rotation });
    this.padsLayer.addChild(body, arrow);
    this.pads.push({ shape: solid.shape, rect: r, body, arrow, state: { squash: 0 }, phase: this.pads.length * 0.7 });
  }
}
