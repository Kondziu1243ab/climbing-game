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
  private tentacles: Container[] = [];
  /** Glowing tentacle tips (bioluminescence, dimmed with the spots). */
  private tentacleTips: Graphics[] = [];
  private tentacleBaseAngles: number[] = [];
  private pupils: Graphics[] = [];
  private pupilBase: Point[] = [];
  private fins: Graphics[] = [];
  private lureOrb: Container | null = null;
  /** One container per eye (sclera, pupil, lid), centred on the eye so it scales in place. */
  private eyeGroups: Container[] = [];
  private lids: Graphics[] = [];
  private paleOverlay = new Graphics();

  /** Look controls (game hero); the defaults keep the start-screen preview as it was. */
  private spotsLevel = 1;
  private glowLevel = 1;
  private paleLevel = 0;
  private tentacleSpread = 1;
  private tentacleAmp = 1;
  private tentacleSpeed = 1;
  private tentacleStretch = 1;
  private lidClosure = 0;
  private eyeScale = 1;
  private tentaclePhase = 0;
  /** Time left until the next automatic blink, and the blink's own progress (0..1, -1 = none). */
  private blinkIn = 2.5;
  private blinkT = -1;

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
      child.destroy({ children: true, context: true });
    }

    this.tentacles = [];
    this.tentacleTips = [];
    this.tentacleBaseAngles = [];
    this.pupils = [];
    this.pupilBase = [];
    this.eyeGroups = [];
    this.lids = [];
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
    // Drained of ink, the body pales (a light veil over the head, see `setGlow`).
    this.paleOverlay = new Graphics()
      .ellipse(0, shape.mantleY, shape.mantleRx, shape.mantleRy)
      .fill({ color: 0xe2e8f0 });
    this.paleOverlay.alpha = 0;
    const eyes = this.buildEyes(palette, shape);
    const front = this.buildAccessoryFront(palette, shape);

    this.bodyGroup.addChild(
      this.glowLayer,
      behind,
      tentacleLayer,
      mantle,
      this.paleOverlay,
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

      const tentacle = new Container();
      const tip = new Graphics().circle(0, length - width * 0.39, width * 0.27).fill({ color: palette.tentacleTip, alpha: 0.9 });
      tentacle.addChild(
        new Graphics().roundRect(-width / 2, 0, width, length, width / 2).fill({ color: i % 2 === 0 ? palette.tentacleA : palette.tentacleB }),
        tip,
      );
      this.tentacleTips.push(tip);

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
    const er = shape.eyeRadius;

    for (const x of xs) {
      const group = new Container();
      group.position.set(x, shape.eyeY);
      const sclera = new Graphics()
        .circle(0, 0, er)
        .fill({ color: 0xf8fafc })
        .stroke({ width: 1.5, color: 0x7c2d3e, alpha: 0.35 });

      const pupil = new Graphics()
        .circle(0, 0, r)
        .fill({ color: 0x071320 })
        .circle(-r * 0.32, -r * 0.35, r * 0.32)
        .fill({ color: 0xffffff });

      group.addChild(sclera, pupil);
      this.pupils.push(pupil);
      this.pupilBase.push(new Point(0, 0));

      // Eyelid that slides down over the pupil (blink, squint); drawn on top of the pupil.
      if (shape.eyeLid === 'sleepy') {
        group.addChild(
          new Graphics()
            .moveTo(-er - 0.5, 0.5)
            .arc(0, 0.5, er + 0.5, Math.PI, 0)
            .closePath()
            .fill({ color: palette.mantle })
            .moveTo(-er, 0.5)
            .lineTo(er, 0.5)
            .stroke({ width: 1.4, color: palette.mantleShadow, alpha: 0.7 }),
        );
      }
      const lid = new Graphics()
        .rect(-er - 1, 0, er * 2 + 2, er * 2 + 2)
        .fill({ color: palette.mantle })
        .moveTo(-er - 1, er * 2 + 1.5)
        .lineTo(er + 1, er * 2 + 1.5)
        .stroke({ width: 1.2, color: palette.mantleShadow, alpha: 0.8 });
      lid.position.set(0, -er - 1);
      lid.scale.y = 0;
      // The lid is clipped to the eye by a circular mask (a child of the eye group).
      const mask = new Graphics().circle(0, 0, er + 0.6).fill({ color: 0xffffff });
      lid.mask = mask;
      group.addChild(lid, mask);
      this.lids.push(lid);

      this.eyeGroups.push(group);
      layer.addChild(group);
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

  /** Bioluminescence: spot brightness, halo strength (may exceed 1 for a flare), body pallor. */
  public setGlow(spots: number, glow: number, pale: number): void {
    this.spotsLevel = spots;
    this.glowLevel = glow;
    this.paleLevel = pale;
  }

  /**
   * Tentacle motion: `spread` fans them out (1 = rest), `amp` and `speed` scale the wave,
   * `stretch` lengthens them (tension, flight).
   */
  public setTentacles(spread: number, amp: number, speed: number, stretch: number): void {
    this.tentacleSpread = spread;
    this.tentacleAmp = amp;
    this.tentacleSpeed = speed;
    this.tentacleStretch = stretch;
  }

  /** Eyelids: 0 = open, 1 = closed (squint, sleep). Automatic blinks come on top. */
  public setLids(closure: number): void {
    this.lidClosure = closure;
  }

  /** Eye size (1 = rest; > 1 wide with surprise or fear). */
  public setEyeScale(scale: number): void {
    this.eyeScale = scale;
  }

  public update(dt: number): void {
    this.elapsed += dt;

    // Gentle bioluminescence breathing, scaled by the ink level (`setGlow`)
    const pulse = 0.85 + Math.sin(this.elapsed * 2.6) * 0.15;
    this.glowLayer.alpha = Math.min(1, pulse * this.glowLevel);
    this.glowLayer.scale.set(0.8 + 0.2 * Math.min(this.glowLevel, 1.5));
    this.bioSpots.alpha = (0.78 + Math.sin(this.elapsed * 2.6 + 0.5) * 0.22) * this.spotsLevel;
    this.paleOverlay.alpha = this.paleLevel * 0.38;
    for (const tip of this.tentacleTips) tip.alpha = 0.25 + 0.75 * Math.min(1, this.spotsLevel);

    // Soft tentacle wave; the phase accumulates so a speed change never jumps.
    this.tentaclePhase += dt * 3.1 * this.tentacleSpeed;
    for (let i = 0; i < this.tentacles.length; i++) {
      const tentacle = this.tentacles[i];
      tentacle.rotation =
        this.tentacleBaseAngles[i] * this.tentacleSpread + Math.sin(this.tentaclePhase + i * 0.8) * 0.16 * this.tentacleAmp;
      tentacle.scale.y = this.tentacleStretch;
    }

    // Eyelids: the requested closure plus an automatic blink every few seconds.
    this.blinkIn -= dt;
    if (this.blinkIn <= 0 && this.blinkT < 0) {
      this.blinkT = 0;
      this.blinkIn = 2.6 + ((this.elapsed * 7.31) % 1) * 2.4;
    }
    let blink = 0;
    if (this.blinkT >= 0) {
      this.blinkT += dt / 0.16;
      blink = this.blinkT < 0.5 ? this.blinkT * 2 : 2 - this.blinkT * 2;
      if (this.blinkT >= 1) this.blinkT = -1;
    }
    const closure = Math.min(1, Math.max(this.lidClosure, blink));
    for (const lid of this.lids) lid.scale.y = closure;
    for (const group of this.eyeGroups) group.scale.set(this.eyeScale);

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
