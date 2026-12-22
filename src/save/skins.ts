import { PLAYABLE_SKINS, setSelectedOctopusSkin, type OctopusSkin } from '../game/entities/skins';
import type { LevelId } from '../levels/types';
import { loadProgress, saveProgress, type Progress, type ProgressStore } from './progress';

/**
 * Skins as rewards: which ones are open follows from the player's progress (so a level finished
 * before the rewards existed counts too); only the worn one is stored.
 */

/** The level each level with a reward opens: an opened level means the one before it was finished. */
const OPENS: Partial<Record<LevelId, LevelId>> = {
  'level1-laboratorium': 'level2-row-oceaniczny',
  'level2-row-oceaniczny': 'level3-rafa',
  'level3-rafa': 'level4-statki',
};

export function isSkinUnlocked(skin: OctopusSkin, progress: Progress): boolean {
  const level = skin.unlockedBy;
  if (!level) return true;
  const next = OPENS[level];
  return !!progress.levels[level]?.completed || (!!next && progress.unlocked.includes(next));
}

export function unlockedSkins(progress: Progress = loadProgress()): OctopusSkin[] {
  return PLAYABLE_SKINS.filter((skin) => isSkinUnlocked(skin, progress));
}

/** Puts a skin on and remembers it for this player. */
export function wearSkin(id: string, store?: ProgressStore | null): void {
  const progress = loadProgress(store);
  progress.skin = id;
  saveProgress(progress, store);
  setSelectedOctopusSkin(id);
}

/** Dresses the hero in the current player's saved skin (app start, change of player). */
export function applySavedSkin(store?: ProgressStore | null): void {
  const progress = loadProgress(store);
  const worn = unlockedSkins(progress).find((skin) => skin.id === progress.skin);
  setSelectedOctopusSkin(worn?.id);
}

/** Records levels the ranking knows this player finished (the same name on another phone). */
export function markFinishedElsewhere(levels: Iterable<LevelId>, store?: ProgressStore | null): void {
  const progress = loadProgress(store);
  let changed = false;
  for (const level of levels) {
    if (progress.levels[level]?.completed) continue;
    progress.levels[level] = { ...progress.levels[level], completed: true };
    changed = true;
  }
  if (changed) saveProgress(progress, store);
}
