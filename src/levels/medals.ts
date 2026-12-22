import type { LevelId } from './types';

/** Medals for a level's time (best run on the chosen difficulty; the same limits on every difficulty). */
export type Medal = 'gold' | 'silver' | 'bronze';

export const MEDALS: readonly Medal[] = ['gold', 'silver', 'bronze'];

/** The longest time (s) that still earns each medal. */
export const MEDAL_TIMES: Record<LevelId, Record<Medal, number>> = {
  'level1-laboratorium': { gold: 170, silver: 210, bronze: 280 },
  'level2-row-oceaniczny': { gold: 270, silver: 340, bronze: 450 },
  'level3-rafa': { gold: 280, silver: 350, bronze: 460 },
};

export function medalFor(level: LevelId, timeS: number): Medal | null {
  return MEDALS.find((medal) => timeS <= MEDAL_TIMES[level][medal]) ?? null;
}

/** The medal above the one this time earns, and how much faster it asks to be; null at gold. */
export function nextMedal(level: LevelId, timeS: number): { medal: Medal; gapS: number } | null {
  const earned = medalFor(level, timeS);
  const index = earned ? MEDALS.indexOf(earned) - 1 : MEDALS.length - 1;
  if (index < 0) return null;
  const medal = MEDALS[index];
  return { medal, gapS: timeS - MEDAL_TIMES[level][medal] };
}
