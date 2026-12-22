import type { PreloadStep } from '../app/Preloader';
import type { MusicTrackId } from '../audio/types';
import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import type { AnimClock } from '../anim/AnimClock';
import type { TextureFactory } from '../art/TextureFactory';
import type { ViewMode } from '../engine/viewMode';
import type { Container } from 'pixi.js';

export type LevelId =
  | 'level1-laboratorium'
  | 'level2-row-oceaniczny'
  | 'level3-rafa'
  | 'level4-statki';

/**
 * A manual playtest (plan 04): `feature` = one bug or one small mechanic, played only in the Basic
 * graphics (greybox); `stage` = a real slice of a stage as in the game, playable in both graphic
 * modes, picked before the start.
 */
export type PlaytestKind = 'feature' | 'stage';

export interface Playtest {
  id: string;
  kind: PlaytestKind;
  /** When it was added (YYYY-MM-DD). */
  added: string;
  title: string;
  /** Where the test starts: a section of its level (0 = the very start, with the prologue). */
  startSection: number;
  /** Optional: start at this checkpoint of the level instead (index in `LevelDef.checkpoints`). */
  startCheckpoint?: number;
  /** The test runs in the level's mechanics polygon: `startSection` is a section of the polygon. */
  polygon?: boolean;
  /** Short name of the start point shown on the list. */
  startLabel: string;
  /** What to do, step by step. */
  steps: readonly string[];
  /** What to look at while doing it. */
  check: readonly string[];
  /** What to write back. */
  report: string;
}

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
  /** Opens another level picked on the level select (the menu's own level starts under it). */
  playLevel: (id: LevelId) => void;
}

/** How a level scene is opened (from the start screen, the Playground, the test list, a hash). */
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

/** How a test opens a mechanics polygon. */
export interface PolygonLaunch {
  /** Section to start in (0-based). */
  startSection?: number;
  viewMode?: ViewMode;
}

/**
 * Everything the tools need to know about a level (plan 04). Adding a level = writing a module and
 * listing it in `levels/registry.ts`: the Playground, the test list and the studio read the registry.
 */
export interface LevelModule {
  metadata: LevelMetadata;
  /** False = a placeholder ("under construction"). */
  available: boolean;
  /**
   * In the works (with `available: false`): the tools and the `#levelN` hash open it, players still
   * see "coming soon". Its runs are never saved or ranked.
   */
  preview?: boolean;
  /** Number of sections (debug start points, test validation). */
  sectionCount: number;
  create(engine: Engine, launch: LevelLaunch): Scene;
  /** Preloader step that bakes the level's textures. */
  preload?(engine: Engine): PreloadStep;
  /** Mechanics polygon of the level (opened from its page in the test list). */
  polygon?(engine: Engine, onBack: () => void, launch?: PolygonLaunch): Scene;
  /** Manual playtests of the level, newest first in each kind. */
  playtests?: readonly Playtest[];
  /** Assets and animations shown in the Studio. */
  studio?: LevelStudio;
}

// ---------------------------------------------------------------------------
// Studio (plan 04, D): what a level shows in the art studio
// ---------------------------------------------------------------------------

/** The game's background of one section, drawn behind the studio's assets. */
export interface StudioBackdrop {
  container: Container;
  /** World time (the studio clock). */
  update(dt: number): void;
  destroy(): void;
}

/** A rectangle in an animation's own coordinates (world px). */
export interface ViewRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where an animation preview is mounted. */
export interface AnimationMount {
  engine: Engine;
  clock: AnimClock;
  /**
   * Empty container in the animation's own coordinates (world px). The studio supplies the
   * background, clips it and scales it so `AnimationRun.view` fills the screen; the run destroys it.
   */
  container: Container;
}

/** A running animation preview. */
export interface AnimationRun {
  /** World time (slowed or paused with the studio clock). */
  update(dt: number): void;
  /** Starts it again from the beginning. */
  replay(): void;
  destroy(): void;
  /**
   * What must stay in the picture, in the container's coordinates, with room for the whole motion
   * (a lid swinging open, a net shooting out). Read every frame, so it may follow a moving thing.
   */
  readonly view: ViewRect;
  /** Section of the level whose game background suits it (default 0). */
  readonly section?: number;
}

/** One animation of the studio's animation browser (a scientist scene, a moving hazard, ...). */
export interface AnimationEntry {
  /** Group in the catalog, e.g. "Sceny z naukowcami". */
  group: string;
  label: string;
  /** What to look at, one line. */
  hint?: string;
  /**
   * Texture keys (or key prefixes, e.g. `hazard/jet/`) this thing is assembled from. Set on the
   * studio's "finished items"; the asset browser lists them as the item's parts.
   */
  parts?: readonly string[];
  mount(mount: AnimationMount): AnimationRun;
}

export interface LevelStudio {
  /** Bakes every texture of the level (idempotent: the factory caches by key). */
  bakeAssets(factory: TextureFactory): void;
  /** Sections for the asset background (id and name). */
  sections: readonly { id: string; label: string }[];
  /** The game's background of a section, fitted into `width` × `height` px. */
  backdrop(engine: Engine, sectionIndex: number, width: number, height: number): StudioBackdrop;
  animations(): AnimationEntry[];
  /** Finished, assembled things (a whole jet, a door, a window with its scientist) with their parts. */
  items?(): AnimationEntry[];
  /** Colour tokens of the level for the palette tab. */
  palette(): StudioPaletteGroup[];
}

export interface StudioPaletteGroup {
  title: string;
  /** One row per set: a name and its colours. */
  rows: { name: string; colors: [string, number][] }[];
}
