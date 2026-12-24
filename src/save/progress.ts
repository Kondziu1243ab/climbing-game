import type { DifficultyId } from '../engine/difficulty';
import { courseVersion } from '../levels/courseVersion';
import type { LevelId } from '../levels/types';
import { progressStorageKey } from './profile';

/**
 * Saved progress (localStorage): completed levels and best run times.
 * Pure functions over a `Storage`-like object, so they are testable without a browser.
 * Each player (`save/profile`) has their own progress; with no name chosen the old shared key is used.
 */

export interface LevelRecord {
  completed: boolean;
  /** Best full-run time in seconds on each difficulty, like the ranking. */
  best?: Partial<Record<DifficultyId, number>>;
  /** The course the times were run on (`levels/courseVersion`); missing = the first one. */
  course?: number;
  /** Secrets ever found in this level (plan 09: the captain's log). */
  secrets?: string[];
  /** Shrimps ever eaten in a finished run (their places in the level's list), and how many there are. */
  shrimps?: number[];
  shrimpTotal?: number;
}

export interface Progress {
  levels: Partial<Record<LevelId, LevelRecord>>;
  /** Levels the server knows this player finished (`online/completionSync`); skins follow from it. */
  done?: LevelId[];
  /** Finished on this device and not yet confirmed by the server. */
  pending?: LevelId[];
  /** Achievements the server knows of, and those still waiting to be sent (`save/achievements`). */
  earned?: string[];
  pendingEarned?: string[];
  /** Id of the skin the player wears. */
  skin?: string;
}

export interface ProgressStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface CompletionResult {
  progress: Progress;
  /** The time beat the previous best (or it is the first completion). */
  newRecord: boolean;
  previousBestS: number | null;
}

function defaultStore(): ProgressStore | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function emptyProgress(): Progress {
  return { levels: {} };
}

export function loadProgress(store: ProgressStore | null = defaultStore()): Progress {
  if (!store) return emptyProgress();
  try {
    const raw = store.getItem(progressStorageKey(store));
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const progress = emptyProgress();
    if (parsed.levels && typeof parsed.levels === 'object') progress.levels = parsed.levels;
    if (typeof parsed.skin === 'string') progress.skin = parsed.skin;
    if (Array.isArray(parsed.done)) progress.done = parsed.done;
    if (Array.isArray(parsed.pending)) progress.pending = parsed.pending;
    if (Array.isArray(parsed.earned)) progress.earned = parsed.earned;
    if (Array.isArray(parsed.pendingEarned)) progress.pendingEarned = parsed.pendingEarned;
    // A time from an older course is not a record any more.
    for (const [id, record] of Object.entries(progress.levels)) {
      if (record && (record.course ?? 1) !== courseVersion(id as LevelId)) {
        delete record.best;
        delete record.shrimps;
        delete record.shrimpTotal;
      }
    }
    return progress;
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress, store: ProgressStore | null = defaultStore()): void {
  if (!store) return;
  try {
    store.setItem(progressStorageKey(store), JSON.stringify(progress));
  } catch {
    // Storage full or blocked: progress stays in memory only.
  }
}

/**
 * The levels the player may pick (in play order): the first one, and every one they have finished or
 * whose predecessor they have finished (`doneLevels`, the server's list). A level that is not built
 * yet stays locked.
 */
export function unlockedLevels(levels: ReadonlyArray<{ id: LevelId; available: boolean }>, progress: Progress): Set<LevelId> {
  const done = doneLevels(progress);
  const open = levels.filter(({ id, available }, i) => available && (i === 0 || done.has(id) || done.has(levels[i - 1].id)));
  return new Set(open.map((level) => level.id));
}

/** The levels the player has finished, as far as the server (or a send still waiting) says. */
export function doneLevels(progress: Progress): Set<LevelId> {
  return new Set([...(progress.done ?? []), ...(progress.pending ?? [])]);
}

/**
 * Records a completed level: marks it completed and keeps the best time.
 * `fullRun` is false for runs that used a checkpoint restart or a debug teleport: they count as
 * completions but never as time records.
 */
export function recordCompletion(
  level: LevelId,
  timeS: number,
  options: { difficulty?: DifficultyId; fullRun?: boolean; secrets?: readonly string[]; shrimps?: { eaten: readonly number[]; total: number }; store?: ProgressStore | null } = {},
): CompletionResult {
  const store = options.store === undefined ? defaultStore() : options.store;
  const progress = loadProgress(store);
  const previous = progress.levels[level];
  const difficulty = options.difficulty ?? 'normal';
  const previousBestS = previous?.best?.[difficulty] ?? null;
  const fullRun = options.fullRun ?? true;
  const newRecord = fullRun && (previousBestS === null || timeS < previousBestS);
  const secrets = [...new Set([...(previous?.secrets ?? []), ...(options.secrets ?? [])])];
  const shrimps = [...new Set([...(previous?.shrimps ?? []), ...(options.shrimps?.eaten ?? [])])];
  // A harder run may hold fewer shrimps than an easier one before it.
  const shrimpTotal = Math.max(previous?.shrimpTotal ?? 0, options.shrimps?.total ?? 0);
  progress.levels[level] = {
    completed: true,
    best: { ...previous?.best, ...(newRecord ? { [difficulty]: timeS } : {}) },
    ...(courseVersion(level) > 1 ? { course: courseVersion(level) } : {}),
    ...(secrets.length > 0 ? { secrets } : {}),
    ...(shrimpTotal > 0 ? { shrimps, shrimpTotal } : {}),
  };
  if (!doneLevels(progress).has(level)) progress.pending = [...(progress.pending ?? []), level];
  saveProgress(progress, store);
  return { progress, newRecord, previousBestS };
}
