import gsap from 'gsap';
import { BlurFilter } from 'pixi.js';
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
import type { SoundId } from '../../audio/types';
import type { LevelLaunch, LevelMetadata } from '../types';
import { LEVEL2 } from './data/level2Script';

/** The failure screen comes up once the hero has sunk (~1 s fail animation). */
const FAIL_SCREEN_DELAY_S = 0.8;

let flashTipShown = false;
let anglerTipShown = false;

/**
 * Act I — Stage 2: Ocean Trench (2000 m → 1000 m). Theme: Fear vs. Curiosity.
 *
 * Greybox build following `implementation-plans/07-poziom2-row-oceaniczny.md`: shared gameplay
 * runtime, five sections with darkness, ink flashes, jellyfish, anglerfish, rockslides, vents, the
 * hanging plate and the moray chase. Darkness works in both graphics modes (key `L` toggles it).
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
  private readonly lightBuf: LightSource[] = [];
  private readonly overlay: LevelCompleteOverlay;
  private readonly failOverlay: FailOverlay;
  private readonly failBlur = new BlurFilter({ strength: 6, quality: 2 });
  private failCall: gsap.core.Tween | null = null;
  private shotHint = false;
  private readonly shotHintView = new ShotHintView();
  private readonly onBack: () => void;
  private readonly startSection: number;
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
    this.darkness = new DarknessView(engine.app.renderer);
    this.creatures = new TrenchGreyboxView(this.runtime);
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
    this.worldOverDark.addChild(this.creatures.container);
    this.ui.addChild(this.shotHintView, this.failOverlay, this.overlay);
    super.onEnter(ctx);
    if (this.startSection > 0) this.runtime.teleportToSection(this.startSection);
  }

  public override destroy(): void {
    this.closeFailScreen();
    this.failBlur.destroy();
    this.shotHintView.destroy();
    this.darkness.destroy();
    this.overlay.destroy();
    super.destroy();
  }

  protected override introOnEnter(): boolean {
    return this.startSection === 0;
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
          title: t(reason === 'caught' ? 'level2_fail_caught' : 'fail_title_hp'),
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
        if (!instant && this.startSection === 0 && !this.shotHint && !flashTipShown) {
          this.shotHint = true;
          this.shotHintView.show(prefersReducedMotion());
          this.refreshTexts();
        }
        break;
      case 'tip':
        if (instant) break;
        if (action.id === 'inkFlash' && !flashTipShown) {
          flashTipShown = true;
          this.showTip(t('level_tip_inkFlash'), action.target, 'sensor');
        } else if (action.id === 'angler' && !anglerTipShown) {
          anglerTipShown = true;
          this.showTip(t('level_tip_angler'), action.target, 'sensor');
        }
        break;
      default:
        break;
    }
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
    // 5: restart at the last checkpoint (the grotto before the moray chase).
    if (key === '5') {
      this.runtime.restartAtCheckpoint(this.level.checkpoints.length - 1);
      return true;
    }
    return false;
  }

  protected override layoutExtra(width: number, height: number): void {
    this.failOverlay.layout(width, height);
    this.overlay.layout(width, height);
  }

  protected override updateExtra(dt: number): void {
    const r = this.runtime;
    const trench = r.trench;
    const band = this.band;
    this.creatures.update(dt, band);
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
