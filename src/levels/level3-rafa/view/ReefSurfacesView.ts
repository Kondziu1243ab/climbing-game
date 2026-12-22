import { Container, Graphics, Sprite, TilingSprite, type Texture } from 'pixi.js';
import { lerpColor } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import { prefersReducedMotion } from '../../../anim/motion';
import type { LevelDef, SolidDef } from '../../../game/level/LevelDef';
import type { CircleShape, Collider, RectShape } from '../../../physics/types';
import type { SurfacesArt } from '../../../render/contracts/surfacesArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { REEF_CORALS, reefLookAt } from '../art/reefPalette';
import { CAP, FACE, REEF_TILE, reefSurfaceTextures, type ReefSurfaceTextures } from '../art/surfaceTextures';

/** Rock no bigger than this is drawn for its own size; bigger pieces are tiled. */
const LEDGE_W = 200;
const LEDGE_H = 32;
/** The visible width of the level: a side at or beyond it is never seen. */
const VIEW_W = 450;
/** How long an anemone stays squashed after a bounce (s). */
const SQUASH_S = 0.35;

interface Body {
  view: Container;
  top: number;
  bottom: number;
}

interface Anemone extends Body {
  x: number;
  y: number;
  squash: number;
  tentacles: Sprite[];
  crown: Container;
}

/**
 * Level 3's surfaces in their art look (plan 14 §1): porous rock tinted per place, a pale rough cap on
 * everything that holds, wet glossy stone on everything that does not, sea urchins drawn to the size
 * of their hit circles and anemones over the bounce pads.
 */
export class ReefSurfacesView implements SurfacesArt {
  public readonly container = new Container({ label: 'reef-surfaces' });
  /** Faint copies of the caps in the dark places, for over the darkness: a hold is never lost. */
  public readonly glints = new Container({ label: 'reef-glints', alpha: 0.28 });
  private readonly glintBodies: Body[] = [];
  /** A bounce on a pad that is not the map's own (a pufferfish). */
  public onPad: ((collider: Collider) => void) | null = null;
  private readonly bodies: Body[] = [];
  private readonly anemones: Anemone[] = [];
  private readonly urchins: { sprite: Sprite; seed: number }[] = [];
  private readonly tex: ReefSurfaceTextures;
  private time = 0;

  constructor(level: LevelDef, textures: TextureFactory) {
    this.tex = reefSurfaceTextures(textures);
    for (const solid of level.solids) {
      const s = solid.shape;
      if (solid.surface === 'BOUNCE_PAD' && s.kind === 'rect') this.addAnemone(s);
      else if (solid.surface === 'HAZARD' && s.kind === 'circle') this.addUrchin(s);
      else if (s.kind === 'rect') this.addRock(solid, s);
    }
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    const still = prefersReducedMotion();
    for (const b of this.bodies) b.view.visible = inBand(band, b.top, b.bottom);
    for (const g of this.glintBodies) g.view.visible = inBand(band, g.top, g.bottom);
    for (const a of this.anemones) {
      if (!a.view.visible) continue;
      a.squash = Math.max(0, a.squash - dt / SQUASH_S);
      const kick = Math.sin(a.squash * Math.PI);
      a.crown.scale.set(1 + 0.2 * kick, 1 - 0.55 * kick);
      a.tentacles.forEach((t, i) => (t.rotation = still ? 0 : Math.sin(this.time * 2.1 + i * 0.9 + a.x) * 0.22));
    }
    if (!still) for (const u of this.urchins) if (u.sprite.visible) u.sprite.rotation = Math.sin(this.time * 0.7 + u.seed) * 0.05;
  }

  public pulsePad(collider: Collider): void {
    const s = collider.shape;
    const hit = s.kind === 'rect' && this.anemones.find((a) => a.x === s.x && a.y === s.y);
    if (hit) hit.squash = 1;
    else this.onPad?.(collider);
  }

  public reset(): void {
    for (const a of this.anemones) a.squash = 0;
  }

  public destroy(): void {
    // The textures belong to the factory: never destroy them with the sprites.
    this.container.destroy({ children: true });
    this.glints.destroy({ children: true });
  }

  private add(view: Container, top: number, bottom: number): void {
    this.container.addChild(view);
    this.bodies.push({ view, top, bottom });
  }

  private tile(texture: Texture, x: number, y: number, width: number, height: number, tint: number): TilingSprite {
    const t = new TilingSprite({ texture, width, height });
    t.position.set(x, y);
    t.tint = tint;
    return t;
  }

