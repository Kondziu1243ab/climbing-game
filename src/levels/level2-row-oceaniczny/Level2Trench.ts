import gsap from 'gsap';
import { BlurFilter, Container, Text } from 'pixi.js';
import type { Engine } from '../../engine/Engine';
import type { SceneContext } from '../../engine/Scene';
import type { FailReason, LaunchOutcome } from '../../game/GameplayRuntime';
import type { RespawnPoint } from '../../game/level/checkpoints';
import type { ScriptAction } from '../../game/script/LevelScript';
import type { LightSource } from '../../game/light/LightField';
import { collectLights } from '../../game/light/collectLights';
import { t, type TranslationKey } from '../../i18n';
import { recordCompletion } from '../../save/progress';
import { prefersReducedMotion } from '../../anim/motion';
import { depthAtY } from '../../game/level/depthMapping';
import { GameplayScene } from '../../scenes/gameplay/GameplayScene';
import { LevelCompleteOverlay } from '../../ui/LevelCompleteOverlay';
import { FailOverlay } from '../../ui/FailOverlay';
import { ShotHintView } from '../../ui/ShotHintView';
import { DarknessView } from '../../render/world/DarknessView';
import { TrenchGreyboxView } from '../../render/world/TrenchGreyboxView';
import { WreckGreyboxView } from '../../render/world/WreckGreyboxView';
import { UI_FONT } from '../../app/fonts';
import { UI_PALETTE as P } from '../../art/palette';
import type { Isopod } from '../../game/wreck/Isopod';
import type { ValveWheel } from '../../game/wreck/ValveWheel';
import type { SoundId } from '../../audio/types';
import type { LevelLaunch, LevelMetadata } from '../types';
import { LEVEL2 } from './data/level2Script';

/** The failure screen comes up once the hero has sunk (~1 s fail animation). */
const FAIL_SCREEN_DELAY_S = 0.8;

/** How far the wreck slides down past the camera in the outro (world px). */
const OUTRO_SLIDE_PX = 1800;

/** Tips are shown once per app session (not again after a restart). */
const tipsShown = new Set<string>();
const TIPS: Partial<Record<string, TranslationKey>> = {
  inkFlash: 'level_tip_inkFlash',
  angler: 'level_tip_angler',
  valve: 'level_tip_valve',
  isopod: 'level_tip_isopod',
  hook: 'level_tip_hook',
  skylight: 'level_tip_skylight',
};

/**
 * Act I — Stage 2: Ocean Trench (2000 m → 1000 m). Theme: Fear vs. Curiosity.
 *
 * Rebuilt after `implementation-plans/08-poziom2-przebudowa-trzy-sekcje.md`. For now only section 1
 * exists: the wreck of the ABYSS convoy (2000 → 1700 m) — five rooms in darkness (valve wheels on
 * the hatches, isopods, swinging cargo hooks, tilted cabins) and the bridge collapse, a countdown
 * that ends with the escape through the skylight while the wreck slides into the abyss. Sections 2
 * and 3 come later. Darkness works in both graphics modes (key `L` toggles it).
 */
export class Level2Trench extends GameplayScene {
  public static readonly metadata: LevelMetadata = {
    id: 'level2-row-oceaniczny',
    name: 'Rów Oceaniczny',
    startDepthMeters: 2000,
    endDepthMeters: 1000,
    musicTrack: 'level2_trench',
  };

  private readonly darkness: DarknessView;
  private readonly creatures: TrenchGreyboxView;
  private readonly wreck: WreckGreyboxView;
  /** The collapse countdown (screen space, top centre). */
  private readonly timerBox = new Container();
  private readonly timerLabel = new Text({ text: '', style: { fontFamily: UI_FONT, fontSize: 11, fontWeight: '800', fill: P.danger, letterSpacing: 2, align: 'center' } });
  private readonly timerText = new Text({ text: '', style: { fontFamily: UI_FONT, fontSize: 30, fontWeight: '900', fill: P.text, align: 'center' } });
  private outroTween: gsap.core.Tween | null = null;
  private readonly slide = { y: 0 };
  private readonly lightBuf: LightSource[] = [];
  private readonly overlay: LevelCompleteOverlay;
  private readonly failOverlay: FailOverlay;
  private readonly failBlur = new BlurFilter({ strength: 6, quality: 2 });
  private failCall: gsap.core.Tween | null = null;
  private shotHint = false;
  private readonly shotHintView = new ShotHintView();
  private readonly onBack: () => void;
  private readonly startSection: number;
  private readonly startCheckpoint: number;
  /** Previous creature states, to play each warning sound once. */
  private rockWarn: boolean[] = [];
  private rockFall: boolean[] = [];
  private anglerState: string[] = [];

