import gsap from 'gsap';
import { BlurFilter } from 'pixi.js';
import { prefersReducedMotion } from '../../anim/motion';
import { DEBUG_TOOLS } from '../../devtools/flags';
import type { Engine } from '../../engine/Engine';
import type { Scene, SceneContext } from '../../engine/Scene';
import type { FailReason, LaunchOutcome } from '../../game/GameplayRuntime';
import type { RespawnPoint } from '../../game/level/checkpoints';
import { depthAtY } from '../../game/level/depthMapping';
import type { LevelDef } from '../../game/level/LevelDef';
import type { ScriptAction } from '../../game/script/LevelScript';
import { getDifficultyLabel, t, type TranslationKey } from '../../i18n';
import { SECRET_IDS } from '../../levels/secretIds';
import { STAGE_DEPTHS } from '../../levels/stageDepths';
import type { LevelId, LevelLaunch, LevelMetadata } from '../../levels/types';
import { runRanking } from '../../online/runRanking';
import { syncCompletions } from '../../online/completionSync';
import { flawlessKey, foundSecrets, hardKey, recordAchievements, secretKey, shrimpsKey } from '../../save/achievements';
import { loadProgress, recordCompletion } from '../../save/progress';
import { gainedSkins, wearSkin } from '../../save/skins';
import type { OctopusSkin } from '../../game/entities/skins';
import { GhostRunnerView } from '../../render/world/GhostRunnerView';
import { StageGhost } from './StageGhost';
import { SkinRewardOverlay } from '../../ui/SkinRewardOverlay';
import { FailOverlay } from '../../ui/FailOverlay';
import { LevelCompleteOverlay } from '../../ui/LevelCompleteOverlay';
import { ShotHintView } from '../../ui/ShotHintView';
import type { TipIllustration } from '../../ui/TipBubble';
import { GameplayScene } from './GameplayScene';

/** The failure screen comes up once the hero has sunk (its fail animation is ~1 s). */
const FAIL_SCREEN_DELAY_S = 0.8;

/** Tips shown since the app started (`<level>:<tip>`): a restart or a replay does not repeat them. */
const tipsShown = new Set<string>();

export interface StageConfig {
  metadata: LevelMetadata;
  level: LevelDef;
  /** Background gradient (top, bottom). */
  background: [number, number];
  /** The level after this one; none = the end of the game. */
  next?: LevelId;
  /** Key prefix of the level's own texts: `<prefix>_section_<id>`, `<prefix>_complete`. */
  textPrefix: string;
  /** Opens the level again ("Play again" on the summary). */
  replay(launch: LevelLaunch): Scene;
}

/**
 * Base of the real stages of the climb (Level 1, Level 2, ...), on top of what every playable scene
 * has: the failure screen, the summary with the saved record and the ranking, section cards,
 * checkpoint toasts, one-time tips, the first-shot hint and the start point the level was opened at.
 * A level adds its views, script actions and sounds.
 */
export abstract class StageScene extends GameplayScene {
  protected readonly overlay: LevelCompleteOverlay;
  /** The new skin of a first finish, shown after the summary. */
  private readonly rewardOverlay: SkinRewardOverlay;
  /**
   * Skins earned in this run. Compared at the moment of earning, not with the skins at the scene's
   * start: the first level opens under the menu, before the server's list or another player's name is in.
   */
  private readonly pendingRewards: OctopusSkin[] = [];
  /** Failure screen (O5); the runtime waits for "Try again". */
  private readonly failOverlay: FailOverlay;
  private readonly failBlur = new BlurFilter({ strength: 6, quality: 2 });
  private failCall: gsap.core.Tween | null = null;
  private shotHint = false;
  private readonly shotHintView = new ShotHintView();
  private readonly ghostView: GhostRunnerView;
  private readonly ghostRun: StageGhost;

  constructor(
    engine: Engine,
    private readonly launch: LevelLaunch,
    private readonly stage: StageConfig,
  ) {
    super(engine, {
      viewMode: launch.viewMode,
      level: stage.level,
      sectionPrefix: `${stage.textPrefix}_section_`,
      musicTrack: stage.metadata.musicTrack,
      onBack: launch.onBack,
      background: stage.background,
      holdOnFail: true,
    });
    this.ghostView = new GhostRunnerView(engine.textures);
    this.ghostLayer.addChild(this.ghostView.art, this.ghostView.greybox);
    this.views.register('ghost', 'art', this.ghostView.art);
    this.views.register('ghost', 'greybox', this.ghostView.greybox);
    this.ghostRun = new StageGhost(stage.metadata.id, engine.getDifficulty(), this.ghostView);
    this.failOverlay = new FailOverlay(
      () => {
        engine.audio.playSfx('ui_click');
        this.runtime.respawn();
      },
      () => this.handleBack(),
    );
    this.rewardOverlay = new SkinRewardOverlay(engine.textures);
    this.overlay = new LevelCompleteOverlay(
      () => this.leaveSummary(() => (launch.onNext ?? launch.onBack)()),
      () => this.leaveSummary(() => engine.setScene(stage.replay({ onBack: launch.onBack, onNext: launch.onNext, viewMode: this.views.mode }))),
    );
  }

