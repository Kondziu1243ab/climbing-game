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

/**
 * End of section 2, above the fork's exit ledge and below the filtration landing: +700 of the cargo
 * elevator shaft (the transition Aquariums → Filtration tower).
 */
export const GAP_CARGO_ELEVATOR: Gap = { at: -4760, add: 700 };
/** Section 3, between the flipper ladder and the jets: +800 with a float lift and pulsing jets. */
export const GAP_FILTRATION_FLOATS: Gap = { at: -5870, add: 800 };
/** Section 3, between the jets and the equalisation chamber: +800 with a net and a horizontal float. */
export const GAP_FILTRATION_CHAMBER: Gap = { at: -6790, add: 800 };

/** Section 3b (machine hall), below the sensor shelf: +1000 of more arms under the same suction. */
export const GAP_HALL: Gap = { at: -9360, add: 1000 };

/** Section 4 (lockdown), between the mixed zone and the net slalom: +600 of a second mixed stretch. */
export const GAP_LOCKDOWN_MIXED: Gap = { at: -10880, add: 600 };
/** Section 4, in the safe pocket (not in the blackout): +600 of calm sticky climbing. */
export const GAP_LOCKDOWN_POCKET: Gap = { at: -12180, add: 600 };
/** Section 5 (shaft), first stretch, between the ledge and the clamp: +600. */
export const GAP_SHAFT_FIRST: Gap = { at: -13340, add: 600 };
/** Section 5, second stretch, the same spot in the mirrored copy: +600. */
export const GAP_SHAFT_SECOND: Gap = { at: -14940, add: 600 };

/** Top of the machine hall, between the last arm and the lockdown landing: +500 of the gantry crossing. */
export const GAP_HALL_GANTRY: Gap = { at: -10140, add: 500 };

export const LEVEL1_GAPS: readonly Gap[] = [
  GAP_QUARANTINE,
  GAP_AQUARIUMS_GLASS,
  GAP_AQUARIUMS_LANES,
  GAP_CARGO_ELEVATOR,
  GAP_FILTRATION_FLOATS,
  GAP_FILTRATION_CHAMBER,
  GAP_HALL,
  GAP_HALL_GANTRY,
  GAP_LOCKDOWN_MIXED,
  GAP_LOCKDOWN_POCKET,
  GAP_SHAFT_FIRST,
  GAP_SHAFT_SECOND,
];
