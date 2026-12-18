export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortDescription: string;
  maxHp: number;
  hazardSpeedMultiplier: number;
  inkRestoreMultiplier: number;
  /**
   * Bulkhead chase speed (× `CHASE_BASE_SPEED`). Set per difficulty, not from the hazard speed:
   * the R2 playtest found hard right and easy / normal a bit too easy.
   */
  chaseSpeedMultiplier: number;
}

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hard'];

export const DIFFICULTY_PRESETS: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'ŁATWY',
    shortDescription: '4 ♥ • Wolniejsze zagrożenia • Więcej atramentu',
    maxHp: 4,
    hazardSpeedMultiplier: 0.8,
    inkRestoreMultiplier: 1.25,
    chaseSpeedMultiplier: 0.97,
  },
  normal: {
    id: 'normal',
    label: 'NORMALNY',
    shortDescription: '3 ♥ • Standardowe tempo ucieczki',
    maxHp: 3,
    hazardSpeedMultiplier: 1.0,
    inkRestoreMultiplier: 1.0,
    chaseSpeedMultiplier: 1.06,
  },
  hard: {
    id: 'hard',
    label: 'TRUDNY',
    shortDescription: '2 ♥ • Szybkie zagrożenia • Oszczędny atrament',
    maxHp: 2,
    hazardSpeedMultiplier: 1.25,
    inkRestoreMultiplier: 0.8,
    chaseSpeedMultiplier: 1.125,
  },
};

const STORAGE_KEY = 'ucieczka_z_glebin_difficulty';

export function loadSavedDifficulty(): DifficultyId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'easy' || raw === 'normal' || raw === 'hard') {
      return raw;
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 'normal';
}

export function saveDifficulty(difficulty: DifficultyId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, difficulty);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}
