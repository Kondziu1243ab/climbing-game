import type { SilhouetteKind } from './backdropLooks';

/** Half of the silhouette's height in world px at scale 1 (for the band test). */
export function backdropHalf(kind: SilhouetteKind): number {
  switch (kind) {
    case 'spire':
      return 152;
    case 'rib':
    case 'chain':
      return 134;
    case 'hull':
      return 130;
    case 'boulder':
      return 60;
    case 'ridge':
      return 90;
  }
}
