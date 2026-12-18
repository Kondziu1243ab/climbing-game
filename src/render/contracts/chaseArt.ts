import type { Container } from 'pixi.js';
import type { WorldBand } from '../looks/worldBand';

/** Art look of the bulkhead chase (a level provides it with `useChaseArt`; the greybox `ChaseView` stays as debug). */
export interface ChaseArt {
  readonly world: Container;
  update(dt: number, band: WorldBand, reduced: boolean): void;
  reset(): void;
  destroy(): void;
}
