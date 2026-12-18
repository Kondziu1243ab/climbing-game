import { Container, Sprite, TilingSprite } from 'pixi.js';
import { faunaTextures, type FaunaTextures } from '../art/faunaTextures';
import { CURRENT_PALETTE, SHRIMP_PALETTE } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { Shrimp } from '../../../game/entities/Shrimp';
import type { RectShape, Vec2 } from '../../../physics/types';
import type { HazardArt, HazardKind } from '../../../render/contracts/hazardArt';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import type { ZoneDef } from '../../../game/level/LevelDef';

/** A machine-driven current winds down over about this long once its group goes offline (s). */
const WIND_DOWN_S = 1.8;
const POP_S = 0.28;
const BAND_PAD = 40;

interface Current {
  rect: RectShape;
  group: string | undefined;
  dir: Vec2;
  speed: number;
  root: Container;
  /** Streaks and chevrons (hidden once the machines are off; the fans stay). */
  flow: Container;
  streaks: TilingSprite;
  chevrons: TilingSprite;
  fans: { rotor: Sprite; x: number; y: number }[];
  /** Machine power 0..1: the flow, the fans and the visibility all scale with it. */
  power: number;
  bubbleClock: number;
}

interface ShrimpParts {
  shrimp: Shrimp;
  body: Sprite;
  halo: Sprite;
  seed: number;
  /** Time since it was eaten (s); -1 while it swims. */
  eaten: number;
}

/**
 * Shrimps and directional currents in the art look (plan 03, K8):
 * - shrimps: a curled coral shrimp with a soft halo (it reads in the dark), bobbing and flicking
 *   its tail; eaten, it pops (swells and fades) with a puff of bubbles;
 * - currents: soft streaks and chevrons flowing along the force; machine-driven ones (with a group)
 *   have intake fans, and once the group sensor is shorted they wind down smoothly (the flow slows,
 *   fans spin down, the streaks fade) instead of vanishing at once.
 * Shrimps sit in `lit` (they keep their light in a blackout), currents in `unlit`.
 */
export class FaunaView implements HazardArt {
  public readonly kinds: readonly HazardKind[] = ['zones', 'shrimps'];
  public readonly unlit = new Container({ label: 'currents' });
  public readonly lit = new Container({ label: 'shrimps' });
  private readonly tex: FaunaTextures;
  private readonly currents: Current[] = [];
  private readonly shrimps: ShrimpParts[];
  private time = 0;
  private fresh = true;

  /**
   * @param fans intake fan positions of machine-driven currents (world), drawn at the current
   *   they are nearest to.
   */
  constructor(
    zones: readonly ZoneDef[],
    shrimps: readonly Shrimp[],
    fans: readonly Vec2[],
    textures: TextureFactory,
    private readonly vfx: WorldVfx,
    private readonly groupOnline: (group: string) => boolean,
  ) {
    this.tex = faunaTextures(textures);
    for (const zone of zones) if (zone.kind === 'directional') this.currents.push(this.current(zone.rect, zone.force, zone.group));
    for (const fan of fans) this.addFan(fan);
    this.shrimps = shrimps.map((shrimp, i) => this.shrimp(shrimp, i));
  }

  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    const fresh = this.fresh;
    this.fresh = false;
    for (const c of this.currents) {
      const online = c.group === undefined || this.groupOnline(c.group);
      // Back online only after a restart: then at full power at once.
      if (online) c.power = 1;
      else c.power = fresh ? 0 : Math.max(0, c.power - dt / WIND_DOWN_S);
      const bottom = Math.max(c.rect.y + c.rect.h, ...c.fans.map((f) => f.y + 40));
      const on = inBand(band, c.rect.y - BAND_PAD, bottom + BAND_PAD);
      c.root.visible = on;
      c.flow.visible = c.power > 0;
      if (!on || c.power <= 0) continue;
      // Ease-out of the flow: speed falls with the square of the power (a coasting stop).
      const flow = c.speed * c.power * c.power * dt;
      c.chevrons.tilePosition.x += c.dir.x * flow;
      c.chevrons.tilePosition.y += c.dir.y * flow;
      c.streaks.tilePosition.x += c.dir.x * flow * 1.7;
      c.streaks.tilePosition.y += c.dir.y * flow * 1.7;
      c.chevrons.alpha = 0.32 * c.power;
      c.streaks.alpha = (reduced ? 0.18 : 0.3) * c.power;
      for (const fan of c.fans) fan.rotor.rotation += dt * 9 * c.power * c.power;
      // Bubbles drawn into the fans while they run.
      c.bubbleClock += dt * c.power;
      if (c.fans.length > 0 && c.bubbleClock > 0.35) {
        c.bubbleClock = 0;
        const fan = c.fans[Math.floor(Math.random() * c.fans.length)];
        this.vfx.bubbles(fan.x + (Math.random() - 0.5) * 50, fan.y - 50, 2, 0.8, 0, c.speed * 0.6, 10);
      }
    }

