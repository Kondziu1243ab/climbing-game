import { Scene, type SceneContext } from '../../engine/Scene';
import { LevelPlaceholderOverlay } from '../LevelPlaceholderOverlay';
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

  private placeholder: LevelPlaceholderOverlay | null = null;

  public onEnter(ctx: SceneContext): void {
    this.placeholder = new LevelPlaceholderOverlay(Level4Statki.metadata);
    this.container.addChild(this.placeholder);
    this.placeholder.layout(ctx);
  }

  public onResize(width: number, height: number): void {
    this.placeholder?.layout({ width, height });
  }
}
