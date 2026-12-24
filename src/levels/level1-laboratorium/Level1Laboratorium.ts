import gsap from 'gsap';
import { Graphics } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import type { SceneContext } from '../../engine/Scene';
import type { ScriptAction } from '../../game/script/LevelScript';
import type { Vec2 } from '../../physics/types';
import { stationPanelText, t, type TranslationKey } from '../../i18n';
import { prefersReducedMotion } from '../../anim/motion';
import { chaseCue, musicLayers, SILENT_LAYERS } from '../../audio/MusicDirector';
import { StageScene } from '../../scenes/gameplay/StageScene';
import type { TipIllustration } from '../../ui/TipBubble';
import type { LevelLaunch, LevelMetadata } from '../types';
import { STAGE_DEPTHS } from '../stageDepths';
import { LEVEL1_BACKDROP } from './data/level1Backdrop';
import { AIRLOCK, HALL, HALL_GROUP, TANK } from './data/level1Map';
import { LEVEL1 } from './data/level1Script';
import { LabBackdropView } from './view/LabBackdropView';
import { createLabHazardArt } from './view/labHazardArt';
import { LabSurfacesView } from './view/LabSurfacesView';
import { LabFittingsView } from './view/LabFittingsView';
import { LabParallaxView } from './view/LabParallaxView';
import { LabLighting } from './view/LabLighting';
import { LabAmbientFx } from './view/LabAmbientFx';
import { ChaseArtView } from './view/ChaseArtView';
import { ShaftFramesView } from './view/ShaftFramesView';
import { LabDoorArt } from './view/LabDoorArt';
import { TankView } from './view/TankView';
import { FinaleView } from './view/FinaleView';
import { LabWindowsView } from './view/scientists/LabWindowsView';
import { LEVEL1_PARALLAX } from './data/level1Parallax';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { MENU_HERO_ZOOM, StartMenuOverlay } from '../../ui/StartMenuOverlay';

/** The camera glide from the menu close-up into the level (s). */
const MENU_GLIDE_S = 1.1;
/** The prologue starts this long after "Escape" (the menu is mostly gone by then). */
const MENU_INTRO_DELAY_S = 0.45;

/** The hall hum starts this far (world px) before the hero enters the hall. */
const HALL_HUM_MARGIN = 500;
/** Freeze-frame tips the script asks for, by id. */
const TIPS: Partial<Record<string, { text: TranslationKey; illustration?: TipIllustration }>> = {
  ink: { text: 'level_tip_ink' },
  restart: { text: 'level_tip_restart' },
  liftCall: { text: 'level_tip_liftCall', illustration: 'sensor' },
  sensor: { text: 'level_tip_sensor', illustration: 'sensor' },
};

/**
 * Akt I — Etap 1: Podwodne Laboratorium (3000 m - 2000 m).
 * Motyw: Ucieczka z klatki (Człowiek vs Instynkt).
 *
 * Greybox build following `implementation-plans/02-poziom1-laboratorium.md`: shared gameplay
 * runtime, five sections with the lab mechanics, the level script (prologue, station mood,
 * scientists, blackout, lockdown, bulkhead chase, purge-valve finale), checkpoints and saving.
 */
export class Level1Laboratorium extends StageScene {
  public static readonly metadata: LevelMetadata = {
    id: 'level1-laboratorium',
    name: 'Podwodne Laboratorium',
    ...STAGE_DEPTHS['level1-laboratorium'],
    musicTrack: 'level1_lab',
  };

  private readonly backdrop = new LabBackdropView(LEVEL1_BACKDROP, this.worldClock);
  private readonly finale: FinaleView;
  /** Ambient bubbles: grates, FEED tubes, leaky joints, stray bubbles (M2). */
  private readonly ambient: LabAmbientFx;
  /** Lamps, beacons, colour wash and vignette (art look of the `lighting` slot). */
  private readonly lighting: LabLighting;
  /** Observation windows with the scientists as rigs (art look, L1–L3). */
  private readonly windows: LabWindowsView;
  /** The prologue tank: glass, aerator, latch, lid and status diode (L7). */
  private readonly tank: TankView;
  /** Water and the three parallax layers (art look of the `backdrop` slot). */
  private readonly parallax: LabParallaxView;
  private readonly fittings: LabFittingsView;
  /** Riveted steel beside the channel on wide screens and in the hall's zoom-out (J3). */
  private readonly frames: ShaftFramesView;
  /** Screen-space colour wash of the station state (amber warning, red alarm). */
  private readonly tint = new Graphics();
  private readonly tintState = { alpha: 0 };
  private readonly startMenu: StartMenuOverlay | null = null;
  private elapsed = 0;

