import { Container, Graphics, Point } from 'pixi.js';
import {
  DEFAULT_OCTOPUS_SKIN_INDEX,
  OCTOPUS_SKINS,
  type OctopusPalette,
  type OctopusShape,
  type OctopusSkin,
} from '../entities/skins';

/**
 * Animated preview of the main character ("Oktuś" / Obiekt #08) for the start screen.
 * Layered according to `designs/design-bohatera.md`:
 * 1. Bioluminescent glow, 2. Flexible tentacles, 3. Mantle, 4. Tracking eyes.
 * Both the colours and the silhouette (head, tentacles, eyes, accessory) come from an
 * `OctopusSkin`, so a completely different octopus can be swapped in at runtime.
 */
export class OctopusPreview extends Container {
  private readonly bodyGroup = new Container();

  private skin: OctopusSkin = OCTOPUS_SKINS[DEFAULT_OCTOPUS_SKIN_INDEX];
  private glowLayer = new Graphics();
  private bioSpots = new Graphics();
  private tentacles: Graphics[] = [];
  private tentacleBaseAngles: number[] = [];
  private pupils: Graphics[] = [];
  private pupilBase: Point[] = [];
  private fins: Graphics[] = [];
  private lureOrb: Container | null = null;

  /** How far (px) the pupils may travel from their centre. */
  private lookRange = 2.4;
  private eyeCenterY = -4;

  private elapsed = 0;
  private targetLookX = 0;
  private targetLookY = 0;
  private currentLookX = 0;
  private currentLookY = 0;
  private readonly localScratch = new Point();

  constructor() {
    super();
    this.addChild(this.bodyGroup);
    this.rebuild();
  }

  /** Swaps in a different octopus (colours and shape). Gaze and squash state are kept. */
  public setSkin(skin: OctopusSkin): void {
    this.skin = skin;
    this.rebuild();
  }

  private rebuild(): void {
    for (const child of this.bodyGroup.removeChildren()) {
      child.destroy({ children: true });
    }

    this.tentacles = [];
    this.tentacleBaseAngles = [];
    this.pupils = [];
    this.pupilBase = [];
    this.fins = [];
    this.lureOrb = null;

    const { palette, shape } = this.skin;
    this.lookRange = 2.4 * (shape.eyeRadius / 6.8);
    this.eyeCenterY = shape.eyeY;

    this.glowLayer = this.buildGlow(palette, shape);
    this.bioSpots = this.buildSpots(palette, shape);

    // Accessories that sit behind the head (fins, lure stem)
    const behind = this.buildAccessoryBehind(palette, shape);
    const tentacleLayer = this.buildTentacles(palette, shape);
    const mantle = this.buildMantle(palette, shape);
    const eyes = this.buildEyes(palette, shape);
    const front = this.buildAccessoryFront(palette, shape);

    this.bodyGroup.addChild(
      this.glowLayer,
      behind,
      tentacleLayer,
      mantle,
      this.bioSpots,
      eyes,
      front,
    );
  }

  private buildGlow(palette: OctopusPalette, shape: OctopusShape): Graphics {
    const size = Math.max(shape.mantleRx, shape.mantleRy);
    const y = shape.mantleY + 3;
    return new Graphics()
      .circle(0, y, size * 2.4)
      .fill({ color: palette.glowOuter, alpha: 0.1 })
      .circle(0, y, size * 1.55)
      .fill({ color: palette.glowInner, alpha: 0.18 });
  }

  private buildTentacles(palette: OctopusPalette, shape: OctopusShape): Container {
    const layer = new Container();
    const { tentacleCount: count, tentacleWidth: width } = shape;

    for (let i = 0; i < count; i++) {
      // t runs from -1 (leftmost) to 1 (rightmost); the middle tentacle is the longest
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const length = shape.tentacleLength * (1 - 0.2 * Math.abs(t));

      const tentacle = new Graphics()
        .roundRect(-width / 2, 0, width, length, width / 2)
        .fill({ color: i % 2 === 0 ? palette.tentacleA : palette.tentacleB })
        .circle(0, length - width * 0.39, width * 0.27)
        .fill({ color: palette.tentacleTip, alpha: 0.9 });

      tentacle.position.set(t * shape.tentacleSpread, shape.tentacleY);
      tentacle.rotation = t * 0.24;

      this.tentacles.push(tentacle);
      this.tentacleBaseAngles.push(t * 0.24);
      layer.addChild(tentacle);
    }

    return layer;
  }

