import { SecretsView } from '../../render/world/SecretsView';
import { Container, FillGradient, Graphics, Rectangle } from 'pixi.js';
import { maxDragPx } from '../../physics/slingshot';
import { AnimClock } from '../../anim/AnimClock';
import { prefersReducedMotion } from '../../anim/motion';
import type { MusicTrackId } from '../../audio/types';
import type { Engine } from '../../engine/Engine';
import { Scene, type SceneContext } from '../../engine/Scene';
import { HitFlash } from '../../render/world/HitFlash';
import { vibrate } from '../../engine/haptics';
import type { TipIllustration } from '../../ui/TipBubble';
import type { ToastIcon } from '../../ui/Toasts';
import { jetForce } from '../../physics/PhysicsWorld';
import { RateEmitter } from '../../vfx/emitters';
import { trailRate } from '../../vfx/heroTrail';
import { getSelectedOctopusSkin } from '../../game/entities/skins';
import { WorldVfx } from '../../vfx/WorldVfx';
import { HeroFx } from '../../render/hero/HeroFx';
import { nearestThreat } from '../../render/hero/heroIdle';
import { heroMood } from '../../render/hero/heroMood';
import { PlayerView } from '../../render/hero/PlayerView';
import type { RespawnPoint } from '../../game/level/checkpoints';
import { GameplayRuntime, type FailReason, type LaunchOutcome } from '../../game/GameplayRuntime';
import type { LevelDef } from '../../game/level/LevelDef';
import type { ReefEventKind } from '../../game/reef/ReefSystems';
import type { ScriptAction } from '../../game/script/LevelScript';
import { onLanguageChange, t, type TranslationKey } from '../../i18n';
import type { Vec2 } from '../../physics/types';
import { DIFFICULTY_ORDER } from '../../engine/difficulty';
import type { Anglerfish } from '../../game/enemies/Anglerfish';
import type { Jellyfish } from '../../game/enemies/Jellyfish';
import type { Isopod } from '../../game/wreck/Isopod';
import type { ValveWheel } from '../../game/wreck/ValveWheel';
import type { CrumbleFloor } from '../../game/wreck/CrumbleFloor';
import type { BlackoutOverlay } from '../../render/world/BlackoutOverlay';
import { DebugOverlay } from '../../devtools/DebugOverlay';
import type { DoorArt } from '../../render/contracts/doorArt';
import type { HazardArt } from '../../render/contracts/hazardArt';
import type { SurfacesArt } from '../../render/contracts/surfacesArt';
import type { ChaseArt } from '../../render/contracts/chaseArt';
import { ViewSlots } from '../../render/looks/viewSlots';
import type { WorldBand } from '../../render/looks/worldBand';
import type { ViewMode } from '../../engine/viewMode';
import { AimView } from './AimView';
import { ArtHost } from './ArtHost';
import { GameplayCamera, type MenuFrame } from './GameplayCamera';
import { GameplayChrome } from './GameplayChrome';
import { GameplayKeys } from './GameplayKeys';
import { GameplayPointer } from './GameplayPointer';
import { GreyboxWorld } from './GreyboxWorld';
import { RuntimeFeedback } from './RuntimeFeedback';
import { ScriptDirector } from './ScriptDirector';
import { ScriptEffects } from './ScriptEffects';

/** Level 2 runtime moments passed to `onWreckEvent`. */
export type WreckEventKind = 'crumbleCracked' | 'crumbleFell' | 'quake' | 'mastStrike' | 'mastTopple' | 'probeReady' | 'probeBoarded' | 'abyssFall' | 'repelled' | 'collapseGroan' | 'collapseCaveIn' | 'pipeBurst';

/** Seconds a portrait screen gets to be turned before a sideways stretch starts anyway. */
const TURN_WAIT_S = 6;

