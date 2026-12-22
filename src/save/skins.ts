import { PLAYABLE_SKINS, setSelectedOctopusSkin, type OctopusSkin } from '../game/entities/skins';
import { finishedAllOnHard, hasAllSecrets } from './achievements';
import { doneLevels, loadProgress, saveProgress, type Progress, type ProgressStore } from './progress';

/**
 * Skins as rewards: one is open when the server's lists (or what still waits to be sent) have its
 * level, every level finished on hard or every secret. Only the worn one is stored on the device alone. Completions
 * saved on a device before the server kept them do not count (reset of 2026-12-22).
 */

export function isSkinUnlocked(skin: OctopusSkin, progress: Progress): boolean {
  const unlock = skin.unlock;
  if (!unlock) return true;
  if (unlock.by === 'level') return doneLevels(progress).has(unlock.level);
  return unlock.by === 'hard' ? finishedAllOnHard(progress) : hasAllSecrets(progress);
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
