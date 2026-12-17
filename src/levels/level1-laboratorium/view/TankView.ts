import gsap from 'gsap';
import { Container, Sprite, Texture, type Rectangle } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { hazardTextures } from '../../../art/hazardTextures';
import { lightTextures } from '../../../art/lightTextures';
import { TANK_PALETTE } from '../../../art/palette';
import { TANK_SHEEN_H, tankTextures, type TankTextures } from '../../../art/tankTextures';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { DoorArt } from '../../../ui/gameplay/DoorsView';
import { inBand, type WorldBand } from '../../../ui/gameplay/worldBand';
import { RateEmitter } from '../../../vfx/emitters';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import { tankDiodeLook, type TankDiodeState } from './tankLook';

/** Walls of the prologue tank (`TANK` in the map): inner faces are 12 px in from these. */
export interface TankBounds {
  left: number;
  right: number;
  top: number;
}

const WALL = 12;
const LID_OPEN_ROTATION = -1.9;
const LATCH_OPEN_ROTATION = 1.35;
/** The lid flips a moment after the latch lets go. */
const LID_DELAY = 0.06;
/** Idle bubbles of the aerator per second. */
const AERATOR_RATE = 2.2;

/** Anchor that puts a baked piece's drawing origin on the sprite's position. */
function originAnchor(sprite: Sprite, frame: Rectangle): void {
  sprite.anchor.set(-frame.x / frame.width, -frame.y / frame.height);
}

/**
 * The prologue tank ABYSS-08 in its art look (plan 03, L7, design §3.4): tinted glass with
 * highlights, an aerator with a lazy bubble stream, the steel lid held by a latch and the status
 * diode. It is the art of the `tank-lid` door: when the intro opens it the latch flips off with a
 * hiss of steam, the lid pops on its hinge and the diode switches from steady cyan to an orange
 * blink. `back` (glass, aerator) goes behind the walls, `front` (glass highlights) in front of the
 * hero; both belong to the backdrop slot. All motion runs on the world clock.
 */
export class TankView implements DoorArt {
  public readonly doorId = 'tank-lid';
  public readonly view = new Container({ label: 'tank' });
  public readonly back = new Container({ label: 'tank-back' });
  public readonly front = new Container({ label: 'tank-front' });

  private readonly tex: TankTextures;
  private readonly lid: Sprite;
  private readonly latch: Sprite;
  private readonly lens: Sprite;
  private readonly glow: Sprite;
  private readonly aerator = new RateEmitter(AERATOR_RATE);
  private readonly inner: { x0: number; x1: number; top: number; bottom: number };
  private readonly latchPos: { x: number; y: number };
  private diode: TankDiodeState = 'contained';
  private time = 0;