  constructor(engine: Engine, launch: LevelLaunch) {
    const { viewMode, onBack, onNext } = launch;
    super(engine, {
      viewMode,
      level: LEVEL2,
      musicTrack: Level2Trench.metadata.musicTrack,
      onBack,
      background: [0x04121f, 0x01060d],
      holdOnFail: true,
    });
    this.onBack = onBack;
    this.startSection = launch.startSection ?? 0;
    this.startCheckpoint = launch.startCheckpoint ?? 0;
    this.darkness = new DarknessView(engine.app.renderer);
    this.creatures = new TrenchGreyboxView(this.runtime);
    this.wreck = new WreckGreyboxView(this.runtime);
    this.timerLabel.anchor.set(0.5, 0);
    this.timerText.anchor.set(0.5, 0);
    this.timerText.y = 14;
    this.timerBox.addChild(this.timerLabel, this.timerText);
    this.timerBox.visible = false;
    this.failOverlay = new FailOverlay(
      () => this.retry(),
      () => this.handleBack(),
    );
    const next = onNext ?? onBack;
    this.overlay = new LevelCompleteOverlay(
      () => {
        engine.audio.playSfx('ui_click');
        next();
      },
      () => {
        engine.audio.playSfx('ui_click');
        engine.setScene(new Level2Trench(engine, { onBack: this.onBack, onNext, viewMode: this.views.mode }));
      },
    );
  }

  public override onEnter(ctx: SceneContext): void {
    this.worldDark.addChild(this.darkness.container);
    this.worldOverDark.addChild(this.wreck.container, this.creatures.container);
    this.ui.addChild(this.timerBox, this.shotHintView, this.failOverlay, this.overlay);
    super.onEnter(ctx);
    if (this.startCheckpoint > 0) this.runtime.restartAtCheckpoint(Math.min(this.startCheckpoint, this.level.checkpoints.length - 1));
    else if (this.startSection > 0) this.runtime.teleportToSection(this.startSection);
  }

  public override destroy(): void {
    this.closeFailScreen();
    this.outroTween?.kill();
    this.wreck.destroy();
    this.failBlur.destroy();
    this.shotHintView.destroy();
    this.darkness.destroy();
    this.overlay.destroy();
    super.destroy();
  }

  protected override introOnEnter(): boolean {
    return this.startSection === 0 && this.startCheckpoint === 0;
  }

  protected sectionName(index: number): string {
    return t(`level2_section_${this.level.sections[index].id}` as TranslationKey);
  }

  protected override keysHint(): string {
    return t('level_keys');
  }

  protected override hintTextFor(): string {
    const keys = this.viewWidth >= 600 ? this.keysHint() : '';
    const shot = this.shotHint ? t('level_hint_first_shot') : '';
    return [shot, keys].filter(Boolean).join('\n');
  }

  protected override onLaunch(_outcome: LaunchOutcome): void {
    this.shotHint = false;
    this.shotHintView.hide();
  }

  protected override onFail(reason: FailReason): void {
    this.failCall?.kill();
    this.failCall = gsap.delayedCall(FAIL_SCREEN_DELAY_S, () => {
      this.failCall = null;
      const r = this.runtime;
      const stops = this.level.depth;
      const at = (y: number) => depthAtY(stops, y);
      this.world.filters = [this.failBlur];
      this.failOverlay.show(
        {
          title: t(reason === 'caught' ? 'level2_fail_caught' : reason === 'timeout' ? 'level2_fail_timeout' : 'fail_title_hp'),
          depth: r.depthMeters,
          section: this.sectionName(r.sectionIndex),
          stageBottom: stops[0].meters,
          stageTop: stops[stops.length - 1].meters,
          checkpoints: this.level.checkpoints.map((c) => Math.round(at(c.spawn.y))),
          activeCheckpoint: r.checkpoints.index,
        },
        prefersReducedMotion(),
      );
    });
  }

  protected override onRespawn(point: RespawnPoint): void {
    super.onRespawn(point);
    this.closeFailScreen();
  }

  private retry(): void {
    this.engine.audio.playSfx('ui_click');
    this.runtime.respawn();
  }

  private closeFailScreen(): void {
    this.failCall?.kill();
    this.failCall = null;
    this.failOverlay.hide();
    this.world.filters = null;
  }

  protected override onCheckpoint(index: number): void {
    if (index > 0) {
      this.engine.audio.playSfx('checkpoint');
      this.showToast('checkpoint', t('level_checkpoint'));
    }
  }

  protected override sectionCardText(index: number): string | null {
    const section = this.level.sections[index];
    if (!section) return null;
    const depth = Math.round(depthAtY(this.level.depth, section.bottom) / 10) * 10;
    return `${depth} m — ${this.sectionName(index)}`;
  }

  protected override onFinish(): void {}

  protected override onStunned(): void {
    this.engine.audio.playSfx('sensor_blind');
  }

