import gsap from 'gsap';
import { Container, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import type { Engine } from '../engine/Engine';
import { Scene, type SceneContext } from '../engine/Scene';
import {
  Hero,
  HeroHitboxDebug,
  type HeroAnimationState,
  type HeroEyeExpression,
} from '../hero';
import { LEVEL_ORDER } from '../levels/LevelManager';
import { BounceMembrane } from '../levels/level1-laboratorium/entities/BounceMembrane';
import { BubbleJet } from '../levels/level1-laboratorium/entities/BubbleJet';
import { CaptureNet } from '../levels/level1-laboratorium/entities/CaptureNet';
import { HighVoltageCable } from '../levels/level1-laboratorium/entities/HighVoltageCable';
import type { LevelId } from '../levels/types';
import { PHYSICS_CONSTANTS } from '../physics/constants';
import type {
  DirectionalForceZone,
  RadialForceZone,
  SurfaceType,
  Vec2,
} from '../physics/types';
import { StartScreenScene } from './StartScreenScene';

export type PlaygroundTab = 'hero' | 'physics' | 'levels';

export interface PlaygroundOptions {
  tab?: PlaygroundTab;
  state?: HeroAnimationState;
  dark?: boolean;
  zoom?: number;
}

type PhysicsPresetId = 'standard' | 'heavy' | 'low_drag' | 'low_grav';
type BiomeId = LevelId;

interface RectSurface {
  id: string;
  label?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  type: SurfaceType;
  bounceImpulse?: number;
}

interface HazardNode {
  id: string;
  x: number;
  y: number;
  radius: number;
  damageKind: 'electric' | 'sting' | 'generic';
}

interface ShrimpPickup {
  x: number;
  y: number;
  baseY: number;
  respawnTimer: number;
  gfx: Graphics;
}

interface BubbleParticle {
  gfx: Graphics;
  x: number;
  y: number;
  speed: number;
  phase: number;
}

interface ButtonRef {
  id: string;
  container: Container;
  bg: Graphics;
  label: Text;
  w: number;
  h: number;
  setActive?: (active: boolean) => void;
}

const WORLD_W = PHYSICS_CONSTANTS.WORLD_WIDTH; // 450
const CHAMBER_H = 1040;
const PANEL_W = 286;

const STATE_BUTTONS: { id: HeroAnimationState; label: string }[] = [
  { id: 'IDLE_TANK', label: 'IDLE' },
  { id: 'ATTACHED', label: 'ATTACHED' },
  { id: 'AIMING', label: 'AIMING' },
  { id: 'SWIMMING', label: 'SWIM' },
  { id: 'HURT_KNOCKBACK', label: 'HURT' },
  { id: 'TRAPPED_IN_NET', label: 'NET' },
  { id: 'FINALE', label: 'FINALE' },
];

const EYE_BUTTONS: { id: HeroEyeExpression | 'auto'; label: string }[] = [
  { id: 'auto', label: 'AUTO' },
  { id: 'calm', label: 'Calm' },
  { id: 'focused', label: 'Focus' },
  { id: 'wide', label: 'Wide' },
  { id: 'worried', label: 'Worry' },
  { id: 'hurt_x', label: 'HurtX' },
  { id: 'scared', label: 'Scare' },
  { id: 'surprised', label: 'Surpr' },
  { id: 'warm', label: 'Warm' },
];

const BIOME_COLORS: Record<BiomeId, { top: number; bottom: number; label: string }> = {
  'level1-laboratorium': { top: 0x0b2236, bottom: 0x05101a, label: '1. Lab (3000-2000m)' },
  'level2-row-oceaniczny': { top: 0x03060d, bottom: 0x050b16, label: '2. Rów (2000-1000m)' },
  'level3-rafa': { top: 0x084c61, bottom: 0x062c43, label: '3. Rafa (1000-200m)' },
  'level4-statki': { top: 0x1d70a2, bottom: 0x0a3d62, label: '4. Statki (200-0m)' },
};

/**
 * Interactive Dev Playground Scene for testing hero animations, slingshot physics,
 * environmental force zones, biome lighting, and jumping to individual levels.
 */
export class HeroPlaygroundScene extends Scene {
  private readonly engine: Engine;
  private readonly initialOptions: PlaygroundOptions;
  private readonly hero = new Hero();
  private readonly hitboxDebug = new HeroHitboxDebug();

  // Root visual layers
  private readonly bgLayer = new Graphics();
  private readonly playViewport = new Container();
  private readonly playMask = new Graphics();
  private readonly worldContainer = new Container();
  private readonly environmentLayer = new Container();
  private readonly chamberBg = new Graphics();
  private readonly trajectoryGfx = new Graphics();
  private readonly dragGfx = new Graphics();
  private readonly darknessOverlay = new Container();
  private readonly darknessRing = new Graphics();
  private readonly darknessOuter = new Graphics();
  private readonly chamberBorder = new Graphics();

  // UI & Inspector layers
  private readonly uiRoot = new Container();
  private readonly topBar = new Container();
  private readonly inspectorPanel = new Container();
  private readonly inspectorBg = new Graphics();
  private readonly telemetryText!: Text;
  private readonly helpHintText!: Text;
  private readonly mobileToggleBtn = new Container();
  private readonly mobileToggleLabel!: Text;

  // Inspector Tabs
  private readonly tabButtons = new Map<PlaygroundTab, ButtonRef>();
  private readonly tabHeroContainer = new Container();
  private readonly tabPhysicsContainer = new Container();
  private readonly tabLevelsContainer = new Container();
  private activeTab: PlaygroundTab = 'hero';

  // Chamber objects & force visuals
  private readonly surfaces: RectSurface[] = [];
  private readonly hazards: HazardNode[] = [];
  private readonly shrimps: ShrimpPickup[] = [];
  private readonly jetBubbles: BubbleParticle[] = [];
  private readonly jetVisual = new Graphics();
  private readonly lateralCurrentVisual = new Graphics();
  private readonly vortexVisual = new Graphics();
  private readonly waveBuoyancyVisual = new Graphics();
  private readonly hazardVisuals: Graphics[] = [];
  private readonly bouncePadVisual = new Graphics();
  private readonly biomeGradients = new Map<BiomeId, FillGradient>();

  // Button registries for active state highlight
  private readonly stateButtons: ButtonRef[] = [];
  private readonly eyeButtons: ButtonRef[] = [];
  private readonly toggleButtons = new Map<string, ButtonRef>();
  private readonly physicsPresetButtons = new Map<PhysicsPresetId, ButtonRef>();
  private readonly speedButtons = new Map<number, ButtonRef>();
  private readonly biomeButtons = new Map<BiomeId, ButtonRef>();

  // Playground flags & state
  private showHitboxes = true;
  private trenchDarkness = false;
  private zoom2x = false;
  private simulatedAimActive = false;
  private mobilePanelOpen = false;
  private isWideLayout = false;

  // Force zones
  private jetZoneActive = true;
  private lateralCurrentActive = false;
  private vortexZoneActive = false;
  private waveBuoyancyActive = false;

  // Stage 1 isolated obstacle test spawners
  private labNetActive = false;
  private labCableActive = false;
  private labPulseJetActive = false;
  private labMembraneActive = false;
  private labNetEntity: CaptureNet | null = null;
  private labCableEntity: HighVoltageCable | null = null;
  private labPulseJetEntity: BubbleJet | null = null;
  private labMembraneEntity: BounceMembrane | null = null;
  private activePhysicsPreset: PhysicsPresetId = 'standard';
  private activeBiome: BiomeId = 'level1-laboratorium';

  private jetForceZone!: DirectionalForceZone;
  private lateralForceZone!: DirectionalForceZone;
  private vortexForceZone!: RadialForceZone;
  private waveForceZone!: DirectionalForceZone;

  private viewportX = 0;
  private viewportY = 0;
  private viewportW: number = WORLD_W;
  private viewportH = 800;

  private cameraZoom = 1;
  private elapsed = 0;
  private telemetryRefreshTimer = 0;
  private lastTelemetryString = '';
  private pointerDragStartGlobal: Vec2 | null = null;
  private pointerDragCurrentGlobal: Vec2 | null = null;
  private readonly hitRect = new Rectangle(0, 0, 1, 1);

  private zoomTween: gsap.core.Tween | null = null;

  constructor(engine: Engine, options: PlaygroundOptions = {}) {
    super();
    this.engine = engine;
    this.initialOptions = options;
    this.activeTab = options.tab ?? 'hero';
    this.trenchDarkness = options.dark ?? false;
    this.zoom2x = options.zoom === 2;
    this.cameraZoom = this.zoom2x ? 2.0 : 1.0;

    this.telemetryText = new Text({
      text: '',
      style: {
        fontFamily: 'Consolas, Menlo, monospace',
        fontSize: 10.5,
        fill: 0xbae6fd,
        lineHeight: 15,
      },
    });

    this.helpHintText = new Text({
      text: 'Przeciągnij na planszy aby wystrzelić • Testuj animacje, fizykę i biomy',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        fill: 0x94a3b8,
      },
    });
    this.helpHintText.anchor.set(0.5);

    this.mobileToggleLabel = new Text({
      text: 'PANEL ▲',
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11.5,
        fontWeight: '700',
        fill: 0x7dd3fc,
      },
    });
    this.mobileToggleLabel.anchor.set(0.5);
  }

  public onEnter(ctx: SceneContext): void {
    this.engine.physics.resetTuning();
    this.engine.physics.clearForceZones();

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('pointerdown', this.handlePointerDown, this);
    this.container.on('globalpointermove', this.handlePointerMove, this);
    this.container.on('pointerup', this.handlePointerUp, this);
    this.container.on('pointerupoutside', this.handlePointerUp, this);

    this.buildChamberGeometry();
    this.buildWorld();
    this.buildDarknessOverlay();
    this.buildInspectorUI();

    this.playViewport.mask = this.playMask;
    this.playViewport.addChild(
      this.worldContainer,
      this.darknessOverlay,
      this.dragGfx,
    );

    this.container.addChild(
      this.bgLayer,
      this.playViewport,
      this.playMask,
      this.chamberBorder,
      this.uiRoot,
    );

    this.setupHero();
    this.syncForceZones();
    this.applyChamberBiomeBackdrop();
    this.hero.view.setAmbientDarkness(this.trenchDarkness ? 1 : 0.25);

    if (this.initialOptions.state) {
      this.triggerAnimationState(this.initialOptions.state);
    }

    this.layout(ctx.width, ctx.height);
    this.switchTab(this.activeTab);
    this.refreshToggleVisuals();
    this.refreshTelemetry(true);
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onFixedUpdate(dt: number): void {
    // Update oscillating wave buoyancy force dynamically
    if (this.waveBuoyancyActive) {
      this.waveForceZone.force.x = Math.sin(this.elapsed * 2.3) * 340;
    }

    // Update Stage 1 isolated test obstacles
    const wts = this.hero.getWorldTimeScale();
    if (this.labNetActive && this.labNetEntity) {
      this.labNetEntity.fixedUpdate(dt, wts);
      this.labNetEntity.updateVisuals();
    }
    if (this.labCableActive && this.labCableEntity) {
      this.labCableEntity.fixedUpdate(dt, wts);
    }
    if (this.labPulseJetActive && this.labPulseJetEntity) {
      this.labPulseJetEntity.fixedUpdate(dt, wts);
      this.labPulseJetEntity.applyLateralCentering(this.hero.body, dt * wts);
      this.labPulseJetEntity.updateVisuals(dt, wts);
    }
    if (this.labMembraneActive && this.labMembraneEntity) {
      this.labMembraneEntity.fixedUpdate(dt, wts);
    }

    this.hero.fixedUpdate(this.engine.physics, dt);

    const override = this.hero.getAnimationOverride();
    if (!override) {
      this.resolveCollisions();
      this.checkShrimpPickups();
    }
  }

  public onUpdate(dt: number): void {
    this.elapsed += dt;

    this.updateChamberAnimations(dt);

    const envForce = this.engine.physics.computeEnvironmentForce(this.hero.body);
    const hasEnvFlow = Math.hypot(envForce.x, envForce.y) > 20;

    this.hero.updateVisuals(dt, hasEnvFlow ? envForce : undefined);
    this.hitboxDebug.visible = this.showHitboxes;
    if (this.showHitboxes) {
      this.hitboxDebug.sync(this.hero);
    }

    // Camera tracking with aim look-ahead & screen shake
    const aim = this.hero.getAimState();
    const lookAheadY = aim.isActive && !aim.isWithinDeadzone ? aim.direction.y * 45 * aim.power : 0;
    this.engine.camera.follow(this.hero.body.position.y, dt, lookAheadY);
    const shake = this.engine.camera.updateShake(dt);

    const viewCenterY = this.viewportH * 0.56;

    if (this.zoom2x) {
      this.worldContainer.scale.set(this.cameraZoom);
      this.worldContainer.position.set(
        this.viewportW / 2 - this.hero.body.position.x * this.cameraZoom + shake.offsetX,
        this.viewportH * 0.5 - this.hero.body.position.y * this.cameraZoom + shake.offsetY,
      );
    } else {
      this.worldContainer.scale.set(1);
      const minCamY = viewCenterY;
      const maxCamY = CHAMBER_H - (this.viewportH - viewCenterY);
      const clampedCamY =
        CHAMBER_H <= this.viewportH
          ? CHAMBER_H / 2
          : Math.max(minCamY, Math.min(maxCamY, this.engine.camera.y));

      this.worldContainer.position.set(
        (this.viewportW - WORLD_W) / 2 + shake.offsetX,
        viewCenterY - clampedCamY + shake.offsetY,
      );
    }

    this.updateDarknessOverlay();
    this.drawAimGuides();

    this.telemetryRefreshTimer -= dt;
    if (this.telemetryRefreshTimer <= 0) {
      this.telemetryRefreshTimer = 0.1;
      this.refreshTelemetry(false);
      this.refreshStateHighlights();
    }
  }

  public onExit(): void {
    this.container.off('pointerdown', this.handlePointerDown, this);
    this.container.off('globalpointermove', this.handlePointerMove, this);
    this.container.off('pointerup', this.handlePointerUp, this);
    this.container.off('pointerupoutside', this.handlePointerUp, this);

    this.zoomTween?.kill();
    gsap.killTweensOf(this);
    this.engine.physics.resetTuning();
    this.engine.physics.clearForceZones();

    for (const grad of this.biomeGradients.values()) {
      grad.destroy();
    }
    this.biomeGradients.clear();
    this.labNetEntity?.destroy({ children: true });
    this.labCableEntity?.destroy({ children: true });
    this.labPulseJetEntity?.destroy({ children: true });
    this.labMembraneEntity?.destroy({ children: true });
    this.labNetEntity = null;
    this.labCableEntity = null;
    this.labPulseJetEntity = null;
    this.labMembraneEntity = null;

    this.hero.destroy();
  }

  private setupHero(): void {
    this.hero.reset(WORLD_W / 2, 956, PHYSICS_CONSTANTS.PLAYER_MAX_HP);
    this.engine.camera.y = 760;

    this.hero.setVfxCallbacks({
      onLaunch: () => this.engine.audio.playSfx('slingshot_release'),
      onAttach: () => this.engine.audio.playSfx('attach_suction'),
      onHurt: () => {
        this.engine.audio.playSfx('hurt');
        this.engine.camera.addShake(8);
        if (this.hero.hp <= 0) {
          this.hero.setHp(this.hero.maxHp);
        }
      },
      onShrimpPickup: () => this.engine.audio.playSfx('shrimp_pickup'),
      onInkEmpty: () => this.engine.audio.playSfx('ink_empty'),
    });
  }

  private buildChamberGeometry(): void {
    this.surfaces.push(
      { id: 'floor', label: 'STICKY FLOOR', x: 0, y: 974, w: WORLD_W, h: 66, type: 'SAFE_STICKY' },
      { id: 'ceiling', label: 'STICKY CEILING', x: 0, y: 0, w: WORLD_W, h: 36, type: 'SAFE_STICKY' },
      { id: 'left_wall', x: 0, y: 36, w: 20, h: 938, type: 'SAFE_STICKY' },
      { id: 'right_wall_top', x: WORLD_W - 20, y: 36, w: 20, h: 484, type: 'SAFE_STICKY' },
      { id: 'right_wall_glass', label: 'GLASS (NON-STICKY)', x: WORLD_W - 20, y: 520, w: 20, h: 185, type: 'NON_STICKY' },
      { id: 'right_wall_bot', x: WORLD_W - 20, y: 705, w: 20, h: 269, type: 'SAFE_STICKY' },
      { id: 'ledge_left', label: 'STICKY LEDGE', x: 96, y: 770, w: 120, h: 22, type: 'SAFE_STICKY' },
      { id: 'ledge_right', label: 'STICKY LEDGE', x: 254, y: 605, w: 118, h: 22, type: 'SAFE_STICKY' },
      { id: 'glass_panel', label: 'SLIPPERY GLASS', x: 105, y: 460, w: 110, h: 20, type: 'NON_STICKY' },
      { id: 'upper_anchor', label: 'UPPER ANCHOR', x: 165, y: 300, w: 120, h: 24, type: 'SAFE_STICKY' },
      { id: 'bounce_pad', label: 'BOUNCE PAD', x: 278, y: 882, w: 96, h: 22, type: 'BOUNCE_PAD', bounceImpulse: 780 },
    );

    this.hazards.push(
      { id: 'electric_coil', x: 356, y: 745, radius: 19, damageKind: 'electric' },
      { id: 'sting_coral', x: 110, y: 620, radius: 18, damageKind: 'sting' },
    );

    // 4 configurable environmental force zones spanning all stages
    this.jetForceZone = {
      kind: 'directional',
      id: 'playground_bubble_jet',
      force: { x: 45, y: -740 },
      contains: (p: Vec2) => p.x >= 24 && p.x <= 92 && p.y >= 440 && p.y <= 920,
    };

    this.lateralForceZone = {
      kind: 'directional',
      id: 'playground_lateral_current',
      force: { x: 460, y: -40 },
      contains: (p: Vec2) => p.x >= 24 && p.x <= WORLD_W - 24 && p.y >= 490 && p.y <= 590,
    };

    this.vortexForceZone = {
      kind: 'radial',
      id: 'playground_vortex',
      center: { x: 265, y: 390 },
      radius: 112,
      radialStrength: -310,
      tangentialStrength: 680,
    };

    this.waveForceZone = {
      kind: 'directional',
      id: 'playground_wave_buoyancy',
      force: { x: 0, y: -360 },
      contains: (p: Vec2) => p.x >= 20 && p.x <= WORLD_W - 20 && p.y >= 40 && p.y <= 420,
    };
  }

  private syncForceZones(): void {
    this.engine.physics.clearForceZones();
    if (this.jetZoneActive) this.engine.physics.addForceZone(this.jetForceZone);
    if (this.lateralCurrentActive) this.engine.physics.addForceZone(this.lateralForceZone);
    if (this.vortexZoneActive) this.engine.physics.addForceZone(this.vortexForceZone);
    if (this.waveBuoyancyActive) this.engine.physics.addForceZone(this.waveForceZone);
    if (this.labPulseJetActive && this.labPulseJetEntity) {
      this.engine.physics.addForceZone(this.labPulseJetEntity.forceZone);
    }
  }

  private syncLabTestEntities(): void {
    if (!this.labNetEntity) {
      this.labNetEntity = new CaptureNet({
        id: 'pg_net',
        side: 'left',
        wallX: 20,
        alt: -560,
        reach: 105,
      });
      this.worldContainer.addChild(this.labNetEntity);
    }
    this.labNetEntity.visible = this.labNetActive;

    if (!this.labCableEntity) {
      this.labCableEntity = new HighVoltageCable({
        id: 'pg_cable',
        variant: 'hanging',
        x1: 225,
        alt1: -430,
        x2: 225,
        alt2: -540,
      });
      this.worldContainer.addChild(this.labCableEntity);
    }
    this.labCableEntity.visible = this.labCableActive;

    if (!this.labPulseJetEntity) {
      this.labPulseJetEntity = new BubbleJet({
        id: 'pg_pjet',
        x: 345,
        alt: -760,
        width: 62,
        length: 280,
        angleDeg: 0,
        mode: 'pulsing',
      });
      this.worldContainer.addChild(this.labPulseJetEntity);
    }
    this.labPulseJetEntity.visible = this.labPulseJetActive;

    if (!this.labMembraneEntity) {
      this.labMembraneEntity = new BounceMembrane({
        id: 'pg_memb',
        cx: 130,
        alt: -750,
        w: 96,
        h: 18,
        angleDeg: 45,
      });
      this.worldContainer.addChild(this.labMembraneEntity);
    }
    this.labMembraneEntity.visible = this.labMembraneActive;

    this.syncForceZones();
  }

  private buildWorld(): void {
    // Pre-build one local FillGradient per biome (no per-frame allocations)
    for (const [id, colors] of Object.entries(BIOME_COLORS) as [
      BiomeId,
      { top: number; bottom: number; label: string },
    ][]) {
      this.biomeGradients.set(
        id,
        new FillGradient({
          type: 'linear',
          start: { x: 0, y: 0 },
          end: { x: 0, y: 1 },
          colorStops: [
            { offset: 0, color: colors.top },
            { offset: 1, color: colors.bottom },
          ],
        }),
      );
    }

    const grid = new Graphics();
    for (let y = 100; y < CHAMBER_H; y += 100) {
      grid.moveTo(20, y).lineTo(WORLD_W - 20, y).stroke({ width: 1, color: 0x1e3a52, alpha: 0.35 });
    }
    for (let x = 100; x < WORLD_W; x += 100) {
      grid.moveTo(x, 36).lineTo(x, CHAMBER_H - 66).stroke({ width: 1, color: 0x1e3a52, alpha: 0.25 });
    }

    // Lateral current visual band
    this.lateralCurrentVisual
      .rect(24, 490, WORLD_W - 48, 100)
      .fill({ color: 0x2dd4bf, alpha: 0.08 })
      .stroke({ width: 1, color: 0x2dd4bf, alpha: 0.35 });
    for (let x = 60; x <= 380; x += 80) {
      this.lateralCurrentVisual
        .moveTo(x, 540)
        .lineTo(x + 28, 540)
        .lineTo(x + 20, 533)
        .moveTo(x + 28, 540)
        .lineTo(x + 20, 547)
        .stroke({ width: 2, color: 0x5eead4, alpha: 0.55 });
    }

    // Vortex swirl visual centered at (265, 390)
    this.vortexVisual.position.set(265, 390);
    this.vortexVisual
      .circle(0, 0, 112)
      .fill({ color: 0x38bdf8, alpha: 0.07 })
      .stroke({ width: 1.5, color: 0x67f3ff, alpha: 0.45 })
      .circle(0, 0, 68)
      .stroke({ width: 1.5, color: 0x22d3ee, alpha: 0.45 })
      .arc(0, 0, 90, 0.2, 2.2)
      .stroke({ width: 2, color: 0xa5f3fc, alpha: 0.7 })
      .arc(0, 0, 44, 3.1, 5.2)
      .stroke({ width: 2, color: 0xa5f3fc, alpha: 0.7 });

    // Surface wave buoyancy zone visual (upper chamber)
    this.waveBuoyancyVisual
      .rect(20, 40, WORLD_W - 40, 380)
      .fill({ color: 0x7dd3fc, alpha: 0.07 })
      .moveTo(20, 420)
      .lineTo(WORLD_W - 20, 420)
      .stroke({ width: 1.5, color: 0xbae6fd, alpha: 0.45 });

    this.environmentLayer.addChild(
      this.chamberBg,
      grid,
      this.waveBuoyancyVisual,
      this.lateralCurrentVisual,
      this.vortexVisual,
      this.jetVisual,
    );

    // Bubble jet visual particles
    for (let i = 0; i < 16; i++) {
      const gfx = new Graphics()
        .circle(0, 0, 2.2 + (i % 3) * 1.1)
        .fill({ color: 0x7dd3fc, alpha: 0.25 })
        .stroke({ width: 1, color: 0xe0f2fe, alpha: 0.55 });
      this.environmentLayer.addChild(gfx);
      this.jetBubbles.push({
        gfx,
        x: 32 + ((i * 19) % 52),
        y: 450 + ((i * 47) % 460),
        speed: 130 + (i % 4) * 35,
        phase: i * 0.7,
      });
    }

    for (const s of this.surfaces) {
      if (s.type === 'BOUNCE_PAD') {
        this.bouncePadVisual
          .roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 11)
          .fill({ color: 0x0d9488, alpha: 0.9 })
          .stroke({ width: 2.5, color: 0x5eead4 });
        this.bouncePadVisual.position.set(s.x + s.w / 2, s.y + s.h / 2);
        this.environmentLayer.addChild(this.bouncePadVisual);
      } else {
        const gfx = new Graphics();
        if (s.type === 'SAFE_STICKY') {
          gfx
            .roundRect(s.x, s.y, s.w, s.h, s.w > 30 && s.h > 30 ? 0 : 6)
            .fill({ color: 0x1c3144 })
            .stroke({ width: 2, color: 0x38bdf8, alpha: 0.5 });
        } else {
          gfx
            .roundRect(s.x, s.y, s.w, s.h, 6)
            .fill({ color: 0x7dd3fc, alpha: 0.24 })
            .stroke({ width: 2, color: 0xe0f2fe, alpha: 0.8 });
        }
        this.environmentLayer.addChild(gfx);
      }

      if (s.label) {
        const lbl = new Text({
          text: s.label,
          style: {
            fontFamily: 'system-ui, sans-serif',
            fontSize: 9,
            fontWeight: '700',
            fill: s.type === 'NON_STICKY' ? 0xe0f2fe : s.type === 'BOUNCE_PAD' ? 0x99f6e4 : 0x7dd3fc,
            letterSpacing: 0.8,
          },
        });
        lbl.anchor.set(0.5);
        if (s.w < 30) {
          lbl.rotation = -Math.PI / 2;
          lbl.position.set(s.x - 10, s.y + s.h / 2);
        } else {
          lbl.position.set(s.x + s.w / 2, s.y + s.h / 2);
        }
        this.environmentLayer.addChild(lbl);
      }
    }

    for (const h of this.hazards) {
      const g = new Graphics();
      const color = h.damageKind === 'electric' ? 0x38bdf8 : 0xf43f5e;
      const core = h.damageKind === 'electric' ? 0xfef08a : 0xfda4af;
      g.circle(0, 0, h.radius + 6)
        .fill({ color: 0xff334b, alpha: 0.18 })
        .circle(0, 0, h.radius)
        .fill({ color: 0x281322 })
        .stroke({ width: 2.5, color })
        .star(0, 0, 6, h.radius * 0.72, h.radius * 0.35)
        .fill({ color: core });
      g.position.set(h.x, h.y);
      this.environmentLayer.addChild(g);
      this.hazardVisuals.push(g);

      const tag = new Text({
        text: h.damageKind === 'electric' ? 'SHOCK' : 'STING',
        style: {
          fontFamily: 'system-ui, sans-serif',
          fontSize: 9,
          fontWeight: '700',
          fill: 0xfca5a5,
        },
      });
      tag.anchor.set(0.5);
      tag.position.set(h.x, h.y + h.radius + 11);
      this.environmentLayer.addChild(tag);
    }

    const shrimpCoords: Vec2[] = [
      { x: 225, y: 690 },
      { x: 145, y: 535 },
      { x: 315, y: 425 },
      { x: 225, y: 195 },
    ];
    for (const pos of shrimpCoords) {
      const gfx = new Graphics()
        .circle(0, 0, 12)
        .fill({ color: 0x3ae8ff, alpha: 0.18 })
        .ellipse(0, 0, 7.5, 4.2)
        .fill({ color: 0xff9e7d })
        .circle(3.5, -1, 1.3)
        .fill({ color: 0x071320 })
        .moveTo(-6, 0)
        .lineTo(-11, -3.5)
        .lineTo(-11, 3.5)
        .closePath()
        .fill({ color: 0xfb7185 });
      gfx.position.set(pos.x, pos.y);
      this.environmentLayer.addChild(gfx);
      this.shrimps.push({
        x: pos.x,
        y: pos.y,
        baseY: pos.y,
        respawnTimer: 0,
        gfx,
      });
    }

    this.worldContainer.addChild(
      this.environmentLayer,
      this.trajectoryGfx,
      this.hero.vfx,
      this.hero.view,
      this.hitboxDebug,
    );
  }

  private applyChamberBiomeBackdrop(): void {
    const grad = this.biomeGradients.get(this.activeBiome);
    if (!grad) return;
    this.chamberBg.clear().rect(0, 0, WORLD_W, CHAMBER_H).fill(grad);
  }

  private buildDarknessOverlay(): void {
    const r = 120;
    const grad = new FillGradient({
      type: 'radial',
      center: { x: 0, y: 0 },
      innerRadius: r * 0.2,
      outerCenter: { x: 0, y: 0 },
      outerRadius: r,
      textureSpace: 'global',
      colorStops: [
        { offset: 0, color: '#03060d00' },
        { offset: 0.68, color: '#03060da6' },
        { offset: 1, color: '#03060df2' },
      ],
    });
    this.darknessRing.circle(0, 0, r).fill(grad);

    this.darknessOuter
      .rect(-2000, -2000, 4000, 4000)
      .fill({ color: '#03060df2' })
      .circle(0, 0, r - 1)
      .cut();

    this.darknessOverlay.addChild(this.darknessOuter, this.darknessRing);
    this.darknessOverlay.visible = false;
  }

  private buildInspectorUI(): void {
    // Top bar above playfield
    const backBtn = this.createPillButton('back', '← MENU', 84, 30, () => {
      this.engine.audio.playSfx('ui_click');
      this.engine.setScene(new StartScreenScene(this.engine));
    });
    backBtn.container.position.set(50, 22);

    const resetBtn = this.createPillButton('reset', 'RESET POZ.', 92, 30, () => {
      this.engine.audio.playSfx('ui_click');
      this.simulatedAimActive = false;
      this.hero.reset(WORLD_W / 2, 956, PHYSICS_CONSTANTS.PLAYER_MAX_HP);
      this.refreshStateHighlights();
    });
    resetBtn.container.position.set(146, 22);

    this.mobileToggleBtn.eventMode = 'static';
    this.mobileToggleBtn.cursor = 'pointer';
    const mobBg = new Graphics()
      .roundRect(-44, -15, 88, 30, 15)
      .fill({ color: 0x0d263b, alpha: 0.92 })
      .stroke({ width: 1.5, color: 0x38bdf8, alpha: 0.8 });
    this.mobileToggleBtn.addChild(mobBg, this.mobileToggleLabel);
    this.mobileToggleBtn.on('pointerdown', (e) => e.stopPropagation());
    this.mobileToggleBtn.on('pointertap', (e) => {
      e.stopPropagation();
      this.engine.audio.playSfx('ui_click');
      this.mobilePanelOpen = !this.mobilePanelOpen;
      this.mobileToggleLabel.text = this.mobilePanelOpen ? 'UKRYJ ▼' : 'PANEL ▲';
      this.positionInspectorPanel();
    });

    this.topBar.addChild(backBtn.container, resetBtn.container, this.mobileToggleBtn);

    // Inspector Panel
    this.inspectorPanel.eventMode = 'static';
    this.inspectorPanel.on('pointerdown', (e) => e.stopPropagation());
    this.inspectorPanel.addChild(this.inspectorBg);

    const headerLbl = new Text({
      text: 'DEV PLAYGROUND • TELEMETRIA',
      style: {
        fontFamily: 'system-ui, sans-serif',
        fontSize: 10,
        fontWeight: '800',
        fill: 0x38bdf8,
        letterSpacing: 1.4,
      },
    });
    headerLbl.position.set(14, 14);
    this.telemetryText.position.set(14, 32);
    this.inspectorPanel.addChild(headerLbl, this.telemetryText);

    // 3 Mode Tabs
    const tabItems: { id: PlaygroundTab; label: string }[] = [
      { id: 'hero', label: 'BOHATER' },
      { id: 'physics', label: 'FIZYKA' },
      { id: 'levels', label: 'POZIOMY' },
    ];
    const tabW = 83;
    tabItems.forEach((t, idx) => {
      const btn = this.createPillButton(`tab_${t.id}`, t.label, tabW, 27, () => {
        this.engine.audio.playSfx('ui_click');
        this.switchTab(t.id);
      });
      btn.container.position.set(14 + tabW / 2 + idx * (tabW + 5), 116);
      this.tabButtons.set(t.id, btn);
      this.inspectorPanel.addChild(btn.container);
    });

    const contentTopY = 142;
    this.tabHeroContainer.position.set(0, contentTopY);
    this.tabPhysicsContainer.position.set(0, contentTopY);
    this.tabLevelsContainer.position.set(0, contentTopY);

    const heroHeight = this.buildHeroTab();
    const physicsHeight = this.buildPhysicsTab();
    const levelsHeight = this.buildLevelsTab();
    const panelTotalH = contentTopY + Math.max(heroHeight, physicsHeight, levelsHeight) + 12;

    this.inspectorBg
      .roundRect(0, 0, PANEL_W, panelTotalH, 14)
      .fill({ color: 0x071524, alpha: 0.94 })
      .stroke({ width: 1.5, color: 0x1e3a5f });

    this.inspectorPanel.addChild(
      this.tabHeroContainer,
      this.tabPhysicsContainer,
      this.tabLevelsContainer,
    );

    this.uiRoot.addChild(this.topBar, this.inspectorPanel, this.helpHintText);
    this.refreshEyeHighlights('auto');
    this.refreshStateHighlights();
  }

  private addTabSection(parent: Container, title: string, y: number): number {
    const lbl = new Text({
      text: title,
      style: {
        fontFamily: 'system-ui, sans-serif',
        fontSize: 10,
        fontWeight: '800',
        fill: 0x38bdf8,
        letterSpacing: 1.3,
      },
    });
    lbl.position.set(14, y);
    parent.addChild(lbl);
    return y + 18;
  }

  private buildHeroTab(): number {
    let y = 0;

    y = this.addTabSection(this.tabHeroContainer, 'STANY ANIMACJI', y);
    const stateCols = 4;
    const stateW = 61;
    const stateH = 26;
    STATE_BUTTONS.forEach((item, idx) => {
      const col = idx % stateCols;
      const row = Math.floor(idx / stateCols);
      const btn = this.createPillButton(item.id, item.label, stateW, stateH, () => {
        this.triggerAnimationState(item.id);
      });
      btn.container.position.set(14 + stateW / 2 + col * (stateW + 5), y + stateH / 2 + row * (stateH + 5));
      this.stateButtons.push(btn);
      this.tabHeroContainer.addChild(btn.container);
    });
    y += Math.ceil(STATE_BUTTONS.length / stateCols) * (stateH + 5) + 8;

    y = this.addTabSection(this.tabHeroContainer, 'EKSPRESJA OCZU', y);
    const eyeCols = 5;
    const eyeW = 49;
    const eyeH = 24;
    EYE_BUTTONS.forEach((item, idx) => {
      const col = idx % eyeCols;
      const row = Math.floor(idx / eyeCols);
      const btn = this.createPillButton(item.id, item.label, eyeW, eyeH, () => {
        this.engine.audio.playSfx('ui_click');
        this.hero.setEyeExpressionOverride(item.id === 'auto' ? null : item.id);
        this.refreshEyeHighlights(item.id);
      });
      btn.container.position.set(14 + eyeW / 2 + col * (eyeW + 4), y + eyeH / 2 + row * (eyeH + 4));
      this.eyeButtons.push(btn);
      this.tabHeroContainer.addChild(btn.container);
    });
    y += Math.ceil(EYE_BUTTONS.length / eyeCols) * (eyeH + 4) + 8;

    y = this.addTabSection(this.tabHeroContainer, 'ATRAMENT (DIEGETIC UI)', y);
    const inkOptions: { label: string; action: () => void }[] = [
      { label: '100%', action: () => this.hero.setInk(100) },
      { label: '50%', action: () => this.hero.setInk(50) },
      { label: '25% !', action: () => this.hero.setInk(25) },
      { label: '0%', action: () => this.hero.setInk(0) },
    ];
    inkOptions.forEach((opt, i) => {
      const w = 48;
      const btn = this.createPillButton(`ink_${opt.label}`, opt.label, w, 25, () => {
        this.engine.audio.playSfx('ui_click');
        this.hero.infiniteInk = false;
        opt.action();
        this.refreshToggleVisuals();
      });
      btn.container.position.set(14 + w / 2 + i * (w + 4), y + 12);
      this.tabHeroContainer.addChild(btn.container);
    });

    const infBtn = this.createPillButton('inf_ink', 'INF', 52, 25, () => {
      this.engine.audio.playSfx('ui_click');
      this.hero.infiniteInk = !this.hero.infiniteInk;
      if (this.hero.infiniteInk) this.hero.setInk(100);
      this.refreshToggleVisuals();
    });
    infBtn.container.position.set(14 + 48 * 4 + 16 + 26, y + 12);
    this.toggleButtons.set('inf_ink', infBtn);
    this.tabHeroContainer.addChild(infBtn.container);
    y += 36;

    y = this.addTabSection(this.tabHeroContainer, 'EFEKTY I WIDOK', y);
    const actions: { key?: string; label: string; fn: () => void }[] = [
      {
        label: 'SHRIMP +45',
        fn: () => {
          this.engine.audio.playSfx('shrimp_pickup');
          this.hero.collectShrimp({
            x: this.hero.body.position.x + 24,
            y: this.hero.body.position.y - 26,
          });
        },
      },
      {
        label: 'BOUNCE',
        fn: () => {
          this.simulatedAimActive = false;
          this.hero.handleSurfaceHit({
            type: 'BOUNCE_PAD',
            contactPoint: { x: this.hero.body.position.x, y: this.hero.body.position.y + 16 },
            normal: { x: 0, y: -1 },
            bounceImpulse: 740,
          });
        },
      },
      {
        label: 'ELECTRIC',
        fn: () => {
          this.simulatedAimActive = false;
          this.hero.invulnerabilityTimer = 0;
          this.hero.applyDamage({ x: -0.6, y: -0.8 }, 'electric');
          this.engine.camera.addShake(8);
        },
      },
      {
        key: 'hitbox',
        label: 'HITBOXY',
        fn: () => {
          this.showHitboxes = !this.showHitboxes;
        },
      },
      {
        key: 'trench',
        label: 'CIEMNOŚĆ',
        fn: () => {
          this.trenchDarkness = !this.trenchDarkness;
          this.hero.view.setAmbientDarkness(this.trenchDarkness ? 1 : 0.25);
        },
      },
      {
        key: 'zoom',
        label: 'ZOOM 2X',
        fn: () => {
          this.zoom2x = !this.zoom2x;
          this.zoomTween?.kill();
          this.zoomTween = gsap.to(this, {
            cameraZoom: this.zoom2x ? 2.0 : 1.0,
            duration: 0.35,
            ease: 'power2.out',
          });
        },
      },
    ];
    actions.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const w = 126;
      const btn = this.createPillButton(item.key ?? `act_${idx}`, item.label, w, 25, () => {
        this.engine.audio.playSfx('ui_click');
        item.fn();
        this.refreshToggleVisuals();
      });
      btn.container.position.set(14 + w / 2 + col * (w + 6), y + 12 + row * 30);
      if (item.key) this.toggleButtons.set(item.key, btn);
      this.tabHeroContainer.addChild(btn.container);
    });
    y += 94;

    return y;
  }

  private buildPhysicsTab(): number {
    let y = 0;

    y = this.addTabSection(this.tabPhysicsContainer, 'POLA SIŁ (FORCE ZONES)', y);
    const zoneToggles: { key: string; label: string; fn: () => void }[] = [
      {
        key: 'jet',
        label: 'PRĄD BĄBLI',
        fn: () => {
          this.jetZoneActive = !this.jetZoneActive;
          this.syncForceZones();
        },
      },
      {
        key: 'lateral',
        label: 'PRĄD BOCZNY',
        fn: () => {
          this.lateralCurrentActive = !this.lateralCurrentActive;
          this.syncForceZones();
        },
      },
      {
        key: 'vortex',
        label: 'WIR WODNY',
        fn: () => {
          this.vortexZoneActive = !this.vortexZoneActive;
          this.syncForceZones();
        },
      },
      {
        key: 'wave',
        label: 'WYPORNOŚĆ FAL',
        fn: () => {
          this.waveBuoyancyActive = !this.waveBuoyancyActive;
          this.syncForceZones();
        },
      },
    ];
    zoneToggles.forEach((z, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const w = 126;
      const btn = this.createPillButton(z.key, z.label, w, 27, () => {
        this.engine.audio.playSfx('ui_click');
        z.fn();
        this.refreshToggleVisuals();
      });
      btn.container.position.set(14 + w / 2 + col * (w + 6), y + 13 + row * 32);
      this.toggleButtons.set(z.key, btn);
      this.tabPhysicsContainer.addChild(btn.container);
    });
    y += 72;

    y = this.addTabSection(this.tabPhysicsContainer, 'PRESETY FIZYKI (GRAWITACJA/OPÓR)', y);
    const presets: { id: PhysicsPresetId; label: string }[] = [
      { id: 'standard', label: 'STANDARD' },
      { id: 'heavy', label: 'CIĘŻKA WODA' },
      { id: 'low_drag', label: 'NISKI OPÓR' },
      { id: 'low_grav', label: 'NISKA GRAW.' },
    ];
    presets.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const w = 126;
      const btn = this.createPillButton(`phys_${p.id}`, p.label, w, 27, () => {
        this.engine.audio.playSfx('ui_click');
        this.applyPhysicsPreset(p.id);
      });
      btn.container.position.set(14 + w / 2 + col * (w + 6), y + 13 + row * 32);
      this.physicsPresetButtons.set(p.id, btn);
      this.tabPhysicsContainer.addChild(btn.container);
    });
    y += 72;

    y = this.addTabSection(this.tabPhysicsContainer, 'MNOŻNIK PRĘDKOŚCI BOHATERA', y);
    const speeds = [0.6, 1.0, 1.5];
    const sw = 83;
    speeds.forEach((mult, idx) => {
      const btn = this.createPillButton(`spd_${mult}`, `${mult.toFixed(1)}x`, sw, 26, () => {
        this.engine.audio.playSfx('ui_click');
        this.hero.body.speedMultiplier = mult;
        this.refreshToggleVisuals();
      });
      btn.container.position.set(14 + sw / 2 + idx * (sw + 5), y + 13);
      this.speedButtons.set(mult, btn);
      this.tabPhysicsContainer.addChild(btn.container);
    });
    y += 38;

    const resetPhysBtn = this.createPillButton('reset_phys', 'RESET FIZYKI I STREF', 258, 28, () => {
      this.engine.audio.playSfx('ui_click');
      this.jetZoneActive = true;
      this.lateralCurrentActive = false;
      this.vortexZoneActive = false;
      this.waveBuoyancyActive = false;
      this.hero.body.speedMultiplier = 1;
      this.applyPhysicsPreset('standard');
      this.syncForceZones();
      this.refreshToggleVisuals();
    });
    resetPhysBtn.container.position.set(14 + 129, y + 14);
    this.tabPhysicsContainer.addChild(resetPhysBtn.container);
    y += 36;

    y = this.addTabSection(this.tabPhysicsContainer, 'PRZESZKODY ETAPU 1 (TEST)', y);
    const labToggles: { key: string; label: string; fn: () => void }[] = [
      {
        key: 'lab_net',
        label: 'SIATKA (L1)',
        fn: () => {
          this.labNetActive = !this.labNetActive;
          this.syncLabTestEntities();
        },
      },
      {
        key: 'lab_cable',
        label: 'KABEL HV (L1)',
        fn: () => {
          this.labCableActive = !this.labCableActive;
          this.syncLabTestEntities();
        },
      },
      {
        key: 'lab_pjet',
        label: 'DYSZA PULS.',
        fn: () => {
          this.labPulseJetActive = !this.labPulseJetActive;
          this.syncLabTestEntities();
        },
      },
      {
        key: 'lab_memb',
        label: 'MEMBRANA 45°',
        fn: () => {
          this.labMembraneActive = !this.labMembraneActive;
          this.syncLabTestEntities();
        },
      },
    ];
    labToggles.forEach((t, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const w = 126;
      const btn = this.createPillButton(t.key, t.label, w, 27, () => {
        this.engine.audio.playSfx('ui_click');
        t.fn();
        this.refreshToggleVisuals();
      });
      btn.container.position.set(14 + w / 2 + col * (w + 6), y + 13 + row * 32);
      this.toggleButtons.set(t.key, btn);
      this.tabPhysicsContainer.addChild(btn.container);
    });
    y += 72;

    return y;
  }

  private buildLevelsTab(): number {
    let y = 0;

    y = this.addTabSection(this.tabLevelsContainer, 'BIOM W KOMORZE TESTÓW', y);
    (Object.keys(BIOME_COLORS) as BiomeId[]).forEach((id, idx) => {
      const btn = this.createPillButton(`biome_${id}`, BIOME_COLORS[id].label, 258, 27, () => {
        this.engine.audio.playSfx('ui_click');
        this.applyBiomePreset(id);
      });
      btn.container.position.set(14 + 129, y + 14 + idx * 32);
      this.biomeButtons.set(id, btn);
      this.tabLevelsContainer.addChild(btn.container);
    });
    y += 136;

    y = this.addTabSection(this.tabLevelsContainer, 'OTWÓRZ SCENĘ POZIOMU (LEVEL JUMP)', y);
    LEVEL_ORDER.forEach((meta, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const w = 126;
      const shortName = `ETAP ${idx + 1}: ${meta.startDepthMeters}m`;
      const btn = this.createPillButton(`jump_${meta.id}`, shortName, w, 28, () => {
        this.engine.audio.playSfx('ui_click');
        const scene = this.engine.levels.createLevelScene(meta.id, this.engine);
        this.engine.setScene(scene);
      });
      btn.container.position.set(14 + w / 2 + col * (w + 6), y + 14 + row * 33);
      this.tabLevelsContainer.addChild(btn.container);
    });
    y += 74;

    const menuBtn = this.createPillButton('levels_menu', '← WRÓĆ DO EKRANU STARTOWEGO', 258, 28, () => {
      this.engine.audio.playSfx('ui_click');
      this.engine.setScene(new StartScreenScene(this.engine));
    });
    menuBtn.container.position.set(14 + 129, y + 14);
    this.tabLevelsContainer.addChild(menuBtn.container);
    y += 36;

    return y;
  }

  private switchTab(tab: PlaygroundTab): void {
    this.activeTab = tab;
    this.tabHeroContainer.visible = tab === 'hero';
    this.tabPhysicsContainer.visible = tab === 'physics';
    this.tabLevelsContainer.visible = tab === 'levels';
    this.refreshToggleVisuals();
  }

  private applyPhysicsPreset(preset: PhysicsPresetId): void {
    this.activePhysicsPreset = preset;
    switch (preset) {
      case 'standard':
        this.engine.physics.resetTuning();
        break;
      case 'heavy':
        this.engine.physics.setTuning({
          gravityWater: 640,
          dragX: 2.6,
          dragY: 2.2,
          maxSpeed: 1050,
        });
        break;
      case 'low_drag':
        this.engine.physics.setTuning({
          gravityWater: 280,
          dragX: 0.6,
          dragY: 0.5,
          maxSpeed: 1450,
        });
        break;
      case 'low_grav':
        this.engine.physics.setTuning({
          gravityWater: 160,
          dragX: 1.4,
          dragY: 1.1,
          maxSpeed: 1250,
        });
        break;
    }
    this.refreshToggleVisuals();
  }

  private applyBiomePreset(biome: BiomeId): void {
    this.activeBiome = biome;
    this.applyChamberBiomeBackdrop();

    if (biome === 'level1-laboratorium') {
      this.trenchDarkness = false;
      this.jetZoneActive = true;
      this.lateralCurrentActive = false;
      this.vortexZoneActive = false;
      this.waveBuoyancyActive = false;
      this.applyPhysicsPreset('standard');
    } else if (biome === 'level2-row-oceaniczny') {
      this.trenchDarkness = true;
      this.jetZoneActive = false;
      this.lateralCurrentActive = false;
      this.vortexZoneActive = false;
      this.waveBuoyancyActive = false;
      this.applyPhysicsPreset('standard');
    } else if (biome === 'level3-rafa') {
      this.trenchDarkness = false;
      this.jetZoneActive = false;
      this.lateralCurrentActive = true;
      this.vortexZoneActive = true;
      this.waveBuoyancyActive = false;
      this.applyPhysicsPreset('standard');
    } else {
      this.trenchDarkness = false;
      this.jetZoneActive = false;
      this.lateralCurrentActive = false;
      this.vortexZoneActive = false;
      this.waveBuoyancyActive = true;
      this.applyPhysicsPreset('low_grav');
    }

    this.hero.view.setAmbientDarkness(this.trenchDarkness ? 1 : 0.25);
    this.syncForceZones();
    this.refreshToggleVisuals();
  }

  private createPillButton(
    id: string,
    labelText: string,
    w: number,
    h: number,
    onTap: () => void,
  ): ButtonRef {
    const container = new Container();
    container.eventMode = 'static';
    container.cursor = 'pointer';

    const bg = new Graphics();
    const label = new Text({
      text: labelText,
      style: {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 10.5,
        fontWeight: '700',
        fill: 0xe2e8f0,
      },
    });
    label.anchor.set(0.5);

    const ref: ButtonRef = {
      id,
      container,
      bg,
      label,
      w,
      h,
      setActive: (active: boolean) => {
        bg.clear()
          .roundRect(-w / 2, -h / 2, w, h, 8)
          .fill({ color: active ? 0x0ea5e9 : 0x0f253a, alpha: active ? 0.95 : 0.88 })
          .stroke({ width: active ? 1.8 : 1, color: active ? 0x67f3ff : 0x2a455e });
        label.style.fill = active ? 0x04111e : 0xcbd5e1;
      },
    };
    ref.setActive?.(false);

    container.addChild(bg, label);
    container.on('pointerdown', (e) => {
      e.stopPropagation();
      gsap.to(container.scale, { x: 0.94, y: 0.94, duration: 0.08 });
    });
    container.on('pointerup', () => {
      gsap.to(container.scale, { x: 1, y: 1, duration: 0.12 });
    });
    container.on('pointerupoutside', () => {
      gsap.to(container.scale, { x: 1, y: 1, duration: 0.12 });
    });
    container.on('pointertap', (e) => {
      e.stopPropagation();
      onTap();
    });

    return ref;
  }

  private triggerAnimationState(state: HeroAnimationState): void {
    this.engine.audio.playSfx('ui_click');
    this.simulatedAimActive = false;

    switch (state) {
      case 'IDLE_TANK':
        this.hero.body.velocity.x = 0;
        this.hero.body.velocity.y = 0;
        this.hero.setAnimationOverride('IDLE_TANK');
        break;
      case 'ATTACHED':
        this.hero.setAnimationOverride(null);
        this.hero.body.state = 'ATTACHED';
        this.hero.body.velocity.x = 0;
        this.hero.body.velocity.y = 0;
        this.hero.body.surfaceNormal = { x: 0, y: -1 };
        this.hero.setPosition(this.hero.body.position.x, Math.min(this.hero.body.position.y, 958));
        this.hero.view.playAttachSquash();
        break;
      case 'AIMING':
        this.hero.setAnimationOverride(null);
        this.simulatedAimActive = true;
        this.hero.beginAim(200, 300, this.viewportW);
        this.hero.updateAim(240, 415);
        break;
      case 'SWIMMING':
        this.hero.setAnimationOverride(null);
        this.hero.tryLaunch({
          isActive: true,
          isWithinDeadzone: false,
          power: 0.8,
          direction: { x: 0.18, y: -0.98 },
          launchVelocity: { x: 145, y: -790 },
          inkCost: 0,
          isAngleClamped: false,
        });
        break;
      case 'HURT_KNOCKBACK':
        this.hero.invulnerabilityTimer = 0;
        this.hero.applyDamage({ x: -0.5, y: -0.86 }, 'generic');
        this.engine.camera.addShake(7);
        break;
      case 'TRAPPED_IN_NET':
        this.hero.setAnimationOverride('TRAPPED_IN_NET');
        this.hero.struggleInNet();
        break;
      case 'FINALE':
        this.hero.setAnimationOverride('FINALE');
        break;
    }

    this.refreshStateHighlights();
  }

  private refreshStateHighlights(): void {
    const active = this.hero.getSnapshot().animationState;
    for (const btn of this.stateButtons) {
      btn.setActive?.(btn.id === active);
    }
  }

  private refreshEyeHighlights(activeId: string): void {
    for (const btn of this.eyeButtons) {
      btn.setActive?.(btn.id === activeId);
    }
  }

  private refreshToggleVisuals(): void {
    for (const [id, btn] of this.tabButtons) {
      btn.setActive?.(id === this.activeTab);
    }
    this.toggleButtons.get('hitbox')?.setActive?.(this.showHitboxes);
    this.toggleButtons.get('trench')?.setActive?.(this.trenchDarkness);
    this.toggleButtons.get('zoom')?.setActive?.(this.zoom2x);
    this.toggleButtons.get('inf_ink')?.setActive?.(this.hero.infiniteInk);

    this.toggleButtons.get('jet')?.setActive?.(this.jetZoneActive);
    this.toggleButtons.get('lateral')?.setActive?.(this.lateralCurrentActive);
    this.toggleButtons.get('vortex')?.setActive?.(this.vortexZoneActive);
    this.toggleButtons.get('wave')?.setActive?.(this.waveBuoyancyActive);
    this.toggleButtons.get('lab_net')?.setActive?.(this.labNetActive);
    this.toggleButtons.get('lab_cable')?.setActive?.(this.labCableActive);
    this.toggleButtons.get('lab_pjet')?.setActive?.(this.labPulseJetActive);
    this.toggleButtons.get('lab_memb')?.setActive?.(this.labMembraneActive);

    for (const [id, btn] of this.physicsPresetButtons) {
      btn.setActive?.(id === this.activePhysicsPreset);
    }
    for (const [mult, btn] of this.speedButtons) {
      btn.setActive?.(Math.abs(this.hero.body.speedMultiplier - mult) < 0.05);
    }
    for (const [id, btn] of this.biomeButtons) {
      btn.setActive?.(id === this.activeBiome);
    }
  }

  private handlePointerDown = (e: { global: { x: number; y: number } }): void => {
    if (
      e.global.x < this.viewportX ||
      e.global.x > this.viewportX + this.viewportW ||
      e.global.y < this.viewportY ||
      e.global.y > this.viewportY + this.viewportH
    ) {
      return;
    }

    if (this.simulatedAimActive) {
      this.simulatedAimActive = false;
      this.hero.cancelAim();
    }

    const override = this.hero.getAnimationOverride();
    if (override === 'IDLE_TANK' || override === 'FINALE') {
      this.hero.view.lookAtGlobal(e.global.x, e.global.y);
      return;
    }

    this.pointerDragStartGlobal = { x: e.global.x, y: e.global.y };
    this.pointerDragCurrentGlobal = { x: e.global.x, y: e.global.y };
    this.hero.beginAim(e.global.x, e.global.y, this.viewportW);
  };

  private handlePointerMove = (e: { global: { x: number; y: number } }): void => {
    const override = this.hero.getAnimationOverride();
    if (override === 'IDLE_TANK' || override === 'FINALE') {
      this.hero.view.lookAtGlobal(e.global.x, e.global.y);
      return;
    }

    if (!this.pointerDragStartGlobal) return;
    this.pointerDragCurrentGlobal = { x: e.global.x, y: e.global.y };
    this.hero.updateAim(e.global.x, e.global.y);
  };

  private handlePointerUp = (): void => {
    if (!this.pointerDragStartGlobal) return;
    this.pointerDragStartGlobal = null;
    this.pointerDragCurrentGlobal = null;

    if (this.hero.releaseAim()) {
      this.refreshStateHighlights();
    }
  };

  private resolveCollisions(): void {
    const pos = this.hero.body.position;
    const r = this.hero.body.radius;

    const hurtR = PHYSICS_CONSTANTS.PLAYER_HURTBOX_R;
    for (const h of this.hazards) {
      const dx = pos.x - h.x;
      const dy = pos.y - h.y;
      const minDist = hurtR + h.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq) || 1;
        this.hero.applyDamage({ x: dx / dist, y: dy / dist }, h.damageKind);
        this.refreshStateHighlights();
      }
    }

    if (this.labNetActive && this.labNetEntity) {
      this.labNetEntity.resolveCollision(this.hero);
    }
    if (this.labCableActive && this.labCableEntity) {
      this.labCableEntity.checkAndResolveCollision(this.hero);
    }
    if (this.labMembraneActive && this.labMembraneEntity) {
      this.labMembraneEntity.checkAndResolveCollision(this.hero);
    }

    if (this.hero.body.state === 'ATTACHED') return;

    for (const s of this.surfaces) {
      const closestX = Math.max(s.x, Math.min(pos.x, s.x + s.w));
      const closestY = Math.max(s.y, Math.min(pos.y, s.y + s.h));
      const dx = pos.x - closestX;
      const dy = pos.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= r * r) continue;

      let nx = 0;
      let ny = -1;
      let overlap = 0;

      if (distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        nx = dx / dist;
        ny = dy / dist;
        overlap = r - dist;
      } else {
        const toLeft = Math.abs(pos.x - s.x);
        const toRight = Math.abs(s.x + s.w - pos.x);
        const toTop = Math.abs(pos.y - s.y);
        const toBottom = Math.abs(s.y + s.h - pos.y);
        const minPen = Math.min(toLeft, toRight, toTop, toBottom);
        if (minPen === toTop) {
          nx = 0;
          ny = -1;
          overlap = r + toTop;
        } else if (minPen === toBottom) {
          nx = 0;
          ny = 1;
          overlap = r + toBottom;
        } else if (minPen === toLeft) {
          nx = -1;
          ny = 0;
          overlap = r + toLeft;
        } else {
          nx = 1;
          ny = 0;
          overlap = r + toRight;
        }
      }

      pos.x += nx * overlap;
      pos.y += ny * overlap;

      const hit = this.hero.handleSurfaceHit({
        type: s.type,
        contactPoint: { x: closestX, y: closestY },
        normal: { x: nx, y: ny },
        bounceImpulse: s.bounceImpulse,
      });

      if (hit) {
        if (s.type === 'BOUNCE_PAD') {
          gsap.fromTo(
            this.bouncePadVisual.scale,
            { x: 1.16, y: 0.72 },
            { x: 1, y: 1, duration: 0.28, ease: 'elastic.out(1, 0.45)' },
          );
        }
        this.refreshStateHighlights();
        if (s.type === 'SAFE_STICKY') break;
      }
    }
  }

  private checkShrimpPickups(): void {
    const pos = this.hero.body.position;
    const pickupDist = PHYSICS_CONSTANTS.PLAYER_PICKUP_R + 8;

    for (const s of this.shrimps) {
      if (s.respawnTimer > 0) continue;
      const dx = pos.x - s.x;
      const dy = pos.y - s.y;
      if (dx * dx + dy * dy <= pickupDist * pickupDist) {
        s.respawnTimer = 2.2;
        s.gfx.visible = false;
        this.hero.collectShrimp({ x: s.x, y: s.y });
      }
    }
  }

  private updateChamberAnimations(dt: number): void {
    for (const s of this.shrimps) {
      if (s.respawnTimer > 0) {
        s.respawnTimer -= dt;
        if (s.respawnTimer <= 0) {
          s.respawnTimer = 0;
          s.gfx.visible = true;
          gsap.fromTo(s.gfx.scale, { x: 0.2, y: 0.2 }, { x: 1, y: 1, duration: 0.25, ease: 'back.out(2)' });
        }
      } else {
        s.y = s.baseY + Math.sin(this.elapsed * 3.2 + s.x) * 5;
        s.gfx.position.set(s.x, s.y);
      }
    }

    for (let i = 0; i < this.hazardVisuals.length; i++) {
      const h = this.hazardVisuals[i];
      h.rotation += dt * (i === 0 ? 1.8 : -0.9);
      h.scale.set(1 + Math.sin(this.elapsed * 5 + i) * 0.06);
    }

    // Force zone visuals
    this.lateralCurrentVisual.visible = this.lateralCurrentActive;
    this.vortexVisual.visible = this.vortexZoneActive;
    if (this.vortexZoneActive) {
      this.vortexVisual.rotation += dt * 2.4;
    }
    this.waveBuoyancyVisual.visible = this.waveBuoyancyActive;
    if (this.waveBuoyancyActive) {
      this.waveBuoyancyVisual.alpha = 0.75 + Math.sin(this.elapsed * 2.3) * 0.25;
    }

    this.jetVisual.clear();
    if (this.jetZoneActive) {
      this.jetVisual
        .rect(24, 440, 68, 480)
        .fill({ color: 0x38bdf8, alpha: 0.07 })
        .moveTo(24, 440)
        .lineTo(24, 920)
        .moveTo(92, 440)
        .lineTo(92, 920)
        .stroke({ width: 1, color: 0x38bdf8, alpha: 0.28 });

      for (const b of this.jetBubbles) {
        b.gfx.visible = true;
        b.y -= b.speed * dt;
        if (b.y < 445) b.y = 915;
        b.gfx.position.set(b.x + Math.sin(this.elapsed * 4 + b.phase) * 5, b.y);
      }
    } else {
      for (const b of this.jetBubbles) b.gfx.visible = false;
    }
  }

  private updateDarknessOverlay(): void {
    if (!this.trenchDarkness) {
      this.darknessOverlay.visible = false;
      return;
    }

    this.darknessOverlay.visible = true;
    const heroScreenX =
      this.worldContainer.x + this.hero.body.position.x * this.worldContainer.scale.x;
    const heroScreenY =
      this.worldContainer.y + this.hero.body.position.y * this.worldContainer.scale.y;

    const inkRatio = this.hero.maxInk > 0 ? this.hero.ink / this.hero.maxInk : 1;
    const lightRadius = (85 + inkRatio * 95) * this.worldContainer.scale.x;

    this.darknessOverlay.position.set(heroScreenX, heroScreenY);
    this.darknessOverlay.scale.set(lightRadius / 120);
  }

  private drawAimGuides(): void {
    this.trajectoryGfx.clear();
    this.dragGfx.clear();

    const aim = this.hero.getAimState();
    if (!aim.isActive || aim.isWithinDeadzone) return;

    const hasInk = this.hero.infiniteInk || this.hero.ink > 0.01;
    const dotColor = !hasInk
      ? 0xef4444
      : this.hero.getInkTier() === 'low'
        ? 0xfbbf24
        : 0x67f3ff;

    const dots = this.hero.predictTrajectory(this.engine.physics, aim, 9, 0.05);
    for (let i = 0; i < dots.length; i++) {
      const alpha = (1 - i / (dots.length + 1)) * 0.9;
      const radius = 3.6 - i * 0.24;
      this.trajectoryGfx
        .circle(dots[i].x, dots[i].y, Math.max(1.6, radius))
        .fill({ color: dotColor, alpha });
    }

    if (this.pointerDragStartGlobal && this.pointerDragCurrentGlobal) {
      const sx = this.pointerDragStartGlobal.x - this.viewportX;
      const sy = this.pointerDragStartGlobal.y - this.viewportY;
      const cx = this.pointerDragCurrentGlobal.x - this.viewportX;
      const cy = this.pointerDragCurrentGlobal.y - this.viewportY;

      this.dragGfx
        .circle(sx, sy, 14)
        .stroke({ width: 1.5, color: dotColor, alpha: 0.55 })
        .moveTo(sx, sy)
        .lineTo(cx, cy)
        .stroke({ width: 2, color: dotColor, alpha: 0.7 })
        .circle(cx, cy, 7)
        .fill({ color: dotColor, alpha: 0.5 });
    }
  }

  private refreshTelemetry(force: boolean): void {
    const snap = this.hero.getSnapshot();
    const tuning = this.engine.physics.getTuning();
    const envF = this.engine.physics.computeEnvironmentForce(this.hero.body);
    const txt = [
      `STAN: ${snap.animationState} (${snap.physicsState})`,
      `OCZY: ${snap.eyeExpression}   HP: ${snap.hp}/${snap.maxHp}   INK: ${Math.round(snap.ink)}/${snap.maxInk}${this.hero.infiniteInk ? '∞' : ''}`,
      `VEL: (${Math.round(snap.velocity.x)}, ${Math.round(snap.velocity.y)})  SPD: ${this.hero.body.speedMultiplier.toFixed(1)}x`,
      `G:${tuning.gravityWater} D:${tuning.dragX}/${tuning.dragY} F_env:(${Math.round(envF.x)},${Math.round(envF.y)})`,
    ].join('\n');

    if (force || txt !== this.lastTelemetryString) {
      this.lastTelemetryString = txt;
      this.telemetryText.text = txt;
    }
  }

  private layout(width: number, height: number): void {
    this.hitRect.width = width;
    this.hitRect.height = height;

    this.bgLayer
      .clear()
      .rect(0, 0, width, height)
      .fill({ color: 0x030a14 });

    this.isWideLayout = width >= WORLD_W + PANEL_W + 48;

    if (this.isWideLayout) {
      const totalW = WORLD_W + PANEL_W + 24;
      const startX = (width - totalW) / 2;
      this.viewportX = startX;
      this.viewportY = 48;
      this.viewportW = WORLD_W;
      this.viewportH = Math.max(360, height - 80);
    } else {
      this.viewportW = Math.min(WORLD_W, width);
      this.viewportX = (width - this.viewportW) / 2;
      this.viewportY = 46;
      this.viewportH = Math.max(300, height - 74);
    }

    this.playViewport.position.set(this.viewportX, this.viewportY);
    this.playMask
      .clear()
      .rect(this.viewportX, this.viewportY, this.viewportW, this.viewportH)
      .fill({ color: 0xffffff });

    this.chamberBorder
      .clear()
      .rect(this.viewportX, this.viewportY, this.viewportW, this.viewportH)
      .stroke({ width: 2, color: 0x1e3a5f });

    this.topBar.position.set(this.viewportX, 2);
    this.mobileToggleBtn.visible = !this.isWideLayout;
    this.mobileToggleBtn.position.set(this.viewportW - 52, 22);

    this.helpHintText.position.set(
      this.viewportX + this.viewportW / 2,
      this.isWideLayout ? height - 16 : height - 14,
    );
    this.helpHintText.visible = width >= 400;

    this.positionInspectorPanel(width, height);
  }

  private positionInspectorPanel(
    width = this.engine.app.screen.width,
    height = this.engine.app.screen.height,
  ): void {
    const panelH = this.inspectorBg.height || 460;

    if (this.isWideLayout) {
      this.inspectorPanel.visible = true;
      this.inspectorPanel.scale.set(1);
      this.inspectorPanel.position.set(
        this.viewportX + this.viewportW + 24,
        Math.max(16, (height - panelH) / 2),
      );
    } else {
      this.inspectorPanel.visible = this.mobilePanelOpen;
      const scale = Math.min(1, (width - 20) / PANEL_W);
      this.inspectorPanel.scale.set(scale);
      this.inspectorPanel.position.set(
        (width - PANEL_W * scale) / 2,
        Math.max(48, height - panelH * scale - 28),
      );
    }
  }
}
