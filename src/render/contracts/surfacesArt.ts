import type { Container } from 'pixi.js';
import type { Collider } from '../../physics/types';
import type { WorldBand } from '../looks/worldBand';

/**
 * Art view of the level's surfaces (plan 03, J1): replaces the greybox solids and pads in the
 * `surfaces` slot. Levels bring their own (`LabSurfacesView` for the lab).
 */
export interface SurfacesArt {
  readonly container: Container;
  /** World time (0 while frozen) and the camera band (views skip what is off screen). */
  update(dt: number, band: WorldBand): void;
  /** A bounce on a membrane. */
  pulsePad(collider: Collider): void;
  reset(): void;
  destroy(): void;
}
