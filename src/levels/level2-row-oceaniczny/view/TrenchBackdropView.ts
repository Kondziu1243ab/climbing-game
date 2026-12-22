import { BLEND_MODES, Container, Sprite, Texture } from 'pixi.js';
import { lerpColor } from '../../../art/palette';
import { lightTextures } from '../../../art/lightTextures';
import type { TextureFactory } from '../../../art/TextureFactory';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { LEVEL2_ZONES } from '../data/level2Look';
import { KEEL_Y } from '../data/level2Map';
import { backdropHalf } from './silhouetteSize';
import { trenchBackdropTextures, trenchGradientTexture, type TrenchBackdropTextures } from '../art/backdropTextures';
import { LIGHT_CODE, ZONE_LOOKS, zoneAt, zoneLookAt } from '../art/trenchPalette';
import {
  BACKGROUND_LIGHT_MAX_ALPHA,
  deepLightFade,
  EXPLORER_ZONES,
  ExplorerClock,
  explorerPose,
  layoutDeepLights,
  layoutSilhouettes,
  MAX_BACKGROUND_LIGHTS,
  PASSER_ZONES,
  PasserClock,
  passerPose,
  rand,
  silhouetteWorldY,
  TRENCH_PARALLAX,
  type DeepLight,
  type SilhouetteItem,
  type TrenchLayerId,
} from './backdropLooks';

/** Marine snow: flecks per plane (only light shows them: they sit under the darkness). */
const SNOW_PER_PLANE = 26;
const SNOW_PLANES = [
  { factor: 0.4, alpha: 0.4, scale: 0.1, fall: 6 },
  { factor: 0.75, alpha: 0.65, scale: 0.16, fall: 10 },
] as const;
const SNOW_X = { min: -420, max: 870 } as const;
/** The wide water sprites reach past the channel: a turned world shows far more of X. */
const WATER_X = { min: -3200, max: 3650 } as const;
/** Far lights live in a parallax plane of their own. */
const DEEP_FACTOR = 0.3;
/** The far animals and the wreck's shape: dim flat shapes in the gloom, no glow and no outline. */
const PASSER_TINT = 0x35597c;
const PASSER_ALPHA = 0.42;
const WRECK_SHADOW = { x: 250, scale: 2.4, tilt: -0.22, tint: 0x233c56, alpha: 0.42, reach: 1700 } as const;

interface SilhouetteView {
  item: SilhouetteItem;
  sprite: Sprite;
  half: number;
}

interface Fleck {
  sprite: Sprite;
  plane: number;
  u: number;
  seed: number;
  phase: number;
}

/**
 * The backdrop of Level 2 (plan 10, Etap C), the art look of the `backdrop` slot:
 * - `container` (under the darkness): the water gradient of the zone, three layers of dark
 *   silhouettes (fault walls, spires, far hulls, ribs, chains) and marine snow. In the real dark
 *   they show only where light reaches, which is the point;
 * - `lights` (over the darkness, additive): the lonely far lights (§3.11) — at most five at once,
 *   never brighter than ~30% of a real light — and the explorer of the depths, a probe that drifts
 *   by now and then, and the dim shapes of big animals and of the wreck ahead.
 * The pieces live in the world container, so the turn of the river turns them with everything else.
 */
export class TrenchBackdropView {
  public readonly container = new Container({ label: 'trench-backdrop' });
  public readonly lights = new Container({ label: 'trench-deep-lights' });

  private readonly tex: TrenchBackdropTextures;
  private readonly waterBase = new Sprite(Texture.WHITE);
  private readonly waterTop: Sprite;
  private readonly layers: Record<TrenchLayerId, Container> = {
    far: new Container({ label: 'far' }),
    mid: new Container({ label: 'mid' }),
    near: new Container({ label: 'near' }),
  };
  private readonly snow = [new Container({ label: 'snow-far' }), new Container({ label: 'snow-near' })];
  private readonly flecks: Fleck[] = [];
  private readonly silhouettes: SilhouetteView[] = [];

