import { BLEND_MODES, Container, Sprite, Texture } from 'pixi.js';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { Vec2 } from '../../../physics/types';
import { trenchBackdropTextures } from '../art/backdropTextures';
import { LIGHT_CODE, WRECK_ART } from '../art/trenchPalette';
import { wreckSurfaceTextures } from '../art/wreckSurfaceTextures';
import { HULL_L, HULL_R } from '../data/level2Map';
import { rand } from './backdropLooks';
import { TUMBLE_S, tumbleAlpha, tumbleOffset, type TumbleWay } from './tumbleLooks';

const PIECES = 16;
const PUFFS = 22;
const BUBBLES = 18;
const ADD = 'add' as BLEND_MODES;
/** Longest the tumble waits for the phone to be turned (s); a locked screen then sees it unturned. */
const HOLD_MAX_S = 2.5;

interface Item {
  s: Sprite;
  from: Vec2;
  delay: number;
  spin: number;
}

/**
 * The moment the wreck rolls onto its side, and the moment it rights itself on a rock (plan 11 D):
 * loose things tumble the new way down, dust bursts off the plating and bubbles break free; on the
 * way back up a shoulder of rock shoves in against the hull. With reduced motion only the dust
 * settles. Sprites only, over the darkness (it is a cutscene: it must be seen). Art look only.
 */
export class TumbleView {
  public readonly container = new Container({ label: 'tumble', visible: false });
  private readonly pieces: Item[] = [];
  private readonly puffs: Item[] = [];
  private readonly bubbles: Item[] = [];
  private readonly rock: Sprite;
  private way: TumbleWay = 'over';
  private t = -1;
  private held = 0;
  private centre: Vec2 = { x: 225, y: 0 };

  constructor(textures: TextureFactory) {
    const wreck = wreckSurfaceTextures(textures);
    const backdrop = trenchBackdropTextures(textures);
    const things = [wreck.barrel, wreck.chair, wreck.cargo, wreck.bottles, wreck.ring, ...wreck.debris];
    this.rock = new Sprite({ texture: backdrop.boulder, anchor: 0.5, tint: 0x1d2831 });
    this.container.addChild(this.rock);
    const make = (list: Item[], n: number, build: (i: number) => Sprite): void => {
      for (let i = 0; i < n; i++) {
        const s = build(i);
        this.container.addChild(s);
        list.push({ s, from: { x: 0, y: 0 }, delay: 0, spin: 0 });
      }
    };
    make(this.puffs, PUFFS, () => new Sprite({ texture: backdrop.soft, anchor: 0.5, tint: WRECK_ART.rustDust }));
    make(this.pieces, PIECES, (i) => new Sprite({ texture: things[i % things.length] as Texture, anchor: 0.5 }));
    make(this.bubbles, BUBBLES, () => new Sprite({ texture: backdrop.soft, anchor: 0.5, tint: LIGHT_CODE.safe, blendMode: ADD }));
  }

  /** Starts a tumble around `centre` (where the hero is). */
  public play(way: TumbleWay, centre: Vec2, reduced: boolean): void {
    this.way = way;
    this.centre = { ...centre };
    this.t = 0;
    this.held = 0;
    const seed = way === 'over' ? 0 : 40;
    // Over: the things come from the whole room around; upright: from what was the floor.
    const at = (i: number, salt: number, spreadY: number): Vec2 => ({
      x: HULL_L + 20 + rand(i, seed + salt) * (HULL_R - HULL_L - 40),
      y: centre.y + (rand(i, seed + salt + 1) - 0.65) * spreadY,
    });
    this.pieces.forEach((p, i) => {
      p.from = at(i, 401, 520);
      p.delay = rand(i, seed + 403) * 0.5;
      p.spin = (rand(i, seed + 404) - 0.5) * 7;
      p.s.scale.set(0.8 + rand(i, seed + 405) * 0.7);
      p.s.visible = !reduced;
    });
    this.puffs.forEach((p, i) => {
      p.from = at(i, 411, 620);
      p.delay = rand(i, seed + 413) * 0.6;
      p.spin = 0.5 + rand(i, seed + 414);
    });
    this.bubbles.forEach((p, i) => {
      p.from = at(i, 421, 500);
      p.delay = rand(i, seed + 423) * 0.8;
      p.spin = 0.04 + rand(i, seed + 424) * 0.07;
      p.s.visible = !reduced;
    });
    this.rock.visible = way === 'upright' && !reduced;
    this.container.visible = true;
    this.draw();
  }

  public clear(): void {
    this.t = -1;
    this.container.visible = false;
  }

  /** `turning` = the player is being asked to turn the phone: wait, so the moment is not missed. */
  public update(dt: number, turning: boolean): void {
    if (this.t < 0) return;
    const hold = turning && this.held < HOLD_MAX_S;
    this.container.visible = !hold;
    if (hold) {
      this.held += dt;
      return;
    }
    this.t += dt;
    if (this.t >= TUMBLE_S + 0.8) {
      this.clear();
      return;
    }
    this.draw();
  }

  private draw(): void {
    const t = this.t;
    for (const p of this.pieces) {
      const age = t - p.delay;
      const off = tumbleOffset(this.way, age);
      // The hull stops them: the side that is the floor.
      p.s.position.set(Math.min(HULL_R - 10, p.from.x + off.x), p.from.y + off.y);
      p.s.rotation = p.spin * Math.max(0, age);
      p.s.alpha = 0.85 * tumbleAlpha(age);
    }
    for (const p of this.puffs) {
      const age = t - p.delay;
      const k = Math.max(0, Math.min(1, age / 1.6));
      p.s.position.set(p.from.x, p.from.y);
      p.s.scale.set((0.2 + k * 0.7) * p.spin);
      p.s.alpha = age < 0 ? 0 : 0.28 * (1 - k) * Math.min(1, k * 8);
    }
    for (const p of this.bubbles) {
      const age = Math.max(0, t - p.delay);
      // Up the screen: against gravity, which is −X once the ship lies, −Y when it stands.
      const rise = age * (90 + p.spin * 900);
      const lying = this.way === 'over';
      p.s.position.set(p.from.x - (lying ? rise : 0) + Math.sin(age * 6 + p.delay * 9) * 4, p.from.y - (lying ? 0 : rise));
      p.s.scale.set(p.spin);
      p.s.alpha = 0.5 * tumbleAlpha(age);
    }
    if (this.rock.visible) {
      // The keel finds a rock: it shoves in from the side that was the floor.
      const k = Math.min(1, t / 1.0);
      this.rock.position.set(HULL_R + 220 - 150 * (1 - (1 - k) ** 3), this.centre.y + 190);
      this.rock.scale.set(1.5);
      this.rock.alpha = Math.min(1, t / 0.2, (TUMBLE_S + 0.8 - t) / 1);
    }
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
