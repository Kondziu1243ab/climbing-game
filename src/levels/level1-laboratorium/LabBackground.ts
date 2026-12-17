import gsap from 'gsap';
import { Container, FillGradient, Graphics, Text } from 'pixi.js';
import { LEVEL1_CONSTANTS, LEVEL1_SECTION_PALETTES } from './constants';
import { altToY, type SurfaceRectDef } from './types';

const CHUNK_HEIGHT = 1000;
const TOTAL_HEIGHT = LEVEL1_CONSTANTS.HEIGHT_PX; // 15,000
const WORLD_W = LEVEL1_CONSTANTS.WORLD_WIDTH; // 450

function lerpColor(c1: number, c2: number, t: number): number {
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return (r << 16) | (g << 8) | b;
}

interface AlarmBeacon {
  cone: Graphics;
  bulb: Graphics;
  alt: number;
  phase: number;
}

/**
 * 6-layer PixiJS v8 environment for Stage 1 (Podwodne Laboratorium):
 *  Layer 0: Far backdrop + ABYSS truss (0.15x parallax)
 *  Layer 1: Observation corridors + 4 animated scientist scenes (0.40x parallax)
 *  Layer 2: Near pipes, gauges, status panels, ocean portholes (0.75x parallax)
 *  Layer 3: Collision walls & surfaces (1.0x, chunked & cached)
 *  Layer 4: Actors & VFX (owned by Level1Laboratorium, placed between Layer 3 & 5)
 *  Layer 5: Screen-space alarm cones, red vignette, letterbox pillars
 */
export class LabBackground {
  public readonly worldLayer0 = new Container();
  public readonly worldLayer1 = new Container();
  public readonly worldLayer2 = new Container();
  public readonly worldLayer3 = new Container();
  public readonly worldLayer5 = new Container();
  public readonly screenOverlay = new Container();

  private readonly bgGradientRect = new Graphics();
  private readonly leftPillar = new Graphics();
  private readonly rightPillar = new Graphics();
  private readonly redVignette = new Graphics();
  private readonly alarmBeacons: AlarmBeacon[] = [];
  private readonly bgGradients: FillGradient[] = [];

  // Scientist animation handles
  private s1Head: Container | null = null;
  private s1Body: Container | null = null;
  private s1Notebook: Graphics | null = null;
  private s1IdleTween: gsap.core.Tween | null = null;
  private s1Triggered = false;

  private s2Tween: gsap.core.Timeline | null = null;
  private s3Tween: gsap.core.Timeline | null = null;
  private s4ScientistArm: Graphics | null = null;
  private s4Triggered = false;

  private readonly tweens: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private alarmIntensity = 0;
  private currentPaletteSection = -1;
  private viewportW: number = WORLD_W;
  private viewportH = 800;

  constructor(surfaces: readonly SurfaceRectDef[]) {
    this.buildLayer0();
    this.buildLayer1Scientists();
    this.buildLayer2Infrastructure();
    this.buildLayer3Surfaces(surfaces);
    this.buildLayer5Beacons();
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
    tl.to(this.s1Head, { rotation: -0.25, duration: 0.25, ease: 'power2.out' })
      .to(this.s1Notebook, { y: 34, rotation: 0.8, alpha: 0, duration: 0.35, ease: 'power2.in' }, 0.1)
      .to(this.s1Body, { x: '+=24', duration: 0.55, ease: 'power2.out' }, 0.18);
    this.tweens.push(tl);
  }

  public triggerScientist4Lockdown(): void {
    if (this.s4Triggered || !this.s4ScientistArm) return;
    this.s4Triggered = true;

    const tl = gsap.timeline();
    tl.to(this.s4ScientistArm, { rotation: -0.7, duration: 0.18, ease: 'power2.out' })
      .to(this.s4ScientistArm, { rotation: 0.15, duration: 0.08, ease: 'power4.in' });
    this.tweens.push(tl);
  }

