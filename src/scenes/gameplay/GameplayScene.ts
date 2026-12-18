import { Container, FederatedPointerEvent, FillGradient, Graphics, Rectangle } from 'pixi.js';
import { maxDragPx } from '../../physics/slingshot';
import { AnimClock } from '../../anim/AnimClock';
import { prefersReducedMotion } from '../../anim/motion';
import type { MusicTrackId } from '../../audio/types';
import type { Engine } from '../../engine/Engine';
import { Scene, type SceneContext } from '../../engine/Scene';
import { UI_PALETTE } from '../../art/palette';
import { HitFlash } from '../../render/world/HitFlash';
import { vibrate } from '../../engine/haptics';
import type { TipIllustration } from '../../ui/TipBubble';
import type { ToastIcon } from '../../ui/Toasts';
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
import type { Vec2 } from '../../physics/types';
import { BlackoutOverlay } from '../../render/world/BlackoutOverlay';
import { ChaseView } from '../../render/world/ChaseView';
import { DebugOverlay } from '../../devtools/DebugOverlay';
import type { DoorArt } from '../../render/contracts/doorArt';
import { DoorsView } from '../../render/world/DoorsView';
import { GreyboxWorldView } from '../../render/world/GreyboxWorldView';
import { LabHazardsView } from '../../render/world/HazardsGreyboxView';
import type { HazardArt } from '../../render/contracts/hazardArt';
import type { SurfacesArt } from '../../render/contracts/surfacesArt';
import type { ChaseArt } from '../../render/contracts/chaseArt';
import { ViewSlots } from '../../render/looks/viewSlots';
import type { WorldBand } from '../../render/looks/worldBand';
import type { ViewMode } from '../../engine/viewMode';
import { AimView } from './AimView';
import { ArtHost } from './ArtHost';
import { GameplayCamera } from './GameplayCamera';
import { GameplayChrome } from './GameplayChrome';
import { GameplayKeys } from './GameplayKeys';
import { RuntimeFeedback } from './RuntimeFeedback';
import { ScriptDirector } from './ScriptDirector';
import { ScriptEffects } from './ScriptEffects';

/** How long a failure message stays (s): through the restart, long enough to read. */
export const FAIL_MESSAGE_S = 2.8;
/** How long the hero sinks and fades after a failure (the runtime restarts after ~1.1 s). */
const FAIL_ANIM_S = 1;
/** The eyes follow the last touch / pointer this long after it moved (idle, not aiming). */
const POINTER_LOOK_S = 1.6;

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

