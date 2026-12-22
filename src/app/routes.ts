import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { createPlaytests, createStudio, STUDIO_TAB_IDS } from '../devtools/open';
import { SandboxScene } from '../devtools/SandboxScene';
import { createLevel, getLevel, LEVELS } from '../levels/registry';
import { createStartScene } from './startScreen';

/**
 * Dev shortcuts by URL hash (the game itself opens the start screen):
 * `#sandbox` physics sandbox, `#lab-sandbox` / `#reef-sandbox` the Level 1 / Level 3 polygon, `#level2` a level,
 * `#level2-s2` from its section 2, `#level2-cp2` from its 2nd checkpoint after the start, `#tests` /
 * `#tests-level1` the test list, `#studio[-tab]` the art studio (`#art-gallery*` is its old name).
 */
export interface Route {
  /** True when the route opens a level (its textures are baked while loading). */
  isLevel: boolean;
  make(): Promise<Scene>;
}

export function resolveRoute(hash: string, engine: Engine, toPlayground: () => void): Route {
  const studio = /^#(?:studio|art-gallery)(?:-([a-z]+))?$/.exec(hash);
  const level = /^#(level\d+)(?:-s(\d+)|-cp(\d+))?$/.exec(hash);
  const tests = /^#tests(?:-(level\d+))?$/.exec(hash);
  const findLevelId = (slug: string) => LEVELS.find((level) => level.metadata.id.startsWith(slug))?.metadata.id;
  const isLevel = !studio && !tests && hash !== '#sandbox' && hash !== '#lab-sandbox' && hash !== '#reef-sandbox';
  const make = async (): Promise<Scene> => {
    if (hash === '#sandbox') return new SandboxScene(engine, toPlayground);
    if (tests) return createPlaytests(engine, toPlayground, { level: tests[1] ? findLevelId(tests[1]) : undefined });
    if (hash === '#reef-sandbox') return getLevel('level3-rafa').polygon!(engine, toPlayground);
    if (hash === '#lab-sandbox') return getLevel('level1-laboratorium').polygon!(engine, toPlayground);
    if (studio) return createStudio(engine, toPlayground, STUDIO_TAB_IDS.find((id) => id === studio[1]));
    const levelId = level && findLevelId(level[1]);
    if (levelId) {
      const { sectionCount } = getLevel(levelId);
      return createLevel(engine, levelId, {
        onBack: toPlayground,
        startSection: level[2] ? Math.min(Math.max(Number(level[2]), 1), sectionCount) - 1 : 0,
        startCheckpoint: level[3] ? Number(level[3]) : undefined,
      });
    }
    return createStartScene(engine);
  };
  return { isLevel, make };
}
