import type { Engine } from '../engine/Engine';
import type { Scene } from '../engine/Scene';
import { createPlaytests, createStudio, STUDIO_TAB_IDS } from '../devtools/open';
import { SandboxScene } from '../devtools/SandboxScene';
import { createLevel, getLevel, LEVELS } from '../levels/registry';
import { createStartScene } from './startScreen';

/**
 * Dev shortcuts by URL hash (the game itself opens the start screen):
 * `#sandbox` physics sandbox, `#lab-sandbox` the Level 1 polygon, `#level1` / `#level1-s3` Level 1
 * (from section 3), `#level2` / `#level2-s2` Level 2 (`#level2-cp2`: from its 2nd checkpoint after the start), `#tests` / `#tests-level1` the test list, `#studio[-tab]` the art studio
 * (`#art-gallery*` is its old name).
 */
export interface Route {
  /** True when the route opens a level (its textures are baked while loading). */
  isLevel: boolean;
  make(): Promise<Scene>;
}

export function resolveRoute(hash: string, engine: Engine, toPlayground: () => void): Route {
  const studio = /^#(?:studio|art-gallery)(?:-([a-z]+))?$/.exec(hash);
  const level1 = /^#level1(?:-s([1-6]))?$/.exec(hash);
  const level2 = /^#level2(?:-s([1-9])|-cp([1-9]\d?))?$/.exec(hash);
  const tests = /^#tests(?:-(level\d+))?$/.exec(hash);
  const findLevelId = (slug: string) => LEVELS.find((level) => level.metadata.id.startsWith(slug))?.metadata.id;
  const isLevel = !studio && !tests && hash !== '#sandbox' && hash !== '#lab-sandbox';
  const make = async (): Promise<Scene> => {
    if (hash === '#sandbox') return new SandboxScene(engine, toPlayground);
    if (tests) return createPlaytests(engine, toPlayground, { level: tests[1] ? findLevelId(tests[1]) : undefined });
    if (hash === '#lab-sandbox') return getLevel('level1-laboratorium').polygon!(engine, toPlayground);
    if (studio) return createStudio(engine, toPlayground, STUDIO_TAB_IDS.find((id) => id === studio[1]));
    if (level1) return createLevel(engine, 'level1-laboratorium', { onBack: toPlayground, startSection: level1[1] ? Number(level1[1]) - 1 : 0 });
    if (level2) return createLevel(engine, 'level2-row-oceaniczny', {
        onBack: toPlayground,
        startSection: level2[1] ? Number(level2[1]) - 1 : 0,
        startCheckpoint: level2[2] ? Number(level2[2]) : undefined,
      });
    return createStartScene(engine);
  };
  return { isLevel, make };
}
