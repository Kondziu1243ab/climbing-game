import { Scene, type SceneContext } from '../../engine/Scene';
import type { LevelMetadata } from '../types';

/**
 * Akt IV — Etap 4: Strefa Fal i Statków (200 m - 0 m).
 * Motyw: Ostatnia Prosta (Powrót świata ludzi i walka o finał).
 */
export class Level4Statki extends Scene {
  public static readonly metadata: LevelMetadata = {
    id: 'level4-statki',
    name: 'Strefa Fal i Statków',
    startDepthMeters: 200,
    endDepthMeters: 0,
    musicTrack: 'level4_surface',
  };

  public onEnter(_ctx: SceneContext): void {
    // TODO: Initialize ship hulls, anchors, fishing nets, and surface waves.
  }
}
