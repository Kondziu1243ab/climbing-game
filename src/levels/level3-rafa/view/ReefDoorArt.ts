import gsap from 'gsap';
import { Container, Sprite, TilingSprite } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { killTweens } from '../../../anim/killTweens';
import { prefersReducedMotion } from '../../../anim/motion';
import type { DoorDef } from '../../../game/level/LevelDef';
import type { DoorArt } from '../../../render/contracts/doorArt';
import { reefLookAt, REEF_ART } from '../art/reefPalette';
import { CAP, type ReefSurfaceTextures } from '../art/surfaceTextures';

/** Stones close a gap faster than the vault falls apart. */
const MOVE_S = 0.6;
const RUBBLE = 7;

/**
 * Art look of the reef's doors (plan 14 §4.2): two halves of rock that close from the sides behind
 * the hero (the lair's crevice, the floor of the arena), and the coral vault of the arena that breaks
 * up and falls when the last crack is done.
 */
export class ReefDoorArt implements DoorArt {
  public readonly view = new Container({ label: 'reef-door-art' });
  public readonly doorId: string;
  private readonly halves: Container[] = [];
  private readonly rubble: Sprite[] = [];
  private readonly vault: boolean;
  private isOpen: boolean;

  constructor(
    private readonly def: DoorDef,
    textures: ReefSurfaceTextures,
    private readonly clock: AnimClock,
  ) {
    this.doorId = def.id;
    this.isOpen = Boolean(def.open);
    this.vault = def.surface === 'NON_STICKY';
    const { x, y, w, h } = def.shape;
    const look = reefLookAt(y);
    const holds = def.surface === 'SAFE_STICKY';
    const tint = this.vault ? REEF_ART.coralVault : look.rock;
    for (const side of [0, 1]) {
      // Each half grows out of its own side of the gap.
      const half = new Container({ x: side ? x + w : x, y });
      const left = side ? -w / 2 : 0;
      const rock = new TilingSprite({ texture: holds ? textures.rock : textures.slick, width: w / 2 + 1, height: h });
      rock.position.set(left, 0);
      rock.tint = tint;
      half.addChild(rock);
      if (holds) {
        const cap = new TilingSprite({ texture: textures.cap, width: w / 2 + 1, height: CAP.h });
        cap.position.set(left, -CAP.above);
        cap.tint = look.crust;
        half.addChild(cap);
      }
      // Round stones along the seam, so it reads as fallen rock and not as a hatch.
      for (let i = 0; i < 2; i++) {
        const stone = new Sprite({ texture: textures.boulder(34, 18, i), anchor: 0.5, x: left + (w / 2) * (0.3 + 0.45 * i), y: h * 0.72, tint });
        stone.rotation = (i - 0.5) * 0.5 * (side ? -1 : 1);
        half.addChild(stone);
      }
      this.halves.push(half);
      this.view.addChild(half);
    }
    if (this.vault) {
      for (let i = 0; i < RUBBLE; i++) {
        const stone = new Sprite({ texture: textures.boulder(34, 18, i % 3), anchor: 0.5, tint, visible: false });
        stone.scale.set(0.7 + ((i * 3) % 4) * 0.18);
        this.rubble.push(stone);
        this.view.addChild(stone);
      }
    }
    this.apply(this.isOpen, true);
  }

  public setOpen(open: boolean, instant: boolean): void {
    this.apply(open, instant);
  }

  public reset(): void {
    this.apply(Boolean(this.def.open), true);
  }

  public destroy(): void {
    killTweens([...this.halves, ...this.rubble].flatMap((p) => [p, p.scale]));
    this.view.destroy({ children: true });
  }

  private apply(open: boolean, instant: boolean): void {
    const changed = open !== this.isOpen;
    this.isOpen = open;
    for (const half of this.halves) {
      killTweens([half.scale]);
      const target = open ? 0 : 1;
      if (instant || !changed) {
        half.scale.x = target;
        half.visible = !open;
        continue;
      }
      half.visible = true;
      this.clock.add(
        gsap.to(half.scale, {
          x: target,
          duration: MOVE_S,
          ease: open ? 'power2.in' : 'back.out(1.4)',
          onComplete: () => (half.visible = !open),
        }),
      );
    }
    this.drop(open && changed && !instant && !prefersReducedMotion());
  }

  /** The vault comes down in pieces. */
  private drop(now: boolean): void {
    const { x, y, w } = this.def.shape;
    this.rubble.forEach((stone, i) => {
      killTweens([stone]);
      stone.visible = now;
      if (!now) return;
      stone.position.set(x + (w * (i + 0.5)) / RUBBLE, y + 10);
      stone.rotation = 0;
      stone.alpha = 1;
      this.clock.add(
        gsap.to(stone, {
          y: y + 320 + ((i * 53) % 140),
          rotation: (i % 2 ? 1 : -1) * (1.5 + (i % 3)),
          alpha: 0,
          duration: 1.1 + (i % 3) * 0.2,
          delay: (i % 4) * 0.07,
          ease: 'power1.in',
          onComplete: () => (stone.visible = false),
        }),
      );
    });
  }
}
