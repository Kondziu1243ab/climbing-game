import { Container, Graphics } from 'pixi.js';
import type { Vec2 } from '../../physics/types';

// Flat greybox colours (greybox views are exempt from the palette rule).
const COLLAR = 0x94a3b8;
const GLINT = 0xf8fafc;

const ease = (u: number): number => u * u * (3 - 2 * u);

/**
 * The far glint of the moray's collar passing in the Abyss of Level 2: a foreshadowing of Level 3,
 * where the moray itself waits. Drawn above the darkness, on the world clock.
 */
export class CollarGlintView {
  public readonly container = new Container();
  private readonly g = new Graphics();
  private show: { from: Vec2; to: Vec2; duration: number; t: number } | null = null;

  constructor() {
    this.container.addChild(this.g);
  }

  public play(from: Vec2, to: Vec2, duration: number): void {
    this.show = { from, to, duration: Math.max(0.1, duration), t: 0 };
  }

  public clear(): void {
    this.show = null;
    this.g.clear();
  }

  public update(dt: number): void {
    const s = this.show;
    if (!s) return;
    s.t += dt;
    if (s.t >= s.duration) return this.clear();
    const u = s.t / s.duration;
    // Fade in and out over the first and last fifth.
    const alpha = Math.min(1, u / 0.2, (1 - u) / 0.2);
    const x = s.from.x + (s.to.x - s.from.x) * ease(u);
    const y = s.from.y + (s.to.y - s.from.y) * ease(u);
    this.g
      .clear()
      .ellipse(x, y, 26, 9)
      .stroke({ width: 3, color: COLLAR, alpha: alpha * 0.8 })
      .circle(x + 16, y - 4, 2.5)
      .fill({ color: GLINT, alpha: alpha * 0.8 * (0.5 + 0.5 * Math.sin(s.t * 6)) });
  }

  public destroy(): void {
    this.container.destroy({ children: true });
  }
}