  /** "Next" / "Replay" on the summary: a skin just earned is shown first. */
  private leaveSummary(go: () => void): void {
    this.engine.audio.playSfx('ui_click');
    const skin = this.pendingRewards.shift();
    if (!skin) return go();
    this.overlay.hide();
    this.engine.audio.playSfx('checkpoint');
    this.rewardOverlay.show(skin, (wear) => {
      this.engine.audio.playSfx('ui_click');
      if (wear) wearSkin(skin.id);
      this.leaveSummary(go);
    });
  }

  public override onEnter(ctx: SceneContext): void {
    this.ui.addChild(this.shotHintView, this.failOverlay, this.overlay, this.rewardOverlay);
    super.onEnter(ctx);
    const { startSection = 0, startCheckpoint = 0 } = this.launch;
    if (startCheckpoint > 0) this.runtime.restartAtCheckpoint(Math.min(startCheckpoint, this.level.checkpoints.length - 1));
    else if (startSection > 0) this.runtime.teleportToSection(startSection);
  }

  public override destroy(): void {
    this.closeFailScreen();
    this.failBlur.destroy();
    this.shotHintView.destroy();
    this.failOverlay.destroy();
    this.overlay.destroy();
    this.rewardOverlay.destroy();
    this.ghostView.destroy();
    super.destroy();
  }

  protected override introOnEnter(): boolean {
    return !this.launch.startSection && !this.launch.startCheckpoint;
  }

  /** The test keys, shown on wide screens of debug builds. */
  private keysHint(): string {
    return t(`${this.stage.textPrefix}_keys` as TranslationKey);
  }

  protected override hintTextFor(): string {
    const keys = DEBUG_TOOLS && this.viewWidth >= 600 ? this.keysHint() : '';
    const shot = this.shotHint ? t('level_hint_first_shot') : '';
    return [shot, keys].filter(Boolean).join('\n');
  }

  /** "Drag and release" over the hero until the first shot. */
  protected showShotHint(): void {
    this.shotHint = true;
    this.shotHintView.show(prefersReducedMotion());
    this.refreshTexts();
  }

  protected override onLaunch(_outcome: LaunchOutcome): void {
    this.shotHint = false;
    this.shotHintView.hide();
  }

  /** True the first time it is asked about `id` since the app started, false ever after. */
  protected firstTime(id: string): boolean {
    const key = `${this.stage.textPrefix}:${id}`;
    if (tipsShown.has(key)) return false;
    tipsShown.add(key);
    return true;
  }

  /** The script's freeze-frame tip, once per session: `ink` and `restart` point at the HUD, the rest at the world. */
  protected showScriptTip(action: Extract<ScriptAction, { type: 'tip' }>, text: TranslationKey, illustration: TipIllustration | null = null): void {
    if (!this.firstTime(action.id)) return;
    if (action.id === 'ink' || action.id === 'restart') this.showHudTip(t(text), action.id);
    else this.showTip(t(text), action.target, illustration);
  }

  /** Header of the failure screen. */
  protected failTitle(reason: FailReason): TranslationKey {
    return reason === 'caught' ? 'fail_title_caught' : 'fail_title_hp';
  }

