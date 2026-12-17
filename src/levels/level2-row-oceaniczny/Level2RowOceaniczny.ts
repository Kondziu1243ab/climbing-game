import { Scene, type SceneContext } from '../../engine/Scene';
import { LevelPlaceholderOverlay } from '../LevelPlaceholderOverlay';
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

  private placeholder: LevelPlaceholderOverlay | null = null;

  public onEnter(ctx: SceneContext): void {
    this.placeholder = new LevelPlaceholderOverlay(Level2RowOceaniczny.metadata);
    this.container.addChild(this.placeholder);
    this.placeholder.layout(ctx);
  }

  public onResize(width: number, height: number): void {
    this.placeholder?.layout({ width, height });
  }
}
