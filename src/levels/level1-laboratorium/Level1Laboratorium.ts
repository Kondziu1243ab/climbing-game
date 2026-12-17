import gsap from 'gsap';
import { Container, Graphics, Rectangle } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import { Scene, type SceneContext } from '../../engine/Scene';
import { Hero } from '../../hero';
import type { Vec2 } from '../../physics/types';
import { StartScreenScene } from '../../ui/StartScreenScene';
import { resolveCircleAabb, type AabbRect } from '../shared/LevelCollision';
import { LevelHud } from '../shared/LevelHud';
import { TrajectoryRenderer } from '../shared/TrajectoryRenderer';
import type { LevelLaunchOptions, LevelMetadata } from '../types';
import { LEVEL1_CONSTANTS } from './constants';
import { BounceMembrane } from './entities/BounceMembrane';
import { BubbleJet } from './entities/BubbleJet';
import { BulkheadChase, SluiceClamp } from './entities/BulkheadChase';
import { CaptureNet } from './entities/CaptureNet';
import { HighVoltageCable } from './entities/HighVoltageCable';
import { FeedPipe, ShrimpEntity } from './entities/ShrimpEntity';
import { LabBackground } from './LabBackground';
import { LabScriptedEvents } from './LabScriptedEvents';
import { loadLabTextures } from './LabTextures';
import { createLevel1Data } from './level1Data';
import { altToY, yToAlt, type GameOverReason, type GameStateMode, type Level1Data } from './types';

