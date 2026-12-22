import { DEBUG_TOOLS } from '../devtools/flags';
import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { createLevel, getLevel, LEVELS } from '../levels/registry';
import { createStartScene } from './startScreen';

/**
 * The first scene. The game opens the start screen; debug builds (`DEBUG_TOOLS`) also take a level from
 * the URL hash: `#level2`, `#level2-s2` from its section 2, `#level2-cp2` from its 2nd checkpoint
 * after the start.
 */
export function createFirstScene(hash: string, engine: Engine, toMenu: () => void): Scene {
  const level = DEBUG_TOOLS ? /^#(level\d+)(?:-s(\d+)|-cp(\d+))?$/.exec(hash) : null;
  const levelId = level && LEVELS.find(({ metadata }) => metadata.id.startsWith(level[1]))?.metadata.id;
  if (!levelId) return createStartScene(engine);
  return createLevel(engine, levelId, {
    onBack: toMenu,
    startSection: level[2] ? Math.min(Math.max(Number(level[2]), 1), getLevel(levelId).sectionCount) - 1 : 0,
    startCheckpoint: level[3] ? Number(level[3]) : undefined,
  });
}