  private buildMantle(palette: OctopusPalette, shape: OctopusShape): Graphics {
    const { mantleRx: rx, mantleRy: ry, mantleY: y } = shape;

    // Subtle under-shadow + head with a soft highlight
    return new Graphics()
      .ellipse(0, y + 3, rx + 2, ry + 2)
      .fill({ color: palette.mantleShadow, alpha: 0.45 })
      .ellipse(0, y, rx, ry)
      .fill({ color: palette.mantle })
      .ellipse(-rx * 0.24, y - ry * 0.3, rx * 0.44, ry * 0.3)
      .fill({ color: palette.mantleHighlight, alpha: 0.5 });
  }

  private buildSpots(palette: OctopusPalette, shape: OctopusShape): Graphics {
    const { mantleRx: rx, mantleRy: ry, mantleY: y } = shape;
    const sx = rx / 25;
    const sy = ry / 27;
    const { spot, spotBright } = palette;

    return new Graphics()
      .circle(-9 * sx, y - 13 * sy, 2.6)
      .fill({ color: spot, alpha: 0.95 })
      .circle(9 * sx, y - 12 * sy, 2.4)
      .fill({ color: spot, alpha: 0.95 })
      .circle(0, y - 18 * sy, 3)
      .fill({ color: spotBright, alpha: 0.95 })
      .circle(-14 * sx, y - 5 * sy, 1.8)
      .fill({ color: spot, alpha: 0.8 })
      .circle(14 * sx, y - 5 * sy, 1.8)
      .fill({ color: spot, alpha: 0.8 });
  }

  private buildEyes(palette: OctopusPalette, shape: OctopusShape): Container {
    const layer = new Container();
    const xs = shape.eyeCount === 1 ? [0] : [-shape.eyeSpacing, shape.eyeSpacing];
    const r = shape.pupilRadius;

    for (const x of xs) {
      const sclera = new Graphics()
        .circle(x, shape.eyeY, shape.eyeRadius)
        .fill({ color: 0xf8fafc })
        .stroke({ width: 1.5, color: 0x7c2d3e, alpha: 0.35 });

      const pupil = new Graphics()
        .circle(0, 0, r)
        .fill({ color: 0x071320 })
        .circle(-r * 0.32, -r * 0.35, r * 0.32)
        .fill({ color: 0xffffff });
      pupil.position.set(x, shape.eyeY);

      layer.addChild(sclera, pupil);
      this.pupils.push(pupil);
      this.pupilBase.push(new Point(x, shape.eyeY));
    }

    // Eyelids go on top of the pupils so they cover them
    if (shape.eyeLid === 'sleepy') {
      for (const x of xs) {
        const lid = new Graphics()
          .moveTo(x - shape.eyeRadius - 0.5, shape.eyeY + 0.5)
          .arc(x, shape.eyeY + 0.5, shape.eyeRadius + 0.5, Math.PI, 0)
          .closePath()
          .fill({ color: palette.mantle })
          .moveTo(x - shape.eyeRadius, shape.eyeY + 0.5)
          .lineTo(x + shape.eyeRadius, shape.eyeY + 0.5)
          .stroke({ width: 1.4, color: palette.mantleShadow, alpha: 0.7 });
        layer.addChild(lid);
      }
    }

    return layer;
  }

