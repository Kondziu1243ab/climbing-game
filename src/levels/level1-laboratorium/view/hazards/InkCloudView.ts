import { Container, Sprite } from 'pixi.js';
import { hazardTextures, INK_PUFF_R } from '../../../../art/hazardTextures';
import type { TextureFactory } from '../../../../art/TextureFactory';
import type { InkCloud } from '../../../../entities/hazards/InkCloud';
import type { HazardArt, HazardKind } from '../../../../ui/gameplay/hazardArt';
import { inBand, type WorldBand } from '../../../../ui/gameplay/worldBand';

/** Puffs per cloud and clouds drawn at once (a shot leaves one cloud that lives about a second). */
const PUFFS = 6;
const MAX_CLOUDS = 6;

interface Slot {
  cloud: InkCloud | null;
  puffs: Sprite[];
  /** Per puff: offset angle, distance (fraction of the radius), size and spin. */
  shape: { angle: number; dist: number; size: number; spin: number }[];
}

/**
 * Ink clouds in their art look (plan 03, M3): instead of two flat circles, a diffusing cloud of
 * soft puffs. The puffs drift outward and grow while the cloud fades with its `strength`, so it
 * spreads out like ink in water. Its extent stays around the cloud's real radius (the area that
 * blinds sensors). Read-only over `runtime.inkClouds`; sprites come from a fixed pool.
 */
export class InkCloudView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['ink'];
  public readonly unlit = new Container({ label: 'ink' });
  public readonly lit = new Container({ label: 'ink-lit' });
  private readonly slots: Slot[] = [];
  private time = 0;

  constructor(
    private readonly clouds: readonly InkCloud[],
    textures: TextureFactory,
  ) {
    const texture = hazardTextures(textures).inkPuff;
    for (let i = 0; i < MAX_CLOUDS; i++) {
      const puffs = Array.from({ length: PUFFS }, () => new Sprite({ texture, anchor: 0.5, visible: false }));
      this.lit.addChild(...puffs);
      this.slots.push({ cloud: null, puffs, shape: [] });
    }
  }

  public update(dt: number, band: WorldBand): void {
    this.time += dt;
    // Free the slots of clouds that are gone.
    for (const slot of this.slots) {
      if (slot.cloud && !this.clouds.includes(slot.cloud)) this.release(slot);
    }
    for (const cloud of this.clouds) {
      let slot = this.slots.find((s) => s.cloud === cloud);
      if (!slot) {
        slot = this.slots.find((s) => s.cloud === null);
        if (!slot) continue; // More clouds than the pool: the oldest ones are already drawn.
        this.claim(slot, cloud);
      }
      const { position, radius } = cloud;
      const s = cloud.strength;
      const visible = inBand(band, position.y - radius * 1.5, position.y + radius * 1.5);
      const spread = 1 - s;
      slot.puffs.forEach((puff, i) => {
        puff.visible = visible;
        if (!visible) return;
        const p = slot.shape[i];
        // Puffs drift outward and grow as the ink diffuses.
        const d = radius * (p.dist + 0.35 * spread);
        puff.x = position.x + Math.cos(p.angle) * d;
        puff.y = position.y + Math.sin(p.angle) * d - spread * 6;
        puff.scale.set(((radius * p.size) / INK_PUFF_R) * (0.7 + 0.6 * spread));
        puff.rotation = p.spin * this.time;
        puff.alpha = Math.min(1, s * 1.3) * 0.85;
      });
    }
  }

  public reset(): void {
    for (const slot of this.slots) this.release(slot);
  }

  public destroy(): void {
    // The texture belongs to the factory's atlas.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  private claim(slot: Slot, cloud: InkCloud): void {
    slot.cloud = cloud;
    // A new random shape per cloud: no two shots leave the same blot.
    slot.shape = slot.puffs.map((_, i) => ({
      angle: (i / PUFFS) * Math.PI * 2 + Math.random() * 0.9,
      dist: i === 0 ? 0 : 0.25 + Math.random() * 0.3,
      size: i === 0 ? 0.75 : 0.45 + Math.random() * 0.25,
      spin: (Math.random() - 0.5) * 0.6,
    }));
  }

  private release(slot: Slot): void {
    slot.cloud = null;
    for (const puff of slot.puffs) puff.visible = false;
  }
}
