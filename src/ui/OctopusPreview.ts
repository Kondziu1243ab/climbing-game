import { Container, Graphics, Point } from 'pixi.js';

/**
 * Animated preview of the main character ("Oktuś" / Obiekt #08) for the start screen.
 * Layered according to `designs/design-bohatera.md`:
 * 1. Bioluminescent glow, 2. Flexible tentacles, 3. Coral-peach mantle, 4. Tracking eyes.
 */
export class OctopusPreview extends Container {
  private readonly bodyGroup = new Container();
  private readonly glowLayer = new Graphics();
  private readonly tentacles: Graphics[] = [];
  private readonly mantleLayer = new Graphics();
  private readonly bioSpots = new Graphics();
  private readonly eyesLayer = new Container();
  private readonly leftPupil = new Graphics();
  private readonly rightPupil = new Graphics();

  private elapsed = 0;
  private targetLookX = 0;
  private targetLookY = 0;
  private currentLookX = 0;
  private currentLookY = 0;
  private readonly localScratch = new Point();

  constructor() {
    super();

    this.buildGlow();
    this.buildTentacles();
    this.buildMantle();
    this.buildEyes();

    this.bodyGroup.addChild(
      this.glowLayer,
      ...this.tentacles,
      this.mantleLayer,
      this.bioSpots,
      this.eyesLayer,
    );

    this.addChild(this.bodyGroup);
  }

  private buildGlow(): void {
    this.glowLayer
      .circle(0, -4, 64)
      .fill({ color: 0x22d3ee, alpha: 0.1 })
      .circle(0, -4, 42)
      .fill({ color: 0x3ae8ff, alpha: 0.18 });
  }

  private buildTentacles(): void {
    const offsets = [-20, -10, 0, 10, 20];
    const lengths = [22, 26, 28, 26, 22];

    for (let i = 0; i < offsets.length; i++) {
      const tentacle = new Graphics()
        .roundRect(-4.5, 0, 9, lengths[i], 4.5)
        .fill({ color: i % 2 === 0 ? 0xf27461 : 0xe06052 })
        .circle(0, lengths[i] - 3.5, 2.4)
        .fill({ color: 0x3ae8ff, alpha: 0.9 });

      tentacle.position.set(offsets[i], 14);
      tentacle.rotation = (i - 2) * 0.12;
      this.tentacles.push(tentacle);
    }
  }

  private buildMantle(): void {
    // Subtle purple under-shadow + warm coral-peach head
    this.mantleLayer
      .ellipse(0, -4, 27, 29)
      .fill({ color: 0xb8526e, alpha: 0.45 })
      .ellipse(0, -7, 25, 27)
      .fill({ color: 0xff8a75 })
      .ellipse(-6, -15, 11, 8)
      .fill({ color: 0xffb3a1, alpha: 0.5 });

    // Bioluminescent turquoise spots on the mantle
    this.bioSpots
      .circle(-9, -20, 2.6)
      .fill({ color: 0x3ae8ff, alpha: 0.95 })
      .circle(9, -19, 2.4)
      .fill({ color: 0x3ae8ff, alpha: 0.95 })
      .circle(0, -25, 3)
      .fill({ color: 0x67f3ff, alpha: 0.95 })
      .circle(-14, -12, 1.8)
      .fill({ color: 0x3ae8ff, alpha: 0.8 })
      .circle(14, -12, 1.8)
      .fill({ color: 0x3ae8ff, alpha: 0.8 });
  }

  private buildEyes(): void {
    const leftSclera = new Graphics()
      .circle(-9.5, -4, 6.8)
      .fill({ color: 0xf8fafc })
      .stroke({ width: 1.5, color: 0x7c2d3e, alpha: 0.35 });

    const rightSclera = new Graphics()
      .circle(9.5, -4, 6.8)
      .fill({ color: 0xf8fafc })
      .stroke({ width: 1.5, color: 0x7c2d3e, alpha: 0.35 });

    this.leftPupil
      .circle(0, 0, 3.4)
      .fill({ color: 0x071320 })
      .circle(-1.1, -1.2, 1.1)
      .fill({ color: 0xffffff });
    this.leftPupil.position.set(-9.5, -4);

    this.rightPupil
      .circle(0, 0, 3.4)
      .fill({ color: 0x071320 })
      .circle(-1.1, -1.2, 1.1)
      .fill({ color: 0xffffff });
    this.rightPupil.position.set(9.5, -4);

    this.eyesLayer.addChild(leftSclera, rightSclera, this.leftPupil, this.rightPupil);
  }

  /**
   * Directs Oktuś's gaze toward a global stage coordinate (pointer/touch).
   */
  public lookAt(globalX: number, globalY: number): void {
    this.toLocal({ x: globalX, y: globalY }, undefined, this.localScratch);
    const dx = this.localScratch.x;
    const dy = this.localScratch.y + 4;
    const dist = Math.hypot(dx, dy);

    if (dist < 1) {
      this.targetLookX = 0;
      this.targetLookY = 0;
      return;
    }

    const maxOffset = 2.4;
    const factor = Math.min(1, dist / 140) * maxOffset;
    this.targetLookX = (dx / dist) * factor;
    this.targetLookY = (dy / dist) * factor;
  }

  public setSquashStretch(scaleX: number, scaleY: number): void {
    this.bodyGroup.scale.set(scaleX, scaleY);
  }

  public update(dt: number): void {
    this.elapsed += dt;

    // Gentle bioluminescence breathing
    const pulse = 0.85 + Math.sin(this.elapsed * 2.6) * 0.15;
    this.glowLayer.alpha = pulse;
    this.bioSpots.alpha = 0.78 + Math.sin(this.elapsed * 2.6 + 0.5) * 0.22;

    // Soft tentacle wave
    for (let i = 0; i < this.tentacles.length; i++) {
      const baseAngle = (i - 2) * 0.12;
      this.tentacles[i].rotation = baseAngle + Math.sin(this.elapsed * 3.1 + i * 0.8) * 0.16;
    }

    // Smooth eye tracking
    const lerp = Math.min(1, dt * 10);
    this.currentLookX += (this.targetLookX - this.currentLookX) * lerp;
    this.currentLookY += (this.targetLookY - this.currentLookY) * lerp;

    this.leftPupil.position.set(-9.5 + this.currentLookX, -4 + this.currentLookY);
    this.rightPupil.position.set(9.5 + this.currentLookX, -4 + this.currentLookY);
  }
}
