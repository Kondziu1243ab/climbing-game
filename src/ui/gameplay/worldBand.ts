/**
 * Band culling (plan 03, H3, §2.1): the level is a tall vertical strip, so "on screen" is just a
 * range of world Y. Views skip work for objects outside the band instead of measuring the bounds
 * of every object (PixiJS's Culler would do that each frame). Pure TypeScript.
 */

export interface WorldBand {
  /** Smallest world Y on screen (top edge), minus the margin. */
  top: number;
  /** Largest world Y on screen (bottom edge), plus the margin. */
  bottom: number;
}

/** Extra world px kept around the screen: objects pop in before they are visible, and shakes stay covered. */
export const BAND_MARGIN = 160;

/**
 * World Y range shown on screen for a camera centred so that `cameraY` sits at `playerScreenY`
 * (0..1 of the screen height), at `scale` screen px per world px.
 */
export function visibleBand(cameraY: number, viewHeight: number, scale: number, playerScreenY: number, margin = BAND_MARGIN): WorldBand {
  const s = scale > 0 ? scale : 1;
  return {
    top: cameraY - (viewHeight * playerScreenY) / s - margin,
    bottom: cameraY + (viewHeight * (1 - playerScreenY)) / s + margin,
  };
}

/** Whether a vertical extent `[yMin, yMax]` (either order) touches the band. */
export function inBand(band: WorldBand, yA: number, yB: number = yA): boolean {
  const lo = Math.min(yA, yB);
  const hi = Math.max(yA, yB);
  return hi >= band.top && lo <= band.bottom;
}

/** A band that contains everything (before the first camera update, debug views). */
export const ALL_WORLD: WorldBand = { top: -Infinity, bottom: Infinity };