  /** @param launch where it was opened from: back target, debug start section, graphics, next level, start menu. */
  constructor(engine: Engine, launch: LevelLaunch) {
    super(engine, launch, {
      metadata: Level1Laboratorium.metadata,
      level: LEVEL1,
      background: [0x061a2e, 0x020a14],
      next: 'level2-row-oceaniczny',
      textPrefix: 'level1',
      replay: (again) => new Level1Laboratorium(engine, again),
    });
    const { startMenu } = launch;
    if (startMenu) {
      this.startMenu = new StartMenuOverlay(engine, {
        start: () => this.leaveStartMenu(),
        playLevel: startMenu.playLevel,
        skinChanged: (skin, locked) => {
          this.playerView.setSkin(skin);
          this.playerView.silhouette = locked;
        },
      });
    }
    // The lamps' light lands on the level's rect solids (pools on shelves, washes on walls).
    const lit = LEVEL1.solids.flatMap((solid) => (solid.shape.kind === 'rect' ? [solid.shape] : []));
    this.lighting = new LabLighting(LEVEL1_BACKDROP, engine.textures, this.vfx, lit);
    this.ambient = new LabAmbientFx(LEVEL1_BACKDROP, LEVEL1.sections, engine.textures, this.vfx, C.WORLD_WIDTH);
    this.windows = new LabWindowsView(
      LEVEL1_BACKDROP.windows,
      engine.textures,
      this.worldClock,
      C.WORLD_WIDTH,
      () => engine.audio.playSfx('glass_tap'),
      this.vfx,
    );
    this.tank = new TankView(TANK, engine.textures, this.worldClock, this.vfx);
    this.finale = new FinaleView(engine.textures, this.worldClock);
    this.useDoorArt(this.tank);
    const doorArts = new Map<string, LabDoorArt>();
    for (const door of LEVEL1.doors ?? []) {
      if (door.id === this.tank.doorId) continue;
      const art = new LabDoorArt(door, engine.textures, this.worldClock, this.vfx);
      doorArts.set(door.id, art);
      this.useDoorArt(art);
    }
    // The lower airlock door slamming starts the cycle on the upper one (amber lamp, pumps).
    const airlockLow = doorArts.get('airlock-low');
    const airlockHigh = doorArts.get('airlock-high');
    if (airlockLow && airlockHigh) airlockLow.onClosed = () => airlockHigh.cycle([AIRLOCK.left, AIRLOCK.right], AIRLOCK.top, AIRLOCK.bottom);
    this.frames = new ShaftFramesView(engine.textures, LEVEL1.sections, C.WORLD_WIDTH);
    this.parallax = new LabParallaxView(LEVEL1_PARALLAX, LEVEL1.sections, engine.textures, C.WORLD_WIDTH, LEVEL1_BACKDROP);
    this.fittings = new LabFittingsView(LEVEL1_BACKDROP, engine.textures);
    if (this.runtime.chase) {
      engine.audio.preloadChaseTheme();
      this.useChaseArt(new ChaseArtView(this.runtime.chase, engine.textures, this.vfx, (k) => {
        if (!prefersReducedMotion()) engine.camera.addShake(2 + 4 * k);
      }));
    }
    this.useSurfacesArt(new LabSurfacesView(LEVEL1, engine.textures, this.worldClock, C.WORLD_WIDTH));
    // Intake fans of the hall suction: in the airlock's wall blocks right under the hall floor.
    const fans = [
      { x: AIRLOCK.left / 2, y: HALL.bottom + 45 },
      { x: (AIRLOCK.right + C.WORLD_WIDTH) / 2, y: HALL.bottom + 45 },
    ];
    for (const view of createLabHazardArt({ runtime: this.runtime, textures: engine.textures, clock: this.worldClock, vfx: this.vfx, machinesGroup: HALL_GROUP, zones: LEVEL1.zones, fans })) this.useHazardArt(view);
  }