/**
 * Base scene for anything playable (levels and the sandboxes). It owns the shared
 * GameplayRuntime and wires it to its presentation, which lives in collaborators:
 * `GameplayCamera` (framing, zoom, beats), `GameplayChrome` (HUD, pause, messages, tips),
 * `ArtHost` (the art looks a level installs), `AimView` (trajectory and pull indicator) and
 * `ScriptEffects` (fade, flicker, bubbles, bullet-time). Subclasses add their own UI and react to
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
  private readonly hitFlash: HitFlash;
  /**
   * World-space container (scrolls with the camera). A render group: moving or zooming it is one
   * matrix, children are not recomputed. Blend modes do not inherit across the group boundary.
   */
  protected readonly world = new Container({ isRenderGroup: true });
  /** Greybox / art look per slot (key `V`). */
  protected readonly views = new ViewSlots('art');
  private readonly camera: GameplayCamera;
  private readonly chrome: GameplayChrome;
  private readonly art: ArtHost;
  private readonly aim: AimView;
  private readonly effects: ScriptEffects;
  /** World-space layer drawn behind the level geometry (backgrounds, scenery). */
  protected readonly worldBack = new Container();
  /** World-space layer drawn above the player (VFX, overlays). */
  protected readonly worldFront = new Container();
  protected readonly worldView: GreyboxWorldView;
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
  protected readonly playerView: PlayerView;
  /** Hero effects in the world (ink cone, bubbles), under the hero. */
  protected readonly heroFx: HeroFx;
  /** World particles (bubbles, ink clouds, steam, sparks): pooled, budget from the quality preset. */
  protected readonly vfx: WorldVfx;
  protected readonly debug = new DebugOverlay();
  /** Screen-space layer for subclass UI (drawn above the HUD). */
  protected readonly ui = new Container();
  private readonly hitRect = new Rectangle(0, 0, 1, 1);
  /** Shared feedback of runtime events (hero, effects, sounds). */
  private feedback!: RuntimeFeedback;
  private director!: ScriptDirector;
  private keys!: GameplayKeys;
  /** Last pointer position (global) and how long ago it moved: the idle hero's eyes follow it. */
  private readonly pointerLook = { x: 0, y: 0 };
  private pointerLookAge = Infinity;
  /** Furthest section reached this run (section sting). */
  private furthestSection = -1;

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
        launch: (outcome) => this.feedback.handleLaunch(outcome),
        noInk: () => this.feedback.handleNoInk(),
        contact: (contact) => this.feedback.handleContact(contact),
        attached: (contact) => this.feedback.handleAttached(contact),
        hit: (collider) => this.feedback.handleHit(collider),
        netBlinded: (net) => {
          this.engine.audio.playSfx('sensor_blind');
          // Ink splashes over the lens (M3).
          if (net.sensorPosition) this.vfx.inkSplash(net.sensorPosition.x, net.sensorPosition.y);
        },
        sensorTripped: (sensor) => {
          this.vfx.inkSplash(sensor.pos.x, sensor.pos.y, 1.6);
          this.feedback.handleSensorTripped();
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
          if (this.chrome.pausePanel.isOpen) this.closePause();
          this.engine.audio.setMuffle(1);
          this.playerView.reset();
          this.heroFx.clear();
          this.vfx.clear();
          this.art.reset();
          this.onRespawn(point);
        },
        checkpoint: (index) => this.onCheckpoint(index),
        section: (index) => {
          // A short sting the first time a section is reached (not on restarts or teleports back).
          if (index > this.furthestSection) {
            if (this.furthestSection >= 0) {
              this.engine.audio.playSfx('section_sting');
              const card = this.sectionCardText(index);
              if (card) this.chrome.sectionCard.show(card, prefersReducedMotion());
            }
            this.furthestSection = index;
          }
          this.chrome.hud.setSection(this.hudSectionLabel(index));
          this.onSection(index);
        },
        finish: () => this.onFinish(),
        scriptAction: (action, instant) => this.director.handleAction(action, instant),
        scriptReset: () => this.director.handleReset(),
        complete: () => this.onComplete(),
      },
    });

    this.camera = new GameplayCamera(engine, this.level, this.runtime, this.world, this.worldClock);
    this.chrome = new GameplayChrome(engine, this.runtime, {
      backLabel: () => this.backLabel(),
      hintText: () => this.hintTextFor(),
      mainMenu: () => this.handleBack(),
      toggleGraphics: () => engine.setViewMode(this.views.toggle()),
      graphicsLabel: () => t(this.views.mode === 'art' ? 'graphics_art' : 'graphics_basic'),
      worldToGlobal: (p) => this.world.toGlobal(p),
    });
    this.art = new ArtHost(this.views);
    this.aim = new AimView(engine.textures, this.runtime, engine.input);
    this.effects = new ScriptEffects(this.worldClock, engine.audio, this.vfx);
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
    this.hitFlash = new HitFlash(engine.textures, this.worldClock);
    this.director = new ScriptDirector({
      engine,
      runtime: this.runtime,
      playerView: this.playerView,
      doorsView: this.doorsView,
      art: this.art,
      chrome: this.chrome,
      camera: this.camera,
      effects: this.effects,
      setBlackout: (active, instant) => this.setBlackout(active, instant),
      beatLookTarget: () => this.beatLookTarget(),
      shake: (amount) => this.shake(amount),
      playOutro: (duration) => this.playOutro(duration),
      onScriptAction: (action, instant) => this.onScriptAction(action, instant),
      onScriptReset: () => this.onScriptReset(),
    });
    this.keys = new GameplayKeys({
      engine,
      runtime: this.runtime,
      level: this.level,
      chrome: this.chrome,
      debug: this.debug,
      views: this.views,
      inputEnabled: () => this.inputEnabled(),
      teleport: (index) => this.teleport(index),
      handleExtraKey: (key) => this.handleExtraKey(key),
      refreshTexts: () => this.refreshTexts(),
      toggleSlow: () => this.toggleSlow(),
      showMessage: (text, color, seconds) => this.showMessage(text, color, seconds),
      openPause: () => this.openPause(),
      closePause: () => this.closePause(),
    });
    this.feedback = new RuntimeFeedback({
      engine,
      runtime: this.runtime,
      playerView: this.playerView,
      heroFx: this.heroFx,
      hitFlash: this.hitFlash,
      worldView: this.worldView,
      art: this.art,
      chrome: this.chrome,
      shake: (amount) => this.shake(amount),
      hideHint: () => this.hideHint(),
      onLaunch: (outcome) => this.onLaunch(outcome),
      showToast: (icon, text, duration) => this.showToast(icon, text, duration),
    });
  }

  // ---------------------------------------------------------------------------
  // State of the collaborators that subclasses read
  // ---------------------------------------------------------------------------

  /** Screen size (px) and world scale of the current layout. */
  protected get viewWidth(): number {
    return this.camera.viewWidth;
  }

  protected get viewHeight(): number {
    return this.camera.viewHeight;
  }

  protected get worldScale(): number {
    return this.camera.worldScale;
  }

  /** World Y range on screen (plus a margin) in the current frame: views skip work outside it. */
  protected get band(): WorldBand {
    return this.camera.band;
  }

  /**
   * Start-menu framing (plan 03, O8): at 1 the camera frames the level floor close up under the
   * start menu; tweening it to 0 glides into the normal gameplay camera.
   */
  protected get menuCam(): { on: number } {
    return this.camera.menuCam;
  }

  protected get hud(): GameplayChrome['hud'] {
    return this.chrome.hud;
  }

  /** Width of the screen margin beside the 450 px channel, in world px (side frames, J3). */
  protected get sideMarginWorld(): number {
    return this.camera.sideMarginWorld;
  }

  protected get lightDip(): number {
    return this.effects.lightDip;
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
    this.chrome.openPause();
  }

  protected closePause(): void {
    this.chrome.closePause();
  }

  protected onFail(reason: FailReason): void {
    this.showMessage(t(reason === 'caught' ? 'level_fail_caught' : 'sandbox_dead'), UI_PALETTE.danger, FAIL_MESSAGE_S, true);
  }

  /** Text of the section card shown on first reaching section `index` (O3); null = no card. */
  protected sectionCardText(_index: number): string | null {
    return null;
  }

  /** A toast under the HUD (O3): checkpoint, blinded sensor. */
  protected showToast(icon: ToastIcon, text: string, duration?: number): void {
    this.chrome.showToast(icon, text, duration);
  }

  /** The player entered another section (also fired on teleports and respawns). */
  protected onSection(_index: number): void {}

  protected onRespawn(_point: RespawnPoint): void {
    this.hazardSounds.sync();
    this.engine.input.cancelDrag();
    this.engine.camera.snapTo(this.runtime.player.body.position.y);
    this.camera.syncChaseFrame();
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

  /** Gives the level its art look of solids and membranes (the `surfaces` slot; greybox under `V`). */
  protected useSurfacesArt(view: SurfacesArt): void {
    this.art.useSurfaces(view);
  }

  /** Gives some hazard kinds their art look (plan 03, K); `V` switches back to the greybox. */
  protected useHazardArt(view: HazardArt): void {
    this.art.useHazards(view);
  }

  /** Art look of the bulkhead chase (the greybox `ChaseView` stays as the `V` debug look). */
  protected useChaseArt(view: ChaseArt): void {
    this.art.useChase(view);
  }

  /** Gives one door its art look (plan 03, L7); the other doors keep the greybox. */
  protected useDoorArt(art: DoorArt): void {
    this.art.useDoor(art);
  }

  /** Whether the player's taps and keys reach the game (false under the start menu, O8). */
  protected inputEnabled(): boolean {
    return true;
  }

  /** Shows or hides the HUD and the top buttons (faded under the start menu, O8). */
  protected setChromeAlpha(alpha: number): void {
    this.chrome.setAlpha(alpha);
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
    const art = this.art;
    const chrome = this.chrome;
    const chaseArtWorld = art.chaseWorld;

    // Static geometry and unlit hazard parts are covered by the blackout; lit parts sit above it.
    this.world.addChild(
      this.worldView.channel,
      this.worldBack,
      this.worldView,
      art.surfacesLayer,
      this.doorsView,
      art.doorLayer,
      this.worldDecor,
      this.labHazards.unlit,
      art.hazardsUnlit,
      this.blackout,
      this.worldView.lit,
      this.labHazards.lit,
      art.hazardsLit,
      ...(this.chaseView ? [this.chaseView.world] : []),
      ...(chaseArtWorld ? [chaseArtWorld] : []),
      this.aim.trajectory,
      this.aim.trajectoryArt,
      this.vfx.container,
      this.heroFx,
      this.playerView,
      this.worldFront,
      this.debug.world,
    );
    chrome.prepare();
    this.container.addChild(
      this.bg,
      this.screenBack,
      this.world,
      this.screenFront,
      ...(this.chaseView ? [this.chaseView.screen] : []),
      this.hitFlash.container,
      this.aim.pullIndicator,
      chrome.hudBg,
      chrome.hud,
      chrome.sectionCard,
      chrome.toasts,
      this.debug.screen,
      chrome.hintText,
      chrome.messageText,
      this.effects.fade,
      chrome.backButton,
      chrome.restartButton,
      this.ui,
      chrome.tip,
      chrome.pausePanel,
    );

    // Greybox views of each slot; art views register themselves in the same slots (plan 03, H3).
    // The channel water is backdrop: it stays until a level's art backdrop replaces it (J2).
    this.views.register('backdrop', 'greybox', this.worldView.channel);
    this.views.register('surfaces', 'greybox', this.worldView.surfaces);
    this.views.register('hazards', 'greybox', this.labHazards.unlit, this.labHazards.lit);
    this.views.register('doors', 'greybox', this.doorsView);
    if (this.chaseView) this.views.register('chase', 'greybox', this.chaseView.world);
    art.registerChase();
    this.aim.register(this.views);

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.container.on('pointerdown', this.handlePointerDown, this);
    this.container.on('globalpointermove', this.handlePointerMove, this);
    this.container.on('pointerup', this.handlePointerUp, this);
    this.container.on('pointerupoutside', this.handlePointerUp, this);
    this.container.on('pointercancel', this.handlePointerCancel, this);
    window.addEventListener('keydown', this.keys.handleKeyDown);

    chrome.hud.setDepthLabel(t('sandbox_height'));
    this.layout(ctx.width, ctx.height);
    this.runtime.respawn({ intro: this.introOnEnter() });
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onExit(): void {
    window.removeEventListener('keydown', this.keys.handleKeyDown);
    this.container.off('pointerdown', this.handlePointerDown, this);
    this.container.off('globalpointermove', this.handlePointerMove, this);
    this.container.off('pointerup', this.handlePointerUp, this);
    this.container.off('pointerupoutside', this.handlePointerUp, this);
    this.container.off('pointercancel', this.handlePointerCancel, this);
    this.engine.input.cancelDrag();
    this.engine.time.reset();
    this.engine.time.debugScale = 1;
    this.chrome.stopTweens();
    this.worldClock.clear();
  }

  public override destroy(): void {
    this.hitFlash.destroy();
    this.chrome.destroy();
    this.playerView.destroy();
    this.heroFx.destroy();
    this.vfx.destroy();
    this.art.destroy();
    this.worldView.destroy();
    this.labHazards.destroy();
    this.doorsView.destroy();
    this.blackout.destroy();
    this.chaseView?.destroy();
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
    const reduced = prefersReducedMotion();
    const { launch } = this.aim.update(this.views, this.viewWidth, dt, reduced);
    this.camera.update(dt, launch);
    this.effects.update();
    this.hitFlash.update();
    this.chrome.update();

    for (const hazard of this.hazardSounds.update(player.body.position.y)) this.engine.audio.playSfx(hazard.sound);

    if (player.reserveGranted) {
      player.reserveGranted = false;
      this.chrome.hud.flashInk();
      this.playerView.playInkFlash(1);
      this.engine.audio.playSfx('checkpoint');
    }

    // Views
    // Zones, shrimps and enemies animate in the greybox view in both looks; art views of currents
    // and shrimps (K8) cover them in the art look.
    this.worldView.update(worldDt);
    this.art.update(worldDt, this.band, reduced, { worldView: this.worldView, labHazards: this.labHazards, doorsView: this.doorsView });
    if (this.views.shown('hazards') === 'greybox') this.labHazards.update(worldDt, this.debug.visible, this.band);
    this.blackout.sync(player.body.position.x, player.body.position.y);
    this.chaseView?.update(worldDt, player.body.position.y);
    this.art.updateChase(worldDt, this.band, reduced);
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
    this.feedback.update(worldDt);

    this.chrome.hud.update(player.hp, player.ink, this.runtime.depthMeters, launch ? launch.inkCost : null, player.infiniteInk);
    this.debug.update(player, dt, this.engine.time.scale * this.engine.time.debugScale, this.debugExtra());
    this.updateExtra(worldDt);
  }

  // ---------------------------------------------------------------------------
  // Runtime event handlers (shared feedback)
  // ---------------------------------------------------------------------------

  /** Camera shake, at 40 % with reduced motion (plan 03, M6). */
  protected shake(amount: number): void {
    this.engine.camera.addShake(prefersReducedMotion() ? amount * 0.4 : amount);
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
    this.chrome.showHint();
  }

  protected hideHint(): void {
    this.chrome.hideHint();
  }

  /**
   * Freezes the game and points a speech bubble at a world position until the player taps.
   * The script, hazards and physics are all paused meanwhile.
   */
  protected showTip(text: string, worldTarget: Vec2, illustration: TipIllustration | null = null): void {
    this.chrome.showTip(text, worldTarget, illustration);
  }

  /** Shows a centred message; a `sticky` one (failures) stays readable through the restart. */
  protected showMessage(text: string, color: number, duration = 1.2, sticky = false): void {
    this.chrome.showMessage(text, color, duration, sticky);
  }

  /** Re-reads texts that depend on settings or language. Subclasses extend it. */
  protected refreshTexts(): void {
    this.chrome.refreshTexts();
  }

  protected handleBack(): void {
    this.engine.audio.playSfx('ui_click');
    this.config.onBack();
  }

  private layout(width: number, height: number): void {
    this.hitRect.width = width;
    this.hitRect.height = height;
    this.camera.layout(width, height);
    this.effects.layout(width, height);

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

    const hudBottom = this.chrome.layout(width, height);
    const top = GameplayChrome.topFor(height);
    this.debug.screen.position.set(8, top + 100);
    this.chaseView?.layout(width, height);
    this.hitFlash.layout(width, height);
    this.layoutExtra(width, height, hudBottom);
    this.refreshTexts();
  }
}
