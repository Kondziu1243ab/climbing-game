import type { Vec2 } from '../../physics/types';
import type { CheckpointDef } from './LevelDef';

export interface RespawnPoint {
  spawn: Vec2;
  spawnNormal: Vec2;
}

/**
 * Tracks the active checkpoint. Checkpoints only move upward during play: one activates when
 * the player is attached (a safe moment) at or above its `activateY`.
 * Debug teleports may set any point, including lower ones.
 */
export class CheckpointTracker {
  /** Index of the active checkpoint in `checkpoints` (-1 when a custom point is active). */
  public index = 0;
  private custom: RespawnPoint | null = null;

  constructor(public readonly checkpoints: readonly CheckpointDef[]) {
    if (checkpoints.length === 0) throw new Error('A level needs at least one checkpoint (its start).');
  }

  public get current(): RespawnPoint {
    return this.custom ?? this.checkpoints[this.index];
  }

  /**
   * Call every step. Returns the index of a newly activated checkpoint, or null.
   * Activates the highest checkpoint reached, skipping any passed in between.
   */
  public update(playerY: number, attached: boolean): number | null {
    if (!attached) return null;
    let highest = -1;
    for (let i = this.checkpoints.length - 1; i >= 0; i--) {
      if (playerY <= this.checkpoints[i].activateY) {
        highest = i;
        break;
      }
    }
    if (highest < 0) return null;
    if (this.custom) {
      // A custom (debug) point only yields to checkpoints above it.
      if (this.checkpoints[highest].spawn.y >= this.custom.spawn.y) return null;
    } else if (highest <= this.index) {
      return null;
    }
    this.custom = null;
    this.index = highest;
    return highest;
  }

  /** Activates a checkpoint by index (debug / restart from a chosen point). */
  public activate(index: number): void {
    this.index = Math.max(0, Math.min(this.checkpoints.length - 1, index));
    this.custom = null;
  }

  /** Debug: respawn at an arbitrary point (e.g. a section teleport) until a higher checkpoint activates. */
  public setCustom(point: RespawnPoint): void {
    this.custom = point;
    // Keep `index` as the highest checkpoint at or below the custom point so progress continues from there.
    let index = 0;
    this.checkpoints.forEach((cp, i) => {
      if (cp.spawn.y >= point.spawn.y) index = i;
    });
    this.index = index;
  }

  public reset(): void {
    this.activate(0);
  }
}
