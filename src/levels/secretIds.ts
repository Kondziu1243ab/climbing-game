import type { LevelId } from './types';

/**
 * Every secret of the game by level (`LevelDef.secrets` of each map, checked by a test). Kept apart
 * from the maps so the skins and the level select can count them without loading a level.
 */
export const SECRET_IDS: Record<LevelId, readonly string[]> = {
  'level1-laboratorium': ['tag-quarantine', 'tag-filtration', 'tag-lockdown'],
  'level2-row-oceaniczny': ['captain-log', 'compass', 'ship-bell'],
  'level3-rafa': ['pearl-burrow', 'pearl-crack', 'pearl-garden'],
};
