import type { LevelId } from './types';

/**
 * A level whose course changed so much that old run times no longer compare gets a new version:
 * its ranking and local record start over. Completion and unlocks are kept.
 * Level 2 — v2: the lying wreck (plan 11) made the run longer.
 * 2026-12-22 — every ranking starts over as Level 3 opens (Level 1 — v2, Level 2 — v3).
 */
const COURSE_VERSION: Partial<Record<LevelId, number>> = { 'level1-laboratorium': 2, 'level2-row-oceaniczny': 3 };

export function courseVersion(level: LevelId): number {
  return COURSE_VERSION[level] ?? 1;
}

/** The ranking's name for the level on the server: the level id, with `-vN` from the second course on. */
export function rankingKey(level: LevelId): string {
  const version = courseVersion(level);
  return version > 1 ? `${level}-v${version}` : level;
}
