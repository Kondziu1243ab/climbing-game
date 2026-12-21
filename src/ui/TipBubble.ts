import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { Container, Graphics, Rectangle, Text, type FederatedPointerEvent } from 'pixi.js';
import { prefersReducedMotion } from '../anim/motion';
import { HAZARD_PALETTE, UI_PALETTE } from '../art/palette';
import { t } from '../i18n';
import type { Vec2 } from '../physics/types';
import { UI_FONT } from '../app/fonts';

const FONT_FAMILY = UI_FONT;
const ACCENT = UI_PALETTE.accent;
const FILL = UI_PALETTE.bubble;
/** Mini illustration of the rule (O4), above the text. */
const ILLU_H = 64;

/** Rules a tip can illustrate. */
export type TipIllustration = 'sensor';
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
    style: { fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: '600', fill: UI_PALETTE.textBright, wordWrap: true, wordWrapWidth: 260, lineHeight: 21 },
  });
  private readonly cont = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '700', fill: ACCENT, letterSpacing: 1 },
  });
  private readonly bubbleGroup = new Container();
  private readonly illu = new Graphics();
  private illustration: TipIllustration | null = null;
  /** Illustration clock 0..1 (one loop). */
  private readonly illuState = { t: 0 };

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
    this.bubbleGroup.addChild(this.bubble, this.illu, this.body, this.cont);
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

  public show(text: string, onClose: () => void, illustration: TipIllustration | null = null): void {
    this.body.text = text;
    this.illustration = illustration;
    this.cont.text = t('tip_continue');
    this.onClose = onClose;
    this.openedAt = performance.now();
    this.visible = true;
    this.redraw();

    killTweens([this.shade, this.ring, this.ring.scale, this.bubbleGroup, this.bubbleGroup.scale, this.cont]);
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
    // The illustration loops (a still of its last frame with reduced motion).
    gsap.killTweensOf(this.illuState);
    if (this.illustration) {
      if (prefersReducedMotion()) this.illuState.t = 0.75;
      else gsap.fromTo(this.illuState, { t: 0 }, { t: 1, duration: 2.6, ease: 'none', repeat: -1, onUpdate: () => this.drawIllustration() });
    }
    this.drawIllustration();
  }

  /** Closes the tip; `silent` skips the close callback (a restart replaces the scene state). */
  public dismiss(silent = false): void {
    if (!this.visible) return;
    if (!silent && performance.now() - this.openedAt < MIN_OPEN_MS) return;
    this.visible = false;
    killTweens([this.shade, this.ring, this.ring.scale, this.bubbleGroup, this.bubbleGroup.scale, this.cont, this.illuState]);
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
    killTweens([this.shade, this.ring, this.ring.scale, this.bubbleGroup, this.bubbleGroup.scale, this.cont, this.illuState]);
    super.destroy(options);
  }

  private redraw(): void {
    const w = this.viewW;
    const h = this.viewH;
    this.shade.clear().rect(0, 0, w, h).fill({ color: UI_PALETTE.panel, alpha: 0.55 });

    const tx = Math.min(Math.max(this.target.x, 20), w - 20);
    const ty = this.target.y;
    this.ring.clear().circle(0, 0, RING_R).stroke({ width: 3, color: ACCENT });
    this.ring.position.set(tx, ty);

    const bw = Math.min(w - 32, 300);
    this.body.style.wordWrapWidth = bw - 32;
    const illuH = this.illustration ? ILLU_H + 10 : 0;
    const bh = this.body.height + this.cont.height + 44 + illuH;
    const bx = Math.min(Math.max(tx - bw / 2, 16), w - bw - 16);
    // Above the object when there is room, otherwise below it.
    const above = ty - RING_R - 24 - bh > 60;
    const by = above ? ty - RING_R - 24 - bh : ty + RING_R + 24;
    const tailX = Math.min(Math.max(tx, bx + 26), bx + bw - 26);
    const tailBaseY = above ? by + bh : by;
    const tailTipY = above ? ty - RING_R - 4 : ty + RING_R + 4;

    this.bubble.clear().roundRect(bx, by, bw, bh, 14).fill({ color: FILL, alpha: 0.96 }).stroke({ width: 2, color: ACCENT });
    this.bubble
      .poly([tailX - 12, tailBaseY, tailX + 12, tailBaseY, tx, tailTipY])
      .fill({ color: FILL, alpha: 0.96 })
      .stroke({ width: 2, color: ACCENT });
    // Hide the bubble border under the tail's base.
    this.bubble.moveTo(tailX - 11, tailBaseY).lineTo(tailX + 11, tailBaseY).stroke({ width: 3, color: FILL });

    this.illu.position.set(bx + bw / 2, by + 12 + ILLU_H / 2);
    this.illu.visible = this.illustration !== null;
    this.body.position.set(bx + 16, by + 14 + illuH);
    this.cont.position.set(bx + bw - 16 - this.cont.width, by + bh - 14 - this.cont.height);
    // Scale from the tail's tip (the bubble "comes out" of the object).
    this.bubbleGroup.pivot.set(tx, tailTipY);
    this.bubbleGroup.position.set(tx, tailTipY);
  }

  /**
   * The sensor rule in four beats: a red eye on the wall watches, the octopus shoots past it, an
   * ink blot covers the eye, the eye goes dark (and the arm beside it falls limp).
   */
  private drawIllustration(): void {
    const g = this.illu.clear();
    if (this.illustration !== 'sensor') return;
    const k = this.illuState.t;
    const w = 150;
    const h = ILLU_H;
    g.roundRect(-w / 2, -h / 2, w, h, 8).fill({ color: UI_PALETTE.panel, alpha: 0.6 });
    // Wall and sensor housing on the left.
    g.rect(-w / 2, -h / 2, 10, h).fill({ color: HAZARD_PALETTE.housing });
    const ex = -w / 2 + 22;
    const blinded = k > 0.55;
    g.roundRect(ex - 10, -9, 20, 18, 4).fill({ color: HAZARD_PALETTE.housing });
    g.circle(ex, 0, 6).fill({ color: blinded ? HAZARD_PALETTE.offline : HAZARD_PALETTE.ledDanger });
    // The arm it powers: raised while the eye watches, limp once blinded.
    const armA = blinded ? 0.9 : -0.25;
    g.moveTo(w / 2 - 8, -h / 2 + 8).lineTo(w / 2 - 8 - Math.cos(armA) * 34, -h / 2 + 8 + Math.sin(armA) * 34 + 10).stroke({ width: 4, color: blinded ? HAZARD_PALETTE.offline : HAZARD_PALETTE.net, cap: 'round' });
    // The octopus flies up past the eye (0.1..0.5), leaving an ink blot on it.
    if (k > 0.1 && k < 0.6) {
      const f = Math.min(1, (k - 0.1) / 0.4);
      const ox = ex + 18 + 6 * f;
      const oy = h / 2 - 6 - f * (h - 14);
      g.circle(ox, oy, 5).fill({ color: UI_PALETTE.hp });
    }
    if (k > 0.3) {
      const r = Math.min(1, (k - 0.3) / 0.2) * 11;
      g.circle(ex + 2, 1, r).fill({ color: UI_PALETTE.panel, alpha: 0.9 }).circle(ex + 2, 1, r * 0.8).fill({ color: UI_PALETTE.ink, alpha: 0.35 });
    }
  }
}