  private addRock(solid: SolidDef, r: RectShape): void {
    const holds = solid.surface === 'SAFE_STICKY';
    const look = reefLookAt(r.y + r.h / 2);
    const group = new Container();
    if (holds && r.w <= LEDGE_W && r.h <= LEDGE_H) {
      const variant = Math.abs(Math.round(r.x * 7 + r.y * 13)) % 3;
      // Coral hanging under some ledges, behind the rock: never above it, where it would read as a hold.
      if (Math.abs(Math.round(r.x + r.y * 3)) % 7 < look.coral * 5) {
        const color = REEF_CORALS[Math.abs(Math.round(r.y / 10)) % REEF_CORALS.length];
        const tuft = new Sprite({ texture: this.tex.growth, x: r.x + r.w * (0.3 + 0.4 * (variant / 2)), y: r.y + r.h - 6, tint: lerpColor(look.rock, color, 0.7) });
        tuft.rotation = Math.PI / 2;
        tuft.scale.set(0.75);
        group.addChild(tuft);
      }
      group.addChild(new Sprite({ texture: this.tex.boulder(r.w, r.h, variant), x: r.x, y: r.y, tint: look.rock }));
    } else if (holds || solid.surface === 'NON_STICKY') {
      const tint = holds ? look.rock : look.slick;
      const fill = this.tile(holds ? this.tex.rock : this.tex.slick, r.x, r.y, r.w, r.h, tint);
      // World-aligned, so neighbouring slabs carry on into each other.
      fill.tilePosition.set(-(((r.x % REEF_TILE) + REEF_TILE) % REEF_TILE), -(((r.y % REEF_TILE) + REEF_TILE) % REEF_TILE));
      group.addChild(fill);
      this.faces(group, r, tint);
      this.wallDetail(group, r, holds ? look.rock : look.near, look.coral);
    } else {
      group.addChild(new Graphics().rect(r.x, r.y, r.w, r.h).fill({ color: 0xff2e54 }));
    }
    if (holds) {
      group.addChild(this.tile(this.tex.cap, r.x, r.y - CAP.above, r.w, CAP.h, look.crust));
      if (look.shafts < 0.5) {
        const glint = this.tile(this.tex.cap, r.x, r.y - CAP.above, r.w, CAP.h, look.crust);
        this.glints.addChild(glint);
        this.glintBodies.push({ view: glint, top: r.y - 16, bottom: r.y + 16 });
      }
    }
    this.add(group, r.y - 16, r.y + r.h + 16);
  }

  /** Ragged sides, on the edges open to the water. */
  private faces(group: Container, r: RectShape, tint: number): void {
    const right = r.x + r.w;
    if (right < VIEW_W) group.addChild(this.tile(this.tex.face, right - FACE.inside, r.y, FACE.w, r.h, tint));
    if (r.x > 0) {
      const left = this.tile(this.tex.face, r.x + FACE.inside, r.y, FACE.w, r.h, tint);
      left.scale.x = -1;
      group.addChild(left);
    }
  }

  /** A tall wall falls into shadow away from its face and carries clumps of growth. */
  private wallDetail(group: Container, r: RectShape, tint: number, coral: number): void {
    if (r.h < 160) return;
    const right = r.x + r.w;
    // The wall of the channel: it starts outside the screen and ends in the water (or the reverse).
    const face = r.x <= 0 && right < VIEW_W / 2 ? right : right >= VIEW_W && r.x > VIEW_W / 2 ? r.x : null;
    if (face === null) return;
    const out = face < VIEW_W / 2 ? -1 : 1;
    const shade = new Sprite({ texture: this.tex.depth, x: face + out * 6, y: r.y });
    shade.scale.set((out * Math.max(48, out < 0 ? face - r.x - 6 : right - face - 6)) / 32, r.h / 8);
    group.addChild(shade);
    for (let y = r.y + 60, i = 0; y < r.y + r.h - 40; y += 110 + ((i * 67) % 120), i++) {
      // Where the reef is alive, many of the clumps are coral.
      const color = (i * 5) % 7 < coral * 5 ? lerpColor(tint, REEF_CORALS[i % REEF_CORALS.length], 0.7) : tint;
      const clump = new Sprite({ texture: this.tex.growth, x: face + out * 5, y, tint: color });
      // Grows into the wall, never out into the water where it could pass for a hold.
      clump.scale.set(out * (0.8 + ((i * 7) % 5) * 0.12), 0.9 + ((i * 3) % 4) * 0.15);
      group.addChild(clump);
    }
  }

  private addUrchin(c: CircleShape): void {
    const sprite = new Sprite({ texture: this.tex.urchin(Math.round(c.r)), x: c.x, y: c.y });
    this.urchins.push({ sprite, seed: c.x + c.y });
    this.add(sprite, c.y - c.r - 6, c.y + c.r + 6);
  }

  private addAnemone(r: RectShape): void {
    const view = new Container();
    const crown = new Container();
    crown.position.set(r.x + r.w / 2, r.y + 6);
    const tentacles: Sprite[] = [];
    const n = Math.round(r.w / 8);
    for (let i = 0; i < n; i++) {
      const t = new Sprite({ texture: this.tex.tentacle, x: -r.w / 2 + 5 + ((r.w - 10) * i) / (n - 1), y: (i % 2) * 2 });
      t.scale.set(1, i % 2 ? 0.75 : 0.95);
      tentacles.push(t);
      crown.addChild(t);
    }
    view.addChild(crown, new Sprite({ texture: this.tex.foot(r.w), x: r.x, y: r.y }));
    this.container.addChild(view);
    const entry: Anemone = { view, crown, tentacles, x: r.x, y: r.y, squash: 0, top: r.y - 22, bottom: r.y + 22 };
    this.bodies.push(entry);
    this.anemones.push(entry);
  }
}