  constructor(
    tank: TankBounds,
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly vfx: WorldVfx,
  ) {
    const x0 = tank.left + WALL;
    const x1 = tank.right - WALL;
    this.inner = { x0, x1, top: tank.top, bottom: 0 };
    this.tex = tankTextures(textures, x1 - x0);

    // Glass: a faint tint of the water inside and two highlights on the back pane.
    const water = new Sprite({ texture: Texture.WHITE, tint: TANK_PALETTE.glass, alpha: 0.06 });
    water.position.set(x0, tank.top);
    water.setSize(x1 - x0, -tank.top);
    this.back.addChild(water);
    this.back.addChild(this.sheen(x0 + 10, tank.top + 8, 0.14, 1), this.sheen(x0 + 24, tank.top + 18, 0.08, 0.6));
    const aerator = new Sprite(this.tex.aerator);
    originAnchor(aerator, this.tex.aerator.frame);
    aerator.position.set((x0 + x1) / 2, 0);
    this.back.addChild(aerator);

    // Front pane: two streaks over the hero, faint enough not to hide him.
    this.front.addChild(this.sheen(x1 - 22, tank.top + 12, 0.1, 0.9), this.sheen(x1 - 34, tank.top + 30, 0.06, 0.55));

    this.lid = new Sprite(this.tex.lid);
    originAnchor(this.lid, this.tex.lid.frame);
    this.lid.position.set(x0, tank.top);

    this.latchPos = { x: tank.right - WALL / 2, y: tank.top - 1 };
    this.latch = new Sprite(this.tex.latch);
    originAnchor(this.latch, this.tex.latch.frame);
    this.latch.position.set(this.latchPos.x, this.latchPos.y);

    // Status diode on the outer face of the right wall.
    const hz = hazardTextures(textures);
    const light = lightTextures(textures);
    const diodeX = tank.right + 8;
    const diodeY = tank.top + 22;
    const housing = new Sprite(this.tex.diodeHousing);
    housing.anchor.set(0.5);
    housing.position.set(diodeX, diodeY);
    this.lens = new Sprite(hz.diode);
    this.lens.anchor.set(0.5);
    this.lens.position.set(diodeX, diodeY);
    this.glow = new Sprite({ texture: light.halo, blendMode: 'add' });
    this.glow.anchor.set(0.5);
    this.glow.scale.set(0.6);
    this.glow.position.set(diodeX, diodeY);

    this.view.addChild(this.lid, this.latch, housing, this.lens, this.glow);
    this.reset();
  }

  public setOpen(open: boolean, instant: boolean): void {
    this.kill();
    this.diode = open ? 'breached' : 'contained';
    const lid = open ? LID_OPEN_ROTATION : 0;
    const latch = open ? LATCH_OPEN_ROTATION : 0;
    if (instant || !open) {
      this.lid.rotation = lid;
      this.latch.rotation = latch;
      return;
    }
    // The latch lets go with a hiss of steam, then the lid pops on its hinge.
    this.clock.to(this.latch, { rotation: latch, duration: 0.14, ease: 'power3.out' });
    this.vfx.puff(this.latchPos.x - 6, this.latchPos.y - 4, -0.35, -1, TANK_PALETTE.steam, 5);
    this.clock.to(this.lid, { rotation: lid, duration: 0.38, delay: LID_DELAY, ease: 'back.out(2)' });
  }

  public reset(): void {
    this.setOpen(false, true);
  }

  /** Diode and aerator; `dt` is world time (0 while frozen). */
  public update(dt: number, band: WorldBand, reduced: boolean): void {
    this.time += dt;
    const look = tankDiodeLook(this.diode, this.time, reduced);
    this.lens.tint = look.color;
    this.lens.alpha = look.lit;
    this.glow.tint = look.color;
    this.glow.alpha = look.glow;
    this.glow.visible = look.glow > 0;

    const { x0, x1, top, bottom } = this.inner;
    if (dt <= 0 || !inBand(band, top, bottom)) return;
    // Lazy bubbles from the aerator; with the lid shut they burst just under it.
    const life = this.diode === 'contained' ? 1.7 : 2.6;
    const n = this.aerator.tick(dt, true);
    const mid = (x0 + x1) / 2;
    for (let i = 0; i < n; i++) {
      this.vfx.streamBubble(mid + (Math.random() - 0.5) * 44, bottom - 6, (Math.random() - 0.5) * 6, -25, 55, life, 0.45, 0.6);
    }
  }

  public destroy(): void {
    this.kill();
    // Textures belong to the factory's atlases.
    this.view.destroy({ children: true });
    this.back.destroy({ children: true });
    this.front.destroy({ children: true });
  }

  private kill(): void {
    gsap.killTweensOf([this.lid, this.latch]);
  }

  private sheen(x: number, y: number, alpha: number, length: number): Sprite {
    const s = new Sprite({ texture: this.tex.sheen, tint: TANK_PALETTE.glass, alpha });
    s.position.set(x, y);
    s.height = TANK_SHEEN_H * length;
    return s;
  }
}
