import gsap from 'gsap';
import {
  Container,
  FillGradient,
  Graphics,
  Particle,
  ParticleContainer,
  Rectangle,
  Sprite,
  Text,
  TilingSprite,
} from 'pixi.js';
import { LEVEL1_CONSTANTS, LEVEL1_SECTION_PALETTES } from './constants';
import {
  getLabBubbleTexture,
  getLabGlassTexture,
  getLabGodRayTexture,
  getLabMoteTexture,
  getLabSteelPlateTexture,
  getLoadedLabPipeTexture,
  getLoadedLabSpecimenTankTexture,
} from './LabTextures';
import { altToY, type SurfaceRectDef } from './types';

const CHUNK_HEIGHT = 1000;
const TOTAL_HEIGHT = LEVEL1_CONSTANTS.HEIGHT_PX; // 15,000
const WORLD_W = LEVEL1_CONSTANTS.WORLD_WIDTH; // 450

interface AlarmBeacon {
  cone: Graphics;
  bulb: Graphics;
  alt: number;
  phase: number;
}

interface AmbientParticle {
  particle: Particle;
  x: number;
  yOffset: number; // relative to camera window
  speedY: number;
  driftX: number;
  phase: number;
  baseAlpha: number;
}

interface GaugeNeedle {
  gfx: Graphics;
  baseAngle: number;
  phase: number;
}

/**
 * 6-layer PixiJS v8 environment for Stage 1 (Podwodne Laboratorium):
 *  Layer 0: Far backdrop + deep rock fault + ABYSS truss (0.15x parallax, RenderGroup)
 *  Layer 1: Observation corridors, equipment, specimen tanks & 4 animated scientist scenes (0.40x parallax, RenderGroup)
 *  Layer 2: Near pipes (45°/90°), gauges, fans, status panels, ocean portholes, ambient ParticleContainer (0.75x parallax, RenderGroup)
 *  Layer 3: Coded collision walls & surfaces (1.0x, chunked & cached)
 *  Layer 4: Actors & VFX (owned by Level1Laboratorium, placed between Layer 3 & 5)
 *  Layer 5: Ambient light cones, rotating alarm beacons, soft gradient red vignette, riveted letterbox pillars
 */
export class LabBackground {
  public readonly worldLayer0 = new Container({ isRenderGroup: true });
  public readonly worldLayer1 = new Container({ isRenderGroup: true });
  public readonly worldLayer2 = new Container({ isRenderGroup: true });
  public readonly worldLayer3 = new Container();
  public readonly worldLayer5 = new Container();
  public readonly screenOverlay = new Container();

  private readonly backdropContainer = new Container();
  private readonly sectionBackdrops: Graphics[] = [];
  private readonly sectionGradients: FillGradient[] = [];
  private readonly oceanTopGlow = new Graphics();
  private oceanTopGlowGrad: FillGradient | null = null;

  private readonly leftPillar = new Graphics();
  private readonly rightPillar = new Graphics();
  private readonly darkVignette = new Graphics();
  private readonly darkVignetteGrads: FillGradient[] = [];
  private readonly redVignette = new Graphics();
  private readonly vignetteGrads: FillGradient[] = [];
  private readonly steelTiles: TilingSprite[] = [];
  private readonly glassTiles: TilingSprite[] = [];
  private readonly layer3Chunks: Container[] = [];
  private readonly tankSpritesLayer = new Container();
  private readonly pipeSpritesLayer = new Container();
  private texturesApplied = false;
  private readonly alarmBeacons: AlarmBeacon[] = [];
  private readonly ambientFans: Graphics[] = [];
  private readonly gaugeNeedles: GaugeNeedle[] = [];
  private readonly serverLeds: Graphics[] = [];
  private ekgWave: Graphics | null = null;
  private ekgPhase = 0;

  // Ambient shaft bubbles & water motes (single draw call each)
  private readonly bubbleParticlesContainer: ParticleContainer<Particle>;
  private readonly moteParticlesContainer: ParticleContainer<Particle>;
  private readonly ambientBubbles: AmbientParticle[] = [];
  private readonly ambientMotes: AmbientParticle[] = [];

  // Scientist animation handles
  private s1Head: Container | null = null;
  private s1Body: Container | null = null;
  private s1Notebook: Graphics | null = null;
  private s1IdleTween: gsap.core.Tween | null = null;
  private s1Triggered = false;

  private s2Tween: gsap.core.Timeline | null = null;
  private s3Tween: gsap.core.Timeline | null = null;
  private s4ScientistArm: Graphics | null = null;
  private s4ButtonCover: Graphics | null = null;
  private s4Triggered = false;

  private readonly tweens: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private alarmIntensity = 0;

  constructor(surfaces: readonly SurfaceRectDef[]) {
    const bubbleTex = getLabBubbleTexture();
    const moteTex = getLabMoteTexture();

    this.bubbleParticlesContainer = new ParticleContainer<Particle>({
      texture: bubbleTex,
      boundsArea: new Rectangle(0, -TOTAL_HEIGHT - 1000, WORLD_W, TOTAL_HEIGHT + 2000),
      dynamicProperties: { position: true, color: true },
    });
    this.moteParticlesContainer = new ParticleContainer<Particle>({
      texture: moteTex,
      boundsArea: new Rectangle(0, -TOTAL_HEIGHT - 1000, WORLD_W, TOTAL_HEIGHT + 2000),
      dynamicProperties: { position: true, color: true },
    });

    this.initBackdropLayers();

    this.buildLayer0();
    this.worldLayer1.addChild(this.tankSpritesLayer);
    this.buildLayer1Scientists();
    this.worldLayer2.addChild(this.pipeSpritesLayer);
    this.buildLayer2Infrastructure();
    this.initAmbientParticles();
    this.buildLayer3Surfaces(surfaces);
    this.buildLayer5LightsAndBeacons();
    this.buildScreenOverlay();
  }

  public setAlarmIntensity(intensity: number): void {
    this.alarmIntensity = Math.max(0, Math.min(1, intensity));
  }

  public triggerScientist1Notice(): void {
    if (this.s1Triggered || !this.s1Head || !this.s1Body || !this.s1Notebook) return;
    this.s1Triggered = true;
    this.s1IdleTween?.kill();

    const tl = gsap.timeline();
    tl.to(this.s1Head, { rotation: -0.25, duration: 0.22, ease: 'power2.out' })
      .to(this.s1Notebook, { y: 34, rotation: 0.85, alpha: 0, duration: 0.35, ease: 'power2.in' }, 0.08)
      .to(this.s1Body, { x: '+=24', duration: 0.55, ease: 'power2.out' }, 0.16);
    this.tweens.push(tl);
  }

