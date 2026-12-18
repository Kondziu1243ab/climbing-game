import type { Gap } from './levelShift';

/**
 * Where Level 1 is lengthened (plan 05, stage W). Each gap is an insertion at a raw Y (the map's
 * original coordinates): everything above it moves up by `add`, and the new stretch is filled in
 * `level1Extensions.ts` in final coordinates. Keep every gap in empty water between two ledges.
 */

/** Section 1, between the last ledge of the first jet's column and the climb to the island. */
export const GAP_QUARANTINE: Gap = { at: -1400, add: 1200 };

/** Section 2, end of the glass lesson (between the last glass block and the first net): +800 of aquarium glass. */
export const GAP_AQUARIUMS_GLASS: Gap = { at: -2690, add: 800 };
/** Section 2, sensor lesson: +800 of a two-lane climb with a vertical shuttle as the shortcut. */
export const GAP_AQUARIUMS_LANES: Gap = { at: -3520, add: 800 };

export const LEVEL1_GAPS: readonly Gap[] = [GAP_QUARANTINE, GAP_AQUARIUMS_GLASS, GAP_AQUARIUMS_LANES];
