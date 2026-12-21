import { Container, NineSliceSprite, Sprite, Texture } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { DoorDef } from '../../../game/level/LevelDef';
import type { DoorArt } from '../../../render/contracts/doorArt';
import { trenchSurfaceTextures, TRENCH_SLICE } from '../art/surfaceTextures';
import { wreckTextures } from '../art/wreckTextures';
import { LIGHT_CODE, SURFACE_ART } from '../art/trenchPalette';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { materialOf } from './TrenchSurfacesView';

const OPEN_S = 0.9;

/**
 * Art look of one door of Level 2 (plan 10 §3.7, F2): a heavy plate of the zone's material (hull
 * plates in the wreck, obsidian for the river's seal) with a hub wheel, a hazard-stripe band and a
 * warning lamp. `slide`/`wings` shrink toward their hinge, `lid` flips up (like the greybox, so the
 * timing of the collider matches). The cyclic bulkheads' warning lamps stay with the greybox lamps.
 */
export class TrenchDoorArt implements DoorArt {
  public readonly view = new Container({ label: 'trench-door-art' });
  public readonly doorId: string;
  private readonly parts: Container[] = [];
  private readonly lamp: Sprite;
  private isOpen: boolean;

  constructor(
    private readonly def: DoorDef,
    textures: TextureFactory,
    private readonly clock: AnimClock,
  ) {
    this.doorId = def.id;
    this.isOpen = Boolean(def.open);
    const tex = trenchSurfaceTextures(textures);
    const wreck = wreckTextures(textures);
    const { x, y, w, h } = def.shape;
    const material = materialOf({ shape: def.shape, surface: def.surface }, y + h / 2);
    const halves = def.style === 'wings' ? [0, 1] : [0];
    const partW = w / halves.length;
    for (const i of halves) {
      const part = new Container();
      const fromRight = i === 1;
      const left = fromRight ? -partW : 0;
      const plate = new NineSliceSprite({
        texture: tex.body[material],
        leftWidth: TRENCH_SLICE,
        topHeight: TRENCH_SLICE,
        rightWidth: TRENCH_SLICE,
        bottomHeight: TRENCH_SLICE,
        width: Math.max(partW, TRENCH_SLICE * 2),
        height: Math.max(h, TRENCH_SLICE * 2),
      });
      plate.position.set(left, 0);
      part.addChild(plate);
      // Hazard-stripe band along the closing edge and a hub wheel in the middle of a big plate.
      const band = new Sprite({ texture: Texture.WHITE, tint: SURFACE_ART.hazard.spike, alpha: 0.55 });
      const horizontal = w >= h;
      if (horizontal) {
        band.position.set(left + 4, h / 2 - 1.5);
        band.setSize(Math.max(1, partW - 8), 3);
      } else {
        band.position.set(left + partW / 2 - 1.5, 4);
        band.setSize(3, Math.max(1, h - 8));
      }
      part.addChild(band);
      if (Math.min(partW, h) >= 36) {
        const hub = new Sprite({ texture: wreck.wheel, anchor: 0.5, tint: SURFACE_ART.hull.rivet, alpha: 0.85 });
        hub.position.set(left + partW / 2, h / 2);
        part.addChild(hub);
      }
      part.position.set(fromRight ? x + w : x, y);
      this.view.addChild(part);
      this.parts.push(part);
    }
    // A small warning lamp on a steel collar above the far end of the door.
    const soft = trenchBackdropTextures(textures).soft;
    const collar = new Sprite({ texture: soft, anchor: 0.5, tint: SURFACE_ART.hull.dark });
    collar.setSize(14, 14);
    this.lamp = new Sprite({ texture: soft, anchor: 0.5, blendMode: 'add' });
    this.lamp.setSize(18, 18);
    collar.position.set(x + w - 8, y - 5);
    this.lamp.position.copyFrom(collar.position);
    this.view.addChild(collar, this.lamp);
    this.apply(this.isOpen, true);
  }

  public setOpen(open: boolean, instant: boolean): void {
    this.apply(open, instant);
  }

  public reset(): void {
    this.apply(Boolean(this.def.open), true);
  }

  private apply(open: boolean, instant: boolean): void {
    this.isOpen = open;
    this.lamp.tint = open ? LIGHT_CODE.safe : LIGHT_CODE.alarm;
    this.lamp.alpha = open ? 0.5 : 0.9;
    for (const part of this.parts) {
      this.clock.timeline.killTweensOf(part);
      this.clock.timeline.killTweensOf(part.scale);
      if (this.def.style === 'lid') {
        const to = { rotation: open ? -1.9 : 0, alpha: open ? 0.55 : 1 };
        if (instant) Object.assign(part, to);
        else this.clock.to(part, { ...to, duration: open ? 0.35 : 0.2, ease: open ? 'back.out(2)' : 'power2.in' });
      } else {
        const x = open ? 0.04 : 1;
        if (instant) part.scale.x = x;
        else this.clock.to(part.scale, { x, duration: open ? OPEN_S : 0.22, ease: open ? 'power2.inOut' : 'power3.in' });
      }
    }
  }

  public destroy(): void {
    for (const part of this.parts) {
      this.clock.timeline.killTweensOf(part);
      this.clock.timeline.killTweensOf(part.scale);
    }
    this.view.destroy({ children: true });
  }
}
