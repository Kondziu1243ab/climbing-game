import { Scene, type SceneContext } from '../../engine/Scene';
import type { LevelMetadata } from '../types';

/**
 * Akt II — Etap 2: Rów Oceaniczny (2000 m - 1000 m).
 * Motyw: Próba Ciemności (Samotność i własne światło).
 */
export class Level2RowOceaniczny extends Scene {
  public static readonly metadata: LevelMetadata = {
    id: 'level2-row-oceaniczny',
    name: 'Rów Oceaniczny',
    startDepthMeters: 2000,
    endDepthMeters: 1000,
    musicTrack: 'level2_trench',
  };

  public onEnter(_ctx: SceneContext): void {
    // TODO: Initialize abyssal trench darkness, bioluminescence, and wrecks.
  }
}
