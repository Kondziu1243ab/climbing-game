import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { Level1Laboratorium } from './level1-laboratorium/Level1Laboratorium';
import { Level2RowOceaniczny } from './level2-row-oceaniczny/Level2RowOceaniczny';
import { Level3Rafa } from './level3-rafa/Level3Rafa';
import { Level4Statki } from './level4-statki/Level4Statki';
import type { LevelId, LevelMetadata } from './types';

export const LEVEL_ORDER: readonly LevelMetadata[] = [
  Level1Laboratorium.metadata,
  Level2RowOceaniczny.metadata,
  Level3Rafa.metadata,
  Level4Statki.metadata,
];

/**
 * Resolves level scenes and depth-range metadata across the 3000 m -> 0 m climb.
 */
export class LevelManager {
  /**
   * @param onExit where the level's back button (and later the end of the level) leads.
   */
  public createLevelScene(id: LevelId, engine: Engine, onExit: () => void): Scene {
    switch (id) {
      case 'level1-laboratorium':
        return new Level1Laboratorium(engine, onExit);
      case 'level2-row-oceaniczny':
        return new Level2RowOceaniczny();
      case 'level3-rafa':
        return new Level3Rafa();
      case 'level4-statki':
        return new Level4Statki();
    }
  }

  public getMetadata(id: LevelId): LevelMetadata {
    const found = LEVEL_ORDER.find((level) => level.id === id);
    if (!found) {
      throw new Error(`Unknown level id: ${id}`);
    }
    return found;
  }
}
