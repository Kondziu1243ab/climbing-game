import { Graphics, Text } from 'pixi.js';
import { Scene, type SceneContext } from '../engine/Scene';

/**
 * Initial Hello World screen verifying PixiJS v8 rendering, resize layout,
 * and the fixed/frame update loop.
 */
export class HelloWorldScene extends Scene {
  private glow!: Graphics;
  private octopus!: Graphics;
  private titleText!: Text;
  private subtitleText!: Text;
  private depthText!: Text;

  private elapsed = 0;
  private centerX = 0;
  private centerY = 0;

  public onEnter(ctx: SceneContext): void {
    this.glow = new Graphics()
      .circle(0, 0, 120)
      .fill({ color: 0x0ea5e9, alpha: 0.14 })
      .circle(0, 0, 68)
      .fill({ color: 0x22d3ee, alpha: 0.18 });

    // Simple bioluminescent octopus placeholder ("Oktuś")
    this.octopus = new Graphics()
      .circle(0, -6, 22)
      .fill({ color: 0x38bdf8 })
      .circle(-7, -8, 3.5)
      .fill({ color: 0x030a14 })
      .circle(7, -8, 3.5)
      .fill({ color: 0x030a14 })
      .ellipse(-12, 16, 5, 10)
      .fill({ color: 0x0284c7 })
      .ellipse(0, 18, 5, 11)
      .fill({ color: 0x0284c7 })
      .ellipse(12, 16, 5, 10)
      .fill({ color: 0x0284c7 });

    this.depthText = new Text({
      text: '3000 m',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 18,
        fontWeight: '600',
        fill: 0x7dd3fc,
        letterSpacing: 2,
      },
    });
    this.depthText.anchor.set(0.5, 0);

    this.titleText = new Text({
      text: 'Hello World!',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 36,
        fontWeight: '700',
        fill: 0xf0f9ff,
      },
    });
    this.titleText.anchor.set(0.5);

    this.subtitleText = new Text({
      text: 'Ucieczka z Głębin • PixiJS v8 + TypeScript',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 15,
        fill: 0x94a3b8,
      },
    });
    this.subtitleText.anchor.set(0.5);

    this.container.addChild(
      this.glow,
      this.octopus,
      this.depthText,
      this.titleText,
      this.subtitleText,
    );

    this.layout(ctx.width, ctx.height);
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onUpdate(dt: number): void {
    this.elapsed += dt;
    const bobOffset = Math.sin(this.elapsed * 2.2) * 8;
    this.octopus.position.set(this.centerX, this.centerY - 70 + bobOffset);
    this.glow.position.set(this.centerX, this.centerY - 70 + bobOffset);
  }

  private layout(width: number, height: number): void {
    this.centerX = width / 2;
    this.centerY = height / 2;

    this.depthText.position.set(this.centerX, 28);
    this.glow.position.set(this.centerX, this.centerY - 70);
    this.octopus.position.set(this.centerX, this.centerY - 70);
    this.titleText.position.set(this.centerX, this.centerY + 32);
    this.subtitleText.position.set(this.centerX, this.centerY + 72);
  }
}
