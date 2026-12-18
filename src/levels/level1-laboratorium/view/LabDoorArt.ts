import { prefersReducedMotion } from '../../../anim/motion';
import { Container, Graphics, NineSliceSprite, Sprite, TilingSprite } from 'pixi.js';
import type { AnimClock } from '../../../anim/AnimClock';
import { EASES } from '../../../anim/gsapSetup';
import { doorTextures, GASKET_SLICE, PLATE_SLICE, RIVET_TILE_H, type DoorTextures } from '../art/doorTextures';
import { HAZARD_PALETTE, HERO_FX } from '../../../art/palette';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { DoorDef } from '../../../game/level/LevelDef';
import type { DoorArt } from '../../../render/contracts/doorArt';
import type { WorldVfx } from '../../../vfx/WorldVfx';

const STRIPE_H = 5;
const TOOTH_PITCH = 10;
const TOOTH_TRAVEL = 9;

interface Leaf {
  root: Container;
  /** X when closed and when open. */
  closedX: number;
  openX: number;
  /** Latch teeth on the seam (wings only) and their closed / retracted x. */
  teeth: Sprite[];
  toothX: number[];
  toothDir: number;
}

/**
 * Art look of one script-driven door of the lab (plan 03, K7, §3.3):
 * - `slide` (airlock ×2, shaft bulkhead): a heavy riveted plate retracting into the left wall,
 *   masked by the door's opening. Airlock doors rattle under pressure before they move and puff
 *   when they slam; a lamp over the door shows red (closed) or green (open);
 * - `wings` (purge valve, hatch): two halves with interlocking latch teeth and a split hub; the
 *   teeth pull back first, then the halves part into the walls. A sticky door (the valve the hero
 *   grabs) carries the turquoise gasket of sticky surfaces. The hatch opens with foam.
 * The collider is the runtime's; this only animates. Motion runs on the world clock.
 */
export class LabDoorArt implements DoorArt {
  public readonly view = new Container({ label: 'door-art' });
  private readonly leaves: Leaf[] = [];
  private readonly lamp: Sprite | null = null;
  private readonly lampGlow: Sprite | null = null;
  private readonly heavy: boolean;
  private readonly wings: boolean;
  private isOpen: boolean;
  private seq: gsap.core.Timeline | null = null;
  /** Airlock cycle (lamp blinking amber, pumps breathing bubbles), until this door opens. */
  private cycleTl: gsap.core.Timeline | null = null;
  /** Called when this door closes with its animation (the lower airlock door starts the cycle). */
  public onClosed: (() => void) | null = null;

  constructor(
    private readonly def: DoorDef,
    textures: TextureFactory,
    private readonly clock: AnimClock,
    private readonly vfx: WorldVfx,
  ) {
    const tex = doorTextures(textures);
    const { x, y, w, h } = def.shape;
    this.heavy = def.id.startsWith('airlock');
    this.wings = def.style === 'wings';
    const content = new Container();
    const mask = new Graphics().rect(x, y - 3, w, h + 6).fill({ color: 0xffffff });
    content.mask = mask;
    this.view.addChild(content, mask);

    if (this.wings) {
      const half = w / 2;
      this.leaves.push(this.leaf(tex, half, h, x, x - half - 6, 1), this.leaf(tex, half, h, x + half, x + w + 6, -1));
    } else {
      this.leaves.push(this.leaf(tex, w, h, x, x - w - 6, 0));
    }
    for (const leaf of this.leaves) {
      leaf.root.y = y;
      content.addChild(leaf.root);
    }
    if (!this.wings) {
      this.lampGlow = new Sprite({ texture: tex.glow, anchor: 0.5, blendMode: 'add', x: x + w - 10, y: y - 7, alpha: 0.7 });
      this.lamp = new Sprite({ texture: tex.lamp, x: x + w - 10, y: y - 7 });
      this.view.addChild(this.lampGlow, this.lamp);
    }
    this.isOpen = !Boolean(def.open);
    this.setOpen(Boolean(def.open), true);
  }

  public get doorId(): string {
    return this.def.id;
  }

