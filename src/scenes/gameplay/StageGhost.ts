import type { DifficultyId } from '../../engine/difficulty';
import { getSelectedOctopusSkin } from '../../game/entities/skins';
import { GhostRecorder, GhostTrack } from '../../game/ghost/ghostTrack';
import type { GameplayRuntime } from '../../game/GameplayRuntime';
import type { LevelId } from '../../levels/types';
import type { GhostRunnerView } from '../../render/world/GhostRunnerView';
import { loadGhost, loadGhostShown, saveGhost, saveGhostShown } from '../../save/ghosts';

/** A stage's ghost: records this run, replays the player's fastest recorded one and keeps a finished run. */
export class StageGhost {
  private readonly recorder = new GhostRecorder();
  private on = loadGhostShown();

  constructor(
    private readonly level: LevelId,
    private readonly difficulty: DifficultyId,
    private readonly view: GhostRunnerView,
  ) {
    // Read before this run can replace it.
    const run = loadGhost(level, difficulty);
    const track = run && GhostTrack.decode(run.data);
    if (track) view.setRun(track, run.skin);
  }

  public get shown(): boolean {
    return this.on;
  }

  public show(on: boolean): void {
    this.on = on;
    saveGhostShown(on);
  }

  /** Every frame. A run started mid-level is neither recorded nor raced: its clock does not match. */
  public update(runtime: GameplayRuntime): void {
    this.view.update(runtime.runTime, this.on && !runtime.skippedAhead);
    if (!runtime.skippedAhead) this.recorder.record(runtime.runTime, runtime.player.body.position);
  }

  /** Keeps a full run on the device when it is the fastest recorded one. */
  public finish(runTime: number): void {
    const data = this.recorder.encode();
    if (data) saveGhost(this.level, this.difficulty, { timeS: runTime, skin: getSelectedOctopusSkin().id, data });
  }
}