  /** Failure: the hero sinks, then the failure screen over the blurred frame (O5). */
  protected override onFail(reason: FailReason): void {
    this.failCall?.kill();
    this.failCall = gsap.delayedCall(FAIL_SCREEN_DELAY_S, () => {
      this.failCall = null;
      const r = this.runtime;
      const stops = this.level.depth;
      this.world.filters = [this.failBlur];
      this.failOverlay.show(
        {
          title: t(this.failTitle(reason)),
          depth: r.depthMeters,
          section: this.sectionName(r.sectionIndex),
          stage: Object.keys(STAGE_DEPTHS).indexOf(this.stage.metadata.id),
          stageBottom: this.stage.metadata.startDepthMeters,
          stageTop: this.stage.metadata.endDepthMeters,
          checkpoints: this.level.checkpoints.map((c) => Math.round(depthAtY(stops, c.spawn.y))),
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

  private closeFailScreen(): void {
    this.failCall?.kill();
    this.failCall = null;
    this.failOverlay.hide();
    this.world.filters = null;
  }

  /** On the failure screen and the summary "back" leaves the level. */
  public override onBackButton(): boolean {
    if (!this.failOverlay.visible && !this.overlay.visible) return super.onBackButton();
    this.handleBack();
    return true;
  }

  protected override ghostShown(): boolean {
    return this.ghostRun.shown;
  }

  protected override showGhost(on: boolean): void {
    this.ghostRun.show(on);
  }

  protected override knownSecrets(): ReadonlySet<string> {
    return foundSecrets(this.stage.metadata.id, loadProgress());
  }

  /** Kept at once (not only at the finish), so a secret found on a run given up still counts. */
  protected override onSecret(id: string): void {
    const level = this.stage.metadata.id;
    const before = loadProgress();
    const progress = recordAchievements([secretKey(level, id)]);
    this.pendingRewards.push(...gainedSkins(before, progress));
    const found = foundSecrets(level, progress).size;
    void syncCompletions().catch(() => {});
    const kind = this.level.secrets?.find((s) => s.id === id)?.kind ?? 'log';
    this.engine.audio.playSfx('checkpoint');
    this.showToast('checkpoint', `★ ${t(`secret_${kind}`)} · ${found}/${SECRET_IDS[level].length}`);
  }

  protected override onCheckpoint(index: number): void {
    if (index === 0) return;
    this.engine.audio.playSfx('checkpoint');
    this.showToast('checkpoint', t('level_checkpoint'));
    this.playerView.playCheer();
  }

  protected override sectionCardText(index: number): string | null {
    const section = this.level.sections[index];
    if (!section) return null;
    const depth = Math.round(depthAtY(this.level.depth, section.bottom) / 10) * 10;
    return `${depth} m — ${this.sectionName(index)}`;
  }

  protected override onComplete(): void {
    const r = this.runtime;
    const { jumps, hits } = r.player.stats;
    const { metadata, next, textPrefix } = this.stage;
    const difficulty = this.engine.getDifficulty();
    const fullRun = !r.skippedAhead;
    const secrets = [...r.secretsFound];
    const before = loadProgress();
    const result = recordCompletion(metadata.id, r.runTime, {
      difficulty,
      fullRun,
      secrets,
      shrimps: { eaten: [...r.shrimpsEaten].map((s) => s.index), total: r.shrimps.length },
    });
    const eatenEver = new Set(result.progress.levels[metadata.id]?.shrimps);
    const earned = [
      ...(difficulty === 'hard' ? [hardKey(metadata.id)] : []),
      ...(r.shrimps.every((s) => eatenEver.has(s.index)) ? [shrimpsKey(metadata.id)] : []),
      ...(fullRun && r.flawless ? [flawlessKey(metadata.id)] : []),
    ];
    const progress = earned.length > 0 ? recordAchievements(earned) : result.progress;
    this.pendingRewards.push(...gainedSkins(before, progress));
    if (fullRun) this.ghostRun.finish(r.runTime);
    // Offline: it stays waiting and goes with the next look at the menu.
    void syncCompletions().catch(() => {});
    const total = SECRET_IDS[metadata.id].length;
    this.overlay.show(
      {
        level: metadata.id,
        title: t(`${textPrefix}_complete` as TranslationKey),
        timeS: r.runTime,
        jumps,
        shrimps: { eaten: r.shrimpsEaten.size, total: r.shrimps.length },
        hits,
        newRecord: result.newRecord,
        bestTimeS: result.progress.levels[metadata.id]?.best?.[difficulty] ?? null,
        usedCheckpoints: !fullRun,
        last: !next,
        secrets: { found: foundSecrets(metadata.id, progress).size, total },
      },
      runRanking(metadata.id, difficulty, r.runTime, fullRun),
      getDifficultyLabel(difficulty),
    );
  }

  /** Debug key: restart at the last checkpoint (right before the finale). */
  protected restartAtLastCheckpoint(): void {
    this.runtime.restartAtCheckpoint(this.level.checkpoints.length - 1);
  }

  protected override layoutExtra(width: number, height: number, _hudBottom: number): void {
    this.failOverlay.layout(width, height);
    this.overlay.layout(width, height);
    this.rewardOverlay.layout(width, height);
  }

  protected override updateExtra(dt: number): void {
    this.rewardOverlay.update(dt);
    this.ghostRun.update(this.runtime);
    if (!this.shotHintView.visible) return;
    const p = this.world.toGlobal(this.runtime.player.body.position);
    this.shotHintView.setAnchor(p.x, p.y, this.viewWidth, this.viewHeight);
  }
}
