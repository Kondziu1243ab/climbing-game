import { Container, Graphics, Point } from 'pixi.js';
import { type OctopusPalette, OCTOPUS_SKINS, DEFAULT_OCTOPUS_SKIN_INDEX } from '../entities/skins';

const TENTACLE_OFFSETS = [-20, -10, 0, 10, 20];
const TENTACLE_LENGTHS = [22, 26, 28, 26, 22];

/**
 * Animated preview of the main character ("Oktuś" / Obiekt #08) for the start screen.
 * Layered according to `designs/design-bohatera.md`:
 * 1. Bioluminescent glow, 2. Flexible tentacles, 3. Coral-peach mantle, 4. Tracking eyes.
 * The colours come from an `OctopusPalette`, so the skin can be swapped at runtime.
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

  private palette: OctopusPalette = OCTOPUS_SKINS[DEFAULT_OCTOPUS_SKIN_INDEX].palette;
  private elapsed = 0;
  private targetLookX = 0;
  private targetLookY = 0;
  private currentLookX = 0;
  private currentLookY = 0;
  private readonly localScratch = new Point();

  constructor() {
    super();

    for (let i = 0; i < TENTACLE_OFFSETS.length; i++) {
      const tentacle = new Graphics();
      tentacle.position.set(TENTACLE_OFFSETS[i], 14);
      tentacle.rotation = (i - 2) * 0.12;
      this.tentacles.push(tentacle);
    }

    this.paintAll();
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

  /** Repaints Oktuś with a new skin palette. Eyes, pose and animation state are kept. */
  public setPalette(palette: OctopusPalette): void {
    this.palette = palette;
    this.paintAll();
  }

  private paintAll(): void {
    this.paintGlow();
    this.paintTentacles();
    this.paintMantle();
    this.paintSpots();
  }

  private paintGlow(): void {
    this.glowLayer
      .clear()
      .circle(0, -4, 64)
      .fill({ color: this.palette.glowOuter, alpha: 0.1 })
      .circle(0, -4, 42)
      .fill({ color: this.palette.glowInner, alpha: 0.18 });
  }

  private paintTentacles(): void {
    for (let i = 0; i < this.tentacles.length; i++) {
      const length = TENTACLE_LENGTHS[i];
      this.tentacles[i]
        .clear()
        .roundRect(-4.5, 0, 9, length, 4.5)
        .fill({ color: i % 2 === 0 ? this.palette.tentacleA : this.palette.tentacleB })
        .circle(0, length - 3.5, 2.4)
        .fill({ color: this.palette.tentacleTip, alpha: 0.9 });
    }
  }

  private paintMantle(): void {
    // Subtle under-shadow + warm head with a soft highlight
    this.mantleLayer
      .clear()
      .ellipse(0, -4, 27, 29)
      .fill({ color: this.palette.mantleShadow, alpha: 0.45 })
      .ellipse(0, -7, 25, 27)
      .fill({ color: this.palette.mantle })
      .ellipse(-6, -15, 11, 8)
      .fill({ color: this.palette.mantleHighlight, alpha: 0.5 });
  }

  private paintSpots(): void {
    const { spot, spotBright } = this.palette;
    this.bioSpots
      .clear()
      .circle(-9, -20, 2.6)
      .fill({ color: spot, alpha: 0.95 })
      .circle(9, -19, 2.4)
      .fill({ color: spot, alpha: 0.95 })
      .circle(0, -25, 3)
      .fill({ color: spotBright, alpha: 0.95 })
      .circle(-14, -12, 1.8)
      .fill({ color: spot, alpha: 0.8 })
      .circle(14, -12, 1.8)
      .fill({ color: spot, alpha: 0.8 });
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
