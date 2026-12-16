import { Scene, type SceneContext } from '../../engine/Scene';
import type { LevelMetadata } from '../types';

/**
 * Akt III — Etap 3: Rafa Koralowa (1000 m - 200 m).
 * Motyw: Przebudzenie Życia (Nadzieja i dynamika natury).
 */
export class Level3Rafa extends Scene {
  public static readonly metadata: LevelMetadata = {
    id: 'level3-rafa',
    name: 'Rafa Koralowa',
    startDepthMeters: 1000,
    endDepthMeters: 200,
    musicTrack: 'level3_reef',
  };

  public onEnter(_ctx: SceneContext): void {
    // TODO: Initialize coral walls, sea currents, and god rays.
  }
}
