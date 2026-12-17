import type { DepthStop } from './LevelDef';

/**
 * Depth counter for world Y, interpolated piecewise between stops (ordered bottom → top).
 * Each section can be any number of pixels long while the counter still hits the story
 * milestones (e.g. 2850 m at the top of Level 1 section 1). Clamped to the first and last stop.
 */
export function depthAtY(stops: readonly DepthStop[], y: number): number {
  if (stops.length === 0) return 0;
  if (y >= stops[0].y) return stops[0].meters;
  for (let i = 1; i < stops.length; i++) {
    const lower = stops[i - 1];
    const upper = stops[i];
    if (y >= upper.y) {
      const t = (lower.y - y) / (lower.y - upper.y);
      return lower.meters + (upper.meters - lower.meters) * t;
    }
  }
  return stops[stops.length - 1].meters;
}

/** Returns a list of problems (empty when valid): Y must decrease and depth must not increase. */
export function validateDepthStops(stops: readonly DepthStop[]): string[] {
  const problems: string[] = [];
  if (stops.length < 2) problems.push('need at least two depth stops');
  for (let i = 1; i < stops.length; i++) {
    if (!(stops[i].y < stops[i - 1].y)) problems.push(`stop ${i}: y must be above the previous stop`);
    if (stops[i].meters > stops[i - 1].meters) problems.push(`stop ${i}: depth must not increase upward`);
  }
  return problems;
}
