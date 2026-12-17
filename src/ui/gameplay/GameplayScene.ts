import gsap from 'gsap';
import { Container, FederatedPointerEvent, FillGradient, Graphics, Rectangle, Text } from 'pixi.js';
import type { MusicTrackId } from '../../audio/types';
import type { Engine } from '../../engine/Engine';
import { Scene, type SceneContext } from '../../engine/Scene';
import { PlayerView } from '../../entities/PlayerView';
import type { RespawnPoint } from '../../game/checkpoints';
import { GameplayRuntime, type FailReason, type LaunchOutcome } from '../../game/GameplayRuntime';
import type { LevelDef } from '../../game/LevelDef';
import { t } from '../../i18n';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { maxDragPx } from '../../physics/slingshot';
import type { Collider, ContactEvent } from '../../physics/types';
import { Hud } from '../Hud';
import { PillButton } from '../PillButton';
import { TrajectoryDots } from '../TrajectoryDots';
import { BlackoutOverlay } from './BlackoutOverlay';
import { ChaseView } from './ChaseView';
import { DebugOverlay } from './DebugOverlay';
import { GreyboxWorldView } from './GreyboxWorldView';
import { LabHazardsView } from './LabHazardsView';

const FONT_FAMILY = 'system-ui, -apple-system, sans-serif';
/** Extra world pixels shown on each side so the side walls are visible. */
const SIDE_MARGIN = 16;
/** World height that always fits on screen (smaller screens zoom out). */
const MIN_VISIBLE_WORLD_H = 760;
/** During the chase the screen bottom never shows more than this below the cut-off line. */
const CHASE_CAMERA_MARGIN = 80;

export interface GameplaySceneConfig {
  level: LevelDef;
  musicTrack: MusicTrackId;
  onBack: () => void;
  /** Background gradient (top, bottom). */
  background?: [number, number];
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

