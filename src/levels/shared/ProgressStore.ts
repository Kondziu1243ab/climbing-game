import type { LevelId } from '../types';

export interface LevelProgressRecord {
  unlocked: boolean;
  completed: boolean;
  bestTimeSeconds: number | null;
  bestShrimps: number;
}

export type GameProgressState = Record<LevelId, LevelProgressRecord>;

const PROGRESS_STORAGE_KEY = 'ucieczka_z_glebin_progress_v1';

function createDefaultProgress(): GameProgressState {
  return {
    'level1-laboratorium': {
      unlocked: true,
      completed: false,
      bestTimeSeconds: null,
      bestShrimps: 0,
    },
    'level2-row-oceaniczny': {
      unlocked: false,
      completed: false,
      bestTimeSeconds: null,
      bestShrimps: 0,
    },
    'level3-rafa': {
      unlocked: false,
      completed: false,
      bestTimeSeconds: null,
      bestShrimps: 0,
    },
    'level4-statki': {
      unlocked: false,
      completed: false,
      bestTimeSeconds: null,
      bestShrimps: 0,
    },
  };
}

export function loadProgress(): GameProgressState {
  const defaults = createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameProgressState>;
    return {
      'level1-laboratorium': { ...defaults['level1-laboratorium'], ...parsed['level1-laboratorium'], unlocked: true },
      'level2-row-oceaniczny': { ...defaults['level2-row-oceaniczny'], ...parsed['level2-row-oceaniczny'] },
      'level3-rafa': { ...defaults['level3-rafa'], ...parsed['level3-rafa'] },
      'level4-statki': { ...defaults['level4-statki'], ...parsed['level4-statki'] },
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(state: GameProgressState): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function recordLevelCompletion(
  levelId: LevelId,
  timeSeconds: number,
  shrimpsCollected: number,
  unlockNext?: LevelId,
): GameProgressState {
  const state = loadProgress();
  const current = state[levelId];
  current.unlocked = true;
  current.completed = true;
  current.bestShrimps = Math.max(current.bestShrimps, shrimpsCollected);
  current.bestTimeSeconds =
    current.bestTimeSeconds === null
      ? timeSeconds
      : Math.min(current.bestTimeSeconds, timeSeconds);

  if (unlockNext) {
    state[unlockNext].unlocked = true;
  }

  saveProgress(state);
  return state;
}
