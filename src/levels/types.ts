import type { PreloadStep } from '../app/Preloader';
import type { MusicTrackId } from '../audio/types';
import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import type { ViewMode } from '../engine/viewMode';

export type LevelId =
  | 'level1-laboratorium'
  | 'level2-row-oceaniczny'
  | 'level3-rafa'
  | 'level4-statki';

export interface LevelMetadata {
  id: LevelId;
  name: string;
  startDepthMeters: number;
  endDepthMeters: number;
  musicTrack: MusicTrackId;
}

/** Level 1 opened as the game's start screen: the menu lies over the prologue (plan 03, O8). */
export interface StartMenuOptions {
  /** Where the menu's Playground button leads. */
  playground: () => void;
}

/** How a level scene is opened (from the start screen, the Playground, the test list, a hash). */
export interface LevelLaunch {
  /** Where the level's back button leads. */
  onBack: () => void;
  /** Debug start (0-based section index). */
  startSection?: number;
  viewMode?: ViewMode;
  /** Where "Next" on the summary leads (the registry fills in the next level). */
  onNext?: () => void;
  startMenu?: StartMenuOptions;
}

/**
 * Everything the tools need to know about a level (plan 04). Adding a level = writing a module and
 * listing it in `levels/registry.ts`: the Playground, the test list and the studio read the registry.
 */
export interface LevelModule {
  metadata: LevelMetadata;
  /** False = a placeholder ("under construction"). */
  available: boolean;
  create(engine: Engine, launch: LevelLaunch): Scene;
  /** Preloader step that bakes the level's textures. */
  preload?(engine: Engine): PreloadStep;
  /** Mechanics polygon of the level (opened from its page in the test list). */
  polygon?(engine: Engine, onBack: () => void): Scene;
}
