import { Container, Graphics } from 'pixi.js';
import type { HeroSlingshotAim } from '../../hero';
import type { Vec2 } from '../../physics/types';

/**
 * Renders the slingshot pull indicator and trajectory prediction dots
 * (#67F3FF core with 1 px dark outline 0x05101a for high contrast).
 */
export class TrajectoryRenderer extends Container {
  private readonly gfx = new Graphics();

  constructor() {
    super();
    this.addChild(this.gfx);
  }

  public renderAim(
    origin: Vec2,
    aim: HeroSlingshotAim,
    points: readonly Vec2[],
    hasInk: boolean,
  ): void {
    this.gfx.clear();

    if (!aim.isActive || aim.isWithinDeadzone) {
      this.visible = false;
      return;
    }

    this.visible = true;

    // Subtle pull-back vector line from hero
    const lineLen = 20 + aim.power * 34;
    const tailX = origin.x - aim.direction.x * lineLen;
    const tailY = origin.y - aim.direction.y * lineLen;
    const lineColor = hasInk ? 0x67f3ff : 0xf43f5e;

    this.gfx
      .moveTo(origin.x, origin.y)
      .lineTo(tailX, tailY)
      .stroke({ width: 2.5, color: lineColor, alpha: 0.55 });

    this.gfx
      .circle(tailX, tailY, 4)
      .fill({ color: lineColor, alpha: 0.75 });

    if (!hasInk || points.length === 0) {
      return;
    }

    const total = points.length;
    for (let i = 0; i < total; i++) {
      const pt = points[i];
      const t = i / Math.max(1, total - 1);
      const radius = 4.6 - t * 2.1;
      const alpha = 0.92 - t * 0.58;

      this.gfx
        .circle(pt.x, pt.y, radius)
        .fill({ color: 0x67f3ff, alpha })
        .stroke({ width: 1, color: 0x05101a, alpha: alpha * 0.95 });
    }
  }

  public clear(): void {
    this.gfx.clear();
    this.visible = false;
  }
}