  public setOpen(open: boolean, instant: boolean): void {
    if (open === this.isOpen && !instant) return;
    this.isOpen = open;
    this.kill();
    this.setLamp(open);
    if (!open && !instant) this.onClosed?.();
    if (instant) {
      for (const leaf of this.leaves) {
        leaf.root.x = open ? leaf.openX : leaf.closedX;
        leaf.teeth.forEach((t, i) => (t.x = leaf.toothX[i] - (open ? TOOTH_TRAVEL * leaf.toothDir : 0)));
      }
      return;
    }
    const seq = this.clock.sequence();
    this.seq = seq;
    const { x, y, w, h } = this.def.shape;
    const seamX = this.wings ? x + w / 2 : x + w;
    if (open) {
      if (this.heavy && !prefersReducedMotion()) seq.to(this.roots(), { x: '+=2.5', duration: 0.35, ease: EASES.rattle });
      if (this.wings) {
        seq.to(this.allTeeth(), { x: (i: number) => this.toothTarget(i, true), duration: 0.2, ease: 'power2.in' });
        seq.call(() => this.burst(seamX, y + h / 2));
      }
      const duration = this.heavy ? 0.85 : this.wings ? 0.5 : 0.45;
      // All leaves part together, after the rattle or the latches.
      this.leaves.forEach((leaf, i) => seq.to(leaf.root, { x: leaf.openX, duration, ease: 'power2.inOut' }, i === 0 ? '>' : '<'));
      if (this.heavy) seq.call(() => this.vfx.puff(x + 6, y + h / 2, 1, 0, HERO_FX.bubble, 3), undefined, '<');
    } else {
      for (const leaf of this.leaves) {
        seq.to(leaf.root, { x: leaf.closedX, duration: this.heavy ? 0.55 : 0.4, ease: 'power3.in' }, 0);
      }
      seq.call(() => this.slam(seamX, y + h / 2));
      if (this.heavy && !prefersReducedMotion()) seq.to(this.roots(), { x: '-=2', duration: 0.3, ease: EASES.rattle });
      if (this.wings) seq.to(this.allTeeth(), { x: (i: number) => this.toothTarget(i, false), duration: 0.15, ease: 'back.out(2)' });
    }
  }

  public reset(): void {
    this.setOpen(Boolean(this.def.open), true);
  }

  public destroy(): void {
    this.kill();
    // Textures belong to the factory.
    this.view.destroy({ children: true });
  }

  /**
   * Airlock cycle (L8, §3.6): the lamp over this (closed) door blinks amber and the pump grates in
   * the chamber's walls breathe bubbles; it ends when the door opens (the lamp turns green).
   * @param walls x of the chamber's two walls; `top`/`bottom` its height.
   */
  public cycle(walls: readonly [number, number], top: number, bottom: number): void {
    if (this.isOpen) return;
    this.cycleTl?.kill();
    const tl = this.clock.sequence({ repeat: -1 });
    this.cycleTl = tl;
    if (this.lamp && this.lampGlow) {
      const lamp = this.lamp;
      const glow = this.lampGlow;
      tl.call(() => {
        lamp.tint = HAZARD_PALETTE.ledWarn;
        glow.tint = HAZARD_PALETTE.ledWarn;
        glow.alpha = 0.9;
      }, undefined, 0)
        .call(() => void (glow.alpha = 0.15), undefined, 0.25)
        .call(() => {
          const y = top + (bottom - top) * (0.35 + Math.random() * 0.45);
          this.vfx.bubbles(walls[0] + 6, y, 3, 0.9, 40, -20, 6);
          this.vfx.bubbles(walls[1] - 6, y + 20, 3, 0.9, -40, -20, 6);
        }, undefined, 0.3)
        .to({}, { duration: 0.5 });
    }
  }

  private kill(): void {
    this.seq?.kill();
    this.seq = null;
    this.cycleTl?.kill();
    this.cycleTl = null;
    if (this.lampGlow) this.lampGlow.alpha = 0.7;
    const tl = this.clock.timeline;
    tl.killTweensOf(this.roots());
    tl.killTweensOf(this.allTeeth());
  }

