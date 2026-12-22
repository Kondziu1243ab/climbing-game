import type { LevelId } from './types';

/** Where a stage starts (deeper) and ends (m). */
export interface StageDepths {
  startDepthMeters: number;
  endDepthMeters: number;
}

/**
 * The climb in metres, in play order: the lab in the trench, the abyss with a wreck, and the coral
 * reef up to its sunny crown, where the game ends. Between stages 2 and 3 the probe carries the hero
 * from the wreck to the foot of the reef: living coral needs light, so it starts at about 150 m.
 */
export const STAGE_DEPTHS = {
  'level1-laboratorium': { startDepthMeters: 3000, endDepthMeters: 2000 },
  'level2-row-oceaniczny': { startDepthMeters: 2000, endDepthMeters: 1350 },
  'level3-rafa': { startDepthMeters: 150, endDepthMeters: 20 },
} satisfies Partial<Record<LevelId, StageDepths>>;

export const ROUTE_STAGES: readonly StageDepths[] = Object.values(STAGE_DEPTHS);

/**
 * Place of a depth on a bar of the whole route: 0 = the end of the game, 1 = the lab floor. Every
 * stage takes an equal part, whatever its span in metres (the reef is only 130 m of 3000).
 */
export function routeFraction(stage: number, meters: number, stages: readonly StageDepths[] = ROUTE_STAGES): number {
  const { startDepthMeters: bottom, endDepthMeters: top } = stages[stage];
  const within = Math.min(1, Math.max(0, (meters - top) / (bottom - top)));
  return (stages.length - 1 - stage + within) / stages.length;
}
