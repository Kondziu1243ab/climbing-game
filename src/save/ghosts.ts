import { courseVersion } from '../levels/courseVersion';
import type { LevelId } from '../levels/types';
import type { DifficultyId } from '../engine/difficulty';
import { progressStorageKey } from './profile';
import type { ProgressStore } from './progress';

/** The player's own fastest recorded run, and which runs they want to race on the bar (this device only). */

export interface GhostRun {
  timeS: number;
  skin: string;
  data: string;
}

export interface GhostSettings {
  own: boolean;
  leader: boolean;
}

const SETTINGS_KEY = 'ucieczka_z_glebin_ghost_settings';

function defaultStore(): ProgressStore | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Per player, level, difficulty and course: a changed course leaves the old run behind. */
const runKey = (level: LevelId, difficulty: DifficultyId, store: ProgressStore): string =>
  `ucieczka_z_glebin_ghost:${progressStorageKey(store)}:${level}:${difficulty}:v${courseVersion(level)}`;

function read(key: string, store: ProgressStore): unknown {
  try {
    return JSON.parse(store.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

export function loadGhost(level: LevelId, difficulty: DifficultyId, store: ProgressStore | null = defaultStore()): GhostRun | null {
  if (!store) return null;
  const run = read(runKey(level, difficulty, store), store) as Partial<GhostRun> | null;
  return typeof run?.timeS === 'number' && typeof run.data === 'string' ? { timeS: run.timeS, skin: String(run.skin), data: run.data } : null;
}

/** Keeps the run when it beats the saved one. A full storage only means no ghost. */
export function saveGhost(level: LevelId, difficulty: DifficultyId, run: GhostRun, store: ProgressStore | null = defaultStore()): void {
  if (!store) return;
  const saved = loadGhost(level, difficulty, store);
  if (saved && saved.timeS <= run.timeS) return;
  try {
    store.setItem(runKey(level, difficulty, store), JSON.stringify(run));
  } catch {
    // No room: the game goes on without this ghost.
  }
}

export function loadGhostSettings(store: ProgressStore | null = defaultStore()): GhostSettings {
  const saved = store ? (read(SETTINGS_KEY, store) as Partial<GhostSettings> | null) : null;
  return { own: saved?.own ?? true, leader: saved?.leader ?? true };
}

export function saveGhostSettings(settings: GhostSettings, store: ProgressStore | null = defaultStore()): void {
  try {
    store?.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
}
