import { Scene, type SceneContext } from '../../engine/Scene';
import { LevelPlaceholderOverlay } from '../LevelPlaceholderOverlay';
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

  private placeholder: LevelPlaceholderOverlay | null = null;

  public onEnter(ctx: SceneContext): void {
    this.placeholder = new LevelPlaceholderOverlay(Level3Rafa.metadata);
    this.container.addChild(this.placeholder);
    this.placeholder.layout(ctx);
  }

  public onResize(width: number, height: number): void {
    this.placeholder?.layout({ width, height });
  }
}