const SECTION_START_ALTS: Record<number, number> = {
  1: 0,
  2: 2250,
  3: 6000,
  4: 9750,
  5: 12300,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Akt I — Etap 1: Podwodne Laboratorium (3000 m -> 2000 m).
 * Motyw: Ucieczka z klatki (Człowiek vs Instynkt).
 */
export class Level1Laboratorium extends Scene {
  public static readonly metadata: LevelMetadata = {
    id: 'level1-laboratorium',
    name: 'Podwodne Laboratorium',
    startDepthMeters: 3000,
    endDepthMeters: 2000,
    musicTrack: 'level1_lab',
  };

  private readonly engine: Engine;
  private readonly launchOptions: LevelLaunchOptions;
  private readonly data: Level1Data;

  private readonly hero = new Hero();
  private readonly worldContainer = new Container();
  private readonly actorsLayer = new Container();
  private readonly suckerMarksLayer = new Container();
  private readonly trajectoryRenderer = new TrajectoryRenderer();

  private readonly background: LabBackground;
  private readonly scriptedEvents: LabScriptedEvents;
  private readonly bulkheadChase: BulkheadChase;
  private readonly hud: LevelHud;

  private readonly surfaceColliders: { rect: AabbRect; type: 'SAFE_STICKY' | 'NON_STICKY' }[] = [];
  private readonly jets: BubbleJet[] = [];
  private readonly membranes: BounceMembrane[] = [];
  private readonly nets: CaptureNet[] = [];
  private readonly cables: HighVoltageCable[] = [];
  private readonly clamps: SluiceClamp[] = [];
  private readonly shrimps: ShrimpEntity[] = [];
  private readonly feedPipes: FeedPipe[] = [];
  private readonly suckerTweens: gsap.core.Tween[] = [];

  private readonly hitRect = new Rectangle(0, 0, 450, 800);
  private viewportW = 450;
  private viewportH = 800;
  private stageX = 0;
  private stageScale = 1;

  private mode: GameStateMode = 'PROLOGUE';
  private elapsedRunS = 0;
  private elapsedVisualS = 0;
  private jetSwirlTimer = 0;
  private checkpointReached = false;
  private tutorialDismissed = false;
  private shrimpsCollected = 0;
  private activePointerId: number | null = null;
  private wasBulletTime = false;

  constructor(engine: Engine, options: LevelLaunchOptions = {}) {
    super();
    this.engine = engine;
    this.launchOptions = options;
    this.data = createLevel1Data();

    this.background = new LabBackground(this.data.surfaces);
    this.bulkheadChase = new BulkheadChase({
      onBulkheadSlam: () => {
        this.engine.camera.addShake(2.5);
        this.engine.audio.playSfx('bulkhead_slam');
        this.spawnBulkheadSparks(altToY(this.bulkheadChase.bulkheadAltitude));
      },
      onBulkheadCaught: () => {
        this.triggerGameOver('bulkhead_caught');
      },
    });

    this.scriptedEvents = new LabScriptedEvents(this.engine, this.hero, {
      onPrologueReady: () => {
        this.mode = 'PLAYING';
        this.hud.setTutorialVisible(!this.tutorialDismissed);
      },
      onScientist1Notice: () => {
        this.background.triggerScientist1Notice();
      },
      onWarningState: () => {
        this.background.setAlarmIntensity(0.35);
      },
      onAlarmState: () => {
        this.background.setAlarmIntensity(0.7);
      },
      onLockdownButton: () => {
        this.background.triggerScientist4Lockdown();
        this.background.setAlarmIntensity(1);
        this.engine.audio.playSfx('bulkhead_siren');
      },
      onStartChase: () => {
        this.bulkheadChase.start(LEVEL1_CONSTANTS.CHASE_START_BULKHEAD_ALTITUDE);
      },
      onExitComplete: () => {
        const nextScene = this.engine.levels.createLevelScene(
          'level2-row-oceaniczny',
          this.engine,
        );
        this.engine.setScene(nextScene);
      },
    });

    this.hud = new LevelHud({
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => {
        const muted = !this.engine.audio.getSettings().muted;
        this.engine.audio.setMuted(muted);
      },
      onRestartCheckpoint: () => this.restartFromAltitude(LEVEL1_CONSTANTS.CHECKPOINT_ALTITUDE, true),
      onRestartLevel: () => this.restartFromAltitude(0, false),
      onReturnMenu: () => this.engine.setScene(new StartScreenScene(this.engine)),
    });

    this.buildWorldGraph();
  }

  public onEnter(ctx: SceneContext): void {
    void loadLabTextures().then(() => {
      if (!this.container.destroyed) {
        this.background.applyLoadedTextures();
        for (const memb of this.membranes) memb.applyLoadedTexture();
        for (const jet of this.jets) jet.applyLoadedTexture();
        for (const net of this.nets) net.applyLoadedTexture();
        for (const clampEnt of this.clamps) clampEnt.applyLoadedTexture();
      }
    });

    this.engine.physics.resetTuning();
    this.engine.physics.clearForceZones();
    this.engine.audio.playMusic('level1_lab');

    for (const jet of this.jets) {
      this.engine.physics.addForceZone(jet.forceZone);
    }

    const diff = this.engine.getDifficultyConfig();
    for (const jet of this.jets) jet.setDifficultyMultiplier(diff.hazardSpeedMultiplier);
    for (const net of this.nets) net.setDifficultyMultiplier(diff.hazardSpeedMultiplier);
    for (const cable of this.cables) cable.setDifficultyMultiplier(diff.hazardSpeedMultiplier);
    for (const clampEnt of this.clamps) clampEnt.setDifficultyMultiplier(diff.hazardSpeedMultiplier);
    this.bulkheadChase.setDifficultyMultiplier(diff.hazardSpeedMultiplier);

    this.setupHeroCallbacks();
    this.bindInput();
    this.onResize(ctx.width, ctx.height);

    const startAlt = this.resolveInitialAltitude();
    const skipPrologue = Boolean(this.launchOptions.skipPrologue || startAlt > 0);
    if (startAlt >= LEVEL1_CONSTANTS.CHECKPOINT_ALTITUDE) {
      this.checkpointReached = true;
    }
    this.restartFromAltitude(startAlt, skipPrologue);
  }

  public onResize(width: number, height: number): void {
    this.viewportW = width;
    this.viewportH = height;

    this.stageScale = Math.min(1, width / LEVEL1_CONSTANTS.WORLD_WIDTH);
    const scaledW = LEVEL1_CONSTANTS.WORLD_WIDTH * this.stageScale;
    this.stageX = (width - scaledW) * 0.5;

    this.hitRect.width = width;
    this.hitRect.height = height;
    this.container.hitArea = this.hitRect;

    this.background.layoutScreen(width, height, this.stageX, this.stageScale);
    this.scriptedEvents.layoutScreen(width, height);
    this.hud.layout(width, height, this.stageX, scaledW);
  }

  public onFixedUpdate(dt: number): void {
    if (this.mode === 'PAUSED' || this.mode === 'GAME_OVER' || this.mode === 'EXIT_TRANSITION') {
      return;
    }

    if (this.mode === 'PLAYING') {
      this.elapsedRunS += dt;
    }

    const wts = this.hero.getWorldTimeScale();
    if (this.mode === 'PLAYING') {
      const isBulletTime = wts < 0.7;
      if (isBulletTime && !this.wasBulletTime) {
        this.engine.audio.playSfx('bullet_time_in');
      } else if (!isBulletTime && this.wasBulletTime) {
        this.engine.audio.playSfx('bullet_time_out');
      }
      this.wasBulletTime = isBulletTime;
    }

    // Update entities
    for (const jet of this.jets) {
      jet.fixedUpdate(dt, wts);
      jet.applyLateralCentering(this.hero.body, dt * wts);
    }
    for (const memb of this.membranes) memb.fixedUpdate(dt, wts);
    for (const net of this.nets) net.fixedUpdate(dt, wts);
    for (const cable of this.cables) cable.fixedUpdate(dt, wts);
    for (const clampEnt of this.clamps) clampEnt.fixedUpdate(dt, wts);

    // Step hero physics
    this.hero.fixedUpdate(this.engine.physics, dt);

    // Resolve collisions when not in narrative override
    if (this.mode === 'PLAYING') {
      this.resolveWorldCollisions();

      const alt = yToAlt(this.hero.body.position.y);
      this.scriptedEvents.checkAltitudeTriggers(alt);

      if (!this.checkpointReached && alt >= LEVEL1_CONSTANTS.CHECKPOINT_ALTITUDE) {
        this.checkpointReached = true;
        this.engine.audio.playSfx('checkpoint');
        this.hud.showCheckpointToast();
      }

      if (this.bulkheadChase.active) {
        this.bulkheadChase.fixedUpdate(dt, alt, wts);
      }

      if (alt >= LEVEL1_CONSTANTS.EXIT_VALVE_ALTITUDE) {
        this.mode = 'EXIT_TRANSITION';
        this.bulkheadChase.stop();
        this.background.setAlarmIntensity(0);
        this.trajectoryRenderer.clear();
        this.scriptedEvents.playExitTransition(this.elapsedRunS, this.shrimpsCollected);
      } else if (this.hero.hp <= 0) {
        this.triggerGameOver('hp_zero');
      }
    }
  }

  public onUpdate(dt: number): void {
    this.elapsedVisualS += dt;

    if (this.mode === 'PAUSED' || this.mode === 'GAME_OVER') {
      return;
    }

    const wts = this.hero.getWorldTimeScale();
    const envForce = this.engine.physics.computeEnvironmentForce(this.hero.body);
    const hasFlow = Math.hypot(envForce.x, envForce.y) > 20;
    this.hero.updateVisuals(dt, hasFlow ? envForce : undefined);

    if (hasFlow && this.hero.body.state === 'SWIMMING') {
      this.jetSwirlTimer += dt * wts;
      if (this.jetSwirlTimer >= 0.06) {
        this.jetSwirlTimer = 0;
        this.hero.vfx.emitJetSwirlBubble(this.hero.body.position);
      }
    }

    for (const jet of this.jets) jet.updateVisuals(dt, wts);
    for (const net of this.nets) net.updateVisuals();
    for (const shrimp of this.shrimps) shrimp.update(dt, wts);

    // Camera tracking (hero at ~70% screen height, aim look-ahead, chase floor lock)
    const aim = this.hero.getAimState();
    const lookAheadY =
      aim.isActive && !aim.isWithinDeadzone ? aim.direction.y * 52 * aim.power : 0;
    this.engine.camera.follow(this.hero.body.position.y, dt, lookAheadY);

    if (this.bulkheadChase.active) {
      const bulkheadY = altToY(this.bulkheadChase.bulkheadAltitude);
      const maxCamY = bulkheadY + LEVEL1_CONSTANTS.BULKHEAD_CAMERA_FLOOR_OFFSET_PX - this.viewportH * 0.3;
      if (this.engine.camera.y > maxCamY) {
        this.engine.camera.y = maxCamY;
      }
    }

    const shake = this.engine.camera.updateShake(dt);
    const totalScale = this.stageScale * this.engine.camera.zoom;
    const screenTargetY = this.viewportH * 0.7;

    const camOffsetX =
      (this.viewportW - LEVEL1_CONSTANTS.WORLD_WIDTH * totalScale) * 0.5 + shake.offsetX;
    const camOffsetY = screenTargetY - this.engine.camera.y * totalScale + shake.offsetY;

    this.worldContainer.scale.set(totalScale);
    this.worldContainer.position.set(camOffsetX, camOffsetY);

    const alt = yToAlt(this.hero.body.position.y);
    this.background.update(this.engine.camera.y, alt, dt, this.elapsedVisualS);

    // Trajectory dots
    if (this.mode === 'PLAYING' && aim.isActive && !aim.isWithinDeadzone) {
      const points = this.hero.predictTrajectory(this.engine.physics, aim, 9, 0.05);
      this.trajectoryRenderer.renderAim(
        this.hero.body.position,
        aim,
        points,
        this.hero.ink > 0.01 || this.hero.infiniteInk,
      );
    } else {
      this.trajectoryRenderer.clear();
    }

    // Update HUD & adaptive audio
    const depthMeters =
      LEVEL1_CONSTANTS.DEPTH_START_M -
      clamp(alt, 0, LEVEL1_CONSTANTS.HEIGHT_PX) / LEVEL1_CONSTANTS.DEPTH_SCALE;
    const inkRatio = this.hero.maxInk > 0 ? this.hero.ink / this.hero.maxInk : 1;
    this.hud.updateStats(
      depthMeters,
      this.hero.hp,
      this.hero.maxHp,
      inkRatio,
      this.engine.audio.getSettings().muted,
      this.shrimpsCollected,
      this.shrimps.length,
    );

    const chaseClose =
      this.bulkheadChase.active &&
      alt - this.bulkheadChase.bulkheadAltitude < LEVEL1_CONSTANTS.BULKHEAD_WARNING_DIST_PX;
    this.hud.setChaseWarning(chaseClose, this.elapsedVisualS);

    // Underwater LPF & adaptive music intensity
    const baseCutoff = 950 + (alt / LEVEL1_CONSTANTS.HEIGHT_PX) * 350;
    this.engine.audio.setUnderwaterFilter(wts < 0.7 ? baseCutoff * 0.6 : baseCutoff);
    this.engine.audio.setMusicIntensity(clamp(alt / LEVEL1_CONSTANTS.HEIGHT_PX, 0, 1));
  }

  public onExit(): void {
    this.container.off('pointerdown', this.handlePointerDown, this);
    this.container.off('globalpointermove', this.handlePointerMove, this);
    this.container.off('pointerup', this.handlePointerUp, this);
    this.container.off('pointerupoutside', this.handlePointerUp, this);
    this.container.off('pointercancel', this.handlePointerUp, this);

    for (const t of this.suckerTweens) t.kill();
    this.suckerTweens.length = 0;

    this.engine.physics.clearForceZones();
    this.background.destroy();
    this.scriptedEvents.destroy();
    this.hero.destroy();
  }

  private buildWorldGraph(): void {
    // 1. Screen backdrop behind everything
    this.container.addChild(this.background.getBackdropContainer());

    // 2. World container (scaled & camera-tracked)
    this.container.addChild(this.worldContainer);
    this.worldContainer.addChild(
      this.background.worldLayer0,
      this.background.worldLayer1,
      this.background.worldLayer2,
      this.background.worldLayer3,
      this.actorsLayer,
      this.background.worldLayer5,
    );

    // Build static surface colliders
    for (const s of this.data.surfaces) {
      this.surfaceColliders.push({
        rect: {
          x: s.x,
          y: altToY(s.altBottom + s.h),
          w: s.w,
          h: s.h,
        },
        type: s.type,
      });
    }

    // Build feed pipes in Layer 2/3
    for (const fp of this.data.feedPipes) {
      const pipe = new FeedPipe(fp);
      this.feedPipes.push(pipe);
      this.actorsLayer.addChild(pipe);
    }

    // Build BubbleJets
    for (const jd of this.data.jets) {
      const jet = new BubbleJet(jd);
      this.jets.push(jet);
      this.actorsLayer.addChild(jet);
    }

    // Build BounceMembranes
    for (const md of this.data.membranes) {
      const memb = new BounceMembrane(md);
      this.membranes.push(memb);
      this.actorsLayer.addChild(memb);
    }

    // Build CaptureNets
    for (const nd of this.data.nets) {
      const net = new CaptureNet(nd, {
        onTelegraph: () => this.engine.audio.playSfx('net_telegraph'),
        onExtend: () => this.engine.audio.playSfx('net_extend'),
        onRetract: () => this.engine.audio.playSfx('net_retract'),
      });
      this.nets.push(net);
      this.actorsLayer.addChild(net);
    }

    // Build HighVoltageCables
    for (const cd of this.data.cables) {
      const cable = new HighVoltageCable(cd, {
        onTelegraph: () => this.engine.audio.playSfx('cable_telegraph'),
        onActive: () => this.engine.audio.playSfx('cable_arc'),
      });
      this.cables.push(cable);
      this.actorsLayer.addChild(cable);
    }

    // Build SluiceClamps
    for (const cld of this.data.clamps) {
      const clampEnt = new SluiceClamp(cld);
      this.clamps.push(clampEnt);
      this.actorsLayer.addChild(clampEnt);
    }

    // Build Shrimps
    for (const shd of this.data.shrimps) {
      const shrimp = new ShrimpEntity(shd);
      this.shrimps.push(shrimp);
      this.actorsLayer.addChild(shrimp);
    }

    this.actorsLayer.addChild(
      this.suckerMarksLayer,
      this.scriptedEvents.getWorldContainer(),
      this.trajectoryRenderer,
      this.hero.vfx,
      this.hero.view,
      this.bulkheadChase,
    );

    // 3. Screen-space overlays & HUD
    this.container.addChild(
      this.background.screenOverlay,
      this.hud,
      this.scriptedEvents.fadeOverlay,
    );
  }

  private setupHeroCallbacks(): void {
    this.hero.setVfxCallbacks({
      onLaunch: () => {
        this.engine.audio.playSfx('slingshot_release');
        if (!this.tutorialDismissed) {
          this.tutorialDismissed = true;
          this.hud.setTutorialVisible(false);
        }
      },
      onAttach: () => {
        this.engine.audio.playSfx('attach_suction');
      },
      onBounce: (contactPoint, _normal, isBouncePad) => {
        this.engine.audio.playSfx(isBouncePad ? 'bounce_pad' : 'bounce_non_sticky');
        if (!isBouncePad) {
          this.spawnSuckerMark(contactPoint);
        }
      },
      onHurt: () => {
        this.engine.audio.playSfx('hurt');
        this.engine.camera.addShake(8);
        this.bulkheadChase.notifyHeroDamaged();
      },
      onShrimpPickup: () => {
        this.shrimpsCollected += 1;
        this.engine.audio.playSfx('shrimp_pickup');
      },
      onInkEmpty: () => {
        this.engine.audio.playSfx('ink_empty');
      },
    });
  }

  private resolveWorldCollisions(): void {
    const pos = this.hero.body.position;
    const r = this.hero.body.radius;

    // Clamp horizontally within outer bounds
    if (pos.x < r) pos.x = r;
    if (pos.x > LEVEL1_CONSTANTS.WORLD_WIDTH - r) {
      pos.x = LEVEL1_CONSTANTS.WORLD_WIDTH - r;
    }

    // 1. Tank lid if closed
    if (this.scriptedEvents.isTankLidClosed()) {
      const lidRect: AabbRect = { x: 165, y: -160, w: 120, h: 12 };
      const lidContact = resolveCircleAabb(pos, r, lidRect);
      if (lidContact) {
        pos.x += lidContact.normal.x * lidContact.penetration;
        pos.y += lidContact.normal.y * lidContact.penetration;
        this.hero.handleSurfaceHit({
          type: 'NON_STICKY',
          contactPoint: lidContact.contactPoint,
          normal: lidContact.normal,
        });
      }
    }

    // 2. Bounce membranes
    for (const memb of this.membranes) {
      memb.checkAndResolveCollision(this.hero);
    }

    // 3. Capture nets & Sluice clamps
    for (const net of this.nets) {
      net.resolveCollision(this.hero);
    }
    for (const clampEnt of this.clamps) {
      clampEnt.resolveCollision(this.hero);
    }

    // 4. High-voltage cables
    const preventDown = this.bulkheadChase.active;
    for (const cable of this.cables) {
      cable.checkAndResolveCollision(this.hero, preventDown);
    }

    // 5. Shrimps
    const inkMult = this.engine.getDifficultyConfig().inkRestoreMultiplier;
    for (const shrimp of this.shrimps) {
      shrimp.tryCollect(this.hero, inkMult);
    }

    // 6. Static surfaces (SAFE_STICKY / NON_STICKY)
    if (this.hero.body.state === 'ATTACHED') return;

    for (const s of this.surfaceColliders) {
      const contact = resolveCircleAabb(pos, r, s.rect);
      if (!contact) continue;

      pos.x += contact.normal.x * contact.penetration;
      pos.y += contact.normal.y * contact.penetration;

      const attached = this.hero.handleSurfaceHit({
        type: s.type,
        contactPoint: contact.contactPoint,
        normal: contact.normal,
      });
      if (attached && s.type === 'SAFE_STICKY') {
        break;
      }
    }
  }

  private spawnSuckerMark(point: Vec2): void {
    const mark = new Graphics()
      .circle(0, 0, 5.2)
      .stroke({ width: 1.5, color: 0x7adbf0, alpha: 0.72 })
      .circle(-6, 4.5, 3.2)
      .stroke({ width: 1.2, color: 0x7adbf0, alpha: 0.58 })
      .circle(5, 5, 2.6)
      .stroke({ width: 1.1, color: 0xbae6fd, alpha: 0.5 });
    mark.position.set(point.x, point.y);
    this.suckerMarksLayer.addChild(mark);

    const tw = gsap.to(mark, {
      alpha: 0,
      duration: 0.6,
      ease: 'power1.out',
      onComplete: () => {
        mark.destroy();
      },
    });
    this.suckerTweens.push(tw);

    // 2 tiny rising bubbles from glass impact
    for (let i = 0; i < 2; i++) {
      const b = new Graphics()
        .circle(0, 0, 1.8 + i * 0.6)
        .fill({ color: 0xe0f2fe, alpha: 0.6 })
        .stroke({ width: 0.8, color: 0x7dd3fc });
      b.position.set(point.x + (i === 0 ? -4 : 5), point.y);
      this.suckerMarksLayer.addChild(b);

      const btw = gsap.to(b, {
        y: point.y - 22 - i * 10,
        alpha: 0,
        duration: 0.55,
        ease: 'power2.out',
        onComplete: () => {
          b.destroy();
        },
      });
      this.suckerTweens.push(btw);
    }
  }

  private spawnBulkheadSparks(y: number): void {
    for (let i = 0; i < 8; i++) {
      const spark = new Graphics()
        .circle(0, 0, 2.2)
        .fill({ color: i % 2 === 0 ? 0xffd13b : 0xff7a29, alpha: 0.95 });
      spark.blendMode = 'add';
      spark.position.set(225 + (Math.random() - 0.5) * 40, y);
      this.suckerMarksLayer.addChild(spark);

      const tw = gsap.to(spark, {
        x: spark.x + (Math.random() - 0.5) * 140,
        y: y - 15 - Math.random() * 55,
        alpha: 0,
        duration: 0.35 + Math.random() * 0.2,
        ease: 'power2.out',
        onComplete: () => {
          spark.destroy();
        },
      });
      this.suckerTweens.push(tw);
    }
  }

  private resolveInitialAltitude(): number {
    if (typeof this.launchOptions.startAltitudePx === 'number') {
      return clamp(this.launchOptions.startAltitudePx, 0, LEVEL1_CONSTANTS.HEIGHT_PX - 100);
    }
    if (
      typeof this.launchOptions.section === 'number' &&
      SECTION_START_ALTS[this.launchOptions.section] !== undefined
    ) {
      return SECTION_START_ALTS[this.launchOptions.section];
    }
    return 0;
  }

  private restartFromAltitude(altitudePx: number, skipPrologue: boolean): void {
    const maxHp = this.engine.getDifficultyConfig().maxHp;
    const startX = altitudePx === 0 ? 225 : 96;
    const startY = altitudePx === 0 ? -42 : altToY(altitudePx);

    this.hero.reset(startX, startY, maxHp);
    if (altitudePx > 0) {
      this.hero.body.state = 'ATTACHED';
      this.hero.body.surfaceNormal = { x: 1, y: 0 };
    }
    this.engine.camera.y = startY;
    this.engine.camera.zoom = 1;

    this.bulkheadChase.reset();
    for (const jet of this.jets) jet.reset();
    for (const net of this.nets) net.reset();
    for (const cable of this.cables) cable.reset();
    for (const clampEnt of this.clamps) clampEnt.reset();
    for (const shrimp of this.shrimps) shrimp.reset();

    this.background.resetEvents();
    if (altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.LOCKDOWN_BUTTON) {
      this.background.setAlarmIntensity(1);
    } else if (altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.ALARM_STATE) {
      this.background.setAlarmIntensity(0.7);
    } else if (altitudePx >= LEVEL1_CONSTANTS.TRIGGERS.WARNING_STATE) {
      this.background.setAlarmIntensity(0.35);
    }

    this.scriptedEvents.resetFlags(altitudePx);
    this.hud.hideModal();
    this.hud.setChaseWarning(false, 0);

    if (altitudePx === 0) {
      this.elapsedRunS = 0;
      this.shrimpsCollected = 0;
    }

    this.mode = skipPrologue ? 'PLAYING' : 'PROLOGUE';
    this.scriptedEvents.playPrologue(skipPrologue);
  }

  private triggerGameOver(reason: GameOverReason): void {
    if (this.mode === 'GAME_OVER' || this.mode === 'EXIT_TRANSITION') return;
    this.mode = 'GAME_OVER';
    this.activePointerId = null;
    this.hero.cancelAim();
    this.trajectoryRenderer.clear();
    this.engine.audio.playSfx('game_over');

    const alt = yToAlt(this.hero.body.position.y);
    const depthMeters =
      LEVEL1_CONSTANTS.DEPTH_START_M -
      clamp(alt, 0, LEVEL1_CONSTANTS.HEIGHT_PX) / LEVEL1_CONSTANTS.DEPTH_SCALE;

    this.hud.showGameOverModal(reason, depthMeters, this.checkpointReached);
  }

  private togglePause(): void {
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      this.activePointerId = null;
      this.hero.cancelAim();
      this.hud.showPauseModal();
    } else if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.hud.hideModal();
    }
  }

  private bindInput(): void {
    this.container.eventMode = 'static';
    this.container.on('pointerdown', this.handlePointerDown, this);
    this.container.on('globalpointermove', this.handlePointerMove, this);
    this.container.on('pointerup', this.handlePointerUp, this);
    this.container.on('pointerupoutside', this.handlePointerUp, this);
    this.container.on('pointercancel', this.handlePointerUp, this);
  }

  private handlePointerDown(e: { pointerId: number; global: { x: number; y: number } }): void {
    if (this.mode !== 'PLAYING') return;
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    this.hero.beginAim(e.global.x, e.global.y, Math.min(this.viewportW, 450));
  }

  private handlePointerMove(e: { pointerId: number; global: { x: number; y: number } }): void {
    if (this.mode !== 'PLAYING') return;
    if (this.activePointerId !== e.pointerId) return;
    this.hero.updateAim(e.global.x, e.global.y);
  }

  private handlePointerUp(e: { pointerId: number }): void {
    if (this.activePointerId !== e.pointerId) return;
    this.activePointerId = null;
    if (this.mode === 'PLAYING') {
      this.hero.releaseAim();
    } else {
      this.hero.cancelAim();
    }
  }
}
