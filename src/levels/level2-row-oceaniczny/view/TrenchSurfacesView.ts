import { Container, NineSliceSprite, Sprite } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { LevelDef, SolidDef } from '../../../game/level/LevelDef';
import type { Collider, RectShape } from '../../../physics/types';
import type { SurfacesArt } from '../../../render/contracts/surfacesArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { trenchSurfaceTextures, TRENCH_SLICE, type TrenchMaterial, type TrenchSurfaceTextures } from '../art/surfaceTextures';
import { zoneAt } from '../art/trenchPalette';
import { rand } from './backdropLooks';

/** Rock takes a tint per zone: warm basalt in the chimney, green-grey by the brine, cold in the shoal (B4). */
const ZONE_ROCK_TINT: Partial<Record<string, number>> = { chimney: 0xe0b8a0, river: 0xa8d8cc, shoal: 0xc8d4ff, garden: 0xd8c8ff };

/** World px of Y per detail chunk; one visibility switch per chunk. */
const CHUNK_PX = 512;
/** Spacing of edge details along a long side (px). */
const DETAIL_STEP = 96;

/** Which material a solid is made of: hull plates inside the wreck, rock elsewhere. */
export function materialOf(solid: SolidDef, centreY: number): TrenchMaterial {
  if (solid.surface === 'HAZARD') return 'hazard';
  if (solid.surface === 'NON_STICKY') return 'obsidian';
  const zone = zoneAt(centreY).id;
  return zone === 'wreck' || zone === 'deck' ? 'hull' : 'rock';
}

interface Body {
  view: Container;
  top: number;
  bottom: number;
}

/**
 * Level 2's surfaces in their art look (plan 10 §3.1, Etap B): basalt, obsidian, hull plates and
 * hazard spikes as 9-slice sprites of one atlas, with barnacles, cracks, rivets and rust streaks
 * scattered by a fixed pattern (the same on every run). Capsules (the wreck's stairs) are stretched
 * slabs along the slope. Sits under the darkness: light shows it, `EdgeContourView` keeps the edge.
 */
export class TrenchSurfacesView implements SurfacesArt {
  public readonly container = new Container({ label: 'trench-surfaces' });
  private readonly bodiesLayer = new Container();
  private readonly detailsLayer = new Container();
  private readonly bodies: Body[] = [];
  private readonly chunks = new Map<number, Container>();
  private readonly tex: TrenchSurfaceTextures;

  constructor(level: LevelDef, textures: TextureFactory) {
    this.tex = trenchSurfaceTextures(textures);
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
    const body = this.body(material, r.w, r.h);
    body.position.set(r.x, r.y);
    if (material === 'rock') body.tint = ZONE_ROCK_TINT[zoneAt(r.y + r.h / 2).id] ?? 0xffffff;
    this.bodiesLayer.addChild(body);
    this.bodies.push({ view: body, top: r.y, bottom: r.y + r.h });

    const horizontal = r.w >= r.h;
    const along = horizontal ? r.w : r.h;
    const seed = Math.round(r.x * 7 + r.y * 13);
    const n = Math.floor(along / DETAIL_STEP);
    for (let i = 0; i < n; i++) {
      const at = (i + 0.2 + rand(i, seed) * 0.6) * DETAIL_STEP;
      const side = rand(i, seed + 5) > 0.5 ? 1 : 0;
      // Details hug the long edges (the playable faces), a few sit mid-face.
      const edge = TRENCH_SLICE * 0.55;
      const cross = side ? (horizontal ? r.h : r.w) - edge : edge;
      const px = horizontal ? r.x + at : r.x + cross;
      const py = horizontal ? r.y + cross : r.y + at;
      if (material === 'rock') {
        this.detail(this.tex.barnacle, px, py, horizontal ? 0 : Math.PI / 2, 0.85, 0.6 + rand(i, seed + 9) * 0.5);
        if (i % 3 === 0) this.detail(this.tex.crack, horizontal ? px : r.x + r.w / 2, horizontal ? r.y + r.h / 2 : py, rand(i, seed + 2) * 3, 0.7);
      } else if (material === 'hull') {
        if (i % 2 === 0) this.detail(this.tex.rivets, px, py, horizontal ? 0 : Math.PI / 2, 0.9, 1);
        if (i % 3 === 1) this.detail(this.tex.rust, horizontal ? px : r.x + r.w / 2, horizontal ? r.y + r.h / 2 : py, horizontal ? 0 : Math.PI / 2, 0.8);
      } else if (material === 'obsidian') {
        this.detail(this.tex.glint, horizontal ? px : r.x + r.w / 2, horizontal ? r.y + r.h / 2 : py, horizontal ? -0.3 : Math.PI / 2 - 0.3, 0.9, 0.5 + rand(i, seed + 4));
      }
    }
  }

  /** Stairs and other slopes: a slab stretched along the segment. */
  private addCapsule(solid: SolidDef, s: Extract<SolidDef['shape'], { kind: 'capsule' }>): void {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay);
    const material = materialOf(solid, (s.ay + s.by) / 2);
    const body = this.body(material, len + s.r * 2, s.r * 2);
    body.pivot.set(s.r, body.height / 2);
    body.position.set(s.ax, s.ay);
    body.rotation = Math.atan2(s.by - s.ay, s.bx - s.ax);
    this.bodiesLayer.addChild(body);
    this.bodies.push({ view: body, top: Math.min(s.ay, s.by) - s.r, bottom: Math.max(s.ay, s.by) + s.r });
  }
}
