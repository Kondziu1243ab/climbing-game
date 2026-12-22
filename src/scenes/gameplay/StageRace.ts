import type { DifficultyId } from '../../engine/difficulty';
import { getSelectedOctopusSkin } from '../../game/entities/skins';
import { GhostRecorder, GhostTrack } from '../../game/ghost/ghostTrack';
import { climbShare, rivalShare, type Rival } from '../../game/ghost/race';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import { t } from '../../i18n';
import type { LevelId } from '../../levels/types';
import { fetchGhost, submitGhost } from '../../online/ghosts';
import { fetchLeaderboard, submitScore } from '../../online/leaderboard';
import { loadGhost, loadGhostSettings, saveGhost, saveGhostSettings, type GhostRun, type GhostSettings } from '../../save/ghosts';
import { getNickname } from '../../save/profile';
import { loadProgress } from '../../save/progress';
import type { RaceBar, RacerKind } from '../../ui/RaceBar';

/** Times closer than this are the same run (the server keeps whole milliseconds). */
const SAME_RUN_S = 0.002;

/** The run of this time, with the recording when it is of that very run. */
function rivalOf(timeS: number, run: GhostRun | null): Rival {
  return { timeS, track: run && Math.abs(run.timeS - timeS) < SAME_RUN_S ? GhostTrack.decode(run.data) : null };
}

/** A stage's race: records this run, feeds the bar with the chosen earlier ones and keeps a finished run. */
export class StageRace {
  private readonly recorder = new GhostRecorder();
  private settings: GhostSettings = loadGhostSettings();
  private readonly own: Rival | null;
  private leader: (Rival & { nick: string; isMe: boolean }) | null = null;
  /** Time of the recording the server keeps; a slower run is not worth sending. */
  private recordedS = Infinity;
  private rivals: Rival[] = [];
  private destroyed = false;

  constructor(
    private readonly level: LevelId,
    private readonly difficulty: DifficultyId,
    private readonly bar: RaceBar,
  ) {
    // Read before this run can replace it.
    const best = loadProgress().levels[level]?.best?.[difficulty];
    this.own = best === undefined ? null : rivalOf(best, loadGhost(level, difficulty));
    this.show();
    void this.loadLeader().catch(() => {});
  }

  public get choice(): GhostSettings {
    return this.settings;
  }

  public choose(settings: GhostSettings): void {
    this.settings = settings;
    saveGhostSettings(settings);
    this.show();
  }

  /** Every frame. A run started mid-level is neither recorded nor raced: its clock does not match. */
  public update(dt: number, runtime: GameplayRuntime, hudAlpha: number): void {
    const { runTime, skippedAhead, level } = runtime;
    this.bar.visible = hudAlpha > 0.01 && !skippedAhead && (this.settings.own || this.settings.leader);
    this.bar.alpha = hudAlpha;
    if (skippedAhead) return;
    const { position } = runtime.player.body;
    this.recorder.record(runTime, position);
    this.bar.update(dt, runTime, climbShare(level, position.y), this.rivals.map((rival) => rivalShare(level, rival, runTime)));
  }

  /** Keeps a full run: on the device, and on the server when it may be the fastest recorded one. */
  public finish(runTime: number): void {
    const data = this.recorder.encode();
    if (!data) return;
    const run: GhostRun = { timeS: runTime, skin: getSelectedOctopusSkin().id, data };
    saveGhost(this.level, this.difficulty, run);
    const nick = getNickname();
    if (!nick || this.recordedS <= runTime) return;
    // The score first: the server takes a recording only for a time its ranking holds.
    submitScore(nick, this.level, this.difficulty, runTime)
      .then(() => submitGhost(nick, this.level, this.difficulty, run))
      .catch(() => {});
  }

  public destroy(): void {
    this.destroyed = true;
  }

  /** The first of the ranking, with the recording if the server has one of that run. */
  private async loadLeader(): Promise<void> {
    const [rows, ghost] = await Promise.all([
      fetchLeaderboard(this.level, this.difficulty, getNickname(), 1),
      fetchGhost(this.level, this.difficulty).catch(() => null),
    ]);
    if (this.destroyed) return;
    this.recordedS = ghost?.timeS ?? Infinity;
    const first = rows.find((row) => row.rank === 1);
    this.leader = first ? { ...rivalOf(first.timeS, ghost), nick: first.nick, isMe: first.isMe } : null;
    this.show();
  }

  private show(): void {
    const { own, leader, settings } = this;
    const list: { kind: RacerKind; rival: Rival; label: string }[] = [];
    if (settings.own && own) list.push({ kind: 'own', rival: own, label: t('ghost_own') });
    // The player's own best can be the leader's too: one marker is enough then.
    const same = settings.own && own && leader?.isMe && Math.abs(leader.timeS - own.timeS) < SAME_RUN_S;
    if (settings.leader && leader && !same) list.push({ kind: 'leader', rival: leader, label: leader.nick });
    this.rivals = list.map((r) => r.rival);
    this.bar.setRacers(list.map(({ kind, rival, label }) => ({ kind, label, estimated: rival.track === null })));
  }
}
