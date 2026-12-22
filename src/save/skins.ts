import { PLAYABLE_SKINS, setSelectedOctopusSkin, type OctopusSkin } from '../game/entities/skins';
import { doneLevels, loadProgress, saveProgress, type Progress, type ProgressStore } from './progress';

/**
 * Skins as rewards: one is open when the server's list of finished levels (or a completion still
 * waiting to be sent) has its level. Only the worn one is stored on the device alone. Completions
 * saved on a device before the server kept them do not count (reset of 2026-12-22).
 */

export function isSkinUnlocked(skin: OctopusSkin, progress: Progress): boolean {
  return !skin.unlockedBy || doneLevels(progress).has(skin.unlockedBy);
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
