import { Container, Sprite, Texture, type BLEND_MODES } from 'pixi.js';
import { lerpColor } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { reefBackdropTextures, type ReefBackdropTextures, type SilhouetteKind } from '../art/backdropTextures';
import { homeTextures } from '../art/homeTextures';
import { REEF_CORALS, reefLookAt } from '../art/reefPalette';
import { REEF_ZONES, zoneMixAt, type ReefZoneId } from '../data/level3Look';

/** What stands behind the route in each place, and how often (world px per piece and layer). */
const SHAPES: Record<ReefZoneId, { kinds: SilhouetteKind[]; step: number }> = {
  lair: { kinds: ['rib', 'pillar', 'pillar'], step: 250 },
  rocks: { kinds: ['pillar', 'tubes', 'pillar'], step: 230 },
  garden: { kinds: ['fan', 'brain', 'tubes', 'fan'], step: 170 },
  currents: { kinds: ['arch', 'pillar'], step: 520 },
  gate: { kinds: ['vault', 'pillar', 'vault'], step: 260 },
};
const LAYERS = [
  { key: 'far', factor: 0.15, alpha: 0.7, scale: 1.1 },
  { key: 'mid', factor: 0.35, alpha: 0.75, scale: 0.85 },
  { key: 'near', factor: 0.65, alpha: 0.9, scale: 0.65 },
] as const;
/** The water sprites reach far past the channel: a turned or zoomed world shows more of X. */
const WATER = { min: -1200, max: 1650 };
const SHAFT_FACTOR = 0.25;
const PLANKTON = 36;
/** Silhouettes that are living coral, and so may take its colour. */
const CORAL_KINDS: ReadonlySet<SilhouetteKind> = new Set(['fan', 'brain', 'tubes']);
/** How much of its own colour a coral keeps through the water, per layer. */
const CORAL_STRENGTH = { far: 0.3, mid: 0.45, near: 0.5 } as const;
/** Shoals: how many, fish in each, and their speed across the channel (px/s). */
const SHOALS = 7;
const SHOAL_FISH = 6;
const SHOAL_SPEED = 26;
const SHOAL_FACTOR = 0.5;

const rand = (i: number, s = 0): number => {
  const v = Math.sin(i * 57.3 + s * 131.9) * 43758.5453;
  return v - Math.floor(v);
};

interface Piece {
  sprite: Sprite;
  y: number;
  factor: number;
  half: number;
}

/**
 * The backdrop of Level 3 (plan 14 §2): the water of the place, three layers of silhouettes (bones,
 * pillars, corals, arches, the vault of the gate), shafts of sunlight and drifting plankton. Under the
 * darkness. `y` of a piece is the height of the route at which it stands in the middle of the screen.
 */
export class ReefBackdropView {
  public readonly container = new Container({ label: 'reef-backdrop' });
  private readonly tex: ReefBackdropTextures;
  private readonly base = new Sprite(Texture.WHITE);
  private readonly top: Sprite;
  private readonly layers = LAYERS.map((l) => new Container({ label: l.key, alpha: l.alpha }));
  private readonly shaftLayer = new Container({ label: 'shafts' });
  private readonly pieces: Piece[] = [];
  private readonly shafts: Piece[] = [];
  private readonly flecks: Sprite[] = [];
  private readonly shoalLayer = new Container({ label: 'shoals', alpha: 0.55 });
  private readonly shoals: { group: Container; y: number; phase: number; speed: number }[] = [];
  private time = 0;

  constructor(textures: TextureFactory) {
    this.tex = reefBackdropTextures(textures);
    this.top = new Sprite(this.tex.gradient);
    this.layout();
    this.buildShafts();
    this.buildShoals(homeTextures(textures).fish);
    for (let i = 0; i < PLANKTON; i++) {
      const s = new Sprite({ texture: this.tex.soft, anchor: 0.5, alpha: 0.2 + 0.4 * rand(i, 4) });
      s.scale.set(0.07 + 0.1 * rand(i, 5));
      this.flecks.push(s);
    }
    this.container.addChild(this.base, this.top, this.layers[0], this.shaftLayer, this.layers[1], this.shoalLayer, this.layers[2], ...this.flecks);
  }

  public update(dt: number, band: WorldBand, parallaxLayers: number, reducedMotion: boolean): void {
    if (!Number.isFinite(band.top) || !Number.isFinite(band.bottom)) return;
    if (!reducedMotion) this.time += dt;
    const cameraY = (band.top + band.bottom) / 2;
    const look = reefLookAt(cameraY);
    for (const s of [this.base, this.top]) {
      s.position.set(WATER.min, band.top);
      s.setSize(WATER.max - WATER.min, band.bottom - band.top);
    }
    this.base.tint = look.waterBottom;
    this.top.tint = look.waterTop;

    this.layers[1].visible = parallaxLayers >= 3;
    LAYERS.forEach((l, i) => (this.layers[i].y = cameraY * (1 - l.factor)));
    for (const p of this.pieces) this.cull(p, band, cameraY);

    this.shaftLayer.y = cameraY * (1 - SHAFT_FACTOR);
    this.shafts.forEach((p, i) => {
      this.cull(p, band, cameraY);
      if (p.sprite.visible) p.sprite.rotation = 0.22 + Math.sin(this.time * 0.35 + i * 2.4) * 0.05;
    });

    this.shoalLayer.y = cameraY * (1 - SHOAL_FACTOR);
    for (const s of this.shoals) {
      const y = s.y * SHOAL_FACTOR + cameraY * (1 - SHOAL_FACTOR);
      s.group.visible = inBand(band, y - 40, y + 40);
      if (!s.group.visible) continue;
      // Across the channel and round again, from beyond one side to beyond the other.
      const span = 700;
      const along = (((s.phase * span + this.time * s.speed) % span) + span) % span;
      s.group.position.set(-125 + along, s.y * SHOAL_FACTOR + Math.sin(this.time * 0.8 + s.phase * 6) * 8);
    }

    const height = band.bottom - band.top;
    this.flecks.forEach((f, i) => {
      const raw = rand(i, 1) * height - cameraY * 0.6 + this.time * (4 + 8 * rand(i, 2));
      f.position.set(-60 + 570 * rand(i, 3) + Math.sin(this.time * 0.6 + i) * 8, band.top + (((raw % height) + height) % height));
      f.tint = look.light;
    });
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }

