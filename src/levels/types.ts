import type { PreloadStep } from '../app/Preloader';
import type { MusicTrackId } from '../audio/types';
import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import type { ViewMode } from '../engine/viewMode';

export type LevelId =
  | 'level1-laboratorium'
  | 'level2-row-oceaniczny'
  | 'level3-rafa';

export interface LevelMetadata {
  id: LevelId;
  name: string;
  startDepthMeters: number;
  endDepthMeters: number;
  musicTrack: MusicTrackId;
}

/** Level 1 opened as the game's start screen: the menu lies over the prologue (plan 03, O8). */
export interface StartMenuOptions {
  /** Opens another level picked on the level select (the menu's own level starts under it). */
  playLevel: (id: LevelId) => void;
}

/** How a level scene is opened (from the start screen or a hash). */
export interface LevelLaunch {
  /** Where the level's back button leads. */
  onBack: () => void;
  /** Debug start (0-based section index). */
  startSection?: number;
  /** Debug start at a checkpoint (index); levels that support it use it instead of `startSection`. */
  startCheckpoint?: number;
  viewMode?: ViewMode;
  /** Where "Next" on the summary leads (the registry fills in the next level). */
  onNext?: () => void;
  startMenu?: StartMenuOptions;
}

/**
 * Everything the game needs to know about a level. Adding a level = writing a module and listing it in
 * `levels/registry.ts`: the menu, the level select and the rankings read the registry.
 */
export interface LevelModule {
  metadata: LevelMetadata;
  /** False = players cannot open it yet. */
  available: boolean;
  /** Number of sections (debug start points). */
  sectionCount: number;
  create(engine: Engine, launch: LevelLaunch): Scene;
  /** Preloader step that bakes the level's textures. */
  preload?(engine: Engine): PreloadStep;
}
