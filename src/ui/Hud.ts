import gsap from 'gsap';
import { Container, Graphics, Text } from 'pixi.js';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';

const FONT_FAMILY = 'system-ui, -apple-system, sans-serif';
const INK_BAR_W = 150;
const INK_BAR_H = 10;

/**
 * In-game HUD: hearts (HP), ink tank and the depth counter.
 * Built once; per-frame updates only move/scale existing objects or change text when values change.
 */
export class Hud extends Container {
  private readonly hearts: Graphics[] = [];
  private readonly inkBack = new Graphics();
  private readonly inkFill = new Graphics();
  private readonly inkCostPreview = new Graphics();
  private readonly inkGroup = new Container();
  private readonly depthLabel = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '700', fill: 0x7dd3fc, letterSpacing: 2 },
  });
  private readonly depthText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 22, fontWeight: '800', fill: 0xf0f9ff },
  });
  private readonly sectionText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '600', fill: 0x94a3b8 },
  });

  private lastDepth = Number.NaN;
  private lastHp = -1;

  constructor(maxHp: number) {
    super();
    for (let i = 0; i < maxHp; i++) {
      const heart = new Graphics();
      this.drawHeart(heart);
      this.hearts.push(heart);
      this.addChild(heart);
    }

    this.inkBack.roundRect(0, 0, INK_BAR_W, INK_BAR_H, 5).fill({ color: 0x0b2236 }).stroke({ width: 1, color: 0x3a5f78 });
    this.inkFill.roundRect(0, 0, INK_BAR_W, INK_BAR_H, 5).fill({ color: 0xffffff });
    this.inkCostPreview.rect(0, 0, 1, INK_BAR_H).fill({ color: 0xffffff, alpha: 0.45 });
    this.inkGroup.addChild(this.inkBack, this.inkFill, this.inkCostPreview);

    this.depthLabel.anchor.set(0.5, 0);
    this.depthText.anchor.set(0.5, 0);
    this.sectionText.anchor.set(0.5, 0);
    this.addChild(this.inkGroup, this.depthLabel, this.depthText, this.sectionText);
  }

  public layout(width: number, top: number): void {
    this.hearts.forEach((heart, i) => heart.position.set(22 + i * 26, top + 14));
    this.inkGroup.position.set(14, top + 34);
    this.depthLabel.position.set(width / 2, top + 2);
    this.depthText.position.set(width / 2, top + 14);
    this.sectionText.position.set(width / 2, top + 42);
  }

  public setDepthLabel(label: string): void {
    this.depthLabel.text = label;
  }

  public setSection(label: string): void {
    if (this.sectionText.text !== label) this.sectionText.text = label;
  }

  public update(hp: number, ink: number, depthMeters: number, previewCost: number | null, infiniteInk: boolean): void {
    if (hp !== this.lastHp) {
      if (hp < this.lastHp) {
        const lost = this.hearts[hp];
        if (lost) gsap.fromTo(lost.scale, { x: 1.6, y: 1.6 }, { x: 1, y: 1, duration: 0.35, ease: 'back.out(3)' });
      }
      this.hearts.forEach((heart, i) => {
        heart.alpha = i < hp ? 1 : 0.18;
      });
      this.lastHp = hp;
    }

    const fraction = infiniteInk ? 1 : Math.max(0, Math.min(1, ink / C.INK_MAX));
    this.inkFill.scale.x = Math.max(0.0001, fraction);
    this.inkFill.tint = infiniteInk ? 0xa78bfa : fraction < C.INK_COST_MIN / C.INK_MAX ? 0xf87171 : 0x22d3ee;

    if (previewCost !== null && !infiniteInk) {
      const costFraction = Math.min(previewCost, ink) / C.INK_MAX;
      this.inkCostPreview.visible = true;
      this.inkCostPreview.position.x = (fraction - costFraction) * INK_BAR_W;
      this.inkCostPreview.scale.x = Math.max(1, costFraction * INK_BAR_W);
    } else {
      this.inkCostPreview.visible = false;
    }

    const depth = Math.round(depthMeters);
    if (depth !== this.lastDepth) {
      this.depthText.text = `${depth} m`;
      this.lastDepth = depth;
    }
  }

  /** Red pulse on the ink bar when a shot is blocked by an empty tank. */
  public flashNoInk(): void {
    gsap.fromTo(this.inkGroup, { alpha: 0.2 }, { alpha: 1, duration: 0.12, repeat: 3, yoyo: true });
  }

  /** Soft pulse when a stranded reserve of ink appears. */
  public flashInk(): void {
    gsap.fromTo(this.inkGroup, { alpha: 0.4 }, { alpha: 1, duration: 0.2, repeat: 3, yoyo: true });
  }

  private drawHeart(g: Graphics): void {
    g.moveTo(0, 4)
      .bezierCurveTo(0, -2, -10, -4, -10, 2)
      .bezierCurveTo(-10, 8, -2, 11, 0, 14)
      .bezierCurveTo(2, 11, 10, 8, 10, 2)
      .bezierCurveTo(10, -4, 0, -2, 0, 4)
      .fill({ color: 0xf43f5e })
      .stroke({ width: 1.2, color: 0xfecdd3 });
    g.pivot.set(0, 5);
  }

  public override destroy(): void {
    gsap.killTweensOf([this.inkGroup, ...this.hearts.map((h) => h.scale)]);
    super.destroy({ children: true });
  }
}
