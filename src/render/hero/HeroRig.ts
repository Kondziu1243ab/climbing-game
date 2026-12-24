import { Container, Graphics, MeshRope, Point, Rectangle, Sprite } from 'pixi.js';
import { tentacleStrip } from '../../art/heroTextures';
import type { TextureFactory } from '../../art/TextureFactory';
import {
  DEFAULT_OCTOPUS_SKIN_INDEX,
  OCTOPUS_SKINS,
  type OctopusPalette,
  type OctopusShape,
  type OctopusSkin,
} from '../../game/entities/skins';

/**
 * Animated preview of the main character ("Oktuś" / Obiekt #08) for the start screen.
 * Layered according to `designs/design-bohatera.md`:
 * 1. Bioluminescent glow, 2. Flexible tentacles, 3. Mantle, 4. Tracking eyes.
 * Both the colours and the silhouette (head, tentacles, eyes, accessory) come from an
 * `OctopusSkin`, so a completely different octopus can be swapped in at runtime.
 *
 * Tentacles are `MeshRope`s (plan 03, I3): a baked strip texture per colour (`hero/tentacle/…`,
 * replaceable by a drawn strip) bent along a fixed number of points every frame, so they really
 * curl and wave instead of turning as stiff shapes. The rope is as thick as `texture.height`.
 */
export class HeroRig extends Container {
  private readonly bodyGroup = new Container();

  private skin: OctopusSkin = OCTOPUS_SKINS[DEFAULT_OCTOPUS_SKIN_INDEX];
  private glowLayer = new Graphics();
  private bioSpots = new Graphics();
  private tentacles: Tentacle[] = [];
  private pupils: Graphics[] = [];
  private pupilBase: Point[] = [];
  private fins: Graphics[] = [];
  /** Seaweed strands of the captain's cape, swaying behind the head. */
  private weeds: Graphics[] = [];
  /** Blinking diode on the torn collar tag. */
  private diode: Graphics | null = null;
  private squintEye: number | undefined;
  private lureOrb: Container | null = null;
  /** One container per eye (sclera, pupil, lid), centred on the eye so it scales in place. */
  private eyeGroups: Container[] = [];
  private lids: Graphics[] = [];
  private paleOverlay = new Graphics();
  /** Mouth: hidden at rest, an open oval in a yawn and an arc in a smile. */
  private mouthOpen = new Graphics();
  private mouthSmile = new Graphics();
  private yawnLevel = 0;
  private smileLevel = 0;

  /** Look controls (game hero); the defaults keep the start-screen preview as it was. */
  private spotsLevel = 1;
  private glowLevel = 1;
  private paleLevel = 0;
  private tentacleSpread = 1;
  private tentacleAmp = 1;
  private tentacleSpeed = 1;
  private tentacleStretch = 1;
  /** Worry while falling: tentacles fan out and curl up over the head (0..1). */
  private tentacleFlare = 0;
  /** Flight: waves travel along the tentacles and grow toward the tips (0..1). */
  private tentacleTrail = 0;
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

  /** @param textures bakes the tentacle strips (owned by the factory, shared by every preview). */
  constructor(private readonly textures: TextureFactory) {
    super();
    this.addChild(this.bodyGroup);
    this.rebuild();
  }

  /** Scales the drawing to `size` px (its longer side) and centres it on (0, 0). */
  public fitTo(size: number): void {
    const b = this.getLocalBounds();
    const scale = size / (Math.max(b.width, b.height) || 1);
    this.scale.set(scale);
    this.position.set(-(b.x + b.width / 2) * scale, -(b.y + b.height / 2) * scale);
  }

  /** Swaps in a different octopus (colours and shape). Gaze and squash state are kept. */
  public setSkin(skin: OctopusSkin): void {
    this.skin = skin;
    this.rebuild();
  }

