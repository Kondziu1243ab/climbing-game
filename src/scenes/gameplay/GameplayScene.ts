import gsap from 'gsap';
import { Color, Container, FederatedPointerEvent, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import { AnimClock } from '../../anim/AnimClock';
import { prefersReducedMotion } from '../../anim/motion';
import type { MusicTrackId } from '../../audio/types';
import type { Engine } from '../../engine/Engine';
import { Scene, type SceneContext } from '../../engine/Scene';
import { SURFACE_PALETTE, UI_PALETTE } from '../../art/palette';
import { HitFlash } from '../../render/world/HitFlash';
import { PausePanel } from '../../ui/PausePanel';
import { canVibrate, setVibration, vibrate, vibrationEnabled } from '../../engine/haptics';
import type { QualityId } from '../../art/quality';
import { TrajectoryArt } from '../../render/world/TrajectoryArt';
import type { TipIllustration } from '../../ui/TipBubble';
import { SectionCard, ToastStack, type ToastIcon } from '../../ui/Toasts';
import { jetForce } from '../../physics/PhysicsWorld';
import { WorldVfx } from '../../vfx/WorldVfx';
import { HeroFx } from '../../render/hero/HeroFx';
import { PlayerView } from '../../render/hero/PlayerView';
import type { RespawnPoint } from '../../game/level/checkpoints';
import { GameplayRuntime, type FailReason, type LaunchOutcome } from '../../game/GameplayRuntime';
import type { LevelDef } from '../../game/level/LevelDef';
import { HazardSoundTracker } from '../../game/hazardSounds';
import type { ScriptAction } from '../../game/script/LevelScript';
import { t } from '../../i18n';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { maxDragPx } from '../../physics/slingshot';
import type { Collider, ContactEvent, Vec2 } from '../../physics/types';
import { Hud } from '../../ui/Hud';
import { PillButton } from '../../ui/PillButton';
import { TrajectoryDots } from '../../render/world/TrajectoryDots';
import { BlackoutOverlay } from '../../render/world/BlackoutOverlay';
import { TipBubble } from '../../ui/TipBubble';
import { ChaseView } from '../../render/world/ChaseView';
import { DebugOverlay } from '../../devtools/DebugOverlay';
import { DoorsView, type DoorArt } from '../../render/world/DoorsView';
import { GreyboxWorldView } from '../../render/world/GreyboxWorldView';
import { LabHazardsView } from '../../render/world/HazardsGreyboxView';
import type { HazardArt, HazardKind } from '../../render/contracts/hazardArt';
import type { SurfacesArt } from '../../render/contracts/surfacesArt';
import { ViewSlots } from '../../render/looks/viewSlots';
import { ALL_WORLD, visibleBand, type WorldBand } from '../../render/looks/worldBand';
import type { ViewMode } from '../../engine/viewMode';
import { ChaseArtView } from '../../render/world/ChaseArtView';
import { UI_FONT } from '../../app/fonts';

const FONT_FAMILY = UI_FONT;
/** Extra world pixels shown on each side so the side walls are visible. */
const SIDE_MARGIN = 16;
/** World height that always fits on screen (smaller screens zoom out). */
const MIN_VISIBLE_WORLD_H = 760;
/** During the chase the screen bottom never shows more than this below the cut-off line. */
const CHASE_CAMERA_MARGIN = 80;
/**
 * During the chase the player sits higher on screen (playtest: "I never saw the bulkheads"):
 * more of the shaft below is shown, so the closing doors and their glow stay in view.
 */
const CHASE_PLAYER_SCREEN_Y = 0.48;
/** How fast the framing moves to / from the chase layout (1/s). */
const CHASE_FRAME_RATE = 1.6;
/** Start menu close-up (O8): extra zoom and where the floor sits on screen (fraction of height). */
const MENU_ZOOM = 1.5;
const MENU_FLOOR_Y = 0.74;
/** How long a failure message stays (s): through the restart, long enough to read. */
export const FAIL_MESSAGE_S = 2.8;
/** Impact speed (px/s) from which glass makes Oktuś flinch and leaves suction marks. */
const GLASS_REACT_SPEED = 160;
/** How long the hero sinks and fades after a failure (the runtime restarts after ~1.1 s). */
const FAIL_ANIM_S = 1;
/** The eyes follow the last touch / pointer this long after it moved (idle, not aiming). */
const POINTER_LOOK_S = 1.6;
const NO_HAZARD_KINDS: ReadonlySet<HazardKind> = new Set();

export interface GameplaySceneConfig {
  level: LevelDef;
  musicTrack: MusicTrackId;
  onBack: () => void;
  /** Background gradient (top, bottom). */
  background?: [number, number];
  /** Graphic mode to start in; default: the player's setting (`Engine.getViewMode`). */
  viewMode?: ViewMode;
  /** After a failure wait for the player (a failure screen calls `retry`) instead of restarting by itself. */
  holdOnFail?: boolean;
}

type AimPreview = ReturnType<GameplayRuntime['aimPreview']>;

/**
 * Base scene for anything playable (levels and the physics sandbox). Owns the shared
 * GameplayRuntime and its greybox presentation: world view, player, trajectory, camera, HUD,
 * debug overlay, slingshot input and debug keys. Subclasses add their own UI and react to
 * runtime events through the protected hooks.
 */
export abstract class GameplayScene extends Scene {
  protected readonly engine: Engine;
  protected readonly runtime: GameplayRuntime;
  protected readonly level: LevelDef;
  private readonly config: GameplaySceneConfig;

  /**
   * Clock of every world animation (doors, lights, scientists, zoom, scripted effects). It only runs
   * while the world does, so a freeze-frame tip stops them too. UI animations use GSAP's own clock.
   */
  protected readonly worldClock = new AnimClock();

  // Display
  private readonly bg = new Graphics();
  /** Screen-space layer between the background and the world (station tint, alarm light). */
  protected readonly screenBack = new Container();
  /** Screen-space layer over the world, under the HUD (station light wash, vignette, screen effects). */
  protected readonly screenFront = new Container();
  /** Full-screen black used by the lights flicker and the finale fade. */
  private readonly fade = new Graphics();
  private readonly fadeState = { flicker: 0, fade: 0 };
  private readonly hitFlash: HitFlash;
  private readonly sectionCard = new SectionCard();
  private readonly toasts = new ToastStack();
  /** Camera zoom on top of the fit-to-screen scale (finale zoom-out). */
  private readonly zoomState = { zoom: 1 };
  /** Frame lean of a beat toward the scene's window (world px) and its push-in (L9). */
  private readonly beatCam = { x: 0, y: 0, zoom: 1 };
  /**
   * Start-menu framing (plan 03, O8): at 1 the camera frames the level floor close up under the
   * start menu; tweening it to 0 glides into the normal gameplay camera.
   */
  protected readonly menuCam = { on: 0 };
  private readonly hudBg = new Graphics();
  /**
   * World-space container (scrolls with the camera). A render group: moving or zooming it is one
   * matrix, children are not recomputed. Blend modes do not inherit across the group boundary.
   */
  protected readonly world = new Container({ isRenderGroup: true });
  /** Greybox / art look per slot (key `V`). */
  protected readonly views = new ViewSlots('art');
  /** World Y range on screen (plus a margin) in the current frame: views skip work outside it. */
  protected band: WorldBand = ALL_WORLD;
  /** World-space layer drawn behind the level geometry (backgrounds, scenery). */
  protected readonly worldBack = new Container();
  /** World-space layer drawn above the player (VFX, overlays). */
  protected readonly worldFront = new Container();
  protected readonly worldView: GreyboxWorldView;
  /** Art views of hazard kinds (`useHazardArt`); the greybox keeps drawing the other kinds. */
  private readonly hazardArts: HazardArt[] = [];
  private hazardArtKinds: ReadonlySet<HazardKind> = new Set();
  private readonly hazardArtUnlit = new Container({ label: 'hazards-art' });
  private readonly hazardArtLit = new Container({ label: 'hazards-art-lit' });
  /** Art looks of single doors (`useDoorArt`), drawn above the greybox doors. */
  private readonly doorArts: DoorArt[] = [];
  private readonly doorArtLayer = new Container({ label: 'doors-art' });
  /** Art look of the solids and membranes, if the level has one (`useSurfacesArt`). */
  private surfacesArt: SurfacesArt | null = null;
  private readonly surfacesLayer = new Container({ label: 'surfaces-art' });
  protected readonly labHazards: LabHazardsView;
  /** World-space decorations drawn above the level geometry but under the blackout (lamps on walls). */
  protected readonly worldDecor = new Container();
  /** Script-driven doors (tank lid, shaft bulkhead, valve). */
  protected readonly doorsView: DoorsView;
  /** Phase changes of nearby timed hazards → sound hooks. */
  private readonly hazardSounds: HazardSoundTracker;
  /** Lab blackout: darkness with a light circle around the player; lit hazards stay visible. */
  protected readonly blackout = new BlackoutOverlay(this.worldClock);
  protected readonly chaseView: ChaseView | null;
  private readonly chaseArt: ChaseArtView | null;
  private readonly trajectory = new TrajectoryDots();
  private readonly trajectoryArt: TrajectoryArt;
  protected readonly playerView: PlayerView;
  /** Hero effects in the world (ink cone, bubbles), under the hero. */
  protected readonly heroFx: HeroFx;
  /** World particles (bubbles, ink clouds, steam, sparks): pooled, budget from the quality preset. */
  protected readonly vfx: WorldVfx;
  private readonly pullIndicator = new Graphics();
  protected readonly hud: Hud;
  protected readonly debug = new DebugOverlay();
  /** Screen-space layer for subclass UI (drawn above the HUD). */
  protected readonly ui = new Container();
  /** Freeze-frame tip with a speech bubble (see `showTip`). */
  private readonly tip = new TipBubble();
  private tipTarget: Vec2 | null = null;
  private readonly hintText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '600', fill: 0x94a3b8, align: 'center', wordWrap: true, wordWrapWidth: 340 },
  });
  private readonly messageText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 20, fontWeight: '800', fill: 0xf0f9ff, align: 'center', stroke: { color: 0x020617, width: 4 }, wordWrap: true, wordWrapWidth: 380 },
  });
  private readonly backButton: PillButton;
  /** Pause and settings (O7): opened by the top-left button or Escape. */
  private readonly pausePanel: PausePanel;
  private readonly restartButton: PillButton;
  private readonly hitRect = new Rectangle(0, 0, 1, 1);
  private hintVisible = true;
  /** Time until glass may trigger the bump reaction again (s, world time). */
  private glassCooldown = 0;
  /** 0 = normal framing, 1 = chase framing (player higher on screen). */
  private chaseFrame = 0;
  /** `performance.now()` until which a sticky message (failure) keeps the message line. */
  private stickyMessageUntil = 0;
  /** Last pointer position (global) and how long ago it moved: the idle hero's eyes follow it. */
  private readonly pointerLook = { x: 0, y: 0 };
  private pointerLookAge = Infinity;
  /** Furthest section reached this run (section sting). */
  private furthestSection = -1;

  // Layout
  protected viewWidth = 1;
  protected viewHeight = 1;
  protected worldScale = 1;

  constructor(engine: Engine, config: GameplaySceneConfig) {
    super();
    this.engine = engine;
    this.config = config;
    this.level = config.level;
    this.views.setMode(config.viewMode ?? engine.getViewMode());
    this.playerView = new PlayerView(this.worldClock, engine.textures);
    this.heroFx = new HeroFx(engine.textures);
    this.vfx = new WorldVfx(engine.textures);

    const difficulty = engine.getDifficultyConfig();
    this.runtime = new GameplayRuntime(config.level, {
      time: engine.time,
      getPull: () => engine.input.getPull(),
      getMaxDrag: () => maxDragPx(this.viewWidth),
      maxHp: difficulty.maxHp,
      inkRestoreMultiplier: difficulty.inkRestoreMultiplier,
      hazardSpeedMultiplier: difficulty.hazardSpeedMultiplier,
      chaseSpeedMultiplier: difficulty.chaseSpeedMultiplier,
      failDelayS: config.holdOnFail ? Number.POSITIVE_INFINITY : undefined,
      events: {
        launch: (outcome) => this.handleLaunch(outcome),
        noInk: () => this.handleNoInk(),
        contact: (contact) => this.handleContact(contact),
        attached: (contact) => this.handleAttached(contact),
        hit: (collider) => this.handleHit(collider),
        netBlinded: (net) => {
          this.engine.audio.playSfx('sensor_blind');
          // Ink splashes over the lens (M3).
          if (net.sensorPosition) this.vfx.inkSplash(net.sensorPosition.x, net.sensorPosition.y);
        },
        sensorTripped: (sensor) => {
          this.vfx.inkSplash(sensor.pos.x, sensor.pos.y, 1.6);
          this.handleSensorTripped();
        },
        chaseStarted: () => this.onChaseStarted(),
        chaseStopped: () => this.onChaseStopped(),
        shrimp: () => {
          this.engine.audio.playSfx('shrimp_pickup');
          this.playerView.playInkFlash(0.8);
        },
        fail: (reason) => {
          this.playerView.playFail(FAIL_ANIM_S);
          this.engine.audio.playSfx('fail_sting');
          vibrate([60, 40, 90]);
          this.onFail(reason);
        },
        respawn: (point) => {
          if (this.pausePanel.isOpen) this.closePause();
          this.engine.audio.setMuffle(1);
          this.playerView.reset();
          this.heroFx.clear();
          this.vfx.clear();
          this.surfacesArt?.reset();
          for (const art of this.hazardArts) art.reset();
          this.chaseArt?.reset();
          this.onRespawn(point);
        },
        checkpoint: (index) => this.onCheckpoint(index),
        section: (index) => {
          // A short sting the first time a section is reached (not on restarts or teleports back).
          if (index > this.furthestSection) {
            if (this.furthestSection >= 0) {
              this.engine.audio.playSfx('section_sting');
              const card = this.sectionCardText(index);
              if (card) this.sectionCard.show(card, prefersReducedMotion());
            }
            this.furthestSection = index;
          }
          this.hud.setSection(this.hudSectionLabel(index));
          this.onSection(index);
        },
        finish: () => this.onFinish(),
        scriptAction: (action, instant) => this.handleScriptAction(action, instant),
        scriptReset: () => this.handleScriptReset(),
        complete: () => this.onComplete(),
      },
    });

    this.hud = new Hud(this.runtime.player.maxHp, engine.textures);
    this.worldView = new GreyboxWorldView(
      config.level,
      this.runtime.padColliders,
      this.runtime.pulsing,
      this.runtime.shrimps,
      this.runtime.enemies,
      (_id, index) => `${(index + 1) % 10} · ${this.sectionName(index)}`,
    );
    this.worldView.groupOnline = (group) => !this.runtime.isGroupOffline(group);
    this.labHazards = new LabHazardsView(this.runtime);
    this.doorsView = new DoorsView(config.level.doors ?? [], this.worldClock);
    this.hazardSounds = new HazardSoundTracker(this.runtime);
    this.chaseView = this.runtime.chase ? new ChaseView(this.runtime.chase) : null;
    this.chaseArt = this.runtime.chase
      ? new ChaseArtView(this.runtime.chase, engine.textures, this.vfx, (k) => {
          if (!prefersReducedMotion()) engine.camera.addShake(2 + 4 * k);
        })
      : null;
    this.hitFlash = new HitFlash(engine.textures, this.worldClock);
    this.trajectoryArt = new TrajectoryArt(engine.textures, C.TRAJECTORY_DOTS);
    this.backButton = new PillButton(this.backLabel(), () => this.openPause(), { width: 84, height: 30, fontSize: 11 });
    const quality: QualityId[] = ['auto', 'high', 'low'];
    this.pausePanel = new PausePanel({
      resume: () => this.closePause(),
      mainMenu: () => {
        this.closePause();
        this.handleBack();
      },
      getMusic: () => engine.audio.getSettings().musicVolume,
      setMusic: (v) => engine.audio.setMusicVolume(v),
      getSfx: () => engine.audio.getSettings().sfxVolume,
      setSfx: (v) => engine.audio.setSfxVolume(v),
      getMuted: () => engine.audio.getSettings().muted,
      setMuted: (m) => engine.audio.setMuted(m),
      getVibration: () => (canVibrate() ? vibrationEnabled() : null),
      setVibration: (on) => {
        setVibration(on);
        vibrate(30);
      },
      qualityLabel: () => t(`quality_${engine.getQuality()}`),
      nextQuality: () => engine.setQuality(quality[(quality.indexOf(engine.getQuality()) + 1) % quality.length]),
      graphicsLabel: () => t(this.views.mode === 'art' ? 'graphics_art' : 'graphics_basic'),
      toggleGraphics: () => engine.setViewMode(this.views.toggle()),
    });
    // On phones there is no R key: a way out of any dead end.
    this.restartButton = new PillButton('↻', () => this.runtime.respawn(), { width: 40, height: 30, fontSize: 15 });
  }

  // ---------------------------------------------------------------------------
  // Hooks for subclasses
  // ---------------------------------------------------------------------------

  /** Human-readable name of a section (HUD and world labels). */
  protected abstract sectionName(index: number): string;

  /** Hint at the bottom of the screen (hidden after the first shot, shown again on text changes). */
  protected hintTextFor(): string {
    const keys = this.viewWidth >= 600 ? `\n${this.keysHint()}` : '';
    return `${t(this.engine.input.getAimMode() === 'slingshot' ? 'sandbox_hint_slingshot' : 'sandbox_hint_direct')}${keys}`;
  }

  protected keysHint(): string {
    return t('sandbox_keys');
  }

  /** The top-left button opens the pause panel; its "main menu" leaves through `handleBack`. */
  protected backLabel(): string {
    return `❚❚ ${t('hud_pause')}`;
  }

  protected openPause(): void {
    if (this.pausePanel.isOpen) return;
    this.engine.audio.playSfx('ui_click');
    this.engine.input.cancelDrag();
    this.pausePanel.open();
    this.runtime.paused = true;
    this.engine.audio.setMuffle(0.15);
  }

  protected closePause(): void {
    if (!this.pausePanel.isOpen) return;
    this.engine.audio.playSfx('ui_back');
    this.pausePanel.close();
    // A freeze-frame tip keeps the world paused on its own.
    if (!this.tip.isOpen) this.runtime.paused = false;
    this.engine.audio.setMuffle(1);
  }

  protected onFail(reason: FailReason): void {
    this.showMessage(t(reason === 'caught' ? 'level_fail_caught' : 'sandbox_dead'), 0xfca5a5, FAIL_MESSAGE_S, true);
  }

  /** Text of the section card shown on first reaching section `index` (O3); null = no card. */
  protected sectionCardText(_index: number): string | null {
    return null;
  }

  /** A toast under the HUD (O3): checkpoint, blinded sensor. */
  protected showToast(icon: ToastIcon, text: string, duration?: number): void {
    this.toasts.show(icon, text, prefersReducedMotion(), duration);
  }

  /** The player entered another section (also fired on teleports and respawns). */
  protected onSection(_index: number): void {}

  protected onRespawn(_point: RespawnPoint): void {
    this.hazardSounds.sync();
    this.engine.input.cancelDrag();
    this.engine.camera.snapTo(this.runtime.player.body.position.y);
    this.chaseFrame = this.runtime.chase?.running ? 1 : 0;
  }

  protected onCheckpoint(_index: number): void {}

  protected onFinish(): void {
    const s = this.runtime.player.stats;
    this.showMessage(
      `${t('sandbox_finish')}\n${this.runtime.runTime.toFixed(1)} s • ${s.jumps}× ↑ • ${s.shrimps}× 🦐 • ${s.hits}× ✖`,
      0xfde68a,
      3.5,
    );
  }

  protected onLaunch(_outcome: LaunchOutcome): void {}

  /** Whether entering the scene plays the level's intro cutscene. */
  protected introOnEnter(): boolean {
    return false;
  }

  /** Level-script actions the base scene does not handle itself (station, scientists, hint). */
  protected onScriptAction(_action: ScriptAction, _instant: boolean): void {}

  /** Plays the level's outro cutscene; `false` (the default) falls back to a fade to black. */
  protected playOutro(_duration: number): boolean {
    return false;
  }

  /** A restart is about to replay the script: return script-driven views to the initial look. */
  protected onScriptReset(): void {}

  /** The finale finished (script `complete`). */
  protected onComplete(): void {}

  protected onChaseStarted(): void {
    this.engine.audio.playSfx('bulkhead_slam');
    this.shake(6);
    vibrate(70);
  }

  protected onChaseStopped(): void {}

  /** Turns the lab blackout on or off (flickering lamps unless reduced motion is preferred). */
  protected setBlackout(active: boolean, instant = false): void {
    this.blackout.setActive(active, prefersReducedMotion(), instant);
  }

  /** Called on a press on empty screen space, before the slingshot drag starts. */
  protected onScreenPointerDown(): void {}

  /** Debug key 1–9 / 0. */
  protected teleport(index: number): void {
    this.runtime.teleportToSection(index);
  }

  /** Subclass keys; return true when handled. */
  protected handleExtraKey(_key: string): boolean {
    return false;
  }

  /** Extra line(s) for the debug panel. */
  protected debugExtra(): string {
    const r = this.runtime;
    const chase = r.chase && r.chase.state !== 'idle'
      ? `\nchase     ${r.chase.state}  gap ${r.chase.gap(r.player.body.position.y).toFixed(0)}  v ${r.chase.speed.toFixed(0)}`
      : '';
    const band = `\nband      ${this.band.top.toFixed(0)}..${this.band.bottom.toFixed(0)}  hazards ${this.labHazards.drawnCount}  view ${this.views.mode}`;
    return `section   ${r.sectionIndex + 1}  checkpoint ${r.checkpoints.index + 1}  run ${r.runTime.toFixed(1)} s${r.paused ? '  [PAUSED]' : ''}${chase}${band}`;
  }

  /** Lay out subclass UI; `hudBottom` is the screen Y below the HUD bar. */
  protected layoutExtra(_width: number, _height: number, _hudBottom: number): void {}

  /** Bullet-time sound: a whoosh in, music muffled, a whoosh out when time speeds up again. */
  /**
   * L9 (§7, question 3, mixed form): every beat leans the frame a little toward the scene's window;
   * the big ones (`push`: blackout, lockdown) also push the camera in. Nothing with reduced motion.
   */
  private leanBeat(duration: number, target: Vec2 | null, push: boolean): void {
    gsap.killTweensOf(this.beatCam);
    if (prefersReducedMotion() || (!target && !push)) return;
    const player = this.runtime.player.body.position;
    const lean = push ? 0.4 : 0.25;
    const max = push ? 70 : 40;
    const clamp = (v: number) => Math.max(-max, Math.min(max, v));
    const to = {
      x: target ? clamp((target.x - player.x) * lean) : 0,
      y: target ? clamp((target.y - player.y) * lean) : 0,
      zoom: push ? 1.14 : 1,
    };
    const tl = this.worldClock.sequence();
    tl.to(this.beatCam, { ...to, duration: Math.min(0.45, duration * 0.4), ease: 'power2.out' }).to(
      this.beatCam,
      { x: 0, y: 0, zoom: 1, duration: 0.6, ease: 'sine.inOut' },
      Math.max(duration, 0.5),
    );
  }

  private playBulletTime(duration: number): void {
    const audio = this.engine.audio;
    audio.playSfx('bullet_in');
    audio.setMuffle(0.08);
    this.worldClock.sequence().call(
      () => {
        audio.playSfx('bullet_out');
        audio.setMuffle(1);
      },
      [],
      duration,
    );
  }

  /** Gives the level its art look of solids and membranes (the `surfaces` slot; greybox under `V`). */
  protected useSurfacesArt(view: SurfacesArt): void {
    this.surfacesArt = view;
    this.surfacesLayer.addChild(view.container);
    this.views.register('surfaces', 'art', this.surfacesLayer);
  }

  /** Gives some hazard kinds their art look (plan 03, K); `V` switches back to the greybox. */
  protected useHazardArt(view: HazardArt): void {
    this.hazardArts.push(view);
    this.hazardArtKinds = new Set(this.hazardArts.flatMap((a) => a.kinds));
    this.hazardArtUnlit.addChild(view.unlit);
    this.hazardArtLit.addChild(view.lit);
  }

  /** Gives one door its art look (plan 03, L7); the other doors keep the greybox. */
  protected useDoorArt(art: DoorArt): void {
    this.doorArts.push(art);
    this.doorArtLayer.addChild(art.view);
  }

  /** World scale on screen now: fit, script zoom, beat zoom and the start-menu close-up. */
  private viewScale(): number {
    return this.worldScale * this.zoomState.zoom * this.beatCam.zoom * (1 + (MENU_ZOOM - 1) * this.menuCam.on);
  }

  /** Whether the player's taps and keys reach the game (false under the start menu, O8). */
  protected inputEnabled(): boolean {
    return true;
  }

  /** Shows or hides the HUD and the top buttons (faded under the start menu, O8). */
  protected setChromeAlpha(alpha: number): void {
    for (const item of [this.hudBg, this.hud, this.backButton, this.restartButton]) {
      item.alpha = alpha;
      item.visible = alpha > 0.01;
    }
    this.hintText.visible = alpha > 0.5;
  }

  /** Width of the screen margin beside the 450 px channel, in world px (side frames, J3). */
  protected get sideMarginWorld(): number {
    const scale = this.viewScale();
    // A beat's lean shifts the channel sideways: the wider side decides.
    return Math.max(0, (this.viewWidth / scale - C.WORLD_WIDTH) / 2 + Math.abs(this.beatCam.x));
  }

  protected get lightDip(): number {
    return this.fadeState.flicker;
  }

  /** World point the hero glances at during a beat (a scientists' window), or null. */
  protected beatLookTarget(): Vec2 | null {
    return null;
  }

  /** Per-frame subclass update (after the camera moved); `dt` is world time (0 while frozen). */
  protected updateExtra(_dt: number): void {}

  // ---------------------------------------------------------------------------
  // Scene lifecycle
  // ---------------------------------------------------------------------------

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic(this.config.musicTrack);
    this.engine.time.reset();

    // Static geometry and unlit hazard parts are covered by the blackout; lit parts sit above it.
    this.world.addChild(
      this.worldView.channel,
      this.worldBack,
      this.worldView,
      this.surfacesLayer,
      this.doorsView,
      this.doorArtLayer,
      this.worldDecor,
      this.labHazards.unlit,
      this.hazardArtUnlit,
      this.blackout,
      this.worldView.lit,
      this.labHazards.lit,
      this.hazardArtLit,
      ...(this.chaseView ? [this.chaseView.world] : []),
      ...(this.chaseArt ? [this.chaseArt.world] : []),
      this.trajectory,
      this.trajectoryArt,
      this.vfx.container,
      this.heroFx,
      this.playerView,
      this.worldFront,
      this.debug.world,
    );
    this.messageText.anchor.set(0.5);
    this.messageText.alpha = 0;
    this.fade.alpha = 0;
    this.hintText.anchor.set(0.5, 1);
    this.container.addChild(
      this.bg,
      this.screenBack,
      this.world,
      this.screenFront,
      ...(this.chaseView ? [this.chaseView.screen] : []),
      this.hitFlash.container,
      this.pullIndicator,
      this.hudBg,
      this.hud,
      this.sectionCard,
      this.toasts,
      this.debug.screen,
      this.hintText,
      this.messageText,
      this.fade,
      this.backButton,
      this.restartButton,
      this.ui,
      this.tip,
      this.pausePanel,
    );

    // Greybox views of each slot; art views register themselves in the same slots (plan 03, H3).
    // The channel water is backdrop: it stays until a level's art backdrop replaces it (J2).
    this.views.register('backdrop', 'greybox', this.worldView.channel);
    this.views.register('surfaces', 'greybox', this.worldView.surfaces);
    this.views.register('hazards', 'greybox', this.labHazards.unlit, this.labHazards.lit);
    this.views.register('doors', 'greybox', this.doorsView);
    if (this.chaseView) this.views.register('chase', 'greybox', this.chaseView.world);
    if (this.chaseArt) this.views.register('chase', 'art', this.chaseArt.world);
    this.views.register('aim', 'greybox', this.trajectory);
    this.views.register('aim', 'art', this.trajectoryArt);

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('pointerdown', this.handlePointerDown, this);
    this.container.on('globalpointermove', this.handlePointerMove, this);
    this.container.on('pointerup', this.handlePointerUp, this);
    this.container.on('pointerupoutside', this.handlePointerUp, this);
    this.container.on('pointercancel', this.handlePointerCancel, this);
    window.addEventListener('keydown', this.handleKeyDown);

    this.hud.setDepthLabel(t('sandbox_height'));
    this.layout(ctx.width, ctx.height);
    this.runtime.respawn({ intro: this.introOnEnter() });
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onExit(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    this.container.off('pointerdown', this.handlePointerDown, this);
    this.container.off('globalpointermove', this.handlePointerMove, this);
    this.container.off('pointerup', this.handlePointerUp, this);
    this.container.off('pointerupoutside', this.handlePointerUp, this);
    this.container.off('pointercancel', this.handlePointerCancel, this);
    this.engine.input.cancelDrag();
    this.engine.time.reset();
    this.engine.time.debugScale = 1;
    gsap.killTweensOf([this.messageText, this.hintText]);
    this.worldClock.clear();
  }

  public override destroy(): void {
    this.hitFlash.destroy();
    this.toasts.clear();
    this.sectionCard.hide();
    this.playerView.destroy();
    this.heroFx.destroy();
    this.vfx.destroy();
    this.surfacesArt?.destroy();
    for (const art of this.hazardArts) art.destroy();
    for (const art of this.doorArts) art.destroy();
    this.worldView.destroy();
    this.labHazards.destroy();
    this.doorsView.destroy();
    this.blackout.destroy();
    this.chaseView?.destroy();
    this.chaseArt?.destroy();
    this.hud.destroy();
    this.debug.destroy();
    this.worldClock.destroy();
    super.destroy();
  }

  public onFixedUpdate(dt: number): void {
    this.runtime.fixedUpdate(dt);
  }

  public onUpdate(dt: number): void {
    // World animations and view motion stop with the world (freeze-frame tips, debug pause).
    const frozen = this.runtime.paused;
    const worldDt = frozen ? 0 : dt;
    this.worldClock.setPaused(frozen);
    this.worldClock.advance(dt);

    const player = this.runtime.player;
    const preview = this.runtime.aimPreview();
    const camera = this.engine.camera;
    const launch = preview && preview.outcome.kind === 'launch' ? preview.outcome : null;

    // Trajectory dots
    if (launch) {
      const dots = this.runtime.physics.predict(
        player.body.position,
        launch.velocity,
        player.body.radius,
        C.TRAJECTORY_TIME_S,
        C.TRAJECTORY_DOTS,
        player.body.speedMultiplier,
      );
      const color = launch.weakened ? UI_PALETTE.inkLow : UI_PALETTE.accent;
      if (this.views.shown('aim') === 'art') this.trajectoryArt.show(dots, color, dt, prefersReducedMotion());
      else this.trajectory.show(dots, color);
    } else {
      this.trajectory.hide();
      this.trajectoryArt.hide();
    }
    this.drawPullIndicator(preview);

    // Camera: player at ~70% of the screen, look-ahead while aiming upward.
    let lookAhead = 0;
    if (launch && launch.direction.y < 0) {
      lookAhead = -C.AIM_LOOK_AHEAD_PX * launch.power * -launch.direction.y;
    }
    const scale = this.viewScale();
    this.world.scale.set(scale);
    const chase = this.runtime.chase;
    const chaseOn = !!chase && chase.state === 'running';
    this.chaseFrame += ((chaseOn ? 1 : 0) - this.chaseFrame) * Math.min(1, CHASE_FRAME_RATE * dt * (chaseOn ? 1 : 0.6));
    const anchorY = C.CAMERA_PLAYER_SCREEN_Y + (CHASE_PLAYER_SCREEN_Y - C.CAMERA_PLAYER_SCREEN_Y) * this.chaseFrame;
    const belowPlayer = ((1 - anchorY) * this.viewHeight) / this.worldScale;
    camera.maxY = this.level.floorY - belowPlayer;
    if (chase && chaseOn) {
      // The camera never shows the area below the cut-off line: the closing doors push it up.
      camera.maxY = Math.min(camera.maxY, chase.lineY + CHASE_CAMERA_MARGIN - belowPlayer);
    }
    camera.follow(player.body.position.y, dt, lookAhead);
    const shake = camera.updateShake(dt);
    // A beat leans the frame toward the window: the view centre moves by `beatCam` (world px).
    let viewY = camera.y + this.beatCam.y;
    const menu = this.menuCam.on;
    if (menu > 0) {
      // Under the start menu the floor sits at MENU_FLOOR_Y of the screen (below it: the menu buttons).
      const menuY = this.level.floorY - ((MENU_FLOOR_Y - anchorY) * this.viewHeight) / scale;
      viewY += (menuY - viewY) * menu;
    }
    this.world.position.set(
      (this.viewWidth - C.WORLD_WIDTH * scale) / 2 - this.beatCam.x * scale + shake.offsetX,
      this.viewHeight * anchorY - viewY * scale + shake.offsetY,
    );
    this.band = visibleBand(viewY, this.viewHeight, scale, anchorY);
    this.fade.alpha = Math.max(this.fadeState.flicker, this.fadeState.fade);
    this.hitFlash.update();
    if (this.tipTarget && this.tip.isOpen) this.tip.setTarget(this.world.toGlobal(this.tipTarget));

    for (const hazard of this.hazardSounds.update(player.body.position.y)) this.engine.audio.playSfx(hazard.sound);

    if (player.reserveGranted) {
      player.reserveGranted = false;
      this.hud.flashInk();
      this.playerView.playInkFlash(1);
      this.engine.audio.playSfx('checkpoint');
    }

    // Views
    // Zones, shrimps and enemies animate in the greybox view in both looks; art views of currents
    // and shrimps (K8) cover them in the art look.
    this.worldView.update(worldDt);
    if (this.surfacesArt && this.views.shown('surfaces') === 'art') this.surfacesArt.update(worldDt, this.band);
    // Kinds with an art view are drawn by it in the art look; the greybox draws the rest.
    const hazardArt = this.views.mode === 'art' && this.hazardArts.length > 0;
    this.labHazards.skip = hazardArt ? this.hazardArtKinds : NO_HAZARD_KINDS;
    this.worldView.setCovered(this.labHazards.skip);
    this.hazardArtUnlit.visible = hazardArt;
    this.hazardArtLit.visible = hazardArt;
    if (hazardArt) for (const art of this.hazardArts) art.update(worldDt, this.band, prefersReducedMotion());
    const doorArt = this.views.mode === 'art';
    this.doorArtLayer.visible = doorArt;
    for (const art of this.doorArts) this.doorsView.setHidden(art.doorId, doorArt);
    if (this.views.shown('hazards') === 'greybox') this.labHazards.update(worldDt, this.debug.visible, this.band);
    this.blackout.sync(player.body.position.x, player.body.position.y);
    this.chaseView?.update(worldDt, player.body.position.y);
    if (this.chaseArt && this.views.shown('chase') === 'art') this.chaseArt.update(worldDt, this.band, prefersReducedMotion());
    const pos = player.body.position;
    // Aiming: the eyes follow the shot; idle: the last touch for a moment (design §3.4).
    this.pointerLookAge += dt;
    const lookTarget = launch
      ? this.world.toGlobal({ x: pos.x + launch.direction.x * 120, y: pos.y + launch.direction.y * 120 })
      : this.pointerLookAge < POINTER_LOOK_S
        ? this.pointerLook
        : null;
    const inJet = this.runtime.jets.some((jet) => jetForce(jet.zone, pos) !== null);
    this.playerView.sync(player, worldDt, lookTarget, launch ? { direction: launch.direction, power: launch.power } : null, inJet);
    if (inJet) this.heroFx.jetSwirl(pos, worldDt);
    if (this.runtime.isFailing) this.heroFx.sinkBubbles(this.playerView.position, worldDt);
    this.heroFx.update(worldDt);
    this.vfx.setBudget(this.engine.getQualitySettings().particles);
    this.vfx.update(worldDt);
    this.glassCooldown = Math.max(0, this.glassCooldown - worldDt);

    this.hud.update(player.hp, player.ink, this.runtime.depthMeters, launch ? launch.inkCost : null, player.infiniteInk);
    this.debug.update(player, dt, this.engine.time.scale * this.engine.time.debugScale, this.debugExtra());
    this.updateExtra(worldDt);
  }

  // ---------------------------------------------------------------------------
  // Runtime event handlers (shared feedback)
  // ---------------------------------------------------------------------------

  private handleLaunch(outcome: LaunchOutcome): void {
    this.playerView.playLaunch();
    this.heroFx.shot(this.runtime.player.body.position, outcome.direction, outcome.power);
    this.hideHint();
    this.engine.audio.playSfx('slingshot_release');
    this.onLaunch(outcome);
  }

  /** A group sensor shorted out: its machines power down. */
  private handleSensorTripped(): void {
    this.engine.audio.playSfx('sensor_blind');
    this.engine.audio.playSfx('power_down');
    if (!prefersReducedMotion()) this.engine.camera.addShake(3);
    this.showToast('sensor', t('sensor_tripped'), 2.2);
  }

  private handleNoInk(): void {
    this.hud.flashNoInk();
    this.playerView.playNoInk();
    this.engine.audio.playSfx('ink_empty');
  }

  private handleContact(contact: ContactEvent): void {
    const surface = contact.collider.surface;
    if (surface === 'BOUNCE_PAD') {
      this.worldView.pulsePad(contact.collider);
      this.surfacesArt?.pulsePad(contact.collider);
      this.shake(2);
      this.playerView.playMembrane(contact.impactSpeed);
      this.engine.audio.playSfx('membrane_boing', 0.6 + 0.6 * Math.min(1, contact.impactSpeed / 900));
      this.heroFx.ring(contact.point, contact.normal, SURFACE_PALETTE.BOUNCE_PAD.contact, 1.4);
      for (let i = 0; i < 3; i++) this.heroFx.bubble(contact.point.x, contact.point.y, contact.normal.x * 60, contact.normal.y * 60);
    } else if (surface === 'NON_STICKY' && contact.impactSpeed > GLASS_REACT_SPEED && this.glassCooldown <= 0) {
      // Sliding along glass sends a contact every step: react to real bumps only, once in a while.
      this.glassCooldown = 0.3;
      this.playerView.playGlass(contact.impactSpeed);
      this.engine.audio.playSfx('glass_bump', 0.5 + 0.7 * Math.min(1, contact.impactSpeed / 900));
      this.heroFx.suctionMarks(contact.point, contact.normal, SURFACE_PALETTE.NON_STICKY.contact);
    }
  }

  private handleAttached(contact: ContactEvent): void {
    this.playerView.playAttach(contact.impactSpeed);
    this.heroFx.ring(contact.point, contact.normal, SURFACE_PALETTE[contact.collider.surface].contact, Math.min(1, contact.impactSpeed / 700));
    this.heroFx.bubble(contact.point.x, contact.point.y, contact.normal.x * 40, contact.normal.y * 40, 0.5);
    this.engine.audio.playSfx('attach_suction');
  }

  /** Effects every level shares; the rest goes to `onScriptAction`. */
  private handleScriptAction(action: ScriptAction, instant: boolean): void {
    switch (action.type) {
      case 'door':
        this.doorsView.setOpen(action.id, action.open, instant);
        for (const art of this.doorArts) if (art.doorId === action.id) art.setOpen(action.open, instant);
        break;
      case 'blackout':
        this.setBlackout(action.on, instant);
        break;
      case 'beat':
        // Time is already slowed by `TimeController.beat`; the hero calms its tentacles and
        // glances toward the scientists' window (design §3.4).
        if (!instant) {
          const target = this.beatLookTarget();
          this.playerView.playBeat(action.duration, target, this.runtime.player.body.position);
          this.playBulletTime(action.duration);
          this.leanBeat(action.duration, target, action.push ?? false);
        }
        break;
      case 'launchPlayer':
        if (!instant) this.playerView.playFinale();
        break;
      case 'shake':
        this.shake(action.amount);
        break;
      case 'flicker':
        this.flickerLights();
        break;
      case 'bubbles':
        this.burstBubbles(action.pos.x, action.pos.y);
        break;
      case 'zoom':
        gsap.killTweensOf(this.zoomState);
        if (instant) this.zoomState.zoom = action.to;
        else this.worldClock.to(this.zoomState, { zoom: action.to, duration: action.duration, ease: 'sine.inOut' });
        break;
      case 'fade':
        this.worldClock.to(this.fadeState, { fade: 1, duration: action.duration, ease: 'power1.in' });
        break;
      case 'outro':
        if (!instant && !this.playOutro(action.duration)) {
          this.worldClock.to(this.fadeState, { fade: 1, duration: action.duration * 0.4, delay: action.duration * 0.3, ease: 'power1.in' });
        }
        break;
      case 'controls':
        if (action.locked) this.engine.input.cancelDrag();
        break;
      case 'sfx':
        this.engine.audio.playSfx(action.sound);
        break;
      default:
        break;
    }
    this.onScriptAction(action, instant);
  }

  private handleScriptReset(): void {
    this.doorsView.reset();
    for (const art of this.doorArts) art.reset();
    if (this.tip.isOpen) {
      this.tip.dismiss(true);
      this.tipTarget = null;
      this.runtime.paused = false;
    }
    this.setBlackout(false, true);
    gsap.killTweensOf([this.fadeState, this.zoomState, this.beatCam]);
    Object.assign(this.beatCam, { x: 0, y: 0, zoom: 1 });
    this.fadeState.flicker = 0;
    this.fadeState.fade = 0;
    this.zoomState.zoom = 1;
    this.onScriptReset();
  }

  /** The station lights dip (prologue tremor); a soft dim when reduced motion is preferred. */
  /** Camera shake, at 40 % with reduced motion (plan 03, M6). */
  protected shake(amount: number): void {
    this.engine.camera.addShake(prefersReducedMotion() ? amount * 0.4 : amount);
  }

  private flickerLights(): void {
    gsap.killTweensOf(this.fadeState, 'flicker');
    const tl = this.worldClock.sequence();
    if (prefersReducedMotion()) {
      tl.to(this.fadeState, { flicker: 0.45, duration: 0.3 }).to(this.fadeState, { flicker: 0, duration: 0.5 });
      return;
    }
    tl.to(this.fadeState, { flicker: 0.7, duration: 0.05 })
      .to(this.fadeState, { flicker: 0.15, duration: 0.08 })
      .to(this.fadeState, { flicker: 0.6, duration: 0.05 }, '+=0.1')
      .to(this.fadeState, { flicker: 0.5, duration: 0.25 })
      .to(this.fadeState, { flicker: 0, duration: 0.3 });
  }

  /** A column of rising bubbles (the tank lid pops, plan 03, L7): a fast core and a wider, slower spray. */
  private burstBubbles(x: number, y: number): void {
    const scale = prefersReducedMotion() ? 0.5 : 1;
    this.vfx.bubbles(x, y + 6, Math.round(18 * scale), 1.25, 0, -140, 22);
    this.vfx.bubbles(x, y + 10, Math.round(14 * scale), 0.8, 0, -70, 55);
  }

  private handleHit(collider: Collider): void {
    this.shake(collider.tag === 'electric' ? 12 : 9);
    vibrate(collider.tag === 'electric' ? [25, 20, 25] : 40);
    this.hitFlash.play(collider.tag === 'electric', prefersReducedMotion());
    this.playerView.playHit(collider.tag === 'electric' ? 'electric' : 'normal');
    if (collider.tag === 'electric') this.heroFx.shockSparks(this.runtime.player.body.position, C.PLAYER_PHYSICS_R * 1.3);
    this.engine.audio.playSfx('hurt');
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private handlePointerDown(e: FederatedPointerEvent): void {
    // Buttons bubble their presses up to the scene container: ignore those.
    if (e.target !== this.container || !this.inputEnabled()) return;
    this.onScreenPointerDown();
    this.engine.input.beginDrag(e.global.x, e.global.y, e.pointerId);
    this.engine.audio.playSfx('slingshot_pull');
  }

  private handlePointerMove(e: FederatedPointerEvent): void {
    this.engine.input.updateDrag(e.global.x, e.global.y, e.pointerId);
    this.pointerLook.x = e.global.x;
    this.pointerLook.y = e.global.y;
    this.pointerLookAge = 0;
  }

  private handlePointerUp(e: FederatedPointerEvent): void {
    const pull = this.engine.input.endDrag(e.pointerId);
    if (pull) this.runtime.queueRelease(pull);
  }

  private handlePointerCancel(): void {
    this.engine.input.cancelDrag();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.tip.isOpen) {
      this.tip.dismiss();
      return;
    }
    const key = e.key.toLowerCase();
    if (!this.inputEnabled() && key !== 'v') return;
    const runtime = this.runtime;
    const player = runtime.player;
    if (key.length === 1 && key >= '0' && key <= '9') {
      const index = key === '0' ? 9 : Number(key) - 1;
      if (index < this.level.sections.length) {
        this.teleport(index);
        return;
      }
    }
    if (this.handleExtraKey(key)) {
      this.refreshTexts();
      return;
    }
    switch (key) {
      case 'd':
        this.debug.setVisible(!this.debug.visible);
        break;
      case 'r':
        runtime.respawn();
        break;
      case 'i':
        player.infiniteInk = !player.infiniteInk;
        break;
      case 'g':
        player.godMode = !player.godMode;
        break;
      case 't':
        this.toggleSlow();
        break;
      case 'p':
        runtime.paused = !runtime.paused;
        break;
      case '.':
        runtime.stepOnce = true;
        break;
      case 'm':
        this.engine.input.toggleAimMode();
        break;
      case 'v':
        this.showMessage(t(this.views.toggle() === 'art' ? 'view_mode_art' : 'view_mode_greybox'), 0xe2e8f0, 0.8);
        break;
      case 'escape':
        if (this.pausePanel.isOpen) this.closePause();
        else this.openPause();
        return;
      default:
        return;
    }
    this.refreshTexts();
  };

  // ---------------------------------------------------------------------------
  // UI helpers
  // ---------------------------------------------------------------------------

  protected hudSectionLabel(index: number): string {
    return `${index + 1}/${this.level.sections.length} · ${this.sectionName(index)}`;
  }

  protected toggleSlow(): void {
    this.engine.time.debugScale = this.engine.time.debugScale < 1 ? 1 : 0.25;
  }

  protected showHint(): void {
    this.hintVisible = true;
    gsap.killTweensOf(this.hintText);
    this.hintText.alpha = 1;
  }

  protected hideHint(): void {
    if (!this.hintVisible) return;
    this.hintVisible = false;
    gsap.to(this.hintText, { alpha: 0, duration: 0.6, delay: 1.5 });
  }

  /**
   * Freezes the game and points a speech bubble at a world position until the player taps.
   * The script, hazards and physics are all paused meanwhile.
   */
  protected showTip(text: string, worldTarget: Vec2, illustration: TipIllustration | null = null): void {
    this.engine.input.cancelDrag();
    this.tipTarget = worldTarget;
    this.runtime.paused = true;
    this.tip.setTarget(this.world.toGlobal(worldTarget));
    this.tip.show(text, () => {
      this.tipTarget = null;
      this.runtime.paused = false;
    }, illustration);
  }

  /**
   * Shows a centred message. A `sticky` one (failures) stays readable through the restart: other
   * messages wait until it is gone instead of replacing it (R2 playtest: "the text vanishes at once").
   */
  protected showMessage(text: string, color: number, duration = 1.2, sticky = false): void {
    const now = performance.now();
    if (!sticky && now < this.stickyMessageUntil) return;
    if (sticky) this.stickyMessageUntil = now + (duration + 0.2) * 1000;
    this.messageText.text = text;
    this.messageText.style.fill = color;
    gsap.killTweensOf(this.messageText);
    gsap.fromTo(this.messageText, { alpha: 0 }, { alpha: 1, duration: 0.15 });
    gsap.to(this.messageText, { alpha: 0, duration: 0.4, delay: duration });
  }

  /** Re-reads texts that depend on settings or language. Subclasses extend it. */
  protected refreshTexts(): void {
    this.backButton.setLabel(this.backLabel());
    const hint = this.hintTextFor();
    if (hint !== this.hintText.text) {
      this.hintText.text = hint;
      if (hint) this.showHint();
    }
  }

  protected handleBack(): void {
    this.engine.audio.playSfx('ui_click');
    this.config.onBack();
  }

  /**
   * Slingshot feedback in screen space (plan 03, O2): the pull line from the touch point, the
   * minimum-pull ring and a power gauge, an arc around the touch point that fills with the pull
   * (cyan, pink near full power, amber when weakened by low ink, red when the shot is not possible).
   */
  private drawPullIndicator(preview: AimPreview): void {
    const g = this.pullIndicator.clear();
    const sling = this.engine.input.slingshot;
    if (!sling.isDragging || this.runtime.controlsLocked) return;

    const { dragStart, dragCurrent } = sling;
    const maxDrag = maxDragPx(this.viewWidth);
    g.circle(dragStart.x, dragStart.y, C.MIN_DRAG_PX).stroke({ width: 1.5, color: UI_PALETTE.text, alpha: 0.35 });
    g.circle(dragStart.x, dragStart.y, maxDrag).stroke({ width: 1, color: UI_PALETTE.text, alpha: 0.08 });

    let color: number = UI_PALETTE.textMuted;
    let power = 0;
    if (preview) {
      if (preview.outcome.kind === 'launch') {
        power = preview.outcome.power;
        color = preview.outcome.weakened ? UI_PALETTE.inkLow : power > 0.85 ? UI_PALETTE.hpGlow : UI_PALETTE.accent;
      } else {
        color = UI_PALETTE.danger;
      }
    }
    g.moveTo(dragStart.x, dragStart.y)
      .lineTo(dragCurrent.x, dragCurrent.y)
      .stroke({ width: 3 + power * 3, color, alpha: 0.75, cap: 'round' });
    g.circle(dragCurrent.x, dragCurrent.y, 7 + power * 6).fill({ color, alpha: 0.8 });

    // Power gauge: a track with quarter ticks and an arc that fills clockwise from the top.
    const r = C.MIN_DRAG_PX + 10;
    const top = -Math.PI / 2;
    g.circle(dragStart.x, dragStart.y, r).stroke({ width: 5, color: UI_PALETTE.panel, alpha: 0.55 });
    for (let q = 0; q < 4; q++) {
      const a = top + (q * Math.PI) / 2;
      g.moveTo(dragStart.x + Math.cos(a) * (r - 4), dragStart.y + Math.sin(a) * (r - 4))
        .lineTo(dragStart.x + Math.cos(a) * (r + 4), dragStart.y + Math.sin(a) * (r + 4))
        .stroke({ width: 1.5, color: UI_PALETTE.text, alpha: 0.3 });
    }
    if (power > 0.01) {
      g.moveTo(dragStart.x + Math.cos(top) * r, dragStart.y + Math.sin(top) * r)
        .arc(dragStart.x, dragStart.y, r, top, top + power * Math.PI * 2)
        .stroke({ width: 4, color, alpha: 0.95, cap: 'round' });
    }
  }

  private layout(width: number, height: number): void {
    this.viewWidth = width;
    this.viewHeight = height;
    this.hitRect.width = width;
    this.hitRect.height = height;
    this.worldScale = Math.min(width / (C.WORLD_WIDTH + SIDE_MARGIN * 2), height / MIN_VISIBLE_WORLD_H);
    this.world.scale.set(this.worldScale * this.zoomState.zoom);
    this.fade.clear().rect(0, 0, width, height).fill({ color: 0x000000 });

    const [topColor, bottomColor] = this.config.background ?? [0x03111f, 0x010810];
    const gradient = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: topColor },
        { offset: 1, color: bottomColor },
      ],
    });
    this.bg.clear().rect(0, 0, width, height).fill(gradient);

    const top = Math.max(10, height * 0.015);
    const hudBottom = top + 74;
    // A soft shade fading out under the HUD row instead of a solid band: the world stays visible.
    const shade = new FillGradient({
      type: 'linear',
      start: { x: 0, y: 0 },
      end: { x: 0, y: 1 },
      colorStops: [
        { offset: 0, color: new Color(UI_PALETTE.pill).setAlpha(0.6) },
        { offset: 0.7, color: new Color(UI_PALETTE.pill).setAlpha(0.3) },
        { offset: 1, color: new Color(UI_PALETTE.pill).setAlpha(0) },
      ],
    });
    this.hudBg.clear().rect(0, 0, width, hudBottom + 26).fill(shade);
    this.hud.layout(width, top);
    this.toasts.layout(width, hudBottom + 34);
    this.sectionCard.layout(width, height * 0.28);
    this.backButton.position.set(52, top + 16);
    this.tip.layout(width, height);
    this.pausePanel.layout(width, height);
    this.restartButton.position.set(52 + 42 + 8 + 20, top + 16);

    this.debug.screen.position.set(8, top + 100);
    this.hintText.style.wordWrapWidth = Math.min(width - 24, 520);
    this.hintText.position.set(width / 2, height - 10);
    this.messageText.position.set(width / 2, height * 0.38);
    this.messageText.style.wordWrapWidth = Math.min(width - 32, 520);
    this.chaseView?.layout(width, height);
    this.hitFlash.layout(width, height);
    this.layoutExtra(width, height, hudBottom);
    this.refreshTexts();
  }
}
