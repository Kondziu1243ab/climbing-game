import gsap from 'gsap';
import { Container, Graphics, Rectangle, Text, type FederatedPointerEvent } from 'pixi.js';
import { t } from '../../i18n';
import type { Vec2 } from '../../physics/types';

const FONT_FAMILY = 'system-ui, -apple-system, sans-serif';
const ACCENT = 0xfca5a5;
const RING_R = 26;
/** Taps right after the tip opens are ignored (an accidental tap must not skip it). */
const MIN_OPEN_MS = 600;

/**
 * Freeze-frame tip: dims the scene, rings the object in question and shows a speech bubble with a
 * tail pointing at it. Screen-space; blocks the scene's input while open. The scene pauses the
 * runtime while a tip is open and hands us the target's screen position every frame.
 */
export class TipBubble extends Container {
  private readonly shade = new Graphics();
  private readonly ring = new Graphics();
  private readonly bubble = new Graphics();
  private readonly body = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: '600', fill: 0xf1f5f9, wordWrap: true, wordWrapWidth: 260, lineHeight: 21 },
  });
  private readonly cont = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '700', fill: ACCENT, letterSpacing: 1 },
  });
  private readonly bubbleGroup = new Container();

  private viewW = 0;
  private viewH = 0;
  private target: Vec2 = { x: 0, y: 0 };
  private openedAt = 0;
  private onClose: (() => void) | null = null;

  public constructor() {
    super();
    this.visible = false;
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.bubbleGroup.addChild(this.bubble, this.body, this.cont);
    this.addChild(this.shade, this.ring, this.bubbleGroup);
    this.on('pointerdown', (e: FederatedPointerEvent) => e.stopPropagation());
    this.on('pointerup', (e: FederatedPointerEvent) => {
      e.stopPropagation();
      this.dismiss();
    });
  }

  public get isOpen(): boolean {
    return this.visible;
  }

  public show(text: string, onClose: () => void): void {
    this.body.text = text;
    this.cont.text = t('tip_continue');
    this.onClose = onClose;
    this.openedAt = performance.now();
    this.visible = true;
    this.redraw();

    gsap.killTweensOf([this.shade, this.ring, this.ring.scale, this.bubbleGroup, this.bubbleGroup.scale, this.cont]);
    gsap.fromTo(this.shade, { alpha: 0 }, { alpha: 1, duration: 0.25 });
    gsap.fromTo(this.ring, { alpha: 0 }, { alpha: 1, duration: 0.25 });
    // The ring breathes so the eye finds the object at once.
    this.ring.scale.set(1);
    gsap.to(this.ring.scale, { x: 1.3, y: 1.3, duration: 0.7, ease: 'sine.inOut', repeat: -1, yoyo: true });
    // The bubble pops out of the tail's tip.
    this.bubbleGroup.alpha = 1;
    gsap.fromTo(this.bubbleGroup.scale, { x: 0.4, y: 0.4 }, { x: 1, y: 1, duration: 0.4, ease: 'back.out(2)' });
    gsap.fromTo(this.bubbleGroup, { alpha: 0 }, { alpha: 1, duration: 0.2 });
    gsap.fromTo(this.cont, { alpha: 0.35 }, { alpha: 1, duration: 0.8, ease: 'sine.inOut', repeat: -1, yoyo: true });
  }

  /** Closes the tip; `silent` skips the close callback (a restart replaces the scene state). */
  public dismiss(silent = false): void {
    if (!this.visible) return;
    if (!silent && performance.now() - this.openedAt < MIN_OPEN_MS) return;
    this.visible = false;
    gsap.killTweensOf([this.shade, this.ring, this.ring.scale, this.bubbleGroup, this.bubbleGroup.scale, this.cont]);
    const done = this.onClose;
    this.onClose = null;
    if (!silent) done?.();
  }

  public layout(width: number, height: number): void {
    this.viewW = width;
    this.viewH = height;
    this.hitArea = new Rectangle(0, 0, width, height);
    if (this.visible) this.redraw();
  }

  /** Screen position of the object the tip points at (updated every frame while open). */
  public setTarget(p: Vec2): void {
    if (p.x === this.target.x && p.y === this.target.y) return;
    this.target = { x: p.x, y: p.y };
    if (this.visible) this.redraw();
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    gsap.killTweensOf([this.shade, this.ring, this.ring.scale, this.bubbleGroup, this.bubbleGroup.scale, this.cont]);
    super.destroy(options);
  }

  private redraw(): void {
    const w = this.viewW;
    const h = this.viewH;
    this.shade.clear().rect(0, 0, w, h).fill({ color: 0x020617, alpha: 0.55 });

    const tx = Math.min(Math.max(this.target.x, 20), w - 20);
    const ty = this.target.y;
    this.ring.clear().circle(0, 0, RING_R).stroke({ width: 3, color: ACCENT });
    this.ring.position.set(tx, ty);

    const bw = Math.min(w - 32, 300);
    this.body.style.wordWrapWidth = bw - 32;
    const bh = this.body.height + this.cont.height + 44;
    const bx = Math.min(Math.max(tx - bw / 2, 16), w - bw - 16);
    // Above the object when there is room, otherwise below it.
    const above = ty - RING_R - 24 - bh > 60;
    const by = above ? ty - RING_R - 24 - bh : ty + RING_R + 24;
    const tailX = Math.min(Math.max(tx, bx + 26), bx + bw - 26);
    const tailBaseY = above ? by + bh : by;
    const tailTipY = above ? ty - RING_R - 4 : ty + RING_R + 4;

    this.bubble.clear().roundRect(bx, by, bw, bh, 14).fill({ color: 0x0b1d33, alpha: 0.96 }).stroke({ width: 2, color: ACCENT });
    this.bubble
      .poly([tailX - 12, tailBaseY, tailX + 12, tailBaseY, tx, tailTipY])
      .fill({ color: 0x0b1d33, alpha: 0.96 })
      .stroke({ width: 2, color: ACCENT });
    // Hide the bubble border under the tail's base.
    this.bubble.moveTo(tailX - 11, tailBaseY).lineTo(tailX + 11, tailBaseY).stroke({ width: 3, color: 0x0b1d33 });

    this.body.position.set(bx + 16, by + 14);
    this.cont.position.set(bx + bw - 16 - this.cont.width, by + bh - 14 - this.cont.height);
    // Scale from the tail's tip (the bubble "comes out" of the object).
    this.bubbleGroup.pivot.set(tx, tailTipY);
    this.bubbleGroup.position.set(tx, tailTipY);
  }
}