  public override onEnter(ctx: SceneContext): void {
    this.tint.alpha = 0;
    this.screenBack.addChild(this.tint);
    this.worldBack.addChild(this.frames.container, this.parallax.container, this.ambient.container, this.fittings.container, this.backdrop.back, this.windows.container, this.tank.back);
    this.worldFront.addChild(this.tank.front);
    this.views.register('backdrop', 'art', this.frames.container, this.parallax.container, this.fittings.container, this.ambient.container, this.windows.container, this.tank.back, this.tank.front);
    this.views.register('backdrop', 'greybox', this.backdrop.windows, this.backdrop.fittings);
    this.worldDecor.addChild(this.backdrop.decor, this.lighting.world);
    this.screenFront.addChild(this.lighting.screen, this.finale.container);
    // Greybox light: the flat wash behind the world and the simple beacons.
    this.views.register('lighting', 'greybox', this.tint, this.backdrop.decor);
    this.views.register('lighting', 'art', this.lighting.world, this.lighting.screen);
    super.onEnter(ctx);
    if (this.startMenu) {
      // The prologue waits under the menu, the camera frames the tank close up.
      this.runtime.holdIntro(true);
      this.menuCam.on = 1;
      this.playerView.menuZoom.v = MENU_HERO_ZOOM;
      this.setChromeAlpha(0);
      this.ui.addChild(this.startMenu);
      this.layoutStartMenu(ctx.width, ctx.height);
      this.startMenu.playIntro();
    }
  }

  /** Whether the start menu is still up (a test hook, too). */
  public get startMenuOpen(): boolean {
    return !!this.startMenu && !this.startMenu.isLeaving;
  }

  /** "Escape" in the start menu: the camera glides into the level and the prologue begins. */
  private leaveStartMenu(): void {
    const glide = prefersReducedMotion() ? MENU_GLIDE_S * 0.5 : MENU_GLIDE_S;
    this.worldClock.to(this.menuCam, { on: 0, duration: glide, ease: 'power2.inOut' });
    this.worldClock.to(this.playerView.menuZoom, { v: 1, duration: glide, ease: 'power2.inOut' });
    const chrome = { alpha: 0 };
    gsap.to(chrome, { alpha: 1, duration: 0.5, delay: glide * 0.6, onUpdate: () => this.setChromeAlpha(chrome.alpha) });
    this.worldClock.add(gsap.delayedCall(MENU_INTRO_DELAY_S, () => this.runtime.holdIntro(false)));
  }

  public override onBackButton(): boolean {
    // The main menu: nothing to go back from. While it slides away, "back" waits.
    if (this.startMenuOpen) return false;
    return this.startMenu?.visible ? true : super.onBackButton();
  }

  protected override inputEnabled(): boolean {
    return !this.startMenuOpen;
  }

  public override destroy(): void {
    this.engine.audio.setChaseTheme('off');
    this.backdrop.destroy();
    this.finale.destroy();
    this.parallax.destroy();
    this.fittings.destroy();
    this.frames.destroy();
    this.windows.destroy();
    this.lighting.destroy();
    this.ambient.destroy();
    this.startMenu?.destroy();
    super.destroy();
  }

  protected override onScriptAction(action: ScriptAction, instant: boolean): void {
    switch (action.type) {
      case 'station':
        this.applyStation(instant);
        break;
      case 'scientist':
        this.backdrop.react(action.id, action.reaction, instant);
        this.windows.react(action.id, action.reaction, instant);
        if (!instant && (action.reaction === 'pressPanel' || action.reaction === 'pressButton')) this.engine.audio.playSfx('panel_click');
        break;
      case 'door':
        // The tank lid pops open: Oktuś is startled (prologue, design §3.4).
        if (action.id === 'tank-lid' && action.open && !instant) this.playerView.playStartle();
        break;
      case 'hint':
        if (this.firstTime('shot-hint')) this.showShotHint();
        break;
      case 'tip': {
        const tip = TIPS[action.id];
        if (tip) this.showScriptTip(action, tip.text, tip.illustration);
        break;
      }
      default:
        break;
    }
  }

  /** The trench outro in the target graphics; the greybox keeps the plain fade (plan 03, L10). */
  protected override playOutro(duration: number): boolean {
    if (this.views.shown('backdrop') !== 'art') return false;
    this.finale.play(duration, prefersReducedMotion());
    return true;
  }

  protected override beatLookTarget(): Vec2 | null {
    return this.backdrop.windowNear(this.runtime.player.body.position.y);
  }

  protected override onScriptReset(): void {
    // A restart plays the chase music from its intro again.
    this.engine.audio.setChaseTheme('off');
    this.backdrop.reset();
    this.finale.reset();
    this.windows.reset();
    this.applyStation(true);
  }

