/**
 * Look of the bulkhead chase (plan 03, K6), pure: the chase logic only has one cut-off line moving
 * up (`BulkheadChase.lineY`); the art shows it as a row of heavy doors every `spacing` px, each
 * slamming shut as the line reaches it.
 */

/** Spacing of the bulkhead doors along the shaft (world px). */
export const BULKHEAD_SPACING = 220;
/** A door starts closing when the line is this far below it (px). */
export const BULKHEAD_APPROACH = 150;

export interface BulkheadDoor {
  /** World Y of the door (its top edge). */
  y: number;
  /** 0 = open (wings in the walls), 1 = shut. */
  closure: number;
}

/** Accelerating slide: slow start, the wings slam at the end. */
const easeInCubic = (t: number) => t * t * t;

/** How far a door at `doorY` is closed while the cut-off line is at `lineY`. */
export function doorClosure(doorY: number, lineY: number, approach = BULKHEAD_APPROACH): number {
  const t = (doorY + approach - lineY) / approach;
  return easeInCubic(Math.min(1, Math.max(0, t)));
}

/**
 * Doors between `top` and `bottom` (world Y, e.g. the camera band) that are moving or shut
 * (fully open ones are skipped), top first.
 */
export function bulkheadDoors(lineY: number, top: number, bottom: number, spacing = BULKHEAD_SPACING, approach = BULKHEAD_APPROACH): BulkheadDoor[] {
  if (!Number.isFinite(lineY)) return [];
  const doors: BulkheadDoor[] = [];
  const first = Math.ceil(Math.max(top, lineY - approach) / spacing) * spacing;
  for (let y = first; y <= bottom; y += spacing) {
    const closure = doorClosure(y, lineY, approach);
    if (closure > 0) doors.push({ y, closure });
  }
  return doors;
}
