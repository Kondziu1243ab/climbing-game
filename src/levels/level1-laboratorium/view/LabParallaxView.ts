import { Container, NineSliceSprite, Sprite, Texture } from 'pixi.js';
import { backdropTextures, BIG_WINDOW_SLICE, CATWALK_SLICE, PIPE_SLICE, signTexture, type BackdropTextures } from '../../../art/backdropTextures';
import { sectionPaletteAt } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { SectionDef } from '../../../game/LevelDef';
import { inBand, type WorldBand } from '../../../ui/gameplay/worldBand';
import { itemWorldY, layerOffset, PARALLAX_FACTOR, type ParallaxItem, type ParallaxLayerId } from '../level1Parallax';

const FLANGE_SPACING = 260;
const MULLION_PX = 8;

interface ItemView {
  item: ParallaxItem;
  view: Container;
  /** Half of the item's height (world px), for the band test. */
  half: number;
  /** Drifting light (caustics): rest X and phase. */
  drift?: { x: number; phase: number };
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
    this.container.addChild(this.waterBase, this.waterTop, this.layers.far, this.layers.mid, this.layers.near, this.signs);
  }

  /** `dt` is world time; `parallaxLayers` comes from the quality preset (3 = all, 2 = no mid layer). */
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

    for (const v of this.items) {
      const y = itemWorldY(v.item, cameraY);
      const on = inBand(band, y - v.half, y + v.half);
      v.view.visible = on;
      if (on && v.drift) {
        v.view.x = v.drift.x + Math.sin(this.time * 0.25 + v.drift.phase) * 26;
        v.view.alpha = 0.55 + 0.45 * Math.sin(this.time * 0.6 + v.drift.phase * 1.7);
      }
    }
  }

  public destroy(): void {
    // Textures belong to the factory (atlas and signs): destroy only the display objects.
    this.container.destroy({ children: true });
  }

  private build(item: ParallaxItem, textures: TextureFactory): ItemView {
    const f = PARALLAX_FACTOR[item.layer];
    const x = item.x;
    const y = item.y * f;
    let view: Container;
    let half: number;
    let drift: ItemView['drift'];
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
        group.alpha = 0.8;
        view = group;
        half = h / 2;
        break;
      }
      case 'sign': {
        const sprite = new Sprite({ texture: signTexture(textures, item.text ?? ''), anchor: 0.5, x, y });
        this.signs.addChild(sprite);
        return { item, view: sprite, half: sprite.height / 2 };
      }
    }
    this.layers[item.layer].addChild(view);
    return { item, view, half, drift };
  }
}