  // Display
  private readonly bg = new Graphics();
  private readonly hudBg = new Graphics();
  /** World-space container (scrolls with the camera). */
  protected readonly world = new Container();
  /** World-space layer drawn behind the level geometry (backgrounds, scenery). */
  protected readonly worldBack = new Container();
  /** World-space layer drawn above the player (VFX, overlays). */
  protected readonly worldFront = new Container();
  protected readonly worldView: GreyboxWorldView;
  protected readonly labHazards: LabHazardsView;
  /** Lab blackout: darkness with a light circle around the player; lit hazards stay visible. */
  protected readonly blackout = new BlackoutOverlay();
  protected readonly chaseView: ChaseView | null;
  private readonly trajectory = new TrajectoryDots();
  protected readonly playerView = new PlayerView();
  private readonly pullIndicator = new Graphics();
  protected readonly hud: Hud;
  protected readonly debug = new DebugOverlay();
  /** Screen-space layer for subclass UI (drawn above the HUD). */
  protected readonly ui = new Container();
  private readonly hintText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '600', fill: 0x94a3b8, align: 'center', wordWrap: true, wordWrapWidth: 340 },
  });
  private readonly messageText = new Text({
    text: '',
    style: { fontFamily: FONT_FAMILY, fontSize: 20, fontWeight: '800', fill: 0xf0f9ff, align: 'center', stroke: { color: 0x020617, width: 4 } },
  });
  private readonly backButton: PillButton;
  private readonly hitRect = new Rectangle(0, 0, 1, 1);
  private hintVisible = true;

  // Layout
  protected viewWidth = 1;
  protected viewHeight = 1;
  protected worldScale = 1;

  constructor(engine: Engine, config: GameplaySceneConfig) {
    super();
    this.engine = engine;
    this.config = config;
    this.level = config.level;

    const difficulty = engine.getDifficultyConfig();
    this.runtime = new GameplayRuntime(config.level, {
      time: engine.time,
      getPull: () => engine.input.getPull(),
      getMaxDrag: () => maxDragPx(this.viewWidth),
      maxHp: difficulty.maxHp,
      inkRestoreMultiplier: difficulty.inkRestoreMultiplier,
      hazardSpeedMultiplier: difficulty.hazardSpeedMultiplier,
      events: {
        launch: (outcome) => this.handleLaunch(outcome),
        noInk: () => this.handleNoInk(),
        contact: (contact) => this.handleContact(contact),
        attached: (contact) => this.handleAttached(contact),
        hit: (collider) => this.handleHit(collider),
        netBlinded: () => this.engine.audio.playSfx('ink_empty'),
        chaseStarted: () => this.onChaseStarted(),
        chaseStopped: () => this.onChaseStopped(),
        shrimp: () => this.engine.audio.playSfx('shrimp_pickup'),
        fail: (reason) => this.onFail(reason),
        respawn: (point) => this.onRespawn(point),
        checkpoint: (index) => this.onCheckpoint(index),
        section: (index) => {
          this.hud.setSection(this.hudSectionLabel(index));
          this.onSection(index);
        },
        finish: () => this.onFinish(),
      },
    });

    this.hud = new Hud(this.runtime.player.maxHp);
    this.worldView = new GreyboxWorldView(
      config.level,
      this.runtime.padColliders,
      this.runtime.pulsing,
      this.runtime.shrimps,
      this.runtime.enemies,
      (_id, index) => `${(index + 1) % 10} · ${this.sectionName(index)}`,
    );
    this.labHazards = new LabHazardsView(this.runtime);
    this.chaseView = this.runtime.chase ? new ChaseView(this.runtime.chase) : null;
    this.backButton = new PillButton(this.backLabel(), () => this.handleBack(), { width: 84, height: 30, fontSize: 11 });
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

  protected backLabel(): string {
    return t('playgroundBack');
  }

  protected onFail(reason: FailReason): void {
    this.showMessage(t(reason === 'caught' ? 'level_fail_caught' : 'sandbox_dead'), 0xfca5a5);
  }

  /** The player entered another section (also fired on teleports and respawns). */
  protected onSection(_index: number): void {}

  protected onRespawn(_point: RespawnPoint): void {
    this.engine.input.cancelDrag();
    this.engine.camera.snapTo(this.runtime.player.body.position.y);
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

  protected onChaseStarted(): void {
    this.engine.camera.addShake(6);
  }

  protected onChaseStopped(): void {}

  /** Turns the lab blackout on or off (flickering lamps unless reduced motion is preferred). */
  protected setBlackout(active: boolean): void {
    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.blackout.setActive(active, Boolean(reduced));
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
    return `section   ${r.sectionIndex + 1}  checkpoint ${r.checkpoints.index + 1}  run ${r.runTime.toFixed(1)} s${r.paused ? '  [PAUSED]' : ''}${chase}`;
  }

  /** Lay out subclass UI; `hudBottom` is the screen Y below the HUD bar. */
  protected layoutExtra(_width: number, _height: number, _hudBottom: number): void {}

  /** Per-frame subclass update (after the camera moved). */
  protected updateExtra(_dt: number): void {}

  // ---------------------------------------------------------------------------
  // Scene lifecycle
  // ---------------------------------------------------------------------------

  public onEnter(ctx: SceneContext): void {
    this.engine.audio.playMusic(this.config.musicTrack);
    this.engine.time.reset();

    // Static geometry and unlit hazard parts are covered by the blackout; lit parts sit above it.
    this.world.addChild(
      this.worldBack,
      this.worldView,
      this.labHazards.unlit,
      this.blackout,
      this.worldView.lit,
      this.labHazards.lit,
      ...(this.chaseView ? [this.chaseView.world] : []),
      this.trajectory,
      this.playerView,
      this.worldFront,
      this.debug.world,
    );
    this.messageText.anchor.set(0.5);
    this.messageText.alpha = 0;
    this.hintText.anchor.set(0.5, 1);
    this.container.addChild(
      this.bg,
      this.world,
      ...(this.chaseView ? [this.chaseView.screen] : []),
      this.pullIndicator,
      this.hudBg,
      this.hud,
      this.debug.screen,
      this.hintText,
      this.messageText,
      this.backButton,
      this.ui,
    );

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
    this.runtime.respawn();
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
  }

  public override destroy(): void {
    this.playerView.destroy();
    this.worldView.destroy();
    this.labHazards.destroy();
    this.blackout.destroy();
    this.chaseView?.destroy();
    this.hud.destroy();
    this.debug.destroy();
    super.destroy();
  }

  public onFixedUpdate(dt: number): void {
    this.runtime.fixedUpdate(dt);
  }

  public onUpdate(dt: number): void {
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
      this.trajectory.show(dots, launch.weakened ? 0xfbbf24 : 0x67e8f9);
    } else {
      this.trajectory.hide();
    }
    this.drawPullIndicator(preview);

    // Camera: player at ~70% of the screen, look-ahead while aiming upward.
    let lookAhead = 0;
    if (launch && launch.direction.y < 0) {
      lookAhead = -C.AIM_LOOK_AHEAD_PX * launch.power * -launch.direction.y;
    }
    const belowPlayer = ((1 - C.CAMERA_PLAYER_SCREEN_Y) * this.viewHeight) / this.worldScale;
    camera.maxY = this.level.floorY - belowPlayer;
    const chase = this.runtime.chase;
    if (chase && chase.state === 'running') {
      // The camera never shows the area below the cut-off line: the closing doors push it up.
      camera.maxY = Math.min(camera.maxY, chase.lineY + CHASE_CAMERA_MARGIN - belowPlayer);
    }
    camera.follow(player.body.position.y, dt, lookAhead);
    const shake = camera.updateShake(dt);
    this.world.position.set(
      (this.viewWidth - C.WORLD_WIDTH * this.worldScale) / 2 + shake.offsetX,
      this.viewHeight * C.CAMERA_PLAYER_SCREEN_Y - camera.y * this.worldScale + shake.offsetY,
    );

    // Views
    this.worldView.update(dt);
    this.labHazards.update(dt, this.debug.visible);
    this.blackout.sync(player.body.position.x, player.body.position.y);
    this.chaseView?.update(dt, player.body.position.y);
    const lookTarget = launch
      ? this.world.toGlobal({
          x: player.body.position.x + launch.direction.x * 120,
          y: player.body.position.y + launch.direction.y * 120,
        })
      : null;
    this.playerView.sync(player, dt, lookTarget);

    this.hud.update(player.hp, player.ink, this.runtime.depthMeters, launch ? launch.inkCost : null, player.infiniteInk);
    this.debug.update(player, dt, this.engine.time.scale * this.engine.time.debugScale, this.debugExtra());
    this.updateExtra(dt);
  }

  // ---------------------------------------------------------------------------
  // Runtime event handlers (shared feedback)
  // ---------------------------------------------------------------------------

  private handleLaunch(outcome: LaunchOutcome): void {
    this.playerView.playLaunch();
    this.hideHint();
    this.engine.audio.playSfx('slingshot_release');
    this.onLaunch(outcome);
  }

  private handleNoInk(): void {
    this.hud.flashNoInk();
    this.playerView.playNoInk();
    this.engine.audio.playSfx('ink_empty');
  }

  private handleContact(contact: ContactEvent): void {
    if (contact.collider.surface === 'BOUNCE_PAD') {
      this.worldView.pulsePad(contact.collider);
      this.engine.camera.addShake(2);
    }
  }

  private handleAttached(contact: ContactEvent): void {
    this.playerView.playAttach(contact.impactSpeed);
    this.engine.audio.playSfx('attach_suction');
  }

  private handleHit(collider: Collider): void {
    this.engine.camera.addShake(collider.tag === 'electric' ? 12 : 9);
    this.playerView.playHit(collider.tag === 'electric' ? 'electric' : 'normal');
    this.engine.audio.playSfx('hurt');
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  private handlePointerDown(e: FederatedPointerEvent): void {
    // Buttons bubble their presses up to the scene container: ignore those.
    if (e.target !== this.container) return;
    this.onScreenPointerDown();
    this.engine.input.beginDrag(e.global.x, e.global.y, e.pointerId);
    this.engine.audio.playSfx('slingshot_pull');
  }

  private handlePointerMove(e: FederatedPointerEvent): void {
    this.engine.input.updateDrag(e.global.x, e.global.y, e.pointerId);
  }

  private handlePointerUp(e: FederatedPointerEvent): void {
    const pull = this.engine.input.endDrag(e.pointerId);
    if (pull) this.runtime.queueRelease(pull);
  }

  private handlePointerCancel(): void {
    this.engine.input.cancelDrag();
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const key = e.key.toLowerCase();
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
      case 'escape':
        this.handleBack();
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

  protected showMessage(text: string, color: number, duration = 1.2): void {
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

  private drawPullIndicator(preview: AimPreview): void {
    const g = this.pullIndicator.clear();
    const sling = this.engine.input.slingshot;
    if (!sling.isDragging || this.runtime.controlsLocked) return;

    const { dragStart, dragCurrent } = sling;
    const maxDrag = maxDragPx(this.viewWidth);
    g.circle(dragStart.x, dragStart.y, C.MIN_DRAG_PX).stroke({ width: 1.5, color: 0xffffff, alpha: 0.35 });
    g.circle(dragStart.x, dragStart.y, maxDrag).stroke({ width: 1, color: 0xffffff, alpha: 0.08 });

    let color = 0x94a3b8;
    let power = 0;
    if (preview) {
      if (preview.outcome.kind === 'launch') {
        power = preview.outcome.power;
        color = preview.outcome.weakened ? 0xfbbf24 : power > 0.85 ? 0xf472b6 : 0x67e8f9;
      } else {
        color = 0xf87171;
      }
    }
    g.moveTo(dragStart.x, dragStart.y)
      .lineTo(dragCurrent.x, dragCurrent.y)
      .stroke({ width: 3 + power * 3, color, alpha: 0.75, cap: 'round' });
    g.circle(dragCurrent.x, dragCurrent.y, 7 + power * 6).fill({ color, alpha: 0.8 });
  }

  private layout(width: number, height: number): void {
    this.viewWidth = width;
    this.viewHeight = height;
    this.hitRect.width = width;
    this.hitRect.height = height;
    this.worldScale = Math.min(width / (C.WORLD_WIDTH + SIDE_MARGIN * 2), height / MIN_VISIBLE_WORLD_H);
    this.world.scale.set(this.worldScale);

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
    const hudBottom = top + 96;
    this.hudBg.clear().rect(0, 0, width, hudBottom).fill({ color: 0x020617, alpha: 0.6 });
    this.hud.layout(width, top + 36);
    this.backButton.position.set(52, top + 16);

    this.debug.screen.position.set(8, top + 100);
    this.hintText.style.wordWrapWidth = Math.min(width - 24, 520);
    this.hintText.position.set(width / 2, height - 10);
    this.messageText.position.set(width / 2, height * 0.38);
    this.chaseView?.layout(width, height);
    this.layoutExtra(width, height, hudBottom);
    this.refreshTexts();
  }
}