  public triggerScientist4Lockdown(): void {
    if (this.s4Triggered || !this.s4ScientistArm) return;
    this.s4Triggered = true;

    const tl = gsap.timeline();
    if (this.s4ButtonCover) {
      tl.to(this.s4ButtonCover, { rotation: -1.1, duration: 0.16, ease: 'power2.out' }, 0);
    }
    tl.to(this.s4ScientistArm, { rotation: -0.75, duration: 0.18, ease: 'power2.out' }, 0.06)
      .to(this.s4ScientistArm, { rotation: 0.18, duration: 0.08, ease: 'power4.in' });
    this.tweens.push(tl);
  }

  public resetEvents(): void {
    this.s1Triggered = false;
    this.s4Triggered = false;
    this.alarmIntensity = 0;
    if (this.s4ButtonCover) {
      this.s4ButtonCover.rotation = 0;
    }
  }

  public layoutScreen(width: number, height: number, stageX: number, stageScale: number): void {
    this.redrawBackdropGradients(width, height);
    this.redrawPillars(width, height, stageX, stageScale);
    this.redrawVignette(width, height);
  }

  public update(cameraY: number, altitudePx: number, dt: number, elapsed: number): void {
    // Parallax offsets relative to cameraY (world layers 3/4/5 are at 1.0x)
    this.worldLayer0.y = cameraY * (1 - 0.15);
    this.worldLayer1.y = cameraY * (1 - 0.4);
    this.worldLayer2.y = cameraY * (1 - 0.75);

    this.updateBackdropCrossfade(altitudePx);

    // Animate Layer 1 EKG waveform & server rack LEDs
    if (this.ekgWave) {
      this.ekgPhase += dt * 4.5;
      this.ekgWave.x = -((this.ekgPhase * 12) % 24);
    }
    for (let i = 0; i < this.serverLeds.length; i++) {
      this.serverLeds[i].alpha = 0.25 + 0.75 * Math.abs(Math.sin(elapsed * 3.5 + i * 1.4));
    }

    // Animate Layer 2 fans & pressure gauge needles
    for (const fan of this.ambientFans) {
      fan.rotation += dt * 3.2;
    }
    for (const g of this.gaugeNeedles) {
      g.gfx.rotation = g.baseAngle + Math.sin(elapsed * 5.2 + g.phase) * 0.22;
    }

    // Update ambient shaft bubbles & motes around the visible Layer 2 window
    const layer2ViewCenterY = cameraY * 0.75;
    this.updateAmbientParticles(layer2ViewCenterY, dt, elapsed);

    // Rotate alarm cones in sections 4-5
    for (const beacon of this.alarmBeacons) {
      const visible = this.alarmIntensity > 0.05;
      beacon.cone.visible = visible;
      if (visible) {
        beacon.cone.rotation += dt * 3.4;
        beacon.cone.alpha = 0.16 + 0.2 * this.alarmIntensity;
        beacon.bulb.alpha = 0.45 + 0.55 * Math.abs(Math.sin(elapsed * 6 + beacon.phase));
      } else {
        beacon.bulb.alpha = 0.25;
      }
    }

    // Pulsing soft red edge vignette during warning/alarm/chase
    if (this.alarmIntensity > 0.01) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
      this.redVignette.alpha = this.alarmIntensity * (0.1 + pulse * 0.14);
      this.redVignette.visible = true;
    } else {
      this.redVignette.visible = false;
    }
  }

  public getBackdropContainer(): Container {
    return this.backdropContainer;
  }

  /**
   * Upgrades Layer 1/2/3 visuals once external PNG textures have finished loading.
   */
  public applyLoadedTextures(): void {
    if (this.texturesApplied) return;
    this.texturesApplied = true;

    const steelTex = getLabSteelPlateTexture();
    for (const tile of this.steelTiles) {
      tile.texture = steelTex;
      tile.tileScale.set(0.35, 0.35);
    }

    const glassTex = getLabGlassTexture();
    for (const tile of this.glassTiles) {
      tile.texture = glassTex;
      tile.tileScale.set(0.5, 0.5);
    }

    const tankTex = getLoadedLabSpecimenTankTexture();
    if (tankTex) {
      this.tankSpritesLayer.removeChildren();
      const tankAlts = [1900, 4600, 7900, 11200];
      for (let i = 0; i < tankAlts.length; i++) {
        const alt = tankAlts[i];
        const y = altToY(alt * 0.4);
        const isLeft = i % 2 === 0;
        const tank = new Sprite(tankTex);
        tank.anchor.set(0.5, 0.5);
        tank.position.set(isLeft ? 105 : WORLD_W - 105, y);
        tank.scale.set(0.52);
        tank.alpha = 0.55;
        this.tankSpritesLayer.addChild(tank);
      }
    }

    const pipeTex = getLoadedLabPipeTexture();
    if (pipeTex) {
      this.pipeSpritesLayer.removeChildren();
      for (const px of [58, WORLD_W - 58]) {
        const pipe = new TilingSprite({
          texture: pipeTex,
          width: 44,
          height: TOTAL_HEIGHT * 0.8 + 400,
        });
        pipe.anchor.set(0.5, 0);
        pipe.position.set(px, -TOTAL_HEIGHT * 0.8 - 200);
        pipe.tileScale.set(44 / pipeTex.width, 0.5);
        pipe.alpha = 0.42;
        this.pipeSpritesLayer.addChild(pipe);
      }
    }
  }

  private initBackdropLayers(): void {
    for (let i = 0; i < LEVEL1_SECTION_PALETTES.length; i++) {
      const g = new Graphics();
      g.alpha = i === 0 ? 1 : 0;
      this.sectionBackdrops.push(g);
      this.backdropContainer.addChild(g);
    }
    this.oceanTopGlow.alpha = 0;
    this.backdropContainer.addChild(this.oceanTopGlow);
  }

  private updateBackdropCrossfade(altitudePx: number): void {
    const s = LEVEL1_CONSTANTS.SECTIONS;
    const thresholds = [0, s.S1_END, s.S2_END, s.S3_END, s.S4_END, s.S5_END];

    let idx = 0;
    for (let i = 0; i < 5; i++) {
      if (altitudePx >= thresholds[i]) idx = i;
    }

    const secStart = thresholds[idx];
    const secEnd = thresholds[idx + 1];
    const frac = Math.max(0, Math.min(1, (altitudePx - secStart) / Math.max(1, secEnd - secStart)));
    // Smooth blend in the last 35% of each section toward the next palette
    const blend = idx < 4 ? Math.max(0, (frac - 0.65) / 0.35) : 0;

    for (let i = 0; i < this.sectionBackdrops.length; i++) {
      if (i === idx) {
        this.sectionBackdrops[i].alpha = 1;
      } else if (i === idx + 1 && blend > 0) {
        this.sectionBackdrops[i].alpha = blend;
      } else {
        this.sectionBackdrops[i].alpha = 0;
      }
    }

    // Subtle cool ocean water glow at the top of Section 5 near 2000 m exit
    const exitGlow = Math.max(0, Math.min(1, (altitudePx - 13400) / 1600));
    this.oceanTopGlow.alpha = exitGlow * 0.55;
  }

  private buildLayer0(): void {
    // Distant structural ABYSS truss grid + rocky ocean trench fault silhouette (chunked)
    for (let alt = 0; alt < TOTAL_HEIGHT; alt += CHUNK_HEIGHT) {
      const chunk = new Container();
      const yTop = altToY(alt + CHUNK_HEIGHT);
      chunk.y = yTop;
      chunk.cullable = true;

      const g = new Graphics();

      // Jagged deep-sea fault silhouette visible outside the tower glass
      g.poly([
        0, 0,
        62, 120,
        36, 310,
        74, 520,
        42, 760,
        68, CHUNK_HEIGHT,
        0, CHUNK_HEIGHT,
      ]).fill({ color: 0x040b14, alpha: 0.62 });

      g.poly([
        WORLD_W, 0,
        WORLD_W - 58, 160,
        WORLD_W - 32, 380,
        WORLD_W - 72, 620,
        WORLD_W - 44, 840,
        WORLD_W - 64, CHUNK_HEIGHT,
        WORLD_W, CHUNK_HEIGHT,
      ]).fill({ color: 0x040b14, alpha: 0.62 });

      // Distant exterior floodlight shaft every 1000 px
      g.poly([70, 80, WORLD_W - 70, 260, WORLD_W - 70, 390, 70, 170])
        .fill({ color: 0x38bdf8, alpha: 0.035 });

      // ABYSS tower structural cross-trusses & riveted vertical girders
      for (let localY = 0; localY < CHUNK_HEIGHT; localY += 200) {
        g.moveTo(42, localY)
          .lineTo(WORLD_W - 42, localY)
          .moveTo(42, localY)
          .lineTo(WORLD_W - 42, localY + 200)
          .moveTo(WORLD_W - 42, localY)
          .lineTo(42, localY + 200)
          .stroke({ width: 2.5, color: 0x0f273c, alpha: 0.5 });

        // Center gusset plate
        g.rect(WORLD_W * 0.5 - 10, localY + 92, 20, 16)
          .fill({ color: 0x132f48, alpha: 0.55 });
      }
      g.rect(40, 0, 14, CHUNK_HEIGHT).fill({ color: 0x0d2133, alpha: 0.55 });
      g.rect(WORLD_W - 54, 0, 14, CHUNK_HEIGHT).fill({ color: 0x0d2133, alpha: 0.55 });

      chunk.addChild(g);
      chunk.cacheAsTexture(true);
      this.worldLayer0.addChild(chunk);
    }
  }

  private buildLayer1Scientists(): void {
    const roomSpecs = [
      { alt: 700, label: 'OBS-01 // QUARANTINE' },
      { alt: 3500, label: 'OBS-02 // BIO-LAB' },
      { alt: 7400, label: 'VALVE-03 // FILTRATION' },
      { alt: 12150, label: 'CTRL-04 // LOCKDOWN' },
    ];

    for (let i = 0; i < roomSpecs.length; i++) {
      const room = roomSpecs[i];
      const y = altToY(room.alt * 0.4);

      const roomContainer = new Container();
      roomContainer.position.set(0, y);

      // Room interior backdrop
      const win = new Graphics()
        .roundRect(78, -95, WORLD_W - 156, 130, 8)
        .fill({ color: 0x0c2135, alpha: 0.72 })
        .stroke({ width: 2.5, color: 0x264b68, alpha: 0.8 });

      // Interior ceiling strip light
      win.rect(96, -91, WORLD_W - 192, 4).fill({
        color: i >= 3 ? 0xff4d4d : 0x52b7d8,
        alpha: 0.45,
      });

      const tag = new Text({
        text: room.label,
        style: {
          fontFamily: 'system-ui, sans-serif',
          fontSize: 9,
          fontWeight: '700',
          fill: i >= 3 ? 0xfca5a5 : 0x38bdf8,
          letterSpacing: 1.5,
        },
      });
      tag.alpha = 0.6;
      tag.position.set(90, -84);

      roomContainer.addChild(win, tag);
      this.worldLayer1.addChild(roomContainer);

      // Room-specific props
      if (i === 0) {
        this.populateObsRoom1(roomContainer);
      } else if (i === 1) {
        this.populateObsRoom2(roomContainer);
      } else if (i === 2) {
        this.populateObsRoom3(roomContainer);
      } else {
        this.populateObsRoom4(roomContainer);
      }

      // 2-3 diagonal glass reflections (opacity 0.08-0.14) over the whole room
      const glassOverlay = new Graphics()
        .poly([96, -88, 128, -88, 98, 28, 84, 28])
        .fill({ color: 0xbfefff, alpha: 0.11 })
        .poly([140, -88, 152, -88, 122, 28, 112, 28])
        .fill({ color: 0xbfefff, alpha: 0.08 })
        .poly([290, -88, 326, -88, 296, 28, 276, 28])
        .fill({ color: 0xbfefff, alpha: 0.1 });
      roomContainer.addChild(glassOverlay);
    }
  }

  private createDimScientistGraphics(coatColor: number = LEVEL1_CONSTANTS.COLORS.LAB_COAT_DIM): Container {
    const c = new Container();
    // Lab coat torso + legs (dimmed behind glass)
    const body = new Graphics()
      .roundRect(-11, -32, 22, 34, 5)
      .fill({ color: coatColor, alpha: 0.72 })
      .rect(-9, 0, 7, 14)
      .fill({ color: 0x334155, alpha: 0.75 })
      .rect(2, 0, 7, 14)
      .fill({ color: 0x334155, alpha: 0.75 });
    c.addChild(body);
    return c;
  }

  private populateObsRoom1(room: Container): void {
    // Specimen tanks #04, #06, #07 with faint glowing plankton
    const tankXs = [235, 276, 317];
    const labels = ['#04', '#06', '#07'];
    for (let i = 0; i < tankXs.length; i++) {
      const tx = tankXs[i];
      const tank = new Graphics()
        .roundRect(tx, -54, 28, 66, 5)
        .fill({ color: 0x0e344c, alpha: 0.72 })
        .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.45 });
      if (i === 1) {
        // Glowing plankton specks in #06
        tank.circle(tx + 10, -28, 2).fill({ color: 0x67f3ff, alpha: 0.75 })
          .circle(tx + 18, -14, 1.5).fill({ color: 0x67f3ff, alpha: 0.65 })
          .circle(tx + 13, -38, 1.5).fill({ color: 0x67f3ff, alpha: 0.6 });
      }
      const lbl = new Text({
        text: labels[i],
        style: { fontFamily: 'system-ui, sans-serif', fontSize: 7.5, fontWeight: '700', fill: 0x7dd3fc },
      });
      lbl.alpha = 0.55;
      lbl.position.set(tx + 6, 14);
      room.addChild(tank, lbl);
    }

    // Console desk with animated EKG/bioluminescence monitor
    const desk = new Graphics()
      .rect(96, -8, 62, 34)
      .fill({ color: 0x1e293b, alpha: 0.85 })
      .roundRect(102, -32, 38, 22, 3)
      .fill(0x061320)
      .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.6 });
    const ekgMask = new Graphics().rect(104, -30, 34, 18).fill(0xffffff);
    const ekgLine = new Graphics();
    for (let x = 0; x < 72; x += 12) {
      ekgLine.moveTo(x, -21).lineTo(x + 4, -21).lineTo(x + 6, -28).lineTo(x + 8, -15).lineTo(x + 10, -21);
    }
    ekgLine.stroke({ width: 1.4, color: 0x3ae8ff, alpha: 0.9 });
    ekgLine.position.set(104, 0);
    ekgLine.mask = ekgMask;
    this.ekgWave = ekgLine;
    room.addChild(desk, ekgMask, ekgLine);

    // Scientist 1 with clipboard
    const s1Body = this.createDimScientistGraphics();
    s1Body.position.set(154, 16);
    const head1 = new Container();
    head1.position.set(0, -40);
    head1.addChild(
      new Graphics()
        .circle(0, 0, 8.5)
        .fill({ color: LEVEL1_CONSTANTS.COLORS.LAB_COAT_DIM, alpha: 0.82 })
        .rect(2, -3, 6, 3)
        .fill({ color: 0x38bdf8, alpha: 0.6 }), // goggles
    );
    const notebook1 = new Graphics().rect(10, -22, 10, 13).fill(0x38bdf8);
    s1Body.addChild(head1, notebook1);
    room.addChild(s1Body);
    this.s1Body = s1Body;
    this.s1Head = head1;
    this.s1Notebook = notebook1;

    this.s1IdleTween = gsap.to(head1, {
      rotation: 0.14,
      duration: 0.85,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
    this.tweens.push(this.s1IdleTween);
  }

  private populateObsRoom2(room: Container): void {
    // Server racks with blinking LEDs
    for (let rx = 310; rx <= 338; rx += 26) {
      const rack = new Graphics()
        .rect(rx, -64, 22, 92)
        .fill({ color: 0x101c2a, alpha: 0.9 })
        .stroke({ width: 1, color: 0x334155 });
      room.addChild(rack);
      for (let ly = -54; ly <= 10; ly += 16) {
        const led = new Graphics().circle(rx + 6, ly, 1.8).fill(ly % 32 === 0 ? 0xffae33 : 0x38bdf8);
        room.addChild(led);
        this.serverLeds.push(led);
      }
    }

    // Scientist A knocking on glass + acoustic ripple
    const sciA = this.createDimScientistGraphics();
    sciA.position.set(140, 16);
    sciA.addChild(
      new Graphics().circle(0, -40, 8).fill({ color: LEVEL1_CONSTANTS.COLORS.LAB_COAT_DIM, alpha: 0.82 }),
    );
    const handA = new Graphics().circle(15, -24, 4).fill(0xb0bec5);
    const tapRing = new Graphics().circle(24, -24, 6).stroke({ width: 1.5, color: 0xbae6fd, alpha: 0.7 });
    tapRing.alpha = 0;
    sciA.addChild(handA, tapRing);

    // Scientist B pressing illuminated amber wall panel
    const sciB = this.createDimScientistGraphics();
    sciB.position.set(240, 16);
    sciB.addChild(
      new Graphics().circle(0, -40, 8).fill({ color: LEVEL1_CONSTANTS.COLORS.LAB_COAT_DIM, alpha: 0.82 }),
    );
    const armB = new Graphics().rect(6, -24, 16, 5).fill(0xb0bec5);
    sciB.addChild(armB);

    const s2Panel = new Graphics()
      .roundRect(264, -26, 28, 22, 3)
      .fill(0x1e293b)
      .rect(268, -22, 20, 14)
      .fill(0xffae33);
    room.addChild(sciA, sciB, s2Panel);

    this.s2Tween = gsap.timeline({ repeat: -1 });
    this.s2Tween
      .to(handA, { x: 23, duration: 0.1, ease: 'power2.out' })
      .fromTo(tapRing, { alpha: 0.8, scale: 0.5 }, { alpha: 0, scale: 1.5, duration: 0.35 }, 0.08)
      .to(handA, { x: 15, duration: 0.14 }, 0.12)
      .to(armB, { rotation: -0.25, duration: 0.15 }, 0.45)
      .to(s2Panel, { alpha: 0.35, duration: 0.16 }, 0.55)
      .to(s2Panel, { alpha: 1, duration: 0.18 }, 0.72)
      .to(armB, { rotation: 0, duration: 0.2 }, 0.72)
      .to({}, { duration: 0.6 });
    this.tweens.push(this.s2Tween);
  }

  private populateObsRoom3(room: Container): void {
    // Diagonal catwalk stairs behind porthole windows
    const stairs = new Graphics()
      .moveTo(96, 24)
      .lineTo(220, -32)
      .lineTo(345, -32)
      .stroke({ width: 4, color: 0x334155, alpha: 0.85 });
    for (let sx = 108; sx <= 216; sx += 24) {
      const sy = 20 - ((sx - 108) / 108) * 50;
      stairs.moveTo(sx, sy).lineTo(sx, sy - 16).stroke({ width: 1.5, color: 0x475569 });
    }

    const wheel = new Graphics()
      .circle(0, 0, 15)
      .stroke({ width: 3.5, color: 0xef4444 })
      .moveTo(-15, 0)
      .lineTo(15, 0)
      .moveTo(0, -15)
      .lineTo(0, 15)
      .stroke({ width: 2, color: 0xef4444 });
    wheel.position.set(295, -14);

    const tech = this.createDimScientistGraphics(0x7c96ab);
    tech.position.set(256, -2);
    tech.addChild(new Graphics().circle(0, -40, 8).fill({ color: 0x94a3b8, alpha: 0.85 }));

    room.addChild(stairs, tech, wheel);

    this.s3Tween = gsap.timeline({ repeat: -1, yoyo: true });
    this.s3Tween
      .to(wheel, { rotation: 1.1, duration: 0.5, ease: 'power1.inOut' })
      .to(tech, { x: 264, duration: 0.5, ease: 'power1.inOut' }, 0);
    this.tweens.push(this.s3Tween);
  }

  private populateObsRoom4(room: Container): void {
    // Command desk + emergency lockdown button with hinged safety cover
    const desk = new Graphics()
      .rect(225, -4, 48, 34)
      .fill({ color: 0x1e293b, alpha: 0.9 })
      .stroke({ width: 1.5, color: 0xff334b, alpha: 0.6 });
    const btn = new Graphics().circle(248, -6, 7).fill(0xff3b30);
    const cover = new Graphics()
      .roundRect(0, -12, 18, 12, 3)
      .fill({ color: 0x7dd3fc, alpha: 0.35 })
      .stroke({ width: 1.5, color: 0xfbbf24 });
    cover.position.set(239, -5);
    this.s4ButtonCover = cover;

    const researcher = this.createDimScientistGraphics();
    researcher.position.set(206, 14);
    researcher.addChild(
      new Graphics().circle(0, -40, 8.5).fill({ color: LEVEL1_CONSTANTS.COLORS.LAB_COAT_DIM, alpha: 0.88 }),
    );
    const arm = new Graphics().rect(0, -3, 24, 6).fill(0xb0bec5);
    arm.position.set(214, -8);
    this.s4ScientistArm = arm;

    room.addChild(desk, btn, cover, researcher, arm);
  }

  private buildLayer2Infrastructure(): void {
    // Vertical & 45-degree transport pipes + cable clamps + pressure gauges + fans
    for (let alt = 450; alt < TOTAL_HEIGHT - 400; alt += 850) {
      const y = altToY(alt * 0.75);
      const isLeft = (Math.floor(alt / 850) % 2) === 0;
      const pipeX = isLeft ? 78 : WORLD_W - 96;

      const pipe = new Graphics()
        .rect(pipeX, y - 220, 18, 440)
        .fill({ color: LEVEL1_CONSTANTS.COLORS.COPPER_PIPE, alpha: 0.72 })
        .rect(pipeX - 3, y - 60, 24, 10)
        .fill(0x475569)
        .rect(pipeX - 3, y + 80, 24, 10)
        .fill(0x475569);

      // Angled 45-deg crossover pipe in Filtration section (Section 3)
      if (alt >= 5800 && alt <= 9600) {
        pipe.moveTo(85, y + 40)
          .lineTo(WORLD_W - 85, y - 160)
          .stroke({ width: 14, color: LEVEL1_CONSTANTS.COLORS.COPPER_PIPE, alpha: 0.55 });

        // Pressure gauge with animated needle
        const gx = isLeft ? 114 : WORLD_W - 114;
        const gauge = new Graphics()
          .circle(gx, y - 20, 13)
          .fill(0x0f172a)
          .stroke({ width: 2.5, color: LEVEL1_CONSTANTS.COLORS.VALVE_ORANGE });
        const needle = new Graphics()
          .moveTo(0, 0)
          .lineTo(0, -9)
          .stroke({ width: 2, color: 0xff3b30 });
        needle.position.set(gx, y - 20);
        this.worldLayer2.addChild(pipe, gauge, needle);
        this.gaugeNeedles.push({ gfx: needle, baseAngle: -0.4, phase: alt * 0.01 });
      } else {
        this.worldLayer2.addChild(pipe);
      }

      // Spinning ventilation fan every 1700 px
      if (Math.floor(alt / 850) % 2 === 1) {
        const fx = isLeft ? 132 : WORLD_W - 132;
        const housing = new Graphics()
          .circle(fx, y - 120, 22)
          .fill({ color: 0x091522, alpha: 0.8 })
          .stroke({ width: 2, color: 0x334155 });
        const blades = new Graphics()
          .poly([0, 0, -5, -18, 5, -18])
          .fill(0x475569)
          .poly([0, 0, 18, -5, 18, 5])
          .fill(0x475569)
          .poly([0, 0, -5, 18, 5, 18])
          .fill(0x475569)
          .poly([0, 0, -18, -5, -18, 5])
          .fill(0x475569);
        blades.position.set(fx, y - 120);
        this.worldLayer2.addChild(housing, blades);
        this.ambientFans.push(blades);
      }
    }

    // Status boards evolving with height + depth markers + icons
    const boards = [
      { alt: 280, text: 'ABYSS-08 // -3000m', icon: 'ok' as const },
      { alt: 1650, text: 'ANOMALY // SECTOR 1', icon: 'warn' as const },
      { alt: 3800, text: 'BREACH // CAPTURE', icon: 'warn' as const },
      { alt: 6900, text: 'PRESSURE SURGE -2500m', icon: 'bolt' as const },
      { alt: 10200, text: 'LOCKDOWN INITIATED', icon: 'lock' as const },
      { alt: 13500, text: 'PURGE // EXT VALVE', icon: 'lock' as const },
    ];

    for (const b of boards) {
      const y = altToY(b.alt * 0.75);
      const accent =
        b.icon === 'ok'
          ? 0x38bdf8
          : b.icon === 'warn'
            ? 0xffae33
            : b.icon === 'bolt'
              ? 0xffd13b
              : 0xff334b;

      const panel = new Graphics()
        .roundRect(120, y - 16, 210, 26, 4)
        .fill({ color: 0x061320, alpha: 0.88 })
        .stroke({ width: 1.5, color: accent, alpha: 0.65 });

      // Vector status icon on left side of panel
      if (b.icon === 'warn' || b.icon === 'bolt') {
        panel.poly([134, y - 10, 127, y + 3, 141, y + 3]).stroke({ width: 1.5, color: accent });
      } else if (b.icon === 'lock') {
        panel.rect(129, y - 4, 10, 8).fill(accent).arc(134, y - 4, 3.5, Math.PI, 0).stroke({ width: 1.5, color: accent });
      } else {
        panel.circle(134, y - 3, 4).fill(accent);
      }

      const label = new Text({
        text: b.text,
        style: {
          fontFamily: 'system-ui, sans-serif',
          fontSize: 9.5,
          fontWeight: '700',
          fill: accent,
          letterSpacing: 1.3,
        },
      });
      label.anchor.set(0.5);
      label.position.set(234, y - 3);
      this.worldLayer2.addChild(panel, label);
    }

    // Bolted dark ocean portholes foreshadowing Stage 2
    for (const alt of [7800, 11400, 13800]) {
      const y = altToY(alt * 0.75);
      const porthole = new Graphics()
        .circle(225, y, 42)
        .fill(0x02040a)
        .stroke({ width: 6, color: 0x26394a })
        .arc(225, y, 32, -2.5, -1.2)
        .stroke({ width: 2.5, color: 0x7dd3fc, alpha: 0.22 });
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        porthole.circle(225 + Math.cos(ang) * 42, y + Math.sin(ang) * 42, 2).fill(0x52b7d8);
      }
      this.worldLayer2.addChild(porthole);
    }
  }

  private initAmbientParticles(): void {
    const bubbleTex = getLabBubbleTexture();
    for (let i = 0; i < 48; i++) {
      const scale = 0.25 + Math.random() * 0.45;
      const p = new Particle({
        texture: bubbleTex,
        x: 60 + Math.random() * (WORLD_W - 120),
        y: 0,
        scaleX: scale,
        scaleY: scale,
        anchorX: 0.5,
        anchorY: 0.5,
        alpha: 0.35,
      });
      this.bubbleParticlesContainer.addParticle(p);
      this.ambientBubbles.push({
        particle: p,
        x: p.x,
        yOffset: (Math.random() - 0.5) * 900,
        speedY: 22 + Math.random() * 34,
        driftX: 3 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: 0.22 + Math.random() * 0.35,
      });
    }

    const moteTex = getLabMoteTexture();
    for (let i = 0; i < 36; i++) {
      const scale = 0.4 + Math.random() * 0.7;
      const p = new Particle({
        texture: moteTex,
        x: 50 + Math.random() * (WORLD_W - 100),
        y: 0,
        scaleX: scale,
        scaleY: scale,
        anchorX: 0.5,
        anchorY: 0.5,
        tint: 0x7dd3fc,
        alpha: 0.25,
      });
      this.moteParticlesContainer.addParticle(p);
      this.ambientMotes.push({
        particle: p,
        x: p.x,
        yOffset: (Math.random() - 0.5) * 900,
        speedY: 6 + Math.random() * 12,
        driftX: 6 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: 0.14 + Math.random() * 0.24,
      });
    }

    this.worldLayer2.addChild(this.moteParticlesContainer, this.bubbleParticlesContainer);
  }

  private updateAmbientParticles(centerY: number, dt: number, elapsed: number): void {
    const halfSpan = 480;
    for (const b of this.ambientBubbles) {
      b.yOffset -= b.speedY * dt;
      if (b.yOffset < -halfSpan) b.yOffset += halfSpan * 2;
      b.particle.x = b.x + Math.sin(elapsed * 1.8 + b.phase) * b.driftX;
      b.particle.y = centerY + b.yOffset;
      b.particle.alpha = b.baseAlpha * (1 - Math.abs(b.yOffset) / halfSpan);
    }

    for (const m of this.ambientMotes) {
      m.yOffset -= m.speedY * dt;
      if (m.yOffset < -halfSpan) m.yOffset += halfSpan * 2;
      m.particle.x = m.x + Math.cos(elapsed * 0.9 + m.phase) * m.driftX;
      m.particle.y = centerY + m.yOffset;
      m.particle.alpha = m.baseAlpha * (1 - Math.abs(m.yOffset) / halfSpan);
    }
  }

  private buildLayer3Surfaces(surfaces: readonly SurfaceRectDef[]): void {
    const chunkMap = new Map<number, Container>();
    const steelTex = getLabSteelPlateTexture();
    const glassTex = getLabGlassTexture();

    const getChunk = (alt: number): Container => {
      const idx = Math.max(0, Math.floor(alt / CHUNK_HEIGHT));
      let chunk = chunkMap.get(idx);
      if (!chunk) {
        chunk = new Container();
        chunk.cullable = true;
        chunkMap.set(idx, chunk);
        this.worldLayer3.addChild(chunk);
      }
      return chunk;
    };

    for (const s of surfaces) {
      const chunk = getChunk(s.altBottom);
      const yTop = altToY(s.altBottom + s.h);
      const g = new Graphics();

      if (s.type === 'SAFE_STICKY') {
        // Soft drop shadow behind ledges/islands to separate from background
        if (s.w < WORLD_W * 0.5 && s.h < 80) {
          g.rect(s.x + 3, yTop + 5, s.w, s.h).fill({ color: 0x02060c, alpha: 0.42 });
        }

        // Brushed steel tiled plate
        const plate = new TilingSprite({
          texture: steelTex,
          width: Math.max(1, s.w),
          height: Math.max(1, s.h),
        });
        plate.position.set(s.x, yTop);
        plate.tilePosition.set(-s.x, -yTop);
        this.steelTiles.push(plate);
        chunk.addChild(g, plate);

        const overlay = new Graphics();
        // Outer industrial cyan rim + 3D top/bottom bevel
        overlay
          .rect(s.x, yTop, s.w, s.h)
          .stroke({ width: 2, color: LEVEL1_CONSTANTS.COLORS.SAFE_RIM_CYAN, alpha: 0.85 });
        overlay
          .moveTo(s.x + 1, yTop + 1.5)
          .lineTo(s.x + s.w - 1, yTop + 1.5)
          .stroke({ width: 1.5, color: 0xbaf2ff, alpha: 0.35 });
        overlay
          .moveTo(s.x + 1, yTop + s.h - 1.5)
          .lineTo(s.x + s.w - 1, yTop + s.h - 1.5)
          .stroke({ width: 2, color: 0x030910, alpha: 0.65 });

        // Ribbed rubberized grip trim along playable vertical/horizontal faces
        if (s.h >= 80 && s.w <= 80) {
          const isLeftWall = s.x < WORLD_W * 0.5;
          const trimX = isLeftWall ? s.x + s.w - 6 : s.x;
          overlay.rect(trimX, yTop + 2, 6, s.h - 4).fill({
            color: LEVEL1_CONSTANTS.COLORS.SAFE_STEEL_MID,
            alpha: 0.9,
          });
          // 3 px matte grip rim
          overlay.rect(isLeftWall ? s.x + s.w - 3 : s.x, yTop, 3, s.h).fill(
            LEVEL1_CONSTANTS.COLORS.SAFE_RIM_CYAN,
          );
          // Panel seams & rivets
          const rivetX = isLeftWall ? s.x + s.w - 11 : s.x + 11;
          for (let ry = yTop + 24; ry < yTop + s.h - 15; ry += 56) {
            overlay.circle(rivetX, ry, 2).fill({ color: 0x52b7d8, alpha: 0.55 });
            if (ry % 112 < 56) {
              overlay
                .moveTo(s.x + 4, ry + 28)
                .lineTo(s.x + s.w - 4, ry + 28)
                .stroke({ width: 1, color: 0x091521, alpha: 0.75 });
            }
          }
        } else {
          // Ledges / islands: top/side rubberized grip strip
          overlay.rect(s.x + 2, yTop + 2, Math.max(2, s.w - 4), 4).fill(
            LEVEL1_CONSTANTS.COLORS.SAFE_STEEL_MID,
          );
        }
        chunk.addChild(overlay);
      } else {
        // NON_STICKY armored glass: textured refraction + chrome frame + specular shine
        if (s.w < WORLD_W * 0.5 && s.h < 80) {
          g.rect(s.x + 3, yTop + 5, s.w, s.h).fill({ color: 0x02060c, alpha: 0.35 });
        }

        const glass = new TilingSprite({
          texture: glassTex,
          width: Math.max(1, s.w),
          height: Math.max(1, s.h),
        });
        glass.position.set(s.x, yTop);
        glass.tilePosition.set(-s.x, -yTop);
        this.glassTiles.push(glass);
        chunk.addChild(g, glass);

        const frame = new Graphics();
        frame
          .rect(s.x, yTop, s.w, s.h)
          .stroke({ width: 3, color: LEVEL1_CONSTANTS.COLORS.NON_STICKY_FRAME });

        // Inner chrome bevel
        frame
          .rect(s.x + 3, yTop + 3, Math.max(1, s.w - 6), Math.max(1, s.h - 6))
          .stroke({ width: 1, color: 0xe0f2fe, alpha: 0.4 });

        // Specular multi-band diagonal shine + slick micro-droplets
        for (let sy = yTop + 26; sy < yTop + s.h - 24; sy += 64) {
          frame
            .moveTo(s.x + 4, sy)
            .lineTo(s.x + s.w - 4, sy - 16)
            .stroke({ width: 2.5, color: 0xe0f2fe, alpha: 0.32 });
          frame
            .moveTo(s.x + 4, sy + 7)
            .lineTo(s.x + s.w - 4, sy - 9)
            .stroke({ width: 1, color: 0xffffff, alpha: 0.2 });
          frame.circle(s.x + s.w * 0.5, sy - 20, 1.4).fill({ color: 0xe0f2fe, alpha: 0.42 });
        }
        chunk.addChild(frame);
      }
    }

    for (const chunk of chunkMap.values()) {
      this.layer3Chunks.push(chunk);
    }
  }

  private buildLayer5LightsAndBeacons(): void {
    // Soft volumetric god-ray light shafts in Sections 1-4 with gentle GSAP sway
    const rayTex = getLabGodRayTexture();
    for (let alt = 450; alt <= 10500; alt += 850) {
      const y = altToY(alt);
      const isLeft = (Math.floor(alt / 850) % 2) === 0;
      const lx = isLeft ? 74 : WORLD_W - 74;
      const baseRot = isLeft ? -0.46 : 0.46;
      const color = alt >= 6000 ? 0xffae33 : 0x5eead4;

      const ray = new Sprite(rayTex);
      ray.anchor.set(0.5, 0);
      ray.position.set(lx, y - 20);
      ray.scale.set(2.2, 2.3);
      ray.rotation = baseRot;
      ray.tint = color;
      ray.alpha = 0.14;
      ray.blendMode = 'add';
      this.worldLayer5.addChild(ray);

      const swayTween = gsap.to(ray, {
        rotation: baseRot + (isLeft ? 0.08 : -0.08),
        alpha: 0.22,
        duration: 3.4 + (alt % 3) * 0.7,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
      this.tweens.push(swayTween);
    }

    // Rotating alarm beacons every ~450 px in Sections 4 and 5
    for (let alt = 9900; alt <= 14700; alt += 450) {
      const y = altToY(alt);
      const sideX = (alt / 450) % 2 === 0 ? 78 : WORLD_W - 78;

      const cone = new Graphics()
        .poly([0, 0, -105, -32, -105, 32])
        .fill({ color: LEVEL1_CONSTANTS.COLORS.ALARM_RED, alpha: 0.35 })
        .poly([0, 0, 105, -32, 105, 32])
        .fill({ color: LEVEL1_CONSTANTS.COLORS.ALARM_RED, alpha: 0.35 });
      cone.position.set(sideX, y);
      cone.blendMode = 'add';
      cone.visible = false;

      const bulb = new Graphics().circle(sideX, y, 5).fill(0xff3b30);
      bulb.alpha = 0.25;

      this.worldLayer5.addChild(cone, bulb);
      this.alarmBeacons.push({ cone, bulb, alt, phase: alt * 0.01 });
    }
  }

  private buildScreenOverlay(): void {
    this.screenOverlay.addChild(
      this.darkVignette,
      this.redVignette,
      this.leftPillar,
      this.rightPillar,
    );
  }

  private redrawBackdropGradients(width: number, height: number): void {
    for (const g of this.sectionGradients) {
      g.destroy();
    }
    this.sectionGradients.length = 0;

    const w = Math.max(1, width);
    const h = Math.max(1, height);

    for (let i = 0; i < LEVEL1_SECTION_PALETTES.length; i++) {
      const pal = LEVEL1_SECTION_PALETTES[i];
      const grad = new FillGradient({
        type: 'linear',
        start: { x: 0, y: 0 },
        end: { x: 0, y: 1 },
        textureSpace: 'local',
        colorStops: [
          { offset: 0, color: pal.top },
          { offset: 1, color: pal.bottom },
        ],
      });
      this.sectionGradients.push(grad);
      this.sectionBackdrops[i].clear();
      this.sectionBackdrops[i].rect(0, 0, w, h).fill(grad);
    }

    this.oceanTopGlowGrad?.destroy();
    this.oceanTopGlowGrad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: LEVEL1_CONSTANTS.COLORS.OCEAN_GLOW },
        { offset: 1, color: 0x070b14 },
      ],
    });
    this.oceanTopGlow.clear();
    this.oceanTopGlow.rect(0, 0, w, Math.round(h * 0.35)).fill(this.oceanTopGlowGrad);
  }

  private redrawPillars(width: number, height: number, stageX: number, stageScale: number): void {
    this.leftPillar.clear();
    this.rightPillar.clear();

    const rightEdge = stageX + WORLD_W * stageScale;
    if (stageX > 4) {
      this.leftPillar.rect(0, 0, stageX, height).fill(0x050c14);
      // Vertical structural pipe & riveted armor trim
      if (stageX > 28) {
        this.leftPillar.rect(stageX - 24, 0, 10, height).fill(0x16293a);
      }
      this.leftPillar.rect(stageX - 8, 0, 8, height).fill(0x1c3144);
      for (let ry = 24; ry < height; ry += 48) {
        this.leftPillar.circle(stageX - 4, ry, 1.8).fill({ color: 0x52b7d8, alpha: 0.4 });
      }
      // Subtle edge shadow into shaft
      this.leftPillar.rect(stageX, 0, 8, height).fill({ color: 0x02060c, alpha: 0.35 });
    }

    if (width - rightEdge > 4) {
      this.rightPillar.rect(rightEdge, 0, width - rightEdge, height).fill(0x050c14);
      if (width - rightEdge > 28) {
        this.rightPillar.rect(rightEdge + 14, 0, 10, height).fill(0x16293a);
      }
      this.rightPillar.rect(rightEdge, 0, 8, height).fill(0x1c3144);
      for (let ry = 24; ry < height; ry += 48) {
        this.rightPillar.circle(rightEdge + 4, ry, 1.8).fill({ color: 0x52b7d8, alpha: 0.4 });
      }
      this.rightPillar.rect(rightEdge - 8, 0, 8, height).fill({ color: 0x02060c, alpha: 0.35 });
    }
  }

  private redrawVignette(width: number, height: number): void {
    for (const g of this.darkVignetteGrads) {
      g.destroy();
    }
    this.darkVignetteGrads.length = 0;
    this.darkVignette.clear();

    for (const g of this.vignetteGrads) {
      g.destroy();
    }
    this.vignetteGrads.length = 0;
    this.redVignette.clear();

    const w = Math.max(1, width);
    const h = Math.max(1, height);

    // Permanent subtle deep-water vignette focusing eye on Oktus & shaft
    const darkBorder = 64;
    const dTop = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(2, 6, 14, 0.55)' },
        { offset: 1, color: 'rgba(2, 6, 14, 0)' },
      ],
    });
    const dBottom = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(2, 6, 14, 0)' },
        { offset: 1, color: 'rgba(2, 6, 14, 0.6)' },
      ],
    });
    const dLeft = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(2, 6, 14, 0.42)' },
        { offset: 1, color: 'rgba(2, 6, 14, 0)' },
      ],
    });
    const dRight = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(2, 6, 14, 0)' },
        { offset: 1, color: 'rgba(2, 6, 14, 0.42)' },
      ],
    });
    this.darkVignetteGrads.push(dTop, dBottom, dLeft, dRight);
    this.darkVignette
      .rect(0, 0, w, darkBorder)
      .fill(dTop)
      .rect(0, h - darkBorder, w, darkBorder)
      .fill(dBottom)
      .rect(0, 0, darkBorder, h)
      .fill(dLeft)
      .rect(w - darkBorder, 0, darkBorder, h)
      .fill(dRight);

    const border = 44;

    const topGrad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 0xff1e2d },
        { offset: 1, color: 'rgba(255, 30, 45, 0)' },
      ],
    });
    const bottomGrad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(255, 30, 45, 0)' },
        { offset: 1, color: 0xff1e2d },
      ],
    });
    const leftGrad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 0xff1e2d },
        { offset: 1, color: 'rgba(255, 30, 45, 0)' },
      ],
    });
    const rightGrad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 1, y: 0 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: 'rgba(255, 30, 45, 0)' },
        { offset: 1, color: 0xff1e2d },
      ],
    });

    this.vignetteGrads.push(topGrad, bottomGrad, leftGrad, rightGrad);
    this.redVignette
      .rect(0, 0, w, border)
      .fill(topGrad)
      .rect(0, h - border, w, border)
      .fill(bottomGrad)
      .rect(0, 0, border, h)
      .fill(leftGrad)
      .rect(w - border, 0, border, h)
      .fill(rightGrad);
    this.redVignette.visible = false;
  }

  public destroy(): void {
    for (const t of this.tweens) {
      t.kill();
    }
    this.tweens.length = 0;

    for (const g of this.sectionGradients) {
      g.destroy();
    }
    this.sectionGradients.length = 0;

    this.oceanTopGlowGrad?.destroy();
    this.oceanTopGlowGrad = null;

    for (const g of this.darkVignetteGrads) {
      g.destroy();
    }
    this.darkVignetteGrads.length = 0;

    for (const g of this.vignetteGrads) {
      g.destroy();
    }
    this.vignetteGrads.length = 0;
  }
}
