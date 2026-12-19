import { Container, Graphics, Text } from 'pixi.js';
import { UI_FONT } from '../app/fonts';
import { UI_PALETTE as P } from '../art/palette';
import { t } from '../i18n';

/** Seconds the prompt stays big before it shrinks into a corner badge. */
const BIG_S = 6;

/**
 * "Turn your phone" (plan 10; and back upright after the river): while Level 2's river turns gravity sideways and the screen is
 * still portrait, a phone icon rocks toward landscape with a line of text; after a few seconds it
 * shrinks into a small badge in the corner (some phones keep a locked portrait page even when
 * turned — the river still plays, just sideways). Screen-space, no input.
 */
export class RotatePhonePrompt extends Container {
  private readonly icon = new Graphics();
  private readonly caption = new Text({
    text: '',
    style: { fontFamily: UI_FONT, fontSize: 15, fontWeight: '800', fill: P.text, align: 'center', wordWrap: true, wordWrapWidth: 260, lineHeight: 20 },
  });
  private readonly panel = new Graphics();
  private shownFor = 0;
  private mode: 'landscape' | 'portrait' | null = null;
  private elapsed = 0;
  private width_ = 1;
  private height_ = 1;

  constructor() {
    super();
    this.caption.anchor.set(0.5, 0);
    this.addChild(this.panel, this.icon, this.caption);
    this.visible = false;
    this.eventMode = 'none';
  }

  public layout(width: number, height: number): void {
    this.width_ = width;
    this.height_ = height;
  }

  /**
   * Per frame: `wanted` = which way to turn the phone — 'landscape' (sideways gravity on a portrait
   * screen), 'portrait' (the river is over but the screen is still wide) — or null for no prompt.
   */
  public update(dt: number, wanted: 'landscape' | 'portrait' | null): void {
    if (wanted !== this.mode) {
      this.mode = wanted;
      this.shownFor = 0;
    }
    if (!wanted) {
      this.visible = false;
      this.shownFor = 0;
      return;
    }
    this.visible = true;
    this.shownFor += dt;
    this.elapsed += dt;
    const big = this.shownFor < BIG_S;
    // The phone rocks from portrait to landscape (clockwise) and back.
    const rock = Math.min(1, Math.max(0, Math.sin(this.elapsed * 2.2) * 0.8 + 0.5));
    const s = big ? 1 : 0.45;
    this.icon.clear();
    this.icon.roundRect(-18, -30, 36, 60, 7).fill({ color: P.panel }).stroke({ width: 3, color: P.accent });
    this.icon.rect(-12, -22, 24, 40).fill({ color: P.accent, alpha: 0.25 });
    this.icon.circle(0, 24, 2.5).fill({ color: P.accent });
    this.icon.rotation = ((wanted === 'landscape' ? rock : 1 - rock) * Math.PI) / 2;
    this.icon.scale.set(s);
    this.panel.clear();
    if (big) {
      this.caption.visible = true;
      this.caption.text = t(wanted === 'landscape' ? 'level2_rotate_phone' : 'level2_rotate_back');
      this.icon.position.set(this.width_ / 2, this.height_ * 0.34);
      this.caption.position.set(this.width_ / 2, this.height_ * 0.34 + 46);
      const w = Math.max(this.caption.width, 80) + 40;
      const h = 46 + 60 + this.caption.height;
      this.panel
        .roundRect(this.width_ / 2 - w / 2, this.height_ * 0.34 - 46, w, h, 16)
        .fill({ color: P.panel, alpha: 0.78 })
        .stroke({ width: 1.5, color: P.accent, alpha: 0.5 });
    } else {
      this.caption.visible = false;
      this.icon.position.set(this.width_ - 34, 120);
      this.panel.circle(this.width_ - 34, 120, 22).fill({ color: P.panel, alpha: 0.7 });
    }
  }
}
