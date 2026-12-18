import { Container, Sprite } from 'pixi.js';
import { backdropTextures } from '../art/backdropTextures';
import { AMBIENT_FX_PALETTE, sectionPaletteAt } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { SectionDef } from '../../../game/level/LevelDef';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { RateEmitter } from '../../../vfx/emitters';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import type { LabBackdropDef } from '../data/level1Backdrop';

const GRATE_RATE = 3;
const FEED_RATE = 2.5;
/** Ambient bubbles over the whole channel (per second, on screen). */
const AMBIENT_RATE = 1.4;
/** A leaky joint bursts every LEAK_MIN..LEAK_MIN+LEAK_SPREAD seconds. */
const LEAK_MIN_S = 2.5;
const LEAK_SPREAD_S = 3.5;
/** FEED tube height (matches the backdrop's tube). */
const FEED_TUBE_H = 60;
/** A hall vent breathes out a plume every VENT_MIN..VENT_MIN+VENT_SPREAD seconds. */
const VENT_MIN_S = 1.6;
const VENT_SPREAD_S = 2.2;

interface Source {
  x: number;
  y: number;
  emitter: RateEmitter;
}

interface Leak {
  x: number;
  y: number;
  next: number;
}

/**
 * Ambient bubbles of the lab (plan 03, M2): thin columns from wall grates, bubbles inside the
 * FEED tubes, short bursts from leaky pipe joints and a few stray bubbles across the channel.
 * Everything goes to the world particle pool (shared budget) and only sources inside the camera
 * band emit; off-screen sources keep no backlog. Grates are backdrop art (tinted by section).
 */
export class LabAmbientFx {
  public readonly container = new Container({ label: 'lab-ambient' });
  private readonly grates: (Source & { sprite: Sprite })[] = [];
  private readonly feeds: Source[] = [];
  private readonly leaks: Leak[] = [];
  private readonly vents: (Leak & { dir: number })[] = [];
  private readonly ambient = new RateEmitter(AMBIENT_RATE);
  private time = 0;

  constructor(
    def: LabBackdropDef,
    private readonly sections: readonly SectionDef[],
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
    private readonly worldWidth: number,
  ) {
    const grate = backdropTextures(textures).grate;
    for (const g of def.grates) {
      const sprite = new Sprite({ texture: grate, anchor: 0.5, x: g.x, y: g.y, rotation: g.side === 'left' ? Math.PI / 2 : -Math.PI / 2 });
      this.container.addChild(sprite);
      this.grates.push({ x: g.x, y: g.y, emitter: new RateEmitter(GRATE_RATE), sprite });
    }
    for (const f of def.feeders) this.feeds.push({ x: f.x, y: f.y, emitter: new RateEmitter(FEED_RATE) });
    def.vents.forEach((v, i) => this.vents.push({ x: v.x, y: v.y, dir: v.side === 'left' ? 1 : -1, next: 0.5 + i * 0.7 }));
    def.leaks.forEach((l, i) => this.leaks.push({ x: l.x, y: l.y, next: LEAK_MIN_S * (0.4 + 0.3 * i) }));
  }

  /** @param hallRunning the machine hall is powered (its vents steam). */
  public update(dt: number, band: WorldBand, hallRunning = true): void {
    if (dt <= 0 || !Number.isFinite(band.top)) return;
    this.time += dt;
    const palette = sectionPaletteAt(this.sections, (band.top + band.bottom) / 2);
    this.container.tint = palette.structure;

    for (const g of this.grates) {
      const on = inBand(band, g.y);
      g.sprite.visible = on;
      const n = g.emitter.tick(dt, on);
      if (n > 0) this.vfx.bubbles(g.x, g.y, n, 0.55, 0, -10, 3);
    }
    for (const f of this.feeds) {
      const n = f.emitter.tick(dt, inBand(band, f.y - FEED_TUBE_H, f.y));
      // Tiny bubbles inside the tube, rising to its top.
      for (let i = 0; i < n; i++) {
        this.vfx.streamBubble(f.x + (Math.random() - 0.5) * 6, f.y - 4, 0, -30, 20, 1.3, 0.28, 0.7);
      }
    }
    for (const l of this.leaks) {
      if (this.time < l.next) continue;
      l.next = this.time + LEAK_MIN_S + Math.random() * LEAK_SPREAD_S;
      if (inBand(band, l.y)) this.vfx.bubbles(l.x, l.y, 5, 0.7, (l.x < this.worldWidth / 2 ? 1 : -1) * 40, -20, 2);
    }
    for (const v of this.vents) {
      if (this.time < v.next) continue;
      v.next = this.time + VENT_MIN_S + Math.random() * VENT_SPREAD_S;
      if (!hallRunning || !inBand(band, v.y)) continue;
      // Hot water out of the machines: a pale plume rolling off the wall and up.
      this.vfx.puff(v.x, v.y, v.dir, -0.35, AMBIENT_FX_PALETTE.steam, 5);
      this.vfx.bubbles(v.x + v.dir * 6, v.y, 2, 0.5, v.dir * 30, -20, 3);
    }
    const n = this.ambient.tick(dt);
    for (let i = 0; i < n; i++) {
      // Stray bubbles appear anywhere on screen (they fade in) and drift up across the channel.
      const y = band.top + Math.random() * (band.bottom - band.top);
      this.vfx.streamBubble(Math.random() * this.worldWidth, y, 0, -25 - Math.random() * 20, 6, 7, 0.25 + Math.random() * 0.25, 0.45);
    }
  }

  public destroy(): void {
    // Textures belong to the factory's atlas.
    this.container.destroy({ children: true });
  }
}
