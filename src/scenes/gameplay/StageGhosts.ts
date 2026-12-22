import type { DifficultyId } from '../../engine/difficulty';
import { getSelectedOctopusSkin } from '../../game/entities/skins';
import { GhostRecorder, GhostTrack } from '../../game/ghost/ghostTrack';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { LevelId } from '../../levels/types';
import { fetchGhost, submitGhost, type LeaderGhost } from '../../online/ghosts';
import { submitScore } from '../../online/leaderboard';
import type { GhostRunner, GhostRunnerView } from '../../render/world/GhostRunnerView';
import { loadGhost, loadGhostSettings, saveGhost, saveGhostSettings, type GhostRun, type GhostSettings } from '../../save/ghosts';
import { getNickname } from '../../save/profile';

/** Times closer than this are the same run (the server keeps whole milliseconds). */
const SAME_RUN_S = 0.002;

/** A stage's ghosts: records this run, shows the chosen earlier ones and keeps a finished run. */
export class StageGhosts {
  private readonly recorder = new GhostRecorder();
  private settings: GhostSettings = loadGhostSettings();
  private readonly own: GhostRun | null;
  private leader: LeaderGhost | null = null;
  private destroyed = false;

  constructor(
    private readonly level: LevelId,
    private readonly difficulty: DifficultyId,
    private readonly view: GhostRunnerView,
  ) {
    // Read before this run can replace it.
    this.own = loadGhost(level, difficulty);
    this.show();
    fetchGhost(level, difficulty).then(
      (ghost) => {
        if (this.destroyed) return;
        this.leader = ghost;
        this.show();
      },
      () => {},
    );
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
  public update(runtime: GameplayRuntime): void {
    this.view.art.alpha = this.view.greybox.alpha = runtime.skippedAhead ? 0 : 1;
    if (runtime.skippedAhead) return;
    this.recorder.record(runtime.runTime, runtime.player.body.position);
    this.view.update(runtime.runTime);
  }

  /** Keeps a full run: on the device, and on the server when it may be the fastest recorded one. */
  public finish(runTime: number): void {
    const data = this.recorder.encode();
    if (!data) return;
    const run: GhostRun = { timeS: runTime, skin: getSelectedOctopusSkin().id, data };
    saveGhost(this.level, this.difficulty, run);
    const nick = getNickname();
    if (!nick || (this.leader && this.leader.timeS <= runTime)) return;
    // The score first: the server takes a ghost only for a time its ranking holds.
    submitScore(nick, this.level, this.difficulty, runTime)
      .then(() => submitGhost(nick, this.level, this.difficulty, run))
      .catch(() => {});
  }

  public destroy(): void {
    this.destroyed = true;
  }

  private show(): void {
    const runners: GhostRunner[] = [];
    const add = (kind: GhostRunner['kind'], run: GhostRun, nick?: string): void => {
      const track = GhostTrack.decode(run.data);
      if (track) runners.push({ kind, track, skin: run.skin, nick });
    };
    const { own, leader } = this;
    if (this.settings.own && own) add('own', own);
    // The player's own fastest run can be the leader's too: one ghost is enough then.
    const same = this.settings.own && own && leader && leader.nick.toLowerCase() === getNickname()?.toLowerCase() && Math.abs(leader.timeS - own.timeS) < SAME_RUN_S;
    if (this.settings.leader && leader && !same) add('leader', leader, leader.nick);
    this.view.setRunners(runners);
  }
}