  private rebuild(): void {
    this.destroyRopeGeometry();
    for (const child of this.bodyGroup.removeChildren()) {
      child.destroy({ children: true, context: true });
    }

    this.tentacles = [];
    this.pupils = [];
    this.pupilBase = [];
    this.eyeGroups = [];
    this.lids = [];
    this.fins = [];
    this.lureOrb = null;
    this.weeds = [];
    this.diode = null;

    const { palette, shape } = this.skin;
    this.lookRange = 2.4 * (shape.eyeRadius / 6.8);
    this.eyeCenterY = shape.eyeY;
    this.squintEye = shape.squintEye;

    this.glowLayer = this.buildGlow(palette, shape);
    this.bioSpots = this.buildSpots(palette, shape);

    // Accessories that sit behind the head (fins, lure stem)
    const behind = this.buildAccessoryBehind(palette, shape);
    const tentacleLayer = this.buildTentacles(palette, shape);
    this.poseTentacles(0);
    const mantle = this.buildMantle(palette, shape);
    // Drained of ink, the body pales (a light veil over the head, see `setGlow`).
    this.paleOverlay = new Graphics()
      .ellipse(0, shape.mantleY, shape.mantleRx, shape.mantleRy)
      .fill({ color: 0xe2e8f0 });
    this.paleOverlay.alpha = 0;
    const mask = this.buildMask(palette, shape);
    const eyes = this.buildEyes(palette, shape);
    const mouth = this.buildMouth(palette, shape);
    const front = this.buildAccessoryFront(palette, shape);

    this.bodyGroup.addChild(
      this.glowLayer,
      behind,
      tentacleLayer,
      mantle,
      this.paleOverlay,
      this.bioSpots,
      mask,
      eyes,
      mouth,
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
    const strips = [tentacleStrip(this.textures, this.skin, 'a'), tentacleStrip(this.textures, this.skin, 'b')];

    for (let i = 0; i < count; i++) {
      // t runs from -1 (leftmost) to 1 (rightmost); the middle tentacle is the longest
      const t = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      const length = shape.tentacleLength * (1 - 0.2 * Math.abs(t));
      const baseX = t * shape.tentacleSpread;
      // Start straight down: the rope sizes its buffers from this fixed number of points.
      const points = Array.from({ length: ROPE_POINTS }, (_, k) => new Point(baseX, shape.tentacleY + (k / (ROPE_POINTS - 1)) * length));
      const rope = new MeshRope({ texture: strips[i % 2], points, textureScale: 0 });
      const tip = new Graphics().circle(0, 0, width * 0.27).fill({ color: palette.tentacleTip, alpha: 0.9 });
      layer.addChild(rope, tip);
      this.tentacles.push({ rope, points, tip, t, length, baseX, baseY: shape.tentacleY, baseAngle: t * 0.24, tipBack: width * 0.39 });
    }

    return layer;
  }

  /**
   * Bends every tentacle along its points. The angle at a point is the root angle (fan + a soft
   * sway, as the old stiff tentacles had) plus a wave travelling from root to tip, whose amplitude
   * grows toward the tip in flight, plus the curl of a worried fall.
   * Direction for an angle `a` is (−sin a, cos a): 0 hangs straight down from the head.
   */
  private poseTentacles(phase: number): void {
    const flare = this.tentacleFlare;
    const trail = this.tentacleTrail;
    for (let i = 0; i < this.tentacles.length; i++) {
      const tentacle = this.tentacles[i];
      const { points, t } = tentacle;
      const sway = Math.sin(phase + i * 0.8) * 0.16 * this.tentacleAmp * (1 - 0.6 * trail);
      const rootAngle = tentacle.baseAngle * this.tentacleSpread * (1 - 0.5 * trail) + sway - flare * t * 1.7;
      // The middle tentacle has no side to curl to: it wriggles instead.
      const curl = t === 0 ? flare * 1.2 * Math.sin(phase * 2.3) : -flare * Math.sign(t) * (1.2 + 0.8 * Math.abs(t));
      const waveAmp = this.tentacleAmp * (0.35 + 1.1 * trail);
      const seg = (tentacle.length * this.tentacleStretch) / (ROPE_POINTS - 1);
      let x = tentacle.baseX;
      let y = tentacle.baseY;
      points[0].set(x, y);
      for (let k = 1; k < ROPE_POINTS; k++) {
        const s = k / (ROPE_POINTS - 1);
        const wave = Math.sin(phase * (1 + trail) + i * 0.8 - s * (2.2 + 1.6 * trail)) * waveAmp * s;
        const a = rootAngle + wave + curl * s;
        x -= Math.sin(a) * seg;
        y += Math.cos(a) * seg;
        points[k].set(x, y);
      }
      // Glowing tip slightly back from the end, on the last segment.
      const last = points[ROPE_POINTS - 1];
      const prev = points[ROPE_POINTS - 2];
      const back = Math.min(1, tentacle.tipBack / Math.max(seg, 0.001));
      tentacle.tip.position.set(last.x + (prev.x - last.x) * back, last.y + (prev.y - last.y) * back);
    }
  }

  /**
   * The head (under-shadow, body, soft highlight), baked under `hero/mantle/<skin>` so a drawing can
   * replace it (plan 06, P1). The origin is the rig's origin; the eyes, lids and spots stay in code
   * (they are animated). A drawing keeps the ellipse `mantleRx × mantleRy` at `mantleY`.
   */
  private buildMantle(palette: OctopusPalette, shape: OctopusShape): Sprite {
    const { mantleRx: rx, mantleRy: ry, mantleY: y } = shape;
    const texture = this.textures.bake(
      `hero/mantle/${this.skin.id}`,
      () =>
        new Graphics()
          .ellipse(0, y + 3, rx + 2, ry + 2)
          .fill({ color: palette.mantleShadow, alpha: 0.45 })
          .ellipse(0, y, rx, ry)
          .fill({ color: palette.mantle })
          .ellipse(-rx * 0.24, y - ry * 0.3, rx * 0.44, ry * 0.3)
          .fill({ color: palette.mantleHighlight, alpha: 0.5 }),
      mantleFrame(shape),
    );
    // The texture belongs to the factory: the rig destroys this sprite without its texture.
    return new Sprite(texture);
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

  /** The superhero's mask, under the eyes. */
  private buildMask(palette: OctopusPalette, shape: OctopusShape): Graphics {
    const mask = new Graphics();
    if (shape.accessory !== 'hero') return mask;
    const { eyeY: y } = shape;
    return mask
      .moveTo(0, y - 7)
      .quadraticCurveTo(12, y - 14, 25, y - 9)
      .quadraticCurveTo(24, y + 6, 13, y + 10)
      .quadraticCurveTo(4, y + 10, 0, y + 4)
      .quadraticCurveTo(-4, y + 10, -13, y + 10)
      .quadraticCurveTo(-24, y + 6, -25, y - 9)
      .quadraticCurveTo(-12, y - 14, 0, y - 7)
      .closePath()
      .fill({ color: palette.accent })
      .stroke({ width: 1.2, color: 0x32208a, join: 'round' });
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

  /** A small mouth under the eyes, shown only by `setMouth`. */
  private buildMouth(palette: OctopusPalette, shape: OctopusShape): Container {
    const layer = new Container();
    layer.position.set(0, shape.eyeY + shape.eyeRadius + 5);
    this.mouthOpen = new Graphics()
      .ellipse(0, 0, 4.2, 5)
      .fill({ color: 0x3b0f1f })
      .stroke({ width: 1, color: palette.mantleShadow })
      .ellipse(0, 2.6, 2.6, 1.8)
      .fill({ color: 0xf4718a });
    this.mouthSmile = new Graphics()
      .moveTo(-5, -1.5)
      .quadraticCurveTo(0, 5, 5, -1.5)
      .stroke({ width: 1.8, color: 0x3b0f1f, cap: 'round' });
    this.mouthOpen.visible = false;
    this.mouthSmile.visible = false;
    layer.addChild(this.mouthOpen, this.mouthSmile);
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

    if (shape.accessory === 'spikes') {
      // A ridge of spines round the top of the head.
      const spines = new Graphics();
      for (let i = -3; i <= 3; i++) {
        const a = -Math.PI / 2 + i * 0.36;
        const [cos, sin] = [Math.cos(a), Math.sin(a)];
        const long = i % 2 ? 9 : 14;
        const at = (angle: number, out: number): [number, number] => [Math.cos(angle) * (shape.mantleRx + out), shape.mantleY + Math.sin(angle) * (shape.mantleRy + out)];
        spines.poly([...at(a - 0.14, -4), cos * (shape.mantleRx + long), shape.mantleY + sin * (shape.mantleRy + long), ...at(a + 0.14, -4)]);
      }
      spines.fill({ color: palette.mantleShadow }).stroke({ width: 1.2, color: palette.accent, join: 'round' });
      layer.addChild(spines);
    }

    if (shape.accessory === 'hero') {
      // The cape: wide folds down to a wavy hem, swaying like the captain's seaweed.
      const cape = new Graphics()
        .moveTo(-17, 0)
        .bezierCurveTo(-26, 12, -33, 23, -36, 35)
        .quadraticCurveTo(-28, 30, -20, 37)
        .quadraticCurveTo(-10, 31, 0, 38)
        .quadraticCurveTo(10, 31, 20, 37)
        .quadraticCurveTo(28, 30, 36, 35)
        .bezierCurveTo(33, 23, 26, 12, 17, 0)
        .closePath()
        .fill({ color: palette.accent })
        .stroke({ width: 1.4, color: 0x32208a, join: 'round' })
        .moveTo(-20, 10)
        .quadraticCurveTo(-24, 22, -26, 30)
        .moveTo(20, 10)
        .quadraticCurveTo(24, 22, 26, 30)
        .stroke({ width: 2, color: 0x8b6cff, cap: 'round' });
      cape.position.set(0, shape.mantleY + 12);
      this.weeds.push(cape);
      layer.addChild(cape);
    }

    if (shape.accessory === 'captain') {
      // A tattered cape of seaweed, hanging from behind the head.
      for (const [i, x] of [-23, -15, 15, 23].entries()) {
        const length = i === 0 || i === 3 ? 34 : 40;
        const lean = Math.sign(x) * 8;
        const weed = new Graphics()
          .moveTo(0, 0)
          .bezierCurveTo(lean, length * 0.3, -lean * 0.4, length * 0.6, lean, length)
          .stroke({ width: 6, color: i % 2 ? 0x2f6b45 : 0x3f7f4f, cap: 'round' })
          .circle(lean * 0.6, length * 0.35, 3)
          .circle(lean * 0.2, length * 0.7, 2.4)
          .fill({ color: 0x5a9e62 });
        weed.position.set(x, shape.mantleY + 6);
        this.weeds.push(weed);
        layer.addChild(weed);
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

    if (shape.accessory === 'goggles') this.buildGoggles(layer, palette, shape);
    if (shape.accessory === 'captain') this.buildCaptain(layer, palette, shape);
    if (shape.accessory === 'reef') this.buildReef(layer, palette, shape);
    if (shape.accessory === 'helmet') this.buildHelmet(layer, palette, shape);
    if (shape.accessory === 'chef') this.buildChef(layer, palette, shape);
    if (shape.accessory === 'hero') this.buildHeroClasp(layer, palette, shape);

    return layer;
  }

  /** Lab goggles pushed up on the forehead (one lens cracked) and the torn collar with tag "08". */
  private buildGoggles(layer: Container, palette: OctopusPalette, shape: OctopusShape): void {
    const y = shape.mantleY - shape.mantleRy * 0.56;
    const goggles = new Graphics()
      .moveTo(-22, y + 4)
      .quadraticCurveTo(0, y - 5, 22, y + 4)
      .stroke({ width: 4, color: 0x334155, cap: 'round' })
      .moveTo(-3, y)
      .lineTo(3, y)
      .stroke({ width: 3, color: 0x94a3b8 });
    for (const x of [-10, 10]) {
      goggles
        .circle(x, y, 8)
        .fill({ color: 0x7dd3fc, alpha: 0.9 })
        .stroke({ width: 2.6, color: 0xcbd5e1 })
        .circle(x - 2.6, y - 2.6, 2)
        .fill({ color: 0xffffff, alpha: 0.85 });
    }
    goggles.moveTo(13, y - 6).lineTo(9.5, y - 0.5).lineTo(12.5, y + 1).lineTo(8, y + 6).stroke({ width: 1.1, color: 0x0f172a });

    const neck = shape.mantleY + shape.mantleRy - 9;
    const collar = new Graphics()
      .moveTo(-20, neck - 3)
      .quadraticCurveTo(0, neck + 7, 17, neck - 1)
      .stroke({ width: 4.5, color: 0x475569, cap: 'round' })
      .roundRect(-12, neck + 1, 17, 11, 2)
      .fill({ color: 0xf1f5f9 })
      .stroke({ width: 1, color: palette.mantleShadow })
      // "08" in strokes, so it needs no font.
      .roundRect(-9, neck + 3.5, 4, 6, 2)
      .stroke({ width: 1.2, color: 0x0f172a })
      .circle(-0.5, neck + 5, 1.6)
      .circle(-0.5, neck + 8, 1.8)
      .stroke({ width: 1.2, color: 0x0f172a });
    collar.rotation = 0.02;
    this.diode = new Graphics().circle(0, 0, 3.6).fill({ color: palette.accent, alpha: 0.3 }).circle(0, 0, 1.8).fill({ color: palette.accent });
    this.diode.position.set(10, neck + 2);
    layer.addChild(collar, this.diode, goggles);
  }

  /** The captain's eye patch, gold earring and old three-cornered hat. */
  private buildCaptain(layer: Container, palette: OctopusPalette, shape: OctopusShape): void {
    const patchX = shape.eyeSpacing;
    const patch = new Graphics()
      .moveTo(-20, shape.eyeY - 14)
      .lineTo(patchX, shape.eyeY)
      .lineTo(24, shape.eyeY + 2)
      .stroke({ width: 1.8, color: 0x0b1020 })
      .ellipse(patchX, shape.eyeY + 0.5, shape.eyeRadius + 1.4, shape.eyeRadius + 0.6)
      .fill({ color: 0x0b1020 });
    const earring = new Graphics()
      .circle(-shape.mantleRx + 1, shape.mantleY + 9, 4)
      .stroke({ width: 1.8, color: palette.accent });

    const brim = shape.mantleY - shape.mantleRy + 9;
    const hat = new Graphics()
      // Crown of the hat, then the upturned brim with its two side corners.
      .moveTo(-17, brim - 4)
      .bezierCurveTo(-16, brim - 24, 16, brim - 24, 17, brim - 4)
      .closePath()
      .fill({ color: 0x3b2a20 })
      .moveTo(-33, brim - 11)
      .quadraticCurveTo(-18, brim - 3, 0, brim - 12)
      .quadraticCurveTo(18, brim - 3, 33, brim - 11)
      .quadraticCurveTo(20, brim + 7, 0, brim + 3)
      .quadraticCurveTo(-20, brim + 7, -33, brim - 11)
      .closePath()
      .fill({ color: 0x241a14 })
      .stroke({ width: 1.6, color: palette.accent, join: 'round' })
      // A barnacle-crusted badge.
      .circle(0, brim - 3, 3.4)
      .fill({ color: palette.accent })
      .circle(0, brim - 3, 1.4)
      .fill({ color: 0x241a14 });
    hat.rotation = -0.05;
    layer.addChild(patch, earring, hat);
  }

  /** Coral sprigs on the head, a string of pearls round the neck and a starfish on the brow. */
  private buildReef(layer: Container, palette: OctopusPalette, shape: OctopusShape): void {
    const top = shape.mantleY - shape.mantleRy;
    const coral = new Graphics();
    // Two branching sprigs, the left one taller.
    for (const [x, h, lean] of [
      [-13, 17, -1],
      [13, 13, 1],
    ]) {
      const y = top + 6;
      coral
        .moveTo(x, y)
        .quadraticCurveTo(x + lean * 2, y - h * 0.6, x + lean * 5, y - h)
        .moveTo(x + lean * 1.5, y - h * 0.45)
        .lineTo(x - lean * 5, y - h * 0.8)
        .moveTo(x + lean * 3, y - h * 0.65)
        .lineTo(x + lean * 10, y - h * 0.75)
        .stroke({ width: 3.6, color: palette.accent, cap: 'round' })
        .circle(x + lean * 5, y - h, 2.4)
        .circle(x - lean * 5, y - h * 0.8, 2.2)
        .circle(x + lean * 10, y - h * 0.75, 2.2)
        .fill({ color: 0xffd0b8 });
    }

    const star = new Graphics()
      .poly(
        Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const r = i % 2 ? 3 : 7;
          return [Math.cos(a) * r, Math.sin(a) * r];
        }).flat(),
      )
      .fill({ color: 0xffb454 })
      .stroke({ width: 1.2, color: 0xc2410c, join: 'round' })
      .circle(0, 0, 1.3)
      .fill({ color: 0xfff1d6 });
    star.position.set(11, shape.mantleY - shape.mantleRy * 0.5);
    star.rotation = 0.3;

    // Low under the head: any higher and the string reads as a toothy grin.
    const neck = shape.mantleY + shape.mantleRy - 3;
    const pearls = new Graphics();
    for (let i = 0; i <= 8; i++) {
      const k = i / 8;
      const x = -18 + 36 * k;
      const y = neck - 4 + Math.sin(k * Math.PI) * 7;
      pearls.circle(x, y, i === 4 ? 4 : 2.1).fill({ color: i === 4 ? palette.accent : 0xf8f4ff }).stroke({ width: 0.8, color: palette.mantleShadow });
      pearls.circle(x - 0.8, y - 0.8, i === 4 ? 1.3 : 0.8).fill({ color: 0xffffff });
    }
    layer.addChild(coral, pearls, star);
  }

  /** An old brass diving helmet: a glass dome with a rim, bolts and a top valve. */
  private buildHelmet(layer: Container, palette: OctopusPalette, shape: OctopusShape): void {
    const rx = shape.mantleRx + 6;
    const ry = shape.mantleRy + 6;
    const y = shape.mantleY;
    const neck = y + shape.mantleRy - 3;
    const glass = new Graphics()
      .ellipse(0, y, rx, ry)
      .fill({ color: 0xbae6fd, alpha: 0.14 })
      .stroke({ width: 3, color: palette.accent })
      .moveTo(-rx + 7, y - 6)
      .quadraticCurveTo(-rx + 10, y - ry + 9, -6, y - ry + 6)
      .stroke({ width: 2.4, color: 0xffffff, alpha: 0.55, cap: 'round' });
    const brass = new Graphics()
      .roundRect(-6, y - ry - 6, 12, 7, 2)
      .fill({ color: palette.accent })
      .roundRect(-rx + 4, neck, (rx - 4) * 2, 9, 4)
      .fill({ color: palette.accent })
      .stroke({ width: 1.2, color: 0x7a5618 });
    for (const x of [-18, -6, 6, 18]) brass.circle(x, neck + 4.5, 1.7).fill({ color: 0x7a5618 });
    layer.addChild(glass, brass);
  }

  /** The cook's puffy hat with a shrimp on its band, and a knotted neckerchief. */
  private buildChef(layer: Container, palette: OctopusPalette, shape: OctopusShape): void {
    const hat = new Graphics()
      .circle(-11, -17, 9)
      .circle(11, -17, 9)
      .circle(0, -21, 11)
      .fill({ color: 0xf8fafc })
      .poly([-15, -16, 15, -16, 14, 0, -14, 0])
      .fill({ color: 0xf8fafc })
      .moveTo(-6, -15)
      .lineTo(-5, -8)
      .moveTo(6, -15)
      .lineTo(5, -8)
      .stroke({ width: 1.4, color: 0xcbd5e1, cap: 'round' })
      .roundRect(-15, -5, 30, 8, 3)
      .fill({ color: 0xe2e8f0 });
    // A curled shrimp pinned to the band.
    const shrimp = new Graphics()
      .arc(0, 0, 5, -2.6, 1.3)
      .stroke({ width: 4, color: 0xff8f7a, cap: 'round' })
      .poly([1, 5, -5, 3, -4, 8])
      .fill({ color: 0xffb4a2 })
      .circle(-3.6, -3.6, 0.9)
      .fill({ color: 0x3b0f1f });
    shrimp.position.set(7, -3);
    hat.addChild(shrimp);
    hat.position.set(-3, shape.mantleY - shape.mantleRy + 5);
    hat.rotation = -0.12;

    const neck = shape.mantleY + shape.mantleRy - 5;
    const scarf = new Graphics()
      .moveTo(-20, neck - 4)
      .quadraticCurveTo(0, neck + 7, 20, neck - 4)
      .stroke({ width: 6, color: palette.accent, cap: 'round' })
      .poly([0, neck + 2, -8, neck + 12, -1, neck + 10])
      .poly([0, neck + 2, 8, neck + 12, 1, neck + 10])
      .fill({ color: 0xc92a2a })
      .circle(0, neck + 2.5, 3.4)
      .fill({ color: 0xff7070 });
    layer.addChild(scarf, hat);
  }

  /** The cape's collar with a lightning clasp. */
  private buildHeroClasp(layer: Container, palette: OctopusPalette, shape: OctopusShape): void {
    const neck = shape.mantleY + shape.mantleRy - 5;
    const collar = new Graphics()
      .moveTo(-21, neck - 5)
      .quadraticCurveTo(0, neck + 6, 21, neck - 5)
      .stroke({ width: 5.5, color: palette.accent, cap: 'round' })
      .circle(0, neck + 2, 7)
      .fill({ color: 0xfffbeb })
      .stroke({ width: 1.6, color: 0x32208a })
      .poly([1.5, neck - 3.5, -3.5, neck + 3, -0.3, neck + 3, -1.5, neck + 7.5, 3.5, neck + 1, 0.3, neck + 1])
      .fill({ color: 0xf59e0b });
    layer.addChild(collar);
  }

  /** `Mesh.destroy` leaves the geometry (and its GPU buffers) alive: free the ropes' own. */
  private destroyRopeGeometry(): void {
    for (const tentacle of this.tentacles) tentacle.rope.geometry.destroy();
  }

  public override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.destroyRopeGeometry();
    this.tentacles = [];
    super.destroy(options);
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

  /** The eyes come back to the middle. */
  public lookAhead(): void {
    this.targetLookX = 0;
    this.targetLookY = 0;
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

  /** Worry while falling (0..1): tentacles fan out and curl up over the head. */
  public setTentacleFlare(flare: number): void {
    this.tentacleFlare = flare;
  }

  /** Flight (0..1): the tentacles stream behind the head in travelling waves. */
  public setTentacleTrail(trail: number): void {
    this.tentacleTrail = trail;
  }

  /** Eyelids: 0 = open, 1 = closed (squint, sleep). Automatic blinks come on top. */
  public setLids(closure: number): void {
    this.lidClosure = closure;
  }

  /** The mouth: `yawn` 0..1 opens it, `smile` 0..1 curves it. Both 0 hide it. */
  public setMouth(yawn: number, smile: number): void {
    this.yawnLevel = yawn;
    this.smileLevel = smile;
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
    const tipAlpha = 0.25 + 0.75 * Math.min(1, this.spotsLevel);
    for (const tentacle of this.tentacles) tentacle.tip.alpha = tipAlpha;

    // Tentacle waves; the phase accumulates so a speed change never jumps.
    this.tentaclePhase += dt * 3.1 * this.tentacleSpeed;
    this.poseTentacles(this.tentaclePhase);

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
    for (const [i, lid] of this.lids.entries()) lid.scale.y = i === this.squintEye ? Math.max(closure, 0.34) : closure;
    for (const group of this.eyeGroups) group.scale.set(this.eyeScale);

    this.mouthOpen.visible = this.yawnLevel > 0.05;
    this.mouthOpen.scale.set(0.6 + 0.4 * this.yawnLevel, this.yawnLevel);
    this.mouthSmile.visible = this.smileLevel > 0.05 && !this.mouthOpen.visible;
    this.mouthSmile.alpha = Math.min(1, this.smileLevel * 2);

    // Ear fins flap, the lure orb pulses
    for (let i = 0; i < this.fins.length; i++) {
      const flap = Math.sin(this.elapsed * 4.2) * 0.32 - 0.1;
      this.fins[i].rotation = i === 0 ? -flap : flap;
    }
    for (const [i, weed] of this.weeds.entries()) weed.rotation = Math.sin(this.elapsed * 1.7 + i * 1.3) * 0.09;
    if (this.diode) this.diode.alpha = this.elapsed % 1.4 < 0.9 ? 1 : 0.15;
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

/** Points per tentacle rope: fixed for the rope's lifetime (its buffers are sized once). */
const ROPE_POINTS = 12;

interface Tentacle {
  rope: MeshRope;
  /** The rope's own points, moved in place every frame. */
  points: Point[];
  /** Glowing tip (bioluminescence, dimmed with the spots). */
  tip: Graphics;
  /** Position in the row: −1 leftmost … 1 rightmost. */
  t: number;
  length: number;
  baseX: number;
  baseY: number;
  /** Rest angle of the root (the row fans out slightly). */
  baseAngle: number;
  /** How far the tip glow sits back from the end. */
  tipBack: number;
}

/** Frame of the baked head: the ellipse with its under-shadow and 2 px to spare (plan 06, P1). */
function mantleFrame(shape: OctopusShape): Rectangle {
  const { mantleRx: rx, mantleRy: ry, mantleY: y } = shape;
  return new Rectangle(-rx - 4, y - ry - 4, rx * 2 + 8, ry * 2 + 9);
}
