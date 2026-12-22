import type { DifficultyId } from '../engine/difficulty';
import { courseVersion } from '../levels/courseVersion';
import type { LevelId } from '../levels/types';
import { progressStorageKey } from './profile';

/**
 * Saved progress (localStorage): completed levels, unlocked levels and best run times.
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
}

export interface Progress {
  levels: Partial<Record<LevelId, LevelRecord>>;
  unlocked: LevelId[];
  /** Levels the server knows this player finished (`online/completionSync`); skins follow from it. */
  done?: LevelId[];
  /** Finished on this device and not yet confirmed by the server. */
  pending?: LevelId[];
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
  return { levels: {}, unlocked: ['level1-laboratorium'] };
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
    // A time from an older course is not a record any more.
    for (const [id, record] of Object.entries(progress.levels)) {
      if (record && (record.course ?? 1) !== courseVersion(id as LevelId)) delete record.best;
    }
    if (Array.isArray(parsed.unlocked)) {
      for (const id of parsed.unlocked) if (!progress.unlocked.includes(id)) progress.unlocked.push(id);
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
 * The levels the player may pick (in play order): the first one, those opened on this device and
 * those the ranking vouches for (the player is on the board of the level or of the one before it).
 * A level that is not built yet stays locked.
 */
export function unlockedLevels(
  levels: ReadonlyArray<{ id: LevelId; available: boolean }>,
  progress: Progress,
  ranked: ReadonlySet<LevelId> = new Set(),
): Set<LevelId> {
  const open = levels.filter(({ id, available }, i) => {
    if (!available) return false;
    return i === 0 || progress.unlocked.includes(id) || ranked.has(id) || ranked.has(levels[i - 1].id);
  });
  return new Set(open.map((level) => level.id));
}

/** Remembers on this device levels opened another way (the ranking), so they stay open offline. */
export function unlockLevels(ids: Iterable<LevelId>, store: ProgressStore | null = defaultStore()): void {
  const progress = loadProgress(store);
  const added = [...ids].filter((id) => !progress.unlocked.includes(id));
  if (added.length === 0) return;
  progress.unlocked.push(...added);
  saveProgress(progress, store);
}

/** The levels the player has finished, as far as the server (or a send still waiting) says. */
export function doneLevels(progress: Progress): Set<LevelId> {
  return new Set([...(progress.done ?? []), ...(progress.pending ?? [])]);
}

/**
 * Records a completed level: marks it completed, unlocks `next` and keeps the best time.
 * `fullRun` is false for runs that used a checkpoint restart or a debug teleport: they count as
 * completions but never as time records.
 */
export function recordCompletion(
  level: LevelId,
  timeS: number,
  options: { difficulty?: DifficultyId; next?: LevelId; fullRun?: boolean; secrets?: readonly string[]; store?: ProgressStore | null } = {},
): CompletionResult {
  const store = options.store === undefined ? defaultStore() : options.store;
  const progress = loadProgress(store);
  const previous = progress.levels[level];
  const difficulty = options.difficulty ?? 'normal';
  const previousBestS = previous?.best?.[difficulty] ?? null;
  const fullRun = options.fullRun ?? true;
  const newRecord = fullRun && (previousBestS === null || timeS < previousBestS);
  const secrets = [...new Set([...(previous?.secrets ?? []), ...(options.secrets ?? [])])];
  progress.levels[level] = {
    completed: true,
    best: { ...previous?.best, ...(newRecord ? { [difficulty]: timeS } : {}) },
    ...(courseVersion(level) > 1 ? { course: courseVersion(level) } : {}),
    ...(secrets.length > 0 ? { secrets } : {}),
  };
  if (options.next && !progress.unlocked.includes(options.next)) progress.unlocked.push(options.next);
  if (!doneLevels(progress).has(level)) progress.pending = [...(progress.pending ?? []), level];
  saveProgress(progress, store);
  return { progress, newRecord, previousBestS };
}
