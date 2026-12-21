import gsap from 'gsap';
import { killTweens } from '../anim/killTweens';
import { Container, Graphics, Text } from 'pixi.js';
import { UI_PALETTE as P } from '../art/palette';
import { UI_FONT } from '../app/fonts';

const FONT = UI_FONT;

export type ToastIcon = 'checkpoint' | 'sensor';

/**
 * Section card (plan 03, O3; design §3.9): on entering a new section a slim bar slides in with the
 * depth and the section's name ("2600 m — WIEŻA FILTRACJI") and leaves by itself. UI layer, global
 * GSAP timeline (real time).
 */
export class SectionCard extends Container {
  private readonly bg = new Graphics();
  private readonly accent = new Graphics();
  private readonly caption = new Text({ text: '', style: { fontFamily: FONT, fontSize: 15, fontWeight: '800', fill: P.text, letterSpacing: 2 } });
  private width_ = 0;

  constructor() {
    super({ label: 'section-card' });
    this.caption.anchor.set(0.5);
    this.addChild(this.bg, this.accent, this.caption);
    this.alpha = 0;
    this.visible = false;
  }

  public layout(width: number, y: number): void {
    this.width_ = width;
    this.position.set(width / 2, y);
  }

  public show(text: string, reduced: boolean): void {
    this.caption.text = text;
    const w = Math.min(this.width_ - 24, this.caption.width + 56);
    const h = 36;
    this.bg.clear().roundRect(-w / 2, -h / 2, w, h, 8).fill({ color: P.panel, alpha: 0.78 }).stroke({ width: 1, color: P.pillStroke, alpha: 0.35 });
    this.accent.clear().rect(-w / 2 + 10, -h / 2 + 8, 3, h - 16).fill({ color: P.accent }).rect(w / 2 - 13, -h / 2 + 8, 3, h - 16).fill({ color: P.accent });
    killTweens([this, this.scale]);
    this.visible = true;
    const tl = gsap.timeline({ onComplete: () => (this.visible = false) });
    if (reduced) tl.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.3 });
    else {
      tl.fromTo(this, { alpha: 0 }, { alpha: 1, duration: 0.25 }).fromTo(this.scale, { x: 0.6, y: 1 }, { x: 1, y: 1, duration: 0.45, ease: 'back.out(1.6)' }, 0);
    }
    tl.to(this, { alpha: 0, duration: 0.5, ease: 'power1.in' }, '+=2.2');
  }

  public hide(): void {
    killTweens([this, this.scale]);
    this.alpha = 0;
    this.visible = false;
  }
}

/**
 * Toasts (plan 03, O3): small pills under the HUD with an icon — a checkpoint flag, a blinded
 * sensor eye. Newer toasts push older ones down; each leaves on its own.
 */
export class ToastStack extends Container {
  private readonly items: Container[] = [];

  constructor() {
    super({ label: 'toasts' });
  }

  public layout(width: number, top: number): void {
    this.position.set(width / 2, top);
  }

  public show(icon: ToastIcon, text: string, reduced: boolean, duration = 1.8): void {
    const item = new Container();
    const color = icon === 'checkpoint' ? P.success : P.info;
    const label = new Text({ text, style: { fontFamily: FONT, fontSize: 12, fontWeight: '800', fill: color, letterSpacing: 1 } });
    label.anchor.set(0, 0.5);
    const iconG = drawIcon(new Graphics(), icon, color);
    const w = label.width + 52;
    const bg = new Graphics().roundRect(-w / 2, -16, w, 32, 16).fill({ color: P.panel, alpha: 0.82 }).stroke({ width: 1.5, color, alpha: 0.5 });
    iconG.position.set(-w / 2 + 20, 0);
    label.position.set(-w / 2 + 36, 0);
    item.addChild(bg, iconG, label);
    this.addChild(item);
    this.items.unshift(item);
    this.restack(reduced);
    const tl = gsap.timeline({
      onComplete: () => {
        const i = this.items.indexOf(item);
        if (i >= 0) this.items.splice(i, 1);
        // A restack may still be moving it.
        killTweens([item, item.scale]);
        item.destroy({ children: true });
      },
    });
    tl.fromTo(item, { alpha: 0 }, { alpha: 1, duration: 0.2 });
    if (!reduced) tl.fromTo(item.scale, { x: 0.8, y: 0.8 }, { x: 1, y: 1, duration: 0.35, ease: 'back.out(2)' }, 0);
    tl.to(item, { alpha: 0, duration: 0.4 }, `+=${duration}`);
  }

  public clear(): void {
    for (const item of this.items) {
      killTweens([item, item.scale]);
      item.destroy({ children: true });
    }
    this.items.length = 0;
  }

  private restack(reduced: boolean): void {
    this.items.forEach((item, i) => {
      const y = i * 38;
      if (reduced || i === 0) item.y = y;
      else gsap.to(item, { y, duration: 0.25, ease: 'power2.out' });
    });
  }
}

function drawIcon(g: Graphics, icon: ToastIcon, color: number): Graphics {
  if (icon === 'checkpoint') {
    // A flag on a pole.
    g.rect(-5, -8, 2, 16).fill({ color });
    g.poly([-3, -8, 7, -5, -3, -1]).fill({ color });
  } else {
    // An eye covered by an ink blot.
    g.ellipse(0, 0, 8, 5).stroke({ width: 1.8, color });
    g.circle(0, 0, 2.4).fill({ color });
    g.circle(3, 2, 4).fill({ color: P.panel }).circle(3, 2, 3).fill({ color: P.ink });
  }
  return g;
}
