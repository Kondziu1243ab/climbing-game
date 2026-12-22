import type { Container } from 'pixi.js';
import type { WorldBand } from '../looks/worldBand';

/** Kinds of lab hazards; an art view takes some of them over from the greybox (`HazardsGreyboxView`). */
/**
 * `zones` covers the directional currents, `shrimps` the shrimps and `enemies` the patrolling enemies
 * (all drawn by `GreyboxWorldView`).
 */
export type HazardKind = 'jets' | 'nets' | 'sensors' | 'wires' | 'clamps' | 'ink' | 'zones' | 'shrimps' | 'enemies' | 'platforms' | 'glass';

/**
 * Art view of some hazard kinds (plan 03, K): shown in the art look, while `HazardsGreyboxView` keeps
 * drawing the kinds that have no art yet. `unlit` sits under the blackout, `lit` above it.
 */
export interface HazardArt {
  readonly kinds: readonly HazardKind[];
  readonly unlit: Container;
  readonly lit: Container;
  /** World time (0 while frozen), the camera band and the reduced-motion preference. */
  update(dt: number, band: WorldBand, reduced: boolean): void;
  reset(): void;
  destroy(): void;
}