  public resetEvents(): void {
    this.s1Triggered = false;
    this.s4Triggered = false;
    this.alarmIntensity = 0;
  }

  public layoutScreen(width: number, height: number, stageX: number, stageScale: number): void {
    this.viewportW = width;
    this.viewportH = height;

    this.redrawBackdropGradient(0);
    this.redrawPillars(width, height, stageX, stageScale);
    this.redrawVignette(width, height);
  }

  public update(cameraY: number, altitudePx: number, dt: number, elapsed: number): void {
    // Parallax offsets relative to cameraY (world layers 3/4/5 are at 1.0x)
    this.worldLayer0.y = cameraY * (1 - 0.15);
    this.worldLayer1.y = cameraY * (1 - 0.4);
    this.worldLayer2.y = cameraY * (1 - 0.75);

    // Determine section index for smooth palette interpolation
    const s = LEVEL1_CONSTANTS.SECTIONS;
    let secIdx = 0;
    if (altitudePx >= s.S4_END) secIdx = 4;
    else if (altitudePx >= s.S3_END) secIdx = 3;
    else if (altitudePx >= s.S2_END) secIdx = 2;
    else if (altitudePx >= s.S1_END) secIdx = 1;

    if (secIdx !== this.currentPaletteSection) {
      this.currentPaletteSection = secIdx;
      this.redrawBackdropGradient(secIdx);
    }

    // Rotate alarm cones in sections 4-5
    for (const beacon of this.alarmBeacons) {
      const visible = this.alarmIntensity > 0.05;
      beacon.cone.visible = visible;
      if (visible) {
        beacon.cone.rotation += dt * 3.4;
        beacon.cone.alpha = 0.18 + 0.18 * this.alarmIntensity;
        beacon.bulb.alpha = 0.5 + 0.5 * Math.abs(Math.sin(elapsed * 6 + beacon.phase));
      } else {
        beacon.bulb.alpha = 0.25;
      }
    }

    // Pulsing red edge vignette during warning/alarm/chase
    if (this.alarmIntensity > 0.01) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
      this.redVignette.alpha = this.alarmIntensity * (0.08 + pulse * 0.14);
      this.redVignette.visible = true;
    } else {
      this.redVignette.visible = false;
    }
  }

  private buildLayer0(): void {
    // Distant structural ABYSS truss grid (chunked)
    for (let alt = 0; alt < TOTAL_HEIGHT; alt += CHUNK_HEIGHT) {
      const chunk = new Container();
      const yTop = altToY(alt + CHUNK_HEIGHT);
      chunk.y = yTop;
      chunk.cullable = true;

      const g = new Graphics();
      for (let localY = 0; localY < CHUNK_HEIGHT; localY += 200) {
        g.moveTo(40, localY)
          .lineTo(WORLD_W - 40, localY)
          .moveTo(40, localY)
          .lineTo(WORLD_W - 40, localY + 200)
          .moveTo(WORLD_W - 40, localY)
          .lineTo(40, localY + 200)
          .stroke({ width: 2, color: 0x0f273c, alpha: 0.45 });
      }
      g.rect(40, 0, 12, CHUNK_HEIGHT).fill({ color: 0x0d2133, alpha: 0.5 });
      g.rect(WORLD_W - 52, 0, 12, CHUNK_HEIGHT).fill({ color: 0x0d2133, alpha: 0.5 });

      chunk.addChild(g);
      chunk.cacheAsTexture(true);
      this.worldLayer0.addChild(chunk);
    }
  }

  private buildLayer1Scientists(): void {
    // Observation rooms & 4 scientist narrative vignettes (0.40x parallax)
    const roomSpecs = [
      { alt: 700, label: 'OBS-01 // QUARANTINE' },
      { alt: 3500, label: 'OBS-02 // BIO-LAB' },
      { alt: 7400, label: 'VALVE-03 // FILTRATION' },
      { alt: 12150, label: 'CTRL-04 // LOCKDOWN' },
    ];

    for (const room of roomSpecs) {
      const y = altToY(room.alt * 0.4);
      const win = new Graphics()
        .roundRect(78, y - 95, WORLD_W - 156, 130, 8)
        .fill({ color: 0x0c2135, alpha: 0.68 })
        .stroke({ width: 2, color: 0x264b68, alpha: 0.75 });

      // Diagonal glass reflection
      win
        .poly([96, y - 85, 136, y - 85, 108, y + 25, 86, y + 25])
        .fill({ color: 0xbfefff, alpha: 0.09 });

      const tag = new Text({
        text: room.label,
        style: {
          fontFamily: 'system-ui, sans-serif',
          fontSize: 9,
          fontWeight: '700',
          fill: 0x38bdf8,
          letterSpacing: 1.5,
        },
      });
      tag.alpha = 0.55;
      tag.position.set(90, y - 86);
      this.worldLayer1.addChild(win, tag);
    }

    // Scene 1 Scientist (Section 1)
    const s1Y = altToY(700 * 0.4);
    const s1Body = new Container();
    s1Body.position.set(145, s1Y + 18);
    const coat1 = new Graphics()
      .roundRect(-12, -32, 24, 34, 6)
      .fill({ color: 0x90a4ae, alpha: 0.85 });
    const head1 = new Container();
    head1.position.set(0, -40);
    head1.addChild(new Graphics().circle(0, 0, 9).fill({ color: 0x90a4ae, alpha: 0.9 }));
    const notebook1 = new Graphics().rect(10, -22, 10, 13).fill(0x38bdf8);
    s1Body.addChild(coat1, head1, notebook1);
    this.worldLayer1.addChild(s1Body);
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

    // Scene 2: Two scientists knocking on glass & pressing panel
    const s2Y = altToY(3500 * 0.4);
    const s2SciA = new Graphics()
      .roundRect(-11, -32, 22, 34, 6)
      .fill({ color: 0x90a4ae, alpha: 0.85 })
      .circle(0, -40, 8.5)
      .fill({ color: 0x90a4ae, alpha: 0.9 });
    s2SciA.position.set(160, s2Y + 18);

    const s2Hand = new Graphics().circle(16, -24, 4).fill(0xb0bec5);
    s2SciA.addChild(s2Hand);

    const s2Panel = new Graphics().rect(280, s2Y - 20, 26, 18).fill(0xfbbf24);
    this.worldLayer1.addChild(s2SciA, s2Panel);

    this.s2Tween = gsap.timeline({ repeat: -1 });
    this.s2Tween
      .to(s2Hand, { x: 24, duration: 0.12, ease: 'power2.out' })
      .to(s2Hand, { x: 16, duration: 0.15 })
      .to(s2Panel, { alpha: 0.3, duration: 0.2 }, 0.4)
      .to(s2Panel, { alpha: 1, duration: 0.2 }, 0.6)
      .to({}, { duration: 0.8 });
    this.tweens.push(this.s2Tween);

    // Scene 3: Technician turning red valve wheel
    const s3Y = altToY(7400 * 0.4);
    const s3Wheel = new Graphics()
      .circle(0, 0, 14)
      .stroke({ width: 3, color: 0xef4444 })
      .moveTo(-14, 0)
      .lineTo(14, 0)
      .moveTo(0, -14)
      .lineTo(0, 14)
      .stroke({ width: 2, color: 0xef4444 });
    s3Wheel.position.set(270, s3Y - 10);
    const s3Tech = new Graphics()
      .roundRect(226, s3Y - 18, 22, 34, 6)
      .fill({ color: 0x90a4ae, alpha: 0.85 })
      .circle(237, s3Y - 26, 8)
      .fill({ color: 0x90a4ae, alpha: 0.9 });
    this.worldLayer1.addChild(s3Tech, s3Wheel);

    this.s3Tween = gsap.timeline({ repeat: -1, yoyo: true });
    this.s3Tween.to(s3Wheel, { rotation: 0.8, duration: 0.55, ease: 'power1.inOut' });
    this.tweens.push(this.s3Tween);

    // Scene 4: Lead researcher slamming LOCKDOWN button
    const s4Y = altToY(12150 * 0.4);
    const s4Body = new Graphics()
      .roundRect(205, s4Y - 14, 24, 34, 6)
      .fill({ color: 0x90a4ae, alpha: 0.88 })
      .circle(217, s4Y - 22, 9)
      .fill({ color: 0x90a4ae, alpha: 0.92 });
    const s4Btn = new Graphics().circle(244, s4Y - 4, 7).fill(0xff3b30);
    const s4Arm = new Graphics().rect(0, -3, 22, 6).fill(0xb0bec5);
    s4Arm.position.set(222, s4Y - 6);
    this.s4ScientistArm = s4Arm;
    this.worldLayer1.addChild(s4Body, s4Btn, s4Arm);
  }

  private buildLayer2Infrastructure(): void {
    // Status boards evolving with height + exterior dark ocean portholes
    const boards = [
      { alt: 280, text: 'ABYSS-08 // 3000m' },
      { alt: 1650, text: 'BREACH // SECTOR 1' },
      { alt: 3800, text: 'CONTAINMENT ACTIVE' },
      { alt: 6900, text: 'PRESSURE SURGE' },
      { alt: 10200, text: 'LOCKDOWN INITIATED' },
      { alt: 13500, text: 'PURGE // EXT VALVE' },
    ];

    for (const b of boards) {
      const y = altToY(b.alt * 0.75);
      const panel = new Graphics()
        .roundRect(130, y - 16, 190, 26, 4)
        .fill({ color: 0x061320, alpha: 0.85 })
        .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.5 });

      const label = new Text({
        text: b.text,
        style: {
          fontFamily: 'system-ui, sans-serif',
          fontSize: 10,
          fontWeight: '700',
          fill: 0x7dd3fc,
          letterSpacing: 1.4,
        },
      });
      label.anchor.set(0.5);
      label.position.set(225, y - 3);
      this.worldLayer2.addChild(panel, label);
    }

    // Dark ocean portholes foreshadowing Stage 2
    for (const alt of [7800, 11400, 13800]) {
      const y = altToY(alt * 0.75);
      const porthole = new Graphics()
        .circle(225, y, 42)
        .fill(0x02040a)
        .stroke({ width: 5, color: 0x26394a });
      this.worldLayer2.addChild(porthole);
    }
  }

  private buildLayer3Surfaces(surfaces: readonly SurfaceRectDef[]): void {
    // Group static surfaces into 1000 px vertical chunks with cullable + cacheAsTexture
    const chunkMap = new Map<number, Container>();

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
      const g = new Graphics();
      const yTop = altToY(s.altBottom + s.h);

      if (s.type === 'SAFE_STICKY') {
        g.rect(s.x, yTop, s.w, s.h)
          .fill(LEVEL1_CONSTANTS.COLORS.SAFE_STEEL_DARK)
          .stroke({ width: 2.5, color: LEVEL1_CONSTANTS.COLORS.SAFE_RIM_CYAN });

        // Rivets along tall walls
        if (s.h >= 80) {
          const rivetX = s.x < WORLD_W * 0.5 ? s.x + s.w - 8 : s.x + 8;
          for (let ry = yTop + 20; ry < yTop + s.h - 15; ry += 48) {
            g.circle(rivetX, ry, 2).fill({ color: 0x52b7d8, alpha: 0.45 });
          }
        }
      } else {
        // NON_STICKY armored glass
        g.rect(s.x, yTop, s.w, s.h)
          .fill({ color: LEVEL1_CONSTANTS.COLORS.NON_STICKY_GLASS, alpha: 0.34 })
          .stroke({ width: 3, color: LEVEL1_CONSTANTS.COLORS.NON_STICKY_FRAME });

        // Specular diagonal shine
        for (let sy = yTop + 24; sy < yTop + s.h - 24; sy += 64) {
          g.moveTo(s.x + 4, sy)
            .lineTo(s.x + s.w - 4, sy - 16)
            .stroke({ width: 2, color: 0xe0f2fe, alpha: 0.3 });
        }
      }

      chunk.addChild(g);
    }

    for (const chunk of chunkMap.values()) {
      chunk.cacheAsTexture(true);
    }
  }

  private buildLayer5Beacons(): void {
    // Rotating alarm beacons every ~450 px in Sections 4 and 5
    for (let alt = 9900; alt <= 14700; alt += 450) {
      const y = altToY(alt);
      const sideX = (alt / 450) % 2 === 0 ? 78 : WORLD_W - 78;

      const cone = new Graphics()
        .poly([0, 0, -90, -28, -90, 28])
        .fill({ color: LEVEL1_CONSTANTS.COLORS.ALARM_RED, alpha: 0.35 })
        .poly([0, 0, 90, -28, 90, 28])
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
      this.bgGradientRect,
      this.redVignette,
      this.leftPillar,
      this.rightPillar,
    );
    // Keep backdrop behind everything else by letting Level1Laboratorium place bgGradientRect separately
    this.screenOverlay.removeChild(this.bgGradientRect);
  }

  public getBackdropGraphics(): Graphics {
    return this.bgGradientRect;
  }

  private redrawBackdropGradient(sectionIdx: number): void {
    const pal = LEVEL1_SECTION_PALETTES[sectionIdx] ?? LEVEL1_SECTION_PALETTES[0];
    const nextPal = LEVEL1_SECTION_PALETTES[Math.min(4, sectionIdx + 1)];
    const grad = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      textureSpace: 'local',
      colorStops: [
        { offset: 0, color: lerpColor(pal.top, nextPal.top, 0.25) },
        { offset: 1, color: pal.bottom },
      ],
    });
    this.bgGradients.push(grad);

    this.bgGradientRect.clear();
    this.bgGradientRect
      .rect(0, 0, Math.max(1, this.viewportW), Math.max(1, this.viewportH))
      .fill(grad);
  }

  private redrawPillars(width: number, height: number, stageX: number, stageScale: number): void {
    this.leftPillar.clear();
    this.rightPillar.clear();

    const rightEdge = stageX + WORLD_W * stageScale;
    if (stageX > 4) {
      this.leftPillar.rect(0, 0, stageX, height).fill(0x040b12);
      this.leftPillar
        .rect(stageX - 4, 0, 4, height)
        .fill(0x1e3a52);
    }
    if (width - rightEdge > 4) {
      this.rightPillar.rect(rightEdge, 0, width - rightEdge, height).fill(0x040b12);
      this.rightPillar
        .rect(rightEdge, 0, 4, height)
        .fill(0x1e3a52);
    }
  }

  private redrawVignette(width: number, height: number): void {
    this.redVignette.clear();
    const border = 26;
    this.redVignette
      .rect(0, 0, width, border)
      .fill(0xff1e1e)
      .rect(0, height - border, width, border)
      .fill(0xff1e1e)
      .rect(0, border, border, Math.max(0, height - border * 2))
      .fill(0xff1e1e)
      .rect(width - border, border, border, Math.max(0, height - border * 2))
      .fill(0xff1e1e);
    this.redVignette.visible = false;
  }

  public destroy(): void {
    for (const t of this.tweens) {
      t.kill();
    }
    this.tweens.length = 0;

    for (const g of this.bgGradients) {
      g.destroy();
    }
    this.bgGradients.length = 0;
  }
}