  private readonly deepLights: DeepLight[];
  private readonly lightPool: { glow: Sprite; fish: Sprite }[] = [];
  private readonly explorer = new ExplorerClock(1);
  private readonly passer = new PasserClock();
  private readonly passerSprite: Sprite;
  private passerAnchor = 0;
  /** The dark bulk of the ship, seen on the way up to it. */
  private readonly wreckShadow: Sprite;
  private readonly probeBody: Sprite;
  private readonly probeGlow: Sprite;
  private readonly probeBeam: Sprite;
  /** Route Y the current explorer pass is anchored to. */
  private explorerAnchor = 0;
  private time = 0;

  constructor(textures: TextureFactory) {
    this.tex = trenchBackdropTextures(textures);
    this.waterTop = new Sprite(trenchGradientTexture(textures));
    this.layers.far.alpha = 0.7;
    this.layers.mid.alpha = 0.8;
    this.layers.near.alpha = 0.9;

    for (const item of layoutSilhouettes()) {
      const texture = this.tex[item.kind];
      const sprite = new Sprite({ texture, anchor: 0.5 });
      sprite.scale.set(item.scale * (item.flip ? -1 : 1), item.scale);
      sprite.rotation = item.tilt;
      sprite.position.set(item.x, item.y * TRENCH_PARALLAX[item.layer]);
      sprite.visible = false;
      this.layers[item.layer].addChild(sprite);
      this.silhouettes.push({ item, sprite, half: backdropHalf(item.kind) * item.scale });
    }

    SNOW_PLANES.forEach((plane, p) => {
      for (let i = 0; i < SNOW_PER_PLANE; i++) {
        const sprite = new Sprite({ texture: this.tex.soft, anchor: 0.5, alpha: plane.alpha * (0.6 + 0.4 * rand(i, p + 7)) });
        sprite.scale.set(plane.scale * (0.7 + 0.6 * rand(i, p + 3)));
        this.snow[p].addChild(sprite);
        this.flecks.push({ sprite, plane: p, u: rand(i, p + 1), seed: rand(i, p + 2), phase: rand(i, p + 5) * Math.PI * 2 });
      }
    });

    this.container.addChild(this.waterBase, this.waterTop, this.layers.far, this.snow[0], this.layers.mid, this.layers.near, this.snow[1]);

    // Far lights (over the darkness).
    this.deepLights = layoutDeepLights(LEVEL2_ZONES, ZONE_LOOKS);
    for (let i = 0; i < MAX_BACKGROUND_LIGHTS; i++) {
      const glow = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, visible: false });
      const fish = new Sprite({ texture: this.tex.fish, anchor: 0.5, blendMode: 'add' as BLEND_MODES, visible: false });
      this.lights.addChild(glow, fish);
      this.lightPool.push({ glow, fish });
    }
    this.wreckShadow = new Sprite({ texture: this.tex.hull, anchor: 0.5, visible: false, tint: WRECK_SHADOW.tint });
    this.wreckShadow.scale.set(WRECK_SHADOW.scale);
    this.wreckShadow.rotation = WRECK_SHADOW.tilt;
    this.passerSprite = new Sprite({ texture: this.tex.whale, anchor: 0.5, visible: false, tint: PASSER_TINT });
    this.lights.addChildAt(this.wreckShadow, 0);
    this.lights.addChildAt(this.passerSprite, 1);
    this.probeBeam = new Sprite({ texture: lightTextures(textures).beam, anchor: { x: 0, y: 0.5 }, blendMode: 'add' as BLEND_MODES, visible: false });
    this.probeBody = new Sprite({ texture: this.tex.probe, anchor: 0.5, visible: false });
    this.probeGlow = new Sprite({ texture: this.tex.soft, anchor: 0.5, blendMode: 'add' as BLEND_MODES, visible: false });
    this.lights.addChild(this.probeBeam, this.probeBody, this.probeGlow);
  }

  /** The explorer starts over with a restart (it is a flavour, not progress). */
  public reset(): void {
    this.explorer.reset();
    this.passer.reset();
  }

  public update(dt: number, band: WorldBand, parallaxLayers: number, reducedMotion: boolean): void {
    if (!Number.isFinite(band.top) || !Number.isFinite(band.bottom)) return;
    if (!reducedMotion) this.time += dt;
    const cameraY = (band.top + band.bottom) / 2;
    const look = zoneLookAt(cameraY);

    for (const sprite of [this.waterBase, this.waterTop]) {
      sprite.position.set(WATER_X.min, band.top);
      sprite.setSize(WATER_X.max - WATER_X.min, band.bottom - band.top);
    }
    this.waterBase.tint = look.bgBottom;
    this.waterTop.tint = look.bgTop;

    this.layers.far.tint = look.far;
    this.layers.mid.tint = look.mid;
    this.layers.near.tint = look.near;
    this.layers.mid.visible = parallaxLayers >= 3;
    for (const id of ['far', 'mid', 'near'] as const) this.layers[id].y = cameraY * (1 - TRENCH_PARALLAX[id]);
    for (const s of this.silhouettes) {
      const y = silhouetteWorldY(s.item, cameraY);
      s.sprite.visible = inBand(band, y - s.half, y + s.half);
    }

    // Snow is pale and cold in every zone: a warm or coloured fleck would read as a lure or a jelly.
    this.updateSnow(band, cameraY, lerpColor(0x7d93a8, look.accent, 0.12), parallaxLayers, reducedMotion);
    this.updateLights(dt, cameraY, look.life, reducedMotion);
    this.updatePasser(dt, cameraY, reducedMotion);
    this.updateWreckShadow(cameraY);
  }

  public destroy(): void {
    // Textures belong to the factory: destroy only the display objects.
    this.container.destroy({ children: true });
    this.lights.destroy({ children: true });
  }

  private updateSnow(band: WorldBand, cameraY: number, light: number, parallaxLayers: number, reducedMotion: boolean): void {
    const height = band.bottom - band.top;
    const t = reducedMotion ? 0 : this.time;
    this.snow[0].visible = parallaxLayers >= 3;
    for (const f of this.flecks) {
      const plane = SNOW_PLANES[f.plane];
      // Wrapped into the band; the camera moves it at its plane's factor, and it sinks slowly.
      const raw = f.seed * height - cameraY * plane.factor + t * plane.fall;
      const y = ((raw % height) + height) % height;
      f.sprite.tint = light;
      f.sprite.position.set(SNOW_X.min + (SNOW_X.max - SNOW_X.min) * f.u + Math.sin(t * 0.5 + f.phase) * 6, band.top + y);
    }
  }

  private updateLights(dt: number, cameraY: number, life: number, reducedMotion: boolean): void {
    const zone = zoneAt(cameraY);
    // The explorer: a pass starts only where the zone allows it, and not with reduced motion.
    const wasAway = this.explorer.t < 0;
    if (!reducedMotion) this.explorer.update(dt, EXPLORER_ZONES.has(zone.id));
    if ((wasAway && this.explorer.t >= 0) || Number.isNaN(this.explorerAnchor)) this.explorerAnchor = cameraY;
    this.drawExplorer(cameraY);

    // Far lights: the strongest ones in reach, keeping to the budget.
    const budget = MAX_BACKGROUND_LIGHTS - (this.explorer.t >= 0 ? 1 : 0);
    const candidates = this.deepLights
      .map((light) => ({ light, fade: deepLightFade(light.y, cameraY) }))
      .filter((c) => c.fade > 0)
      .sort((a, b) => b.fade - a.fade)
      .slice(0, budget);
    this.lightPool.forEach((slot, i) => {
      const c = candidates[i];
      slot.glow.visible = !!c;
      slot.fish.visible = false;
      if (!c) return;
      const { light, fade } = c;
      const ph = this.time * ((Math.PI * 2) / light.period) + light.phase;
      const worldY = light.y * DEEP_FACTOR + cameraY * (1 - DEEP_FACTOR);
      const k = fade * life;
      if (light.kind === 'jelly') {
        // A distant jellyfish: a violet smudge breathing and drifting, no shape.
        slot.glow.tint = LIGHT_CODE.jelly;
        slot.glow.position.set(light.x + Math.sin(ph) * 40, worldY + Math.sin(ph * 1.3) * 26);
        slot.glow.scale.set(2.6 + 0.3 * Math.sin(ph * 2));
        slot.glow.alpha = BACKGROUND_LIGHT_MAX_ALPHA * 0.55 * k * (0.75 + 0.25 * Math.sin(ph * 2));
      } else if (light.kind === 'fish') {
        // A far fish: one small yellow point sliding sideways, no pulse (it is not a lure).
        const dir = Math.cos(ph) >= 0 ? 1 : -1;
        slot.glow.tint = 0xd9b24a;
        slot.glow.position.set(light.x + Math.sin(ph) * 140, worldY);
        slot.glow.scale.set(0.35);
        slot.glow.alpha = BACKGROUND_LIGHT_MAX_ALPHA * 0.7 * k;
        slot.fish.visible = true;
        slot.fish.tint = 0xd9b24a;
        slot.fish.scale.set(dir * 0.8, 0.8);
        slot.fish.position.copyFrom(slot.glow.position);
        slot.fish.alpha = BACKGROUND_LIGHT_MAX_ALPHA * k;
      } else {
        // Plankton: a few cold sparks that flicker and go out.
        slot.glow.tint = LIGHT_CODE.safe;
        slot.glow.position.set(light.x + Math.sin(ph * 0.7) * 24, worldY + Math.cos(ph * 0.5) * 18);
        slot.glow.scale.set(0.28);
        slot.glow.alpha = BACKGROUND_LIGHT_MAX_ALPHA * 0.8 * k * Math.max(0, Math.sin(ph * 3));
      }
    });
  }

  private updatePasser(dt: number, cameraY: number, reducedMotion: boolean): void {
    const wasAway = this.passer.t < 0;
    if (!reducedMotion) this.passer.update(dt, PASSER_ZONES.has(zoneAt(cameraY).id));
    if (wasAway && this.passer.t >= 0) this.passerAnchor = cameraY;
    const on = !reducedMotion && this.passer.t >= 0;
    this.passerSprite.visible = on;
    if (!on) return;
    const pose = passerPose(this.passer.t, this.passer.pass);
    this.passerSprite.texture = this.tex[pose.kind];
    this.passerSprite.position.set(225 + pose.x, this.passerAnchor * DEEP_FACTOR + cameraY * (1 - DEEP_FACTOR) + pose.y);
    this.passerSprite.scale.set(pose.heading, 1);
    this.passerSprite.alpha = PASSER_ALPHA * pose.strength;
  }

  /** Comes out of the gloom below the keel and is gone once the hero is inside. */
  private updateWreckShadow(cameraY: number): void {
    const ahead = cameraY - KEEL_Y;
    const fade = ahead <= 0 ? 0 : Math.min(1, ahead / 300, (WRECK_SHADOW.reach - ahead) / 600);
    this.wreckShadow.visible = fade > 0;
    if (fade <= 0) return;
    // A far plane of its own: it grows nearer slowly, a little above the middle of the screen.
    this.wreckShadow.position.set(WRECK_SHADOW.x, KEEL_Y * DEEP_FACTOR + cameraY * (1 - DEEP_FACTOR) - 80);
    this.wreckShadow.alpha = WRECK_SHADOW.alpha * fade;
  }

  private drawExplorer(cameraY: number): void {
    const on = this.explorer.t >= 0;
    this.probeBody.visible = on;
    this.probeGlow.visible = on;
    this.probeBeam.visible = on;
    if (!on) return;
    const pose = explorerPose(this.explorer.t, this.explorer.pass);
    const worldY = this.explorerAnchor * DEEP_FACTOR + cameraY * (1 - DEEP_FACTOR) + pose.y;
    const x = 225 + pose.x;
    const a = pose.strength * BACKGROUND_LIGHT_MAX_ALPHA;
    this.probeBody.position.set(x, worldY);
    this.probeBody.tint = 0x9fb8cc;
    this.probeBody.alpha = a * 1.2;
    this.probeBody.scale.x = Math.cos(pose.heading) >= 0 ? 1 : -1;
    // The lamp sits at the nose; the beam leaves from it along the heading.
    const lampX = x + Math.cos(pose.heading) * 8 * (this.probeBody.scale.x);
    this.probeGlow.position.set(x + 10 * this.probeBody.scale.x, worldY);
    this.probeGlow.tint = LIGHT_CODE.probe;
    this.probeGlow.scale.set(0.55);
    this.probeGlow.alpha = a * 2;
    this.probeBeam.position.set(lampX, worldY);
    this.probeBeam.rotation = pose.heading;
    this.probeBeam.tint = LIGHT_CODE.probe;
    this.probeBeam.scale.set(2.4);
    this.probeBeam.alpha = a * 0.55;
  }
}