export interface GameplaySceneConfig {
  level: LevelDef;
  /** Key prefix of the section names (`<prefix><section id>`). */
  sectionPrefix: string;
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
 * Base scene for anything playable (the stages build on `StageScene`). It owns the shared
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
  protected readonly camera: GameplayCamera;
  private readonly chrome: GameplayChrome;
  private readonly art: ArtHost;
  private readonly aim: AimView;
  private readonly effects: ScriptEffects;
  /** World-space layer drawn behind the level geometry (backgrounds, scenery). */
  protected readonly worldBack = new Container();
  /** World-space layer drawn above the player (VFX, overlays). */
  protected readonly worldFront = new Container();
  /** Greybox world, doors, blackout, chase and hazard sounds. */
  private readonly greybox: GreyboxWorld;
  /** World-space decorations drawn above the level geometry but under the blackout (lamps on walls). */
  protected readonly worldDecor = new Container();
  /** Level 2: the darkness mask, above the geometry and below everything that glows. */
  protected readonly worldDark = new Container();
  /** Level 2: lit creatures and warnings, above the darkness mask. */
  protected readonly worldOverDark = new Container();
  protected readonly playerView: PlayerView;
  /** Hero effects in the world (ink cone, bubbles), under the hero. */
  protected readonly heroFx: HeroFx;
  /** The trail of the worn skin (particles per second follow the speed). */
  private readonly trail = new RateEmitter(0);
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
  private pointer!: GameplayPointer;
  private unwatchLanguage: (() => void) | null = null;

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
      // The pull is a screen vector; with the world turned on its side (plan 10) it is turned back.
      getPull: () => {
        const pull = engine.input.getPull();
        return pull ? this.toWorldPull(pull) : pull;
      },
      getMaxDrag: () => maxDragPx(this.dragBasis()),
      maxHp: difficulty.maxHp,
      inkRestoreMultiplier: difficulty.inkRestoreMultiplier,
      abyssFallCostsHp: difficulty.id !== 'easy',
      hazardSpeedMultiplier: difficulty.hazardSpeedMultiplier,
      difficultyRank: DIFFICULTY_ORDER.indexOf(difficulty.id),
      chaseSpeedMultiplier: difficulty.chaseSpeedMultiplier,
      failDelayS: config.holdOnFail ? Number.POSITIVE_INFINITY : undefined,
      events: {
        launch: (outcome) => this.feedback.handleLaunch(outcome),
        noInk: () => this.feedback.handleNoInk(),
        stunned: (target) => this.onStunned(target),
        curled: (isopod) => this.onIsopodCurled(isopod),
        valveOpened: (valve) => this.onValveOpened(valve),
        crumbleCracked: (floor) => this.onWreckEvent('crumbleCracked', floor),
        crumbleFell: (floor) => this.onWreckEvent('crumbleFell', floor),
        quake: () => this.onWreckEvent('quake'),
        pipeBurst: () => this.onWreckEvent('pipeBurst'),
        collapse: (kind) => this.onWreckEvent(kind === 'groan' ? 'collapseGroan' : 'collapseCaveIn'),
        mastStrike: () => this.onWreckEvent('mastStrike'),
        mastTopple: () => this.onWreckEvent('mastTopple'),
        probeReady: () => this.onWreckEvent('probeReady'),
        probeBoarded: () => this.onWreckEvent('probeBoarded'),
        abyssFall: () => this.onWreckEvent('abyssFall'),
        repelled: () => this.onWreckEvent('repelled'),
        secret: (id) => this.onSecret(id),
        reef: (kind, at) => this.onReefEvent(kind, at),
        contact: (contact) => this.feedback.handleContact(contact),
        attached: (contact) => this.feedback.handleAttached(contact),
        hit: (collider) => this.feedback.handleHit(collider),
        netBlinded: (net) => this.feedback.handleNetBlinded(net),
        sensorTripped: (sensor) => this.feedback.handleSensorTripped(sensor),
        shrimp: () => this.feedback.handleShrimp(),
        fail: (reason) => this.feedback.handleFail(reason),
        respawn: (point) => this.feedback.handleRespawn(point),
        section: (index) => this.feedback.handleSection(index),
        checkpoint: (index) => this.onCheckpoint(index),
        chaseHalted: () => this.onChaseHalted(),
        chaseStarted: () => this.onChaseStarted(),
        chaseStopped: () => this.onChaseStopped(),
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
      sectionLabel: () => this.hudSectionLabel(this.runtime.sectionIndex),
      mainMenu: () => this.handleBack(),
      toggleGraphics: () => engine.setViewMode(this.views.toggle()),
      graphicsLabel: () => t(this.views.mode === 'art' ? 'graphics_art' : 'graphics_basic'),
      ghostShown: () => this.ghostShown(),
      showGhost: (on) => this.showGhost(on),
      worldToGlobal: (p) => this.world.toGlobal(p),
    });
    this.art = new ArtHost(this.views);
    this.aim = new AimView(engine.textures, this.runtime, engine.input);
    this.effects = new ScriptEffects(this.worldClock, engine.audio, this.vfx);
    this.greybox = new GreyboxWorld(config.level, this.runtime, this.worldClock, (index) => this.sectionName(index));
    this.hitFlash = new HitFlash(engine.textures, this.worldClock);
    this.director = new ScriptDirector({
      engine,
      runtime: this.runtime,
      playerView: this.playerView,
      doorsView: this.greybox.doors,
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
      worldView: this.greybox.worldView,
      art: this.art,
      chrome: this.chrome,
      vfx: this.vfx,
      shake: (amount) => this.shake(amount),
      hideHint: () => this.hideHint(),
      showToast: (icon, text, duration) => this.showToast(icon, text, duration),
      closePause: () => this.closePause(),
      sectionCardText: (index) => this.sectionCardText(index),
      hudSectionLabel: (index) => this.hudSectionLabel(index),
      onLaunch: (outcome) => this.onLaunch(outcome),
      onFail: (reason) => this.onFail(reason),
      onRespawn: (point) => this.onRespawn(point),
      onSection: (index) => this.onSection(index),
    });
    this.pointer = new GameplayPointer({
      engine,
      runtime: this.runtime,
      inputEnabled: () => this.inputEnabled(),
      toWorldPull: (pull) => this.toWorldPull(pull),
    });
  }

  private secretsView: SecretsView | null = null;
  /** The recorded run, under the hero (a stage fills it). */
  protected readonly ghostLayer = new Container();

  /** How long the level has waited for a portrait screen to turn (see `TURN_WAIT_S`). */
  private turnWaitS = 0;

  /**
   * Screen size that full slingshot power scales with: the width, or the height while the world
   * is turned sideways (a landscape phone is too short to pull 35% of its width).
   */
  private dragBasis(): number {
    return this.wantsTurn() ? this.viewHeight : this.viewWidth;
  }

  /** The aim preview and the release must map a screen pull to the world the same way. */
  private toWorldPull(pull: Vec2): Vec2 {
    return this.camera ? this.camera.screenToWorldDir(pull) : pull;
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

  /** Where the start menu wants the hero and how close. */
  protected setMenuFrame(frame: MenuFrame): void {
    this.camera.menuFrame = frame;
  }

  protected get hud(): GameplayChrome['hud'] {
    return this.chrome.hud;
  }

  /** Width of the screen margin beside the 450 px channel, in world px (side frames, J3). */
  protected get sideMarginWorld(): number {
    return this.camera.sideMarginWorld;
  }

  /** Lab blackout: darkness with a light circle around the player; lit hazards stay visible. */
  protected get blackout(): BlackoutOverlay {
    return this.greybox.blackout;
  }

  protected get lightDip(): number {
    return this.effects.lightDip;
  }

  // ---------------------------------------------------------------------------
  // Hooks for subclasses
  // ---------------------------------------------------------------------------

  /** Human-readable name of a section (HUD and world labels). */
  protected sectionName(index: number): string {
    return t(`${this.config.sectionPrefix}${this.level.sections[index].id}` as TranslationKey);
  }

  /** Hint at the bottom of the screen (hidden after the first shot, shown again on text changes). */
  protected hintTextFor(): string {
    return '';
  }

  /** "Back" on the phone: closes a tip, else pauses or resumes. */
  public override onBackButton(): boolean {
    if (this.chrome.tip.isOpen) this.chrome.tip.dismiss();
    else if (this.chrome.pausePanel.isOpen) this.closePause();
    else this.openPause();
    return true;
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

  protected onFail(_reason: FailReason): void {}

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
    this.greybox.sounds.sync();
    this.engine.input.cancelDrag();
    this.engine.camera.snapTo(this.runtime.player.body.position.y);
    this.camera.syncChaseFrame();
    this.camera.setTurn(this.wantsTurn(), true);
  }

  /** The world turns on its side when the script asks (plan 10) and the screen is landscape. */
  protected wantsTurn(): boolean {
    return this.runtime.viewTurned && this.viewWidth > this.viewHeight;
  }

  protected onCheckpoint(_index: number): void {}

  /** Reaching the finish starts the finale in the level script; the level ends with `onComplete`. */
  protected onFinish(): void {}

  protected onLaunch(_outcome: LaunchOutcome): void {}

  /** Level 2: ink stunned an anglerfish or slowed a jellyfish. */
  protected onStunned(_target: Anglerfish | Jellyfish): void {}

  /** Level 2 (the wreck): a shot near an isopod made it curl up. */
  protected onIsopodCurled(_isopod: Isopod): void {}

  /** Level 2 (the wreck): the hero turned a valve wheel all the way (its hatch opens). */
  protected onValveOpened(_valve: ValveWheel): void {}

  /** Level 2 (plan 09): the wreck's moments — floors cracking, quakes, the mast, falls into the abyss. */
  protected onWreckEvent(_kind: WreckEventKind, _floor?: CrumbleFloor): void {}

  /** Level 3: the moray, the reef's creatures and waters. */
  protected onReefEvent(_kind: ReefEventKind, _at: Vec2): void {}

  /** A secret was found (the id from `LevelDef.secrets`). */
  protected onSecret(_id: string): void {}

  /** Whether the ghost of the player's record is shown; null = the scene has none. */
  protected ghostShown(): boolean | null {
    return null;
  }

  protected showGhost(_on: boolean): void {}

  /** Secrets this player found in earlier runs: shown faint. */
  protected knownSecrets(): ReadonlySet<string> {
    return new Set();
  }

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

  /**
   * The level's static scenery (geometry, doors, decor, hazards; greybox and art), for outros that
   * move the whole set at once. The hero, effects and creatures are not in it.
   */
  protected sceneryLayers(): Container[] {
    const { worldView, hazards, doors } = this.greybox;
    const art = this.art;
    return [worldView, art.surfacesLayer, doors, art.doorLayer, this.worldDecor, hazards.unlit, art.hazardsUnlit, worldView.lit, hazards.lit, art.hazardsLit];
  }

  /** A restart is about to replay the script: return script-driven views to the initial look. */
  protected onScriptReset(): void {}

  /** The finale finished (script `complete`). */
  protected onComplete(): void {}

  /** The bulkheads slam to a stop right below the hero. */
  protected onChaseHalted(): void {
    this.engine.audio.playSfx('bulkhead_slam');
    this.shake(5);
    vibrate(50);
  }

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
    const band = `\nband      ${this.band.top.toFixed(0)}..${this.band.bottom.toFixed(0)}  hazards ${this.greybox.hazards.drawnCount}  view ${this.views.mode}`;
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
    const { worldView, hazards, doors, chase } = this.greybox;

    // Static geometry and unlit hazard parts are covered by the blackout; lit parts sit above it.
    this.world.addChild(
      worldView.channel,
      this.worldBack,
      worldView,
      art.surfacesLayer,
      doors,
      art.doorLayer,
      this.worldDecor,
      hazards.unlit,
      art.hazardsUnlit,
      this.greybox.blackout,
      this.worldDark,
      worldView.lit,
      hazards.lit,
      art.hazardsLit,
      this.worldOverDark,
      ...(chase ? [chase.world] : []),
      ...(chaseArtWorld ? [chaseArtWorld] : []),
      this.aim.trajectory,
      this.aim.trajectoryArt,
      this.vfx.container,
      this.heroFx,
      this.ghostLayer,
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
      ...(chase ? [chase.screen] : []),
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
    this.greybox.register(this.views);
    art.registerChase();
    this.aim.register(this.views);
    this.secretsView = new SecretsView(this.level.secrets ?? [], this.engine.textures, this.runtime.secretsFound, this.knownSecrets());
    this.worldOverDark.addChild(this.secretsView.art, this.secretsView.greybox);
    this.views.register('secrets', 'art', this.secretsView.art);
    this.views.register('secrets', 'greybox', this.secretsView.greybox);

    this.container.eventMode = 'static';
    this.container.hitArea = this.hitRect;
    this.pointer.attach(this.container);
    window.addEventListener('keydown', this.keys.handleKeyDown);

    this.unwatchLanguage = onLanguageChange(() => this.refreshTexts());
    this.layout(ctx.width, ctx.height);
    this.runtime.respawn({ intro: this.introOnEnter() });
  }

  public onResize(width: number, height: number): void {
    this.layout(width, height);
  }

  public onExit(): void {
    this.unwatchLanguage?.();
    this.unwatchLanguage = null;
    window.removeEventListener('keydown', this.keys.handleKeyDown);
    this.pointer.detach();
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
    this.secretsView?.destroy();
    this.greybox.destroy();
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
    const { launch } = this.aim.update(this.views, this.dragBasis(), dt, reduced);
    this.camera.setTurn(this.wantsTurn(), false);
    // The script waits for the turn to finish before it changes gravity.
    // A portrait screen gets a few seconds to be turned; a phone locked in portrait plays the
    // sideways stretch unturned (down = the screen's side) instead of waiting forever.
    const portraitWait = this.runtime.viewTurned && this.viewWidth <= this.viewHeight;
    this.turnWaitS = portraitWait ? this.turnWaitS + dt : 0;
    const unturned = this.turnWaitS > TURN_WAIT_S;
    if ((this.wantsTurn() && this.camera.turn.u >= 0.999) || unturned) this.runtime.script?.signal('viewTurned');
    this.chrome.hud.setSideways(unturned);
    this.camera.update(dt, launch);
    this.effects.update();
    this.hitFlash.update();
    this.chrome.update();

    if (player.reserveGranted) {
      player.reserveGranted = false;
      this.chrome.hud.flashInk();
      this.playerView.playInkFlash(1);
      this.engine.audio.playSfx('checkpoint');
    }

    this.greybox.update(this.engine, this.views, this.art, worldDt, this.band, reduced, this.debug.visible);
    this.secretsView?.update(worldDt, this.band, reduced);
    const pos = player.body.position;
    // Aiming: the eyes follow the shot; idle: the last touch for a moment (design §3.4).
    const idleLook = this.pointer.lookTarget(dt);
    const lookTarget = launch
      ? this.world.toGlobal({ x: pos.x + launch.direction.x * 120, y: pos.y + launch.direction.y * 120 })
      : idleLook;
    const inJet = this.runtime.jets.some((jet) => jetForce(jet.zone, pos) !== null);
    this.playerView.gravityAngle = Math.atan2(this.runtime.physics.gravity.y, this.runtime.physics.gravity.x) - Math.PI / 2;
    this.playerView.sync(player, worldDt, lookTarget, launch ? { direction: launch.direction, power: launch.power } : null, inJet, heroMood(this.runtime), {
      threat: nearestThreat(this.runtime),
      mayIdle: !this.runtime.controlsLocked && !this.runtime.isFailing && !this.runtime.finished,
    });
    if (inJet) this.heroFx.jetSwirl(pos, worldDt);
    if (this.runtime.isFailing) this.heroFx.sinkBubbles(this.playerView.position, worldDt);
    const { velocity, state } = player.body;
    const trail = getSelectedOctopusSkin().trail;
    this.trail.rate = trailRate(trail, Math.hypot(velocity.x, velocity.y), reduced);
    const left = this.trail.tick(worldDt, state !== 'ATTACHED' && !this.runtime.isFailing);
    if (left > 0) this.vfx.trail(trail, pos.x, pos.y, velocity.x, velocity.y, left);
    this.heroFx.update(worldDt);
    this.vfx.setBudget(this.engine.getQualitySettings().particles);
    this.vfx.update(worldDt);
    this.feedback.update(worldDt);

    this.chrome.hud.setRunTime(this.runtime.runTime);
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

  /** A tip pointing at a piece of the screen interface (the restart button ↻ or the ink bar) with a ring around it. */
  protected showHudTip(text: string, element: 'restart' | 'ink'): void {
    this.chrome.showUiTip(text, () => (element === 'ink' ? this.chrome.hud.inkBarCenter() : this.chrome.restartButton.getGlobalPosition()));
  }

  /** Shows a centred message; a `sticky` one (failures) stays readable through the restart. */
  protected showMessage(text: string, color: number, duration = 1.2, sticky = false): void {
    this.chrome.showMessage(text, color, duration, sticky);
  }

  /** Re-reads every text that stays on screen: settings or the language changed. Subclasses extend it. */
  protected refreshTexts(): void {
    this.greybox.worldView.refreshLabels();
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
    this.greybox.layout(width, height);
    this.hitFlash.layout(width, height);
    this.layoutExtra(width, height, hudBottom);
    this.refreshTexts();
  }
}
