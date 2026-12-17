import { Scene, type SceneContext } from '../../engine/Scene';
import type { LevelMetadata } from '../types';

/**
 * Akt I — Etap 1: Podwodne Laboratorium (3000 m - 2000 m).
 * Motyw: Ucieczka z klatki (Człowiek vs Instynkt).
 */
export class Level1Laboratorium extends Scene {
  public static readonly metadata: LevelMetadata = {
    id: 'level1-laboratorium',
    name: 'Podwodne Laboratorium',
    startDepthMeters: 3000,
    endDepthMeters: 2000,
    musicTrack: 'level1_lab',
  };

  public onEnter(_ctx: SceneContext): void {
    // TODO: Initialize laboratory shafts, alarms, and containment tank.
  }
}