  protected override handleExtraKey(key: string): boolean {
    // 7: restart in the safe pocket right before the bulkhead chase (the last checkpoint).
    if (key === '7') {
      this.restartAtLastCheckpoint();
      return true;
    }
    return false;
  }

  protected override layoutExtra(width: number, height: number, hudBottom: number): void {
    super.layoutExtra(width, height, hudBottom);
    this.tint.clear().rect(0, 0, width, height).fill({ color: 0xffffff });
    this.lighting.layout(width, height);
    this.finale.layout(width, height);
    this.layoutStartMenu(width, height);
  }

  private layoutStartMenu(width: number, height: number): void {
    if (this.startMenu) this.setMenuFrame(this.startMenu.layout(width, height, { w: TANK.right - TANK.left, h: -TANK.top }));
  }

  protected override updateExtra(dt: number): void {
    super.updateExtra(dt);
    this.elapsed += dt;
    // Machine hall hum while the hero is in or near the running hall (§3.8).
    const y = this.runtime.player.body.position.y;
    const nearHall = y < HALL.bottom + HALL_HUM_MARGIN && y > HALL.top - HALL_HUM_MARGIN;
    if (nearHall && !this.runtime.isGroupOffline(HALL_GROUP)) this.engine.audio.startLoop('hall_machines');
    else this.engine.audio.stopLoop('hall_machines');
    this.backdrop.update(dt);
    this.finale.update(dt);
    if (this.startMenu?.visible) {
      const p = this.world.toGlobal(this.runtime.player.body.position);
      this.startMenu.setHeroPosition(p.x, p.y);
    }
    // Adaptive music (N5): layers by station state, section and the hall's power.
    // From the moment the bulkheads set off to the valve the composed chase music replaces the synthesized layers.
    const r = this.runtime;
    const cue = chaseCue(r.station.state, r.chase?.state === 'running' || r.chase?.state === 'stopped');
    this.engine.audio.setChaseTheme(cue);
    this.engine.audio.setMusicLayers(
      cue === 'on'
        ? SILENT_LAYERS
        : musicLayers({ state: r.station.state, section: this.level.sections[r.sectionIndex]?.id ?? '', hallRunning: !r.isGroupOffline(HALL_GROUP) }),
    );
    if (this.views.shown('backdrop') === 'art') {
      this.parallax.setReducedMotion(prefersReducedMotion());
      this.parallax.update(dt, this.band, this.engine.getQualitySettings().parallaxLayers);
      this.fittings.update(this.band);
      this.frames.update(this.band, this.sideMarginWorld);
      this.ambient.update(dt, this.band, !this.runtime.isGroupOffline(HALL_GROUP));
      this.tank.update(dt, this.band, prefersReducedMotion());
      this.windows.update(dt, this.band, prefersReducedMotion(), this.runtime.player.body.position);
    }
    if (this.views.shown('lighting') === 'art') {
      this.lighting.update(dt, this.band, this.runtime.station.state, prefersReducedMotion(), this.lightDip);
    }
    const look = this.runtime.station.look;
    // Alarm states pulse the red wash (gently when reduced motion is preferred).
    const depth = prefersReducedMotion() ? 0.08 : 0.3;
    const pulse = look.alarm ? 1 - depth + depth * Math.sin(this.elapsed * 5) : 1;
    this.tint.alpha = this.tintState.alpha * pulse;
  }

  protected override refreshTexts(): void {
    super.refreshTexts();
    this.parallax.refreshTexts();
    this.fittings.setFeedLabel(t('level1_sign_feed'));
    this.setPanels();
  }

  /** Status screens in both looks: the station's text in the current language. */
  private setPanels(): void {
    const { look, panel } = this.runtime.station;
    const text = stationPanelText(panel);
    this.backdrop.setStation(look, text);
    this.fittings.setStation(text, look.color);
  }

  private applyStation(instant: boolean): void {
    const station = this.runtime.station;
    const look = station.look;
    this.setPanels();
    this.windows.setStation(station.state, instant);
    this.tint.tint = look.color;
    gsap.killTweensOf(this.tintState);
    if (instant) this.tintState.alpha = look.tint;
    else this.worldClock.to(this.tintState, { alpha: look.tint, duration: 0.8, ease: 'sine.inOut' });
  }
}