  private roots(): Container[] {
    return this.leaves.map((l) => l.root);
  }

  private allTeeth(): Sprite[] {
    return this.leaves.flatMap((l) => l.teeth);
  }

  private toothTarget(index: number, open: boolean): number {
    for (const leaf of this.leaves) {
      if (index < leaf.teeth.length) return leaf.toothX[index] - (open ? TOOTH_TRAVEL * leaf.toothDir : 0);
      index -= leaf.teeth.length;
    }
    return 0;
  }

  private setLamp(open: boolean): void {
    const tint = open ? HAZARD_PALETTE.ledSafe : HAZARD_PALETTE.ledDanger;
    if (this.lamp) this.lamp.tint = tint;
    if (this.lampGlow) this.lampGlow.tint = tint;
  }

  /** The valve breathes out a burst of bubbles, the hatch a white foam. */
  private burst(x: number, y: number): void {
    if (this.def.id === 'valve-hatch') {
      for (let i = -2; i <= 2; i++) this.vfx.puff(x + i * 14, y, i * 0.3, -1, HERO_FX.glint, 2);
      this.vfx.bubbles(x, y, 14, 1.1, 0, -60, 30);
    } else this.vfx.bubbles(x, y, 10, 1, 0, -40, 24);
  }

  private slam(x: number, y: number): void {
    this.vfx.puff(x, y, 0, -1, HERO_FX.bubble, this.heavy ? 4 : 2);
    if (this.heavy || this.wings) this.vfx.sparks(x, y, 3, HAZARD_PALETTE.stripeA);
  }

  /**
   * One leaf: a plate `w`×`h` drawn from 0 to w. `seam` is +1 when its seam is on the right
   * (left wing), -1 when on the left (right wing), 0 for a sliding door (no teeth).
   */
  private leaf(tex: DoorTextures, w: number, h: number, closedX: number, openX: number, seam: number): Leaf {
    const root = new Container();
    root.x = closedX;
    // Every leaf is drawn from 0 to w (the right wing's seam is its x = 0).
    const left = 0;
    const plate = new NineSliceSprite({
      texture: tex.plate,
      leftWidth: PLATE_SLICE,
      rightWidth: PLATE_SLICE,
      topHeight: PLATE_SLICE,
      bottomHeight: PLATE_SLICE,
      width: w,
      height: h,
      x: left,
    });
    root.addChild(plate);
    if (h >= 14 && w > 30) {
      root.addChild(new TilingSprite({ texture: tex.rivets, width: w - 16, height: RIVET_TILE_H, x: left + 8, y: Math.round((h - RIVET_TILE_H) / 2) }));
    }
    root.addChild(new TilingSprite({ texture: tex.stripes, width: w, height: STRIPE_H, x: left, y: h - STRIPE_H }));
    if (this.def.surface === 'SAFE_STICKY') {
      root.addChild(
        new NineSliceSprite({ texture: tex.gasket, leftWidth: GASKET_SLICE, rightWidth: GASKET_SLICE, topHeight: GASKET_SLICE, bottomHeight: GASKET_SLICE, width: w, height: h, x: left }),
      );
    }
    const teeth: Sprite[] = [];
    const toothX: number[] = [];
    if (seam !== 0) {
      const sx = seam > 0 ? w : 0;
      const rows = Math.max(2, Math.floor(h / TOOTH_PITCH));
      for (let r = 0; r < rows; r++) {
        // Interlocking: the left wing takes the even rows, the right wing the odd ones.
        if ((r % 2 === 0) !== seam > 0) continue;
        const ty = ((r + 0.5) * h) / rows;
        const tooth = new Sprite({ texture: tex.tooth, x: sx - seam * 4, y: ty, scale: { x: seam, y: 1 } });
        teeth.push(tooth);
        toothX.push(tooth.x);
        root.addChildAt(tooth, 0);
      }
      root.addChild(new Sprite({ texture: tex.hub, x: sx, y: h / 2, scale: { x: seam > 0 ? 1 : -1, y: Math.min(1, h / 32) } }));
    }
    return { root, closedX, openX, teeth, toothX, toothDir: seam };
  }
}
