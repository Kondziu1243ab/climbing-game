import { Container, NineSliceSprite, Sprite, Texture } from 'pixi.js';
import {
  backdropTextures,
  BIG_WINDOW_SLICE,
  CATWALK_SLICE,
  CONVEYOR_SLICE,
  PIPE_SLICE,
  placardTexture,
  RAIL_SLICE,
  RIB_SLICE,
  signTexture,
  type BackdropTextures,
} from '../art/backdropTextures';
import { sectionPaletteAt } from '../art/labPalette';
import { atmosphereTextures, RAY_LENGTH, WATER_GLOW_RADIUS, type AtmosphereTextures } from '../art/atmosphereTextures';
import { RAYS, rayLook, seeded, SNOW_PLANES, snowY } from './atmosphereLooks';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { SectionDef } from '../../../game/level/LevelDef';
import { inBand, type WorldBand } from '../../../render/looks/worldBand';
import { itemWorldY, layerOffset, PARALLAX_FACTOR, type ParallaxItem, type ParallaxLayerId } from '../data/level1Parallax';

const FLANGE_SPACING = 260;
/** Marine-snow flecks per depth plane (the `low` quality preset keeps the near plane only). */
const SNOW_PER_PLANE = 22;
/** Overall brightness of the light shafts. */
const RAY_STRENGTH = 0.55;
/** Deep glows in the water behind the far layer. */
const GLOWS = [
  { u: 0.3, v: 0.35, radius: 260, alpha: 0.55, phase: 0 },
  { u: 0.75, v: 0.72, radius: 200, alpha: 0.4, phase: 2.1 },
] as const;

interface Fleck {
  sprite: Sprite;
  plane: number;
  u: number;
  seed: number;
  phase: number;
}
const MULLION_PX = 8;

interface ItemView {
  item: ParallaxItem;
  view: Container;
  /** Half of the item's height (world px), for the band test. */
  half: number;
  /** Drifting light (caustics, steam): rest X and phase. */
  drift?: { x: number; phase: number };
  /** Part swinging around its own pivot (hook, arm, gauge needle): rest angle, amplitude, speed. */
  swing?: { part: Container; rest: number; amp: number; speed: number; phase: number; jitter?: boolean };
}

/**
 * Parallax background of the lab (plan 03, J2, §3.1), the art view of the `backdrop` slot:
 * - water: a gradient of the section palette (`bgTop` → `bgBottom`) over the band on screen,
 *   blended across section borders; it replaces the greybox channel;
 * - `far` / `mid` / `near` layers moving at 0.18 / 0.5 / 1 of the camera, each tinted with its
 *   palette token, so the white pieces of the `backdrop` atlas take the colour of the section;
 * - signs (own textures, untinted) on top.
 *
 * Low contrast on purpose: the route and the wall edges must stay the brightest thing on screen.
 * On the `low` quality preset (2 parallax layers) the mid layer is skipped.
 */
export class LabParallaxView {
  public readonly container = new Container({ label: 'lab-parallax' });
  private readonly waterBase = new Sprite(Texture.WHITE);
  private readonly waterTop: Sprite;
  private readonly layers: Record<ParallaxLayerId, Container> = {
    far: new Container({ label: 'far' }),
    mid: new Container({ label: 'mid' }),
    near: new Container({ label: 'near' }),
  };
  private readonly signs = new Container({ label: 'signs' });
  /** Water atmosphere (plan 06): deep glows, light shafts, marine snow in two depth planes. */
  private readonly glows = new Container({ label: 'water-glow' });
  private readonly rays = new Container({ label: 'light-rays' });
  private readonly snow = [new Container({ label: 'snow-far' }), new Container({ label: 'snow-near' })];
  private readonly flecks: Fleck[] = [];
  private readonly atmo: AtmosphereTextures;
  /** Clips the shafts to the channel (at the hall's zoom-out the side frames show beside it). */
  private readonly raysMask = new Sprite(Texture.WHITE);
  private reducedMotion = false;
  private readonly items: ItemView[] = [];
  private readonly tex: BackdropTextures;
  private time = 0;

