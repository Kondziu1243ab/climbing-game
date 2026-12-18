import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { LEVEL1_MODULE } from './level1-laboratorium';
import { PlaceholderLevel } from './PlaceholderLevel';
import type { LevelId, LevelLaunch, LevelMetadata, LevelModule } from './types';

const placeholder = (metadata: LevelMetadata): LevelModule => ({
  metadata,
  available: false,
  sectionCount: 0,
  create: (_engine, launch) => new PlaceholderLevel(metadata, launch.onBack),
});

/** Every level of the 3000 m → 0 m climb, in play order. Add a new level here. */
export const LEVELS: readonly LevelModule[] = [
  LEVEL1_MODULE,
  placeholder({ id: 'level2-row-oceaniczny', name: 'Rów Oceaniczny', startDepthMeters: 2000, endDepthMeters: 1000, musicTrack: 'level2_trench' }),
  placeholder({ id: 'level3-rafa', name: 'Rafa Koralowa', startDepthMeters: 1000, endDepthMeters: 200, musicTrack: 'level3_reef' }),
  placeholder({ id: 'level4-statki', name: 'Strefa Fal i Statków', startDepthMeters: 200, endDepthMeters: 0, musicTrack: 'level4_surface' }),
];

export const LEVEL_ORDER: readonly LevelMetadata[] = LEVELS.map((level) => level.metadata);

export function getLevel(id: LevelId): LevelModule {
  const found = LEVELS.find((level) => level.metadata.id === id);
  if (!found) throw new Error(`Unknown level id: ${id}`);
  return found;
}

export function getMetadata(id: LevelId): LevelMetadata {
  return getLevel(id).metadata;
}

/** Opens a level; "Next" on its summary leads to the next level of the order (or back). */
export function createLevel(engine: Engine, id: LevelId, launch: LevelLaunch): Scene {
  const index = LEVELS.findIndex((level) => level.metadata.id === id);
  const next = LEVELS[index + 1];
  const onNext = launch.onNext ?? (next ? () => engine.setScene(createLevel(engine, next.metadata.id, { onBack: launch.onBack })) : launch.onBack);
  return getLevel(id).create(engine, { ...launch, onNext });
}
