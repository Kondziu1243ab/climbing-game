import { Container, NineSliceSprite, Sprite, Texture, TilingSprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { LevelDef, SolidDef } from '../../../game/level/LevelDef';
import type { Collider, RectShape } from '../../../physics/types';
import type { SurfacesArt } from '../../../render/contracts/surfacesArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { lyingTextures, type LyingTextures } from '../art/lyingTextures';
import { BASALT_TILE, BOULDER_VARIANTS, CRUST_STRIP, FACE_STRIP, POROUS_TILE, rockTextures, type RockTextures } from '../art/rockTextures';
import { trenchSurfaceTextures, TRENCH_SLICE, type TrenchMaterial, type TrenchSurfaceTextures } from '../art/surfaceTextures';
import { WRECK_SURF, zoneAt } from '../art/trenchPalette';
import { PLANK_TILE, SLIME_TILE, wreckSurfaceTextures, type WreckSurfaceTextures } from '../art/wreckSurfaceTextures';
import { ENGINE_BLOCK, HULL_L, HULL_R, SIDE_EXIT, SIDE_LEDGES, SIDE_START } from '../data/level2Map';
import { rand } from './backdropLooks';
import { LYING_TOP } from './LyingWreckView';

/** Rock takes a tint per zone: warm basalt in the chimney, green-grey by the brine, cold in the shoal (B4). */
const ZONE_ROCK_TINT: Partial<Record<string, number>> = { chimney: 0xe0b8a0, river: 0xa8d8cc, shoal: 0xc8d4ff, garden: 0xd8c8ff };

/** World px of Y per detail chunk; one visibility switch per chunk. */
const CHUNK_PX = 512;
/** Rock no bigger than this on either side is drawn for its own size; bigger slabs are tiled. */
const MAX_PIECE = 260;
/** The visible width of the level: a side at or beyond it is never seen. */
const VIEW_W = 450;

/** Which material a solid is made of: hull plates inside the wreck, rock elsewhere. */
export function materialOf(solid: SolidDef, centreY: number): TrenchMaterial {
  if (solid.surface === 'HAZARD') return 'hazard';
  if (solid.surface === 'NON_STICKY') return 'obsidian';
  const zone = zoneAt(centreY).id;
  return zone === 'wreck' || zone === 'deck' ? 'hull' : 'rock';
}

/** A grippy piece of the lying wreck (plan 11): it is seen with the world turned. */
export function isLying(solid: SolidDef, r: RectShape): boolean {
  if (solid.surface !== 'SAFE_STICKY') return false;
  return r === SIDE_EXIT || (r.y >= LYING_TOP && r.y + r.h <= SIDE_START);
}

/** What hangs under a lying ledge, in turn along the way (nothing that looks like another hold). */
const UNDER_LEDGE = ['mattress', 'legs', 'crate', 'hatch', null] as const;

interface Body {
  view: Container;
  top: number;
  bottom: number;
}

/**
 * Level 2's surfaces in their art look (plan 10 §3.1, plan 12 C): porous rock and black basalt in
 * the Abyss, the sunken ship's own planks and plating in the wreck, hazard spikes as 9-slices; details
 * scattered by a fixed pattern (the same on every run). Capsules (the wreck's stairs) are stretched
 * slabs along the slope. Sits under the darkness: light shows it.
 */
export class TrenchSurfacesView implements SurfacesArt {
  public readonly container = new Container({ label: 'trench-surfaces' });
  private readonly bodiesLayer = new Container();
  private readonly detailsLayer = new Container();
  private readonly bodies: Body[] = [];
  private readonly chunks = new Map<number, Container>();
  private readonly tex: TrenchSurfaceTextures;
  private readonly wreck: WreckSurfaceTextures;
  private readonly lying: LyingTextures;
  private readonly rock: RockTextures;

  constructor(level: LevelDef, textures: TextureFactory) {
    this.tex = trenchSurfaceTextures(textures);
    this.wreck = wreckSurfaceTextures(textures);
    this.lying = lyingTextures(textures);
    this.rock = rockTextures(textures);
    for (const solid of level.solids) {
      const s = solid.shape;
      if (s.kind === 'rect') this.addRect(solid, s);
      else if (s.kind === 'capsule') this.addCapsule(solid, s);
    }
    this.detailsLayer.addChild(...[...this.chunks.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c));
    this.container.addChild(this.bodiesLayer, this.detailsLayer);
  }

  public update(_dt: number, band: WorldBand): void {
    for (const b of this.bodies) b.view.visible = inBand(band, b.top, b.bottom);
    for (const [i, c] of this.chunks) c.visible = inBand(band, i * CHUNK_PX, (i + 1) * CHUNK_PX);
  }

  public pulsePad(_collider: Collider): void {}

  public reset(): void {}

  public destroy(): void {
    // The textures belong to the factory's atlas: never destroy them with the sprites.
    this.container.destroy({ children: true });
  }

  private body(material: TrenchMaterial, w: number, h: number): NineSliceSprite {
    return new NineSliceSprite({
      texture: this.tex.body[material],
      leftWidth: TRENCH_SLICE,
      topHeight: TRENCH_SLICE,
      rightWidth: TRENCH_SLICE,
      bottomHeight: TRENCH_SLICE,
      width: Math.max(w, TRENCH_SLICE * 2),
      height: Math.max(h, TRENCH_SLICE * 2),
    });
  }

  private detail(texture: Sprite['texture'], x: number, y: number, rotation = 0, alpha = 1, scaleX = 1, scaleY = 1): void {
    const s = new Sprite({ texture, anchor: 0.5, x, y, rotation, alpha });
    s.scale.set(scaleX, scaleY);
    const index = Math.floor(y / CHUNK_PX);
    let c = this.chunks.get(index);
    if (!c) {
      c = new Container();
      this.chunks.set(index, c);
    }
    c.addChild(s);
  }

  private addRect(solid: SolidDef, r: RectShape): void {
    const material = materialOf(solid, r.y + r.h / 2);
    if (material === 'hull' && isLying(solid, r)) {
      if (r.h > r.w) this.addLyingLedge(r);
      else this.addLyingBulkhead(r);
      return;
    }
    if (material === 'hull') {
      this.addHull(r);
      return;
    }
    const zone = zoneAt(r.y + r.h / 2).id;
    if (material === 'obsidian' && (zone === 'wreck' || zone === 'deck')) {
      this.addSlick(r);
      return;
    }
    if (material !== 'hazard') {
      this.addStone(solid, r, zone);
      return;
    }
    const body = this.body(material, r.w, r.h);
    body.position.set(r.x, r.y);
    this.bodiesLayer.addChild(body);
    this.bodies.push({ view: body, top: r.y, bottom: r.y + r.h });
  }

  /**
   * The rock of the Abyss (plan 12 C): what holds is porous with a pale crust on top, what does not
   * is smooth black basalt. Small pieces are drawn for their size; walls tile a face and hang a
   * ragged strip along every side open to the water.
   */
  private addStone(solid: SolidDef, r: RectShape, zone: string): void {
    const slick = solid.surface === 'NON_STICKY';
    const seed = Math.round(r.x * 7 + r.y * 13);
    const group = new Container();
    const tint = slick ? 0xffffff : (ZONE_ROCK_TINT[zone] ?? 0xffffff);
    if (r.w <= MAX_PIECE && r.h <= MAX_PIECE) {
      const texture = slick ? this.rock.column(r.w, r.h) : this.rock.boulder(r.w, r.h, Math.floor(rand(1, seed) * BOULDER_VARIANTS));
      group.addChild(new Sprite({ texture, x: r.x, y: r.y, tint }));
    } else {
      const tile = slick ? BASALT_TILE : { w: POROUS_TILE, h: POROUS_TILE };
      const fill = new TilingSprite({ texture: slick ? this.rock.basalt : this.rock.porous, width: r.w, height: r.h });
      fill.position.set(r.x, r.y);
      // World-aligned, so neighbouring slabs continue each other.
      fill.tilePosition.set(-(((r.x % tile.w) + tile.w) % tile.w), -(((r.y % tile.h) + tile.h) % tile.h));
      fill.tint = tint;
      group.addChild(fill);
      if (slick) this.faces(group, r, seed);
      else {
        const crust = new TilingSprite({ texture: this.rock.crust, width: r.w, height: CRUST_STRIP.h });
        crust.position.set(r.x, r.y - CRUST_STRIP.above);
        crust.tint = tint;
        group.addChild(crust);
      }
    }
    this.bodiesLayer.addChild(group);
    this.bodies.push({ view: group, top: r.y - 20, bottom: r.y + r.h + 20 });
  }

  /** The ragged sides of a basalt slab, wherever they are on screen, and veins along the tall ones. */
  private faces(group: Container, r: RectShape, seed: number): void {
    const inside = FACE_STRIP.inside;
    const strip = (length: number, x: number, y: number, rotation = 0, flip = false): void => {
      const t = new TilingSprite({ texture: this.rock.face, width: FACE_STRIP.w, height: length });
      t.position.set(x, y);
      t.rotation = rotation;
      if (flip) t.scale.x = -1;
      group.addChild(t);
    };
    const right = r.x + r.w;
    const openRight = right < VIEW_W;
    const openLeft = r.x > 0;
    if (openRight) strip(r.h, right - inside, r.y);
    if (openLeft) strip(r.h, r.x + inside, r.y, 0, true);
    // The top and the underside.
    strip(r.w, r.x, r.y + inside, -Math.PI / 2);
    strip(r.w, right, r.y + r.h - inside, Math.PI / 2);
    if (r.h < 400) return;
    for (let y = r.y + 90, i = 0; y < r.y + r.h - 60; y += 150 + rand(i, seed + 71) * 130, i++) {
      const away = 24 + rand(i, seed + 72) * 40;
      const x = openRight ? right - away : r.x + away;
      this.detail(this.rock.vein, x, y, (rand(i, seed + 73) - 0.5) * 0.9, 1, rand(i, seed + 74) > 0.5 ? 1 : -1, 0.7 + rand(i, seed + 75) * 0.6);
    }
  }

  /**
   * A piece of the sunken ship (wreck redesign): walls are the shell's rusted strakes with breaches
   * and growth; floors are a weathered wooden deck on a rusted beam, with rusticles under it, silt
   * in the corners, anemones and sponges on it, and now and then something the crew left behind.
   */
  private addHull(r: RectShape): void {
    const seed = Math.round(r.x * 7 + r.y * 13);
    const group = new Container();
    const horizontal = r.w >= r.h;
    const tiling = (texture: Texture, x: number, y: number, w: number, h: number): TilingSprite => {
      const t = new TilingSprite({ texture, width: Math.max(1, w), height: Math.max(1, h) });
      t.position.set(x, y);
      // World-aligned pattern, so neighbouring pieces continue each other.
      const tw = texture.width;
      const th = texture.height;
      t.tilePosition.set(-(((x % tw) + tw) % tw), horizontal ? 0 : -(((y % th) + th) % th));
      group.addChild(t);
      return t;
    };
    if (horizontal) {
      const top = Math.min(r.h, PLANK_TILE.h);
      tiling(this.wreck.planks, r.x, r.y, r.w, top);
      if (r.h > top) tiling(this.wreck.plating, r.x, r.y + top, r.w, r.h - top);
    } else {
      tiling(this.wreck.plating, r.x, r.y, r.w, r.h);
      // The faces of a wall are in shadow (the plating bends away from the light).
      for (const x of [r.x, r.x + r.w - 3]) group.addChild(new Sprite({ texture: Texture.WHITE, tint: WRECK_SURF.plateDark, alpha: 0.6, x, y: r.y, width: 3, height: r.h }));
    }
    this.bodiesLayer.addChild(group);
    this.bodies.push({ view: group, top: r.y - 40, bottom: r.y + r.h + 50 });

    if (horizontal) this.dressDeck(r, seed);
    else this.dressWall(r, seed);
  }

  /**
   * A foothold of the lying wreck: a stretch of planking and steel, level on the turned screen,
   * with rust under it and something from a cabin dangling below. Drawn in its own frame turned
   * −90°: x = along the ledge, y = down (the new gravity).
   */
  private addLyingLedge(r: RectShape): void {
    const len = r.h;
    const thick = r.w;
    const seed = Math.round(r.x * 7 + r.y * 13);
    const group = new Container();
    group.position.set(r.x, r.y + r.h);
    group.rotation = -Math.PI / 2;
    const under = new Container();
    const top = new TilingSprite({ texture: this.wreck.planks, width: len, height: thick });
    group.addChild(under, top);
    const hang = (texture: Texture, x: number, scale = 1, alpha = 0.85): void => {
      const s = new Sprite({ texture, x, y: thick - 1, alpha });
      s.scale.set(scale);
      under.addChild(s);
    };
    for (let x = 8, i = 0; x < len - 6; x += 17 + rand(i, seed + 61) * 14, i++) {
      if (rand(i, seed + 62) < 0.55) continue;
      hang(this.wreck.rusticle, x, 0.3 + rand(i, seed + 63) * 0.3, 0.75);
    }
    const index = SIDE_LEDGES.indexOf(r);
    const kind = index < 0 ? null : UNDER_LEDGE[index % UNDER_LEDGE.length];
    if (kind) hang(this.lying[kind], len * (0.35 + rand(1, seed) * 0.3));
    // Torn ends.
    for (const [x, side] of [[3, -1], [len - 3, 1]] as const) {
      const end = new Sprite({ texture: this.wreck.tear, anchor: 0.5, x, y: thick / 2 });
      end.scale.set(side * 0.7, thick / 24);
      group.addChild(end);
    }
    this.bodiesLayer.addChild(group);
    this.bodies.push({ view: group, top: r.y - 60, bottom: r.y + r.h + 60 });
  }

  /**
   * A bulkhead standing across the lying stretch: once a deck, so its planking faces the way on
   * (right on the turned screen). Its free end is torn.
   */
  private addLyingBulkhead(r: RectShape): void {
    const length = r.w;
    const thick = r.h;
    const group = new Container();
    group.position.set(r.x, r.y + r.h);
    group.rotation = -Math.PI / 2;
    // Planks running down the wall, the wooden face on the right.
    const deck = new TilingSprite({ texture: this.wreck.planks, width: length, height: thick });
    deck.rotation = Math.PI / 2;
    deck.position.set(thick, 0);
    group.addChild(deck);
    const fromFloor = r.x + r.w >= HULL_R - 2;
    const end = new Sprite({ texture: this.wreck.tear, anchor: 0.5, x: thick / 2, y: fromFloor ? 3 : length - 3 });
    end.rotation = fromFloor ? -Math.PI / 2 : Math.PI / 2;
    end.scale.set(0.7, thick / 24);
    group.addChild(end);
    this.bodiesLayer.addChild(group);
    this.bodies.push({ view: group, top: r.y - 20, bottom: r.y + r.h + 20 });
  }

  /**
   * The wreck's slick surfaces (plan 11 A): the engine block black with oil, and everything else a
   * container wall under slime. Both carry wet slanted glints; obsidian stays in the Abyss.
   */
  private addSlick(r: RectShape): void {
    let view: Container;
    if (r === ENGINE_BLOCK) {
      const s = new Sprite({ texture: this.wreck.engine, x: r.x, y: r.y });
      s.setSize(r.w, r.h);
      view = s;
    } else {
      const t = new TilingSprite({ texture: this.wreck.slime, width: r.w, height: r.h });
      t.position.set(r.x, r.y);
      t.tilePosition.set(-(((r.x % SLIME_TILE) + SLIME_TILE) % SLIME_TILE), -(((r.y % SLIME_TILE) + SLIME_TILE) % SLIME_TILE));
      const group = new Container();
      group.addChild(t);
      // The faces fall into shade: wet, but never outlined.
      for (const x of [r.x, r.x + r.w - 1.5]) group.addChild(new Sprite({ texture: Texture.WHITE, tint: WRECK_SURF.seam, alpha: 0.6, x, y: r.y, width: 1.5, height: r.h }));
      view = group;
    }
    this.bodiesLayer.addChild(view);
    this.bodies.push({ view, top: r.y, bottom: r.y + r.h });
  }

  private dressDeck(r: RectShape, seed: number): void {
    const w = this.wreck;
    const atLeft = r.x <= HULL_L + 2;
    const atRight = r.x + r.w >= HULL_R - 2;
    // Torn ends where a deck stops in the open.
    if (!atLeft) this.detail(w.tear, r.x + 6, r.y + r.h / 2, 0, 1, -1, r.h / 24);
    if (!atRight) this.detail(w.tear, r.x + r.w - 6, r.y + r.h / 2, 0, 1, 1, r.h / 24);
    // Rusticles under the beam.
    for (let x = r.x + 9, i = 0; x < r.x + r.w - 6; x += 15 + rand(i, seed + 21) * 16, i++) {
      if (rand(i, seed + 22) < 0.5) continue;
      // Short and soft: they must not read as spikes.
      const len = 0.22 + rand(i, seed + 23) ** 2 * 0.4;
      this.detailAt(w.rusticle, x, r.y + r.h, 0.55 + len * 0.6, len, 0.75);
    }
    // Silt drifts in the corners by the walls.
    if (atLeft) this.detailAt(w.silt, r.x + 24, r.y + 1, 0.8 + rand(1, seed) * 0.6, 0.7 + rand(2, seed) * 0.5);
    if (atRight) this.detailAt(w.silt, r.x + r.w - 24, r.y + 1, -(0.8 + rand(3, seed) * 0.6), 0.7 + rand(4, seed) * 0.5);
    // Growth on the planks, sparse (they must not hide where the hero stands).
    const growth = [w.anemone, w.sponge, w.fan];
    for (let x = r.x + 30, i = 0; x < r.x + r.w - 30; x += 44 + rand(i, seed + 31) * 40, i++) {
      if (rand(i, seed + 32) < 0.55) continue;
      const k = Math.floor(rand(i, seed + 33) * growth.length);
      const s = 0.7 + rand(i, seed + 34) * 0.35;
      this.detailAt(growth[k], x, r.y + 1, rand(i, seed + 35) > 0.5 ? s : -s, s, 0.9);
    }
    // Something the crew left behind, on one deck in three.
    if (r.w >= 90 && rand(5, seed) < 0.4) {
      const props = [w.barrel, w.ring, w.bottles, w.cargo, w.chair];
      const prop = props[Math.floor(rand(6, seed) * props.length)];
      const x = atLeft ? r.x + 52 : atRight ? r.x + r.w - 52 : r.x + r.w * (0.3 + rand(7, seed) * 0.4);
      this.detailAt(prop, x, r.y + 1, rand(8, seed) > 0.5 ? 0.85 : -0.85, 0.85, 0.85);
    }
  }

  private dressWall(r: RectShape, seed: number): void {
    const w = this.wreck;
    // Frames, patches and gashes on the shell walls are the wreck view's (`UprightWreckView`).
    const shell = r.x < 0 || r.x + r.w > HULL_R + 1;
    const face = r.x < 0 ? r.x + r.w : r.x;
    const inward = r.x < 0 ? 1 : -1;
    // Growth sticking out of the faces into the rooms.
    const growth = [w.anemone, w.sponge, w.fan];
    for (let y = r.y + 60, i = 0; y < r.y + r.h - 30; y += 90 + rand(i, seed + 51) * 120, i++) {
      if (rand(i, seed + 52) < 0.5) continue;
      const g = growth[Math.floor(rand(i, seed + 53) * growth.length)];
      const side = shell ? inward : rand(i, seed + 54) > 0.5 ? 1 : -1;
      const x = shell ? face : side > 0 ? r.x + r.w : r.x;
      const s = 0.65 + rand(i, seed + 55) * 0.3;
      this.detailAt(g, x, y, s, s, 0.85, (side * Math.PI) / 2);
    }
  }

  /** A detail whose anchor is its texture's origin (growth stands on it, a rusticle hangs from it). */
  private detailAt(texture: Texture, x: number, y: number, scaleX: number, scaleY: number, alpha = 1, rotation = 0): void {
    const s = new Sprite({ texture, x, y, alpha, rotation });
    s.scale.set(scaleX, scaleY);
    const index = Math.floor(y / CHUNK_PX);
    let c = this.chunks.get(index);
    if (!c) {
      c = new Container();
      this.chunks.set(index, c);
    }
    c.addChild(s);
  }

  /** Stairs and other slopes: a slab stretched along the segment. */
  private addCapsule(solid: SolidDef, s: Extract<SolidDef['shape'], { kind: 'capsule' }>): void {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay);
    const material = materialOf(solid, (s.ay + s.by) / 2);
    if (material === 'hull') {
      // A fallen stretch of deck: planks along the slope.
      const t = new TilingSprite({ texture: this.wreck.planks, width: len + s.r * 2, height: s.r * 2 });
      t.pivot.set(s.r, s.r);
      t.position.set(s.ax, s.ay);
      t.rotation = Math.atan2(s.by - s.ay, s.bx - s.ax);
      this.bodiesLayer.addChild(t);
      this.bodies.push({ view: t, top: Math.min(s.ay, s.by) - s.r, bottom: Math.max(s.ay, s.by) + s.r });
      return;
    }
    const body = this.body(material, len + s.r * 2, s.r * 2);
    body.pivot.set(s.r, body.height / 2);
    body.position.set(s.ax, s.ay);
    body.rotation = Math.atan2(s.by - s.ay, s.bx - s.ax);
    this.bodiesLayer.addChild(body);
    this.bodies.push({ view: body, top: Math.min(s.ay, s.by) - s.r, bottom: Math.max(s.ay, s.by) + s.r });
  }
}
