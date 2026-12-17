import type { Engine } from '../../engine/Engine';
import type { FailReason } from '../../game/GameplayRuntime';
import { t, type TranslationKey } from '../../i18n';
import { GameplayScene } from '../../ui/gameplay/GameplayScene';
import type { LevelMetadata } from '../types';
import { LEVEL1_MAP } from './level1Map';

/**
 * Akt I — Etap 1: Podwodne Laboratorium (3000 m - 2000 m).
 * Motyw: Ucieczka z klatki (Człowiek vs Instynkt).
 *
 * Greybox build following `implementation-plans/02-poziom1-laboratorium.md`: shared gameplay
 * runtime, five sections, depth milestones and checkpoints. Mechanics, events and the chase
 * arrive in later stages of the plan.
 */
export class Level1Laboratorium extends GameplayScene {
  public static readonly metadata: LevelMetadata = {
    id: 'level1-laboratorium',
    name: 'Podwodne Laboratorium',
    startDepthMeters: 3000,
    endDepthMeters: 2000,
    musicTrack: 'level1_lab',
  };

  /**
   * @param startSection optional debug start (0-based section index, e.g. from `#level1-s3`).
   */
  constructor(
    engine: Engine,
    onBack: () => void,
    private readonly startSection = 0,
  ) {
    super(engine, {
      level: LEVEL1_MAP,
      musicTrack: Level1Laboratorium.metadata.musicTrack,
      onBack,
      background: [0x061a2e, 0x020a14],
    });
  }

  public override onEnter(ctx: Parameters<GameplayScene['onEnter']>[0]): void {
    super.onEnter(ctx);
    if (this.startSection > 0) this.runtime.teleportToSection(this.startSection);
  }

  protected sectionName(index: number): string {
    return t(`level1_section_${this.level.sections[index].id}` as TranslationKey);
  }

  protected override keysHint(): string {
    return t('level_keys');
  }

  protected override onFail(reason: FailReason): void {
    this.showMessage(t(reason === 'caught' ? 'level_fail_caught' : 'level_fail_hp'), 0xfca5a5);
  }

  protected override onCheckpoint(index: number): void {
    if (index > 0) this.showMessage(t('level_checkpoint'), 0x99f6e4);
  }

  protected override onFinish(): void {
    const s = this.runtime.player.stats;
    this.showMessage(
      `${t('level1_complete')}\n${this.runtime.runTime.toFixed(1)} s • ${s.jumps}× ↑ • ${s.shrimps}× 🦐 • ${s.hits}× ✖`,
      0xfde68a,
      4,
    );
  }

  protected override handleExtraKey(key: string): boolean {
    // 6: restart in the safe pocket right before the bulkhead chase (checkpoint 2).
    if (key === '6') {
      this.runtime.restartAtCheckpoint(this.level.checkpoints.length - 1);
      return true;
    }
    return false;
  }
}