  private cull(p: Piece, band: WorldBand, cameraY: number): void {
    const y = p.y * p.factor + cameraY * (1 - p.factor);
    p.sprite.visible = inBand(band, y - p.half, y + p.half);
  }

  /** Fixed places, the same on every run. Near pieces keep to the sides, away from the route. */
  private layout(): void {
    const bottom = REEF_ZONES[0].bottom;
    const top = REEF_ZONES[REEF_ZONES.length - 1].top;
    LAYERS.forEach((layer, l) => {
      let y = bottom - l * 70;
      for (let i = 0; y > top; i++) {
        const { from, to, mix } = zoneMixAt(y);
        const zone = SHAPES[mix > 0.5 ? to.id : from.id];
        const kind = zone.kinds[Math.floor(rand(i, l + 11) * zone.kinds.length)];
        const texture = this.tex.silhouettes[kind];
        const side = i % 2 === 0 ? 0 : 1;
        const x = layer.key === 'near' ? (side ? 440 + rand(i, 2) * 70 : 10 - rand(i, 2) * 70) : side * 290 + rand(i, l + 3) * 170 - 5;
        const scale = layer.scale * (0.75 + 0.5 * rand(i, l + 7));
        const sprite = new Sprite({ texture, anchor: 0.5, x, y: y * layer.factor, tint: reefLookAt(y)[layer.key] });
        const coral = reefLookAt(y).coral;
        if (CORAL_KINDS.has(kind) && rand(i, l + 31) < coral * 0.75) {
          const color = REEF_CORALS[Math.floor(rand(i, l + 37) * REEF_CORALS.length)];
          const strength = CORAL_STRENGTH[layer.key];
          // Its own shade a little to the lower right, as on the corals at home.
          const shade = new Sprite({ texture, anchor: 0.5, x: x + 6 * scale, y: y * layer.factor + 6 * scale, tint: lerpColor(reefLookAt(y)[layer.key], color, strength * 0.5) });
          shade.scale.set(side ? -scale : scale, scale);
          this.layers[l].addChild(shade);
          this.pieces.push({ sprite: shade, y, factor: layer.factor, half: (texture.height * scale) / 2 + 6 * scale });
          sprite.tint = lerpColor(reefLookAt(y)[layer.key], color, strength);
        }
        // Mirrored toward the middle on the right side.
        sprite.scale.set(side ? -scale : scale, scale);
        this.layers[l].addChild(sprite);
        this.pieces.push({ sprite, y, factor: layer.factor, half: (texture.height * scale) / 2 });
        y -= zone.step * (0.8 + 0.4 * rand(i, l + 5));
      }
    });
  }

  /** Small fish far off, where the reef is alive. */
  private buildShoals(fish: Texture): void {
    const lively = REEF_ZONES.filter((z) => reefLookAt((z.bottom + z.top) / 2).coral > 0);
    const bottom = Math.max(...lively.map((z) => z.bottom));
    const top = Math.min(...lively.map((z) => z.top));
    for (let i = 0; i < SHOALS; i++) {
      const y = bottom + ((top - bottom) * (i + 0.5)) / SHOALS;
      const heading = i % 2 ? -1 : 1;
      const group = new Container();
      const tint = lerpColor(reefLookAt(y).light, REEF_CORALS[i % REEF_CORALS.length], 0.5);
      for (let j = 0; j < SHOAL_FISH; j++) {
        const sprite = new Sprite({ texture: fish, anchor: 0.5, x: (j % 3) * 22 + rand(j, i + 41) * 14 - 30, y: Math.floor(j / 3) * 16 + rand(j, i + 43) * 12 - 14, tint });
        sprite.scale.set(heading * (0.55 + 0.25 * rand(j, i + 47)), 0.55 + 0.25 * rand(j, i + 47));
        group.addChild(sprite);
      }
      this.shoalLayer.addChild(group);
      this.shoals.push({ group, y, phase: rand(i, 51), speed: heading * SHOAL_SPEED });
    }
  }

  private buildShafts(): void {
    const bottom = REEF_ZONES[0].bottom;
    const top = REEF_ZONES[REEF_ZONES.length - 1].top;
    let y = bottom;
    for (let i = 0; y > top; i++, y -= 230 + rand(i, 21) * 120) {
      const look = reefLookAt(y);
      if (look.shafts < 0.05) continue;
      const scale = 1.3 + rand(i, 23);
      const sprite = new Sprite({ texture: this.tex.shaft, x: 40 + rand(i, 22) * 420, y: y * SHAFT_FACTOR - 260, tint: look.light, alpha: look.shafts * (0.5 + 0.4 * rand(i, 24)), blendMode: 'add' as BLEND_MODES });
      sprite.scale.set(scale);
      this.shaftLayer.addChild(sprite);
      this.shafts.push({ sprite, y, factor: SHAFT_FACTOR, half: 320 * scale });
    }
  }
}