  constructor(
    items: readonly ParallaxItem[],
    private readonly sections: readonly SectionDef[],
    textures: TextureFactory,
    private readonly worldWidth: number,
  ) {
    this.tex = backdropTextures(textures);
    this.waterTop = new Sprite(this.tex.gradient);
    this.signs.alpha = 0.75;
    // Three planes of depth: the further, the fainter (the route must stay the brightest thing).
    this.layers.far.alpha = 0.4;
    this.layers.mid.alpha = 0.55;
    this.layers.near.alpha = 0.8;
    for (const item of items) this.items.push(this.build(item, textures));
    this.atmo = atmosphereTextures(textures);
    this.buildAtmosphere();
    this.container.addChild(
      this.waterBase,
      this.waterTop,
      this.glows,
      this.layers.far,
      this.rays,
      this.raysMask,
      this.snow[0],
      this.layers.mid,
      this.layers.near,
      this.snow[1],
      this.signs,
    );
  }

  /** `dt` is world time; `parallaxLayers` comes from the quality preset (3 = all, 2 = no mid layer). */
  /** Reduced motion: the shafts hold still and the snow stops drifting. */
  public setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
  }

  public update(dt: number, band: WorldBand, parallaxLayers: number): void {
    if (!Number.isFinite(band.top) || !Number.isFinite(band.bottom)) return;
    this.time += dt;
    const cameraY = (band.top + band.bottom) / 2;
    const palette = sectionPaletteAt(this.sections, cameraY);

    for (const sprite of [this.waterBase, this.waterTop]) {
      sprite.position.set(0, band.top);
      sprite.setSize(this.worldWidth, band.bottom - band.top);
    }
    this.waterBase.tint = palette.bgBottom;
    this.waterTop.tint = palette.bgTop;

    this.layers.far.tint = palette.far;
    this.layers.mid.tint = palette.mid;
    this.layers.near.tint = palette.structure;
    this.layers.mid.visible = parallaxLayers >= 3;
    for (const id of ['far', 'mid', 'near'] as const) this.layers[id].y = layerOffset(cameraY, PARALLAX_FACTOR[id]);
    this.signs.y = this.layers.near.y;

    this.updateAtmosphere(band, cameraY, palette.accent, parallaxLayers);

    for (const v of this.items) {
      const y = itemWorldY(v.item, cameraY);
      const on = inBand(band, y - v.half, y + v.half);
      v.view.visible = on;
      if (on && v.drift) {
        v.view.x = v.drift.x + Math.sin(this.time * 0.25 + v.drift.phase) * 26;
        v.view.alpha = 0.55 + 0.45 * Math.sin(this.time * 0.6 + v.drift.phase * 1.7);
      }
      if (on && v.swing) {
        const w = v.swing;
        // A gauge needle trembles (fast, irregular); hooks and arms swing slowly.
        const wobble = w.jitter ? Math.sin(this.time * 23 + w.phase) * 0.06 + Math.sin(this.time * 7.3) * 0.12 : 0;
        w.part.rotation = w.rest + Math.sin(this.time * w.speed + w.phase) * w.amp + wobble;
      }
    }
  }

  public destroy(): void {
    // Textures belong to the factory (atlas and signs): destroy only the display objects.
    this.container.destroy({ children: true });
  }

  private buildAtmosphere(): void {
    for (const g of GLOWS) {
      const sprite = new Sprite({ texture: this.atmo.waterGlow, anchor: 0.5, alpha: g.alpha });
      sprite.scale.set(g.radius / WATER_GLOW_RADIUS);
      this.glows.addChild(sprite);
    }
    for (let i = 0; i < RAYS.length; i++) {
      // Additive light; all the shafts sit together, so the blend mode never alternates.
      this.rays.addChild(new Sprite({ texture: this.atmo.ray, blendMode: 'add' }));
    }
    this.rays.mask = this.raysMask;
    SNOW_PLANES.forEach((plane, p) => {
      for (let i = 0; i < SNOW_PER_PLANE; i++) {
        const sprite = new Sprite({ texture: this.atmo.snow, anchor: 0.5, alpha: plane.alpha * (0.6 + 0.4 * seeded(i, p + 7)) });
        sprite.scale.set(plane.scale * (0.7 + 0.6 * seeded(i, p + 3)));
        this.snow[p].addChild(sprite);
        this.flecks.push({ sprite, plane: p, u: seeded(i, p + 1), seed: seeded(i, p + 2), phase: seeded(i, p + 5) * Math.PI * 2 });
      }
    });
  }

  /** Places the glows, shafts and snow over the band on screen, tinted with the section's light. */
  private updateAtmosphere(band: WorldBand, cameraY: number, light: number, parallaxLayers: number): void {
    const height = band.bottom - band.top;
    const t = this.reducedMotion ? 0 : this.time;
    this.glows.tint = light;
    this.rays.tint = light;
    this.glows.children.forEach((sprite, i) => {
      const g = GLOWS[i];
      sprite.position.set(g.u * this.worldWidth + Math.sin(t * 0.07 + g.phase) * 30, band.top + g.v * height);
    });
    this.rays.children.forEach((sprite, i) => {
      const look = rayLook(i, this.worldWidth, this.time, this.reducedMotion);
      sprite.position.set(look.x, band.top - 30);
      sprite.rotation = look.rotation;
      // Kept faint: the route and the hero must stay the brightest things on screen.
      sprite.alpha = look.alpha * RAY_STRENGTH;
      sprite.scale.set(look.widthScale, (height * 1.1) / RAY_LENGTH);
    });
    this.raysMask.position.set(0, band.top);
    this.raysMask.setSize(this.worldWidth, height);
    this.snow[0].visible = parallaxLayers >= 3;
    for (const f of this.flecks) {
      const plane = SNOW_PLANES[f.plane];
      const y = snowY(f.seed, height, cameraY, plane.factor, t, plane.fall);
      f.sprite.position.set(f.u * this.worldWidth + Math.sin(t * 0.5 + f.phase) * 5, band.top + y);
    }
  }

  private build(item: ParallaxItem, textures: TextureFactory): ItemView {
    const f = PARALLAX_FACTOR[item.layer];
    const x = item.x;
    const y = item.y * f;
    let view: Container;
    let half: number;
    let drift: ItemView['drift'];
    let swing: ItemView['swing'];
    const slice = (texture: Texture, l: number, t: number, w: number, h: number) =>
      new NineSliceSprite({ texture, leftWidth: l, rightWidth: l, topHeight: t, bottomHeight: t, width: w, height: h, anchor: 0.5, x, y });
    switch (item.piece) {
      case 'truss':
      case 'aquarium':
      case 'centrifuge': {
        const sprite = new Sprite({ texture: this.tex[item.piece], anchor: 0.5, x, y });
        if (item.flip) sprite.scale.x = -1;
        sprite.alpha = item.piece === 'truss' ? 0.75 : 0.9;
        view = sprite;
        half = sprite.height / 2;
        break;
      }
      case 'caustic': {
        const sprite = new Sprite({ texture: this.tex.caustic, anchor: 0.5, x, y });
        sprite.scale.set(1.4, 1);
        view = sprite;
        half = sprite.height / 2;
        drift = { x, phase: item.y * 0.013 };
        break;
      }
      case 'bigWindow': {
        const w = item.w ?? 300;
        const h = item.h ?? 500;
        const group = new Container({ x, y });
        const frame = new NineSliceSprite({
          texture: this.tex.bigWindow,
          leftWidth: BIG_WINDOW_SLICE,
          topHeight: BIG_WINDOW_SLICE,
          rightWidth: BIG_WINDOW_SLICE,
          bottomHeight: BIG_WINDOW_SLICE,
          width: w,
          height: h,
          anchor: 0.5,
        });
        // Mullions: one upright, two transoms.
        const bars = [
          new Sprite({ texture: Texture.WHITE, anchor: 0.5, width: MULLION_PX, height: h - 8 }),
          new Sprite({ texture: Texture.WHITE, anchor: 0.5, y: -h / 6, width: w - 8, height: MULLION_PX * 0.75 }),
          new Sprite({ texture: Texture.WHITE, anchor: 0.5, y: h / 4, width: w - 8, height: MULLION_PX * 0.75 }),
        ];
        for (const bar of bars) bar.alpha = 0.7;
        group.addChild(frame, ...bars);
        view = group;
        half = h / 2;
        break;
      }
      case 'catwalk': {
        const w = item.w ?? 450;
        view = new NineSliceSprite({
          texture: this.tex.catwalk,
          leftWidth: CATWALK_SLICE,
          topHeight: 0,
          rightWidth: CATWALK_SLICE,
          bottomHeight: 0,
          width: w,
          height: this.tex.catwalk.height,
          anchor: 0.5,
          x,
          y,
        });
        view.alpha = 0.85;
        half = this.tex.catwalk.height / 2;
        break;
      }
      case 'pipe': {
        const h = item.h ?? 800;
        const group = new Container({ x, y });
        const body = new NineSliceSprite({
          texture: this.tex.pipe,
          leftWidth: 0,
          topHeight: PIPE_SLICE,
          rightWidth: 0,
          bottomHeight: PIPE_SLICE,
          width: this.tex.pipe.width,
          height: h,
          anchor: 0.5,
        });
        group.addChild(body);
        for (let fy = -h / 2 + FLANGE_SPACING / 2; fy < h / 2 - 20; fy += FLANGE_SPACING) {
          group.addChild(new Sprite({ texture: this.tex.flange, anchor: 0.5, y: fy }));
        }
        // Slanted pipes cut across the route's lines: keep them quieter.
        group.alpha = item.angle ? 0.55 : 0.8;
        if (item.angle) group.rotation = item.angle;
        view = group;
        half = item.angle ? (h / 2) * Math.abs(Math.cos(item.angle)) + 12 : h / 2;
        break;
      }
      case 'porthole': {
        view = new Sprite({ texture: this.tex.porthole, anchor: 0.5, x, y });
        half = 32;
        break;
      }
      case 'gaugeTank': {
        const group = new Container({ x, y });
        const needle = new Sprite({ texture: this.tex.needle, anchor: { x: 0.5, y: 0.9 }, y: -78 });
        group.addChild(new Sprite({ texture: this.tex.gaugeTank, anchor: 0.5 }), needle);
        if (item.flip) group.scale.x = -1;
        view = group;
        half = 95;
        swing = { part: needle, rest: 0.6, amp: 0.25, speed: 0.9, phase: item.y * 0.01, jitter: true };
        break;
      }
      case 'steam': {
        const sprite = new Sprite({ texture: this.tex.steam, anchor: 0.5, x, y });
        sprite.scale.set(1.6);
        view = sprite;
        half = 60;
        drift = { x, phase: item.y * 0.017 };
        break;
      }
      case 'crane': {
        const group = new Container({ x, y });
        const hook = new Sprite({ texture: this.tex.hook, anchor: { x: 0.5, y: 0 }, x: 30, y: 24 });
        group.addChild(new Sprite({ texture: this.tex.crane, anchor: { x: 0.5, y: 0.3 } }), hook);
        view = group;
        half = 200;
        swing = { part: hook, rest: 0, amp: 0.07, speed: 0.7, phase: item.y * 0.01 };
        break;
      }
      case 'conveyor': {
        view = slice(this.tex.conveyor, CONVEYOR_SLICE, 0, item.w ?? 450, this.tex.conveyor.height);
        half = 20;
        break;
      }
      case 'arm': {
        const sprite = new Sprite({ texture: this.tex.arm, x, y });
        if (item.flip) sprite.scale.x = -1;
        view = sprite;
        half = 170;
        swing = { part: sprite, rest: 0, amp: 0.18, speed: 0.8, phase: item.y * 0.013 };
        break;
      }
      case 'rib': {
        view = slice(this.tex.rib, RIB_SLICE, 0, item.w ?? 450, this.tex.rib.height);
        half = 18;
        break;
      }
      case 'rail': {
        view = slice(this.tex.rail, 0, RAIL_SLICE, this.tex.rail.width, item.h ?? 1000);
        half = (item.h ?? 1000) / 2;
        break;
      }
      case 'placard': {
        const sprite = new Sprite({ texture: placardTexture(textures, item.icon ?? 'warning'), anchor: 0.5, x, y });
        this.signs.addChild(sprite);
        return { item, view: sprite, half: 16 };
      }
      case 'sign': {
        const sprite = new Sprite({ texture: signTexture(textures, item.text ?? ''), anchor: 0.5, x, y });
        this.signs.addChild(sprite);
        return { item, view: sprite, half: sprite.height / 2 };
      }
    }
    this.layers[item.layer].addChild(view);
    return { item, view, half, drift, swing };
  }
}
