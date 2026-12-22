import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { LEVEL1_MODULE } from './level1-laboratorium';
import { LEVEL2_MODULE } from './level2-row-oceaniczny';
import { LEVEL3_MODULE } from './level3-rafa';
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
  LEVEL2_MODULE,
  LEVEL3_MODULE,
  placeholder({ id: 'level4-statki', name: 'Strefa Fal i Statków', startDepthMeters: 200, endDepthMeters: 0, musicTrack: 'level4_surface' }),
];

export function getLevel(id: LevelId): LevelModule {
  const found = LEVELS.find((level) => level.metadata.id === id);
  if (!found) throw new Error(`Unknown level id: ${id}`);
  return found;
}

/** The next level after a summary; one that players cannot open yet shows "coming soon". */
function openNext(engine: Engine, next: LevelModule, onBack: () => void): Scene {
  return next.available ? createLevel(engine, next.metadata.id, { onBack }) : new PlaceholderLevel(next.metadata, onBack);
}

/** Opens a level; "Next" on its summary leads to the next level of the order (or back). */
export function createLevel(engine: Engine, id: LevelId, launch: LevelLaunch): Scene {
  const index = LEVELS.findIndex((level) => level.metadata.id === id);
  const next = LEVELS[index + 1];
  const onNext = launch.onNext ?? (next ? () => engine.setScene(openNext(engine, next, launch.onBack)) : launch.onBack);
  return getLevel(id).create(engine, { ...launch, onNext });
}