  private buildAccessoryBehind(palette: OctopusPalette, shape: OctopusShape): Container {
    const layer = new Container();
    const top = shape.mantleY - shape.mantleRy;

    if (shape.accessory === 'lure') {
      const stem = new Graphics()
        .moveTo(0, top + 4)
        .quadraticCurveTo(3, top - 26, 17, top - 22)
        .stroke({ width: 2.2, color: palette.mantleShadow, cap: 'round' });

      const orb = new Container();
      orb.addChild(
        new Graphics().circle(0, 0, 10).fill({ color: palette.accent, alpha: 0.28 }),
        new Graphics().circle(0, 0, 5).fill({ color: palette.accent }),
        new Graphics().circle(-1.5, -1.5, 1.6).fill({ color: 0xffffff, alpha: 0.9 }),
      );
      orb.position.set(17, top - 22);
      this.lureOrb = orb;

      layer.addChild(stem, orb);
    }

    if (shape.accessory === 'fins') {
      for (const side of [-1, 1] as const) {
        const fin = new Graphics()
          .ellipse(10, 0, 12, 7.5)
          .fill({ color: palette.tentacleA })
          .ellipse(12, 0, 6.5, 3.6)
          .fill({ color: palette.mantleHighlight, alpha: 0.45 });
        fin.position.set(side * (shape.mantleRx - 4), shape.mantleY + 2);
        fin.scale.x = side;
        this.fins.push(fin);
        layer.addChild(fin);
      }
    }

    return layer;
  }

  private buildAccessoryFront(palette: OctopusPalette, shape: OctopusShape): Container {
    const layer = new Container();

    if (shape.accessory === 'crown') {
      const base = shape.mantleY - shape.mantleRy + 4;
      const crown = new Graphics()
        .poly([-11, 0, -12, -11, -5.5, -5, 0, -13, 5.5, -5, 12, -11, 11, 0])
        .fill({ color: palette.accent })
        .stroke({ width: 1.2, color: palette.mantleShadow, alpha: 0.85, join: 'round' })
        .circle(-8, -4, 1.5)
        .fill({ color: 0xef4444 })
        .circle(0, -4.5, 1.8)
        .fill({ color: 0x3ae8ff })
        .circle(8, -4, 1.5)
        .fill({ color: 0xef4444 });
      crown.position.set(0, base);
      crown.rotation = -0.06;
      layer.addChild(crown);
    }

    return layer;
  }

  /**
   * Directs the octopus's gaze toward a global stage coordinate (pointer/touch).
   */
  public lookAt(globalX: number, globalY: number): void {
    this.toLocal({ x: globalX, y: globalY }, undefined, this.localScratch);
    const dx = this.localScratch.x;
    const dy = this.localScratch.y - this.eyeCenterY;
    const dist = Math.hypot(dx, dy);

    if (dist < 1) {
      this.targetLookX = 0;
      this.targetLookY = 0;
      return;
    }

    const factor = Math.min(1, dist / 140) * this.lookRange;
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
      this.tentacles[i].rotation =
        this.tentacleBaseAngles[i] + Math.sin(this.elapsed * 3.1 + i * 0.8) * 0.16;
    }

    // Ear fins flap, the lure orb pulses
    for (let i = 0; i < this.fins.length; i++) {
      const flap = Math.sin(this.elapsed * 4.2) * 0.32 - 0.1;
      this.fins[i].rotation = i === 0 ? -flap : flap;
    }
    if (this.lureOrb) {
      const orbPulse = 1 + Math.sin(this.elapsed * 3.4) * 0.16;
      this.lureOrb.scale.set(orbPulse);
      this.lureOrb.alpha = 0.8 + Math.sin(this.elapsed * 3.4) * 0.2;
    }

    // Smooth eye tracking
    const lerp = Math.min(1, dt * 10);
    this.currentLookX += (this.targetLookX - this.currentLookX) * lerp;
    this.currentLookY += (this.targetLookY - this.currentLookY) * lerp;

    for (let i = 0; i < this.pupils.length; i++) {
      this.pupils[i].position.set(
        this.pupilBase[i].x + this.currentLookX,
        this.pupilBase[i].y + this.currentLookY,
      );
    }
  }
}
