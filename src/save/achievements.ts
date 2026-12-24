import { SECRET_IDS } from '../levels/secretIds';
import type { LevelId } from '../levels/types';
import { loadProgress, saveProgress, type Progress, type ProgressStore } from './progress';

/**
 * What a player earns beyond finishing levels, as short keys: `hard:<level>` (finished on hard) and
 * `secret:<level>:<id>`, `shrimps:<level>` (every shrimp eaten, over any number of finishes) and
 * `flawless:<level>` (finished without losing a life). Kept like the completions: the server's list plus what still waits to be sent.
 */
export const hardKey = (level: LevelId): string => `hard:${level}`;
export const shrimpsKey = (level: LevelId): string => `shrimps:${level}`;
export const flawlessKey = (level: LevelId): string => `flawless:${level}`;
export const secretKey = (level: LevelId, id: string): string => `secret:${level}:${id}`;

export function earnedKeys(progress: Progress): Set<string> {
  return new Set([...(progress.earned ?? []), ...(progress.pendingEarned ?? [])]);
}

/** Notes what was just earned; keys already known are ignored. */
export function recordAchievements(keys: readonly string[], store?: ProgressStore | null): Progress {
  const progress = loadProgress(store);
  const known = earnedKeys(progress);
  const fresh = keys.filter((key) => !known.has(key));
  if (fresh.length === 0) return progress;
  progress.pendingEarned = [...(progress.pendingEarned ?? []), ...fresh];
  saveProgress(progress, store);
  return progress;
}

/** The ids of the level's secrets this player has ever found. */
export function foundSecrets(level: LevelId, progress: Progress): Set<string> {
  const keys = earnedKeys(progress);
  return new Set(SECRET_IDS[level].filter((id) => keys.has(secretKey(level, id))));
}

export function hasAllSecrets(progress: Progress): boolean {
  return (Object.keys(SECRET_IDS) as LevelId[]).every((level) => foundSecrets(level, progress).size === SECRET_IDS[level].length);
}

const onEveryLevel = (progress: Progress, key: (level: LevelId) => string): boolean => {
  const keys = earnedKeys(progress);
  return (Object.keys(SECRET_IDS) as LevelId[]).every((level) => keys.has(key(level)));
};

export const finishedAllOnHard = (progress: Progress): boolean => onEveryLevel(progress, hardKey);

export const ateAllShrimps = (progress: Progress): boolean => onEveryLevel(progress, shrimpsKey);

/** Any stage, any difficulty. */
export function finishedFlawless(progress: Progress): boolean {
  const keys = earnedKeys(progress);
  return (Object.keys(SECRET_IDS) as LevelId[]).some((level) => keys.has(flawlessKey(level)));
}
