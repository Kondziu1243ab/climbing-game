import type { LevelId } from './types';

/**
 * A level whose course changed so much that old run times no longer compare gets a new version:
 * its ranking and local record start over. Completion and unlocks are kept.
 * Level 2 — v2: the lying wreck (plan 11) made the run longer.
 */
const COURSE_VERSION: Partial<Record<LevelId, number>> = { 'level2-row-oceaniczny': 2 };

export function courseVersion(level: LevelId): number {
  return COURSE_VERSION[level] ?? 1;
}

/** The ranking's name for the level on the server: the level id, with `-vN` from the second course on. */
export function rankingKey(level: LevelId): string {
  const version = courseVersion(level);
  return version > 1 ? `${level}-v${version}` : level;
}