    for (const s of this.shrimps) {
      const { shrimp, body, halo } = s;
      if (shrimp.collected && s.eaten < 0) s.eaten = fresh ? POP_S : this.pop(s);
      if (!shrimp.collected) s.eaten = -1;
      if (s.eaten >= 0) s.eaten += dt;
      const popping = s.eaten >= 0 && s.eaten < POP_S;
      const shown = (s.eaten < 0 || popping) && inBand(band, shrimp.position.y - BAND_PAD, shrimp.position.y + BAND_PAD);
      body.visible = shown;
      halo.visible = shown;
      if (!shown) continue;
      const t = this.time + s.seed;
      const bob = reduced ? 1.5 : 3;
      body.position.set(shrimp.position.x, shrimp.position.y + Math.sin(t * 3) * bob);
      halo.position.copyFrom(body.position);
      // A tail flick now and then: a quick squash along the body.
      const flick = Math.max(0, Math.sin(t * 1.7)) ** 12;
      body.rotation = Math.sin(t * 2.2) * 0.12 - flick * 0.15;
      const swell = popping ? 1 + (s.eaten / POP_S) * 0.8 : 1;
      body.scale.set(swell * (1 - flick * 0.12) * (s.seed % 2 < 1 ? 1 : -1), swell * (1 + flick * 0.08));
      body.alpha = popping ? 1 - s.eaten / POP_S : 1;
      halo.alpha = (popping ? 1 - s.eaten / POP_S : 0.55 + 0.2 * Math.sin(t * 2.6)) * 0.8;
      halo.scale.set(swell);
    }
  }

  public reset(): void {
    this.fresh = true;
    for (const s of this.shrimps) s.eaten = -1;
  }

  public destroy(): void {
    // Textures belong to the factory.
    this.unlit.destroy({ children: true });
    this.lit.destroy({ children: true });
  }

  /** Eaten: bubbles and a coral spark burst; returns the pop's start time. */
  private pop(s: ShrimpParts): number {
    const { x, y } = s.shrimp.position;
    this.vfx.bubbles(x, y, 6, 0.9, 0, -30, 10);
    this.vfx.sparks(x, y, 5, SHRIMP_PALETTE.shine);
    return 0;
  }

  private current(rect: RectShape, force: Vec2, group: string | undefined): Current {
    const strength = Math.hypot(force.x, force.y) || 1;
    const root = new Container();
    const common = { x: rect.x, y: rect.y, width: rect.w, height: rect.h, blendMode: 'add' as const };
    const streaks = new TilingSprite({ texture: this.tex.streaks, tint: CURRENT_PALETTE.streak, ...common });
    const chevrons = new TilingSprite({ texture: this.tex.chevrons, tint: CURRENT_PALETTE.chevron, ...common });
    // Chevrons point +y in the tile: turn the tiles' content toward the force.
    const angle = Math.atan2(force.y, force.x) - Math.PI / 2;
    chevrons.tileTransform.rotation = angle;
    streaks.tileTransform.rotation = angle;
    const flow = new Container();
    flow.addChild(streaks, chevrons);
    root.addChild(flow);
    this.unlit.addChild(root);
    return {
      rect,
      group,
      dir: { x: force.x / strength, y: force.y / strength },
      speed: Math.min(140, strength * 0.12),
      root,
      flow,
      streaks,
      chevrons,
      fans: [],
      power: 1,
      bubbleClock: 0,
    };
  }

  private addFan(pos: Vec2): void {
    if (this.currents.length === 0) return;
    const distance = (c: Current) => Math.abs(Math.min(Math.max(pos.y, c.rect.y), c.rect.y + c.rect.h) - pos.y);
    const c = this.currents.reduce((best, cur) => (distance(cur) < distance(best) ? cur : best));
    const rotor = new Sprite({ texture: this.tex.fanRotor, x: pos.x, y: pos.y });
    const housing = new Sprite({ texture: this.tex.fanHousing, x: pos.x, y: pos.y });
    c.root.addChild(rotor, housing);
    c.fans.push({ rotor, x: pos.x, y: pos.y });
  }

  private shrimp(shrimp: Shrimp, index: number): ShrimpParts {
    const halo = new Sprite({ texture: this.tex.halo, blendMode: 'add', tint: SHRIMP_PALETTE.halo });
    const body = new Sprite({ texture: this.tex.shrimp });
    this.lit.addChild(halo, body);
    return { shrimp, body, halo, seed: (index * 1.37) % 4, eaten: -1 };
  }
}