  protected override onScriptAction(action: ScriptAction, instant: boolean): void {
    switch (action.type) {
      case 'hint':
        if (!instant && this.introOnEnter() && !this.shotHint && !tipsShown.has('inkFlash')) {
          this.shotHint = true;
          this.shotHintView.show(prefersReducedMotion());
          this.refreshTexts();
        }
        break;
      case 'tip':
        if (instant || tipsShown.has(action.id)) break;
        {
          const key = TIPS[action.id];
          if (!key) break;
          tipsShown.add(action.id);
          this.showTip(t(key), action.target, null);
        }
        break;
      default:
        break;
    }
  }

  protected override onIsopodCurled(_isopod: Isopod): void {
    this.engine.audio.playSfx('clamp_close' as SoundId);
  }

  protected override onValveOpened(_valve: ValveWheel): void {
    this.engine.audio.playSfx('valve_open' as SoundId);
    this.shake(3);
  }

  /** The outro: the wreck slides down into the abyss below the hero (its scenery layers move). */
  protected override playOutro(duration: number): boolean {
    const layers = this.sceneryLayers();
    this.outroTween?.kill();
    this.slide.y = 0;
    this.outroTween = this.worldClock.to(this.slide, {
      y: OUTRO_SLIDE_PX,
      duration,
      ease: 'power2.in',
      onUpdate: () => {
        for (const layer of layers) layer.y = this.slide.y;
      },
    });
    return true;
  }

  protected override onScriptReset(): void {
    this.outroTween?.kill();
    this.outroTween = null;
    this.slide.y = 0;
    for (const layer of this.sceneryLayers()) layer.y = 0;
  }

  protected override onComplete(): void {
    const r = this.runtime;
    const s = r.player.stats;
    const fullRun = r.restarts === 0;
    const result = recordCompletion('level2-row-oceaniczny', r.runTime, { next: 'level3-rafa', fullRun });
    this.overlay.show({
      title: t('level2_complete'),
      timeS: r.runTime,
      jumps: s.jumps,
      shrimps: s.shrimps,
      hits: s.hits,
      newRecord: result.newRecord,
      bestTimeS: result.progress.levels['level2-row-oceaniczny']?.bestTimeS ?? null,
      usedCheckpoints: !fullRun,
    });
  }

  protected override handleExtraKey(key: string): boolean {
    const trench = this.runtime.trench;
    if (key === 'l' || key === 'L') {
      if (trench) trench.darknessOff = !trench.darknessOff;
      return true;
    }
    // 5: restart at the last checkpoint (the bridge, before the collapse).
    if (key === '5') {
      this.runtime.restartAtCheckpoint(this.level.checkpoints.length - 1);
      return true;
    }
    return false;
  }

  protected override layoutExtra(width: number, height: number): void {
    this.timerBox.position.set(width / 2, 64);
    this.failOverlay.layout(width, height);
    this.overlay.layout(width, height);
  }

  protected override updateExtra(dt: number): void {
    const r = this.runtime;
    const trench = r.trench;
    const band = this.band;
    this.creatures.update(dt, band);
    this.wreck.update(dt, band);
    this.updateTimer();
    if (trench) {
      const lights = collectLights(r, band.top, band.bottom, this.lightBuf);
      this.darkness.update(this.world, this.viewWidth, this.viewHeight, lights, trench.darknessOpacity(r.player.body.position.y));
      this.playCreatureSounds(trench);
    }
    if (this.shotHintView.visible) {
      const p = this.world.toGlobal(r.player.body.position);
      this.shotHintView.setAnchor(p.x, p.y, this.viewWidth, this.viewHeight);
    }
  }

  private updateTimer(): void {
    const timer = this.runtime.timer;
    this.timerBox.visible = timer !== null && !this.runtime.isFailing;
    if (!timer) return;
    const left = Math.max(0, timer.left);
    this.timerLabel.text = t('level2_timer');
    this.timerText.text = left.toFixed(1);
    // The last five seconds pulse red.
    const urgent = left < 5;
    this.timerText.style.fill = urgent ? P.danger : P.text;
    this.timerText.scale.set(urgent ? 1 + 0.08 * Math.abs(Math.sin(left * Math.PI * 2)) : 1);
  }

  private playCreatureSounds(trench: NonNullable<GameplayScene['runtime']['trench']>): void {
    const audio = this.engine.audio;
    const player = this.runtime.player.body.position;
    const near = (y: number) => Math.abs(y - player.y) < 700;
    trench.rocks.forEach((rock, i) => {
      if (rock.warning && !this.rockWarn[i] && near(rock.shape.y)) audio.playSfx('net_warning' as SoundId);
      if (rock.falling && !this.rockFall[i] && near(rock.shape.y)) audio.playSfx('glass_bump' as SoundId);
      this.rockWarn[i] = rock.warning;
      this.rockFall[i] = rock.falling;
    });
    trench.anglers.forEach((a, i) => {
      if (a.state !== this.anglerState[i] && near(a.shape.y)) {
        if (a.state === 'telegraph') audio.playSfx('clamp_warning' as SoundId);
        else if (a.state === 'dash') audio.playSfx('clamp_close' as SoundId);
      }
      this.anglerState[i] = a.state;
    });
  }
}
