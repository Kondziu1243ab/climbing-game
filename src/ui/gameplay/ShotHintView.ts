import gsap from 'gsap';
import { Container, Graphics } from 'pixi.js';
import { UI_PALETTE as P } from '../../art/palette';

/** How far the ghost finger pulls back (screen px). */
const PULL = 80;

/**
 * First-shot hint (plan 03, O4): a ghost finger pulls back from the hero, the slingshot band
 * stretches, and on release a dotted arrow shoots the other way — "drag and release". Loops on the
 * global GSAP timeline (UI) until the first shot; with reduced motion one still frame. Screen space:
 * the scene hands it the hero's screen position each frame.
 */
export class ShotHintView extends Container {
  private readonly g = new Graphics();
  private readonly state = { pull: 0, finger: 0, arrow: 0 };
  private loop: gsap.core.Timeline | null = null;
  /** Where the ghost finger touches, relative to the hero (the drag can start anywhere). */
  private touchX = 0;
  private touchY = -200;

  constructor() {
    super({ label: 'shot-hint' });
    this.addChild(this.g);
    this.visible = false;
  }

  public show(reduced: boolean): void {
    if (this.visible) return;
    this.visible = true;
    this.loop?.kill();
    const st = this.state;
    if (reduced) {
      Object.assign(st, { pull: 1, finger: 1, arrow: 1 });
      this.draw();
      return;
    }
    this.loop = gsap
      .timeline({ repeat: -1, repeatDelay: 0.5, onUpdate: () => this.draw() })
      .set(st, { pull: 0, finger: 0, arrow: 0 })
      .to(st, { finger: 1, duration: 0.25 })
      .to(st, { pull: 1, duration: 0.8, ease: 'power2.out' })
      .to(st, { pull: 0, finger: 0, duration: 0.12, ease: 'power3.in' }, '+=0.25')
      .to(st, { arrow: 1, duration: 0.35, ease: 'power2.out' }, '<0.05')
      .to(st, { arrow: 0, duration: 0.4 }, '+=0.3');
  }

  public hide(): void {
    this.loop?.kill();
    this.loop = null;
    this.visible = false;
  }

  /** Hero's position on screen; the finger demonstrates in the middle of the screen. */
  public setAnchor(x: number, y: number, screenW: number, screenH: number): void {
    this.position.set(x, y);
    this.touchX = screenW / 2 - x;
    this.touchY = Math.min(screenH * 0.5, screenH - PULL - 90) - y;
    if (this.loop === null && this.visible) this.draw();
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.hide();
    super.destroy(options);
  }

  private draw(): void {
    const { pull, finger, arrow } = this.state;
    const g = this.g.clear();
    // Pull down and slightly to the side: the shot goes up and the other way.
    const sx = this.touchX;
    const sy = this.touchY;
    const fx = sx - PULL * 0.35 * pull;
    const fy = sy + PULL * pull;
    if (finger > 0.02) g.circle(sx, sy, 10).stroke({ width: 1.5, color: P.text, alpha: 0.35 * finger });
    if (pull > 0.02) g.moveTo(sx, sy).lineTo(fx, fy).stroke({ width: 3, color: P.accent, alpha: 0.6 * finger, cap: 'round' });
    if (finger > 0.02) {
      // A ghost fingertip with a soft press ring.
      g.circle(fx, fy, 16).fill({ color: P.text, alpha: 0.12 * finger });
      g.roundRect(fx - 9, fy - 2, 18, 34, 9).fill({ color: P.text, alpha: 0.55 * finger });
      g.circle(fx, fy, 9).fill({ color: P.text, alpha: 0.85 * finger });
    }
    if (arrow > 0.02) {
      // Dotted arrow up and away, opposite the pull.
      const len = 120 * arrow;
      const dx = 0.35;
      for (let d = 30; d < len; d += 16) g.circle(d * dx, -d, 3.2).fill({ color: P.accent, alpha: 0.9 * (1 - d / 170) });
      const tipX = len * dx;
      const tipY = -len;
      g.poly([tipX, tipY - 10, tipX + 9, tipY + 6, tipX - 8, tipY + 3]).fill({ color: P.accent, alpha: 0.9 });
    }
  }
}
