/**
 * Parallax background of Level 1 (plan 03, J2, §3.1) as data: three layers moving slower than the
 * route (far 0.18, mid 0.5) or with it (near 1). Each item is given by the world Y at which it sits
 * level with the camera; the view places it at `y · factor` inside its layer, and the layer moves
 * by `camera · (1 − factor)`, so the item lines up exactly there and drifts slower around it.
 *
 * The vertical slice covers S1 (quarantine) and S2 (aquariums); later sections get the water
 * gradient only until their turn (J2 for S3+).
 */

export type ParallaxLayerId = 'far' | 'mid' | 'near';

export const PARALLAX_FACTOR: Record<ParallaxLayerId, number> = { far: 0.18, mid: 0.5, near: 1 };

export type ParallaxPiece =
  /** Lattice tower behind the station's huge windows (far). */
  | 'truss'
  /** Frame of a huge window onto the ocean (far, 9-slice). */
  | 'bigWindow'
  /** Light refracted by the water (far, drifting). */
  | 'caustic'
  /** Catwalk with a railing crossing the shaft (mid). */
  | 'catwalk'
  /** Tall aquarium window in a chrome frame, a fish shadow inside (mid). */
  | 'aquarium'
  /** Lab centrifuge (mid). */
  | 'centrifuge'
  /** Vertical supply pipe with flanges (near, 9-slice in length). */
  | 'pipe'
  /** Wall sign (near). */
  | 'sign';

export interface ParallaxItem {
  layer: ParallaxLayerId;
  piece: ParallaxPiece;
  /** Centre X (world px). */
  x: number;
  /** World Y where the item's centre lines up with the camera. */
  y: number;
  /** Size for stretchable pieces (window frame, pipe, catwalk). */
  w?: number;
  h?: number;
  flip?: boolean;
  /** Sign text (`sign` only). */
  text?: string;
}

export const LEVEL1_PARALLAX: readonly ParallaxItem[] = [
  // --- S1 Quarantine: navy water behind huge windows, the tower's lattice ----------------------
  { layer: 'far', piece: 'bigWindow', x: 225, y: -900, w: 300, h: 520 },
  { layer: 'far', piece: 'truss', x: 70, y: -650 },
  { layer: 'far', piece: 'truss', x: 380, y: -1350, flip: true },
  { layer: 'mid', piece: 'catwalk', x: 225, y: -380, w: 450 },
  { layer: 'mid', piece: 'catwalk', x: 225, y: -1150, w: 450 },
  { layer: 'mid', piece: 'centrifuge', x: 360, y: -760 },
  { layer: 'near', piece: 'pipe', x: 64, y: -900, h: 1720 },
  { layer: 'near', piece: 'pipe', x: 388, y: -1000, h: 1560 },
  { layer: 'near', piece: 'sign', x: 240, y: -1580, text: '3000 m · QUARANTINE' },

  // --- S2 Aquariums: lighter navy, refractions, tall aquarium windows, centrifuges -------------
  { layer: 'far', piece: 'caustic', x: 150, y: -2050 },
  { layer: 'far', piece: 'caustic', x: 320, y: -2550 },
  { layer: 'far', piece: 'caustic', x: 110, y: -3100 },
  { layer: 'far', piece: 'caustic', x: 300, y: -3650 },
  { layer: 'far', piece: 'caustic', x: 180, y: -4200 },
  { layer: 'far', piece: 'truss', x: 225, y: -3300 },
  { layer: 'mid', piece: 'aquarium', x: 95, y: -2300 },
  { layer: 'mid', piece: 'aquarium', x: 355, y: -2950, flip: true },
  { layer: 'mid', piece: 'aquarium', x: 100, y: -3650 },
  { layer: 'mid', piece: 'aquarium', x: 350, y: -4350, flip: true },
  { layer: 'mid', piece: 'centrifuge', x: 240, y: -3300 },
  { layer: 'mid', piece: 'catwalk', x: 225, y: -4000, w: 450 },
  { layer: 'near', piece: 'pipe', x: 64, y: -3300, h: 2900 },
  { layer: 'near', piece: 'pipe', x: 388, y: -3300, h: 2900 },
  { layer: 'near', piece: 'sign', x: 120, y: -4650, text: '2850 m · AQUARIUM COLUMN' },
];

/** Offset of a layer for the camera at world `cameraY` (the layer container's `y`). */
export function layerOffset(cameraY: number, factor: number): number {
  return cameraY * (1 - factor);
}

/** World Y of an item's centre for the camera at `cameraY`. */
export function itemWorldY(item: Pick<ParallaxItem, 'y' | 'layer'>, cameraY: number): number {
  const f = PARALLAX_FACTOR[item.layer];
  return item.y * f + layerOffset(cameraY, f);
}
