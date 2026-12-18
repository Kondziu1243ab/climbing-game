import { Y } from './level1Map';

/**
 * Parallax background of Level 1 (plan 03, J2, §3.1) as data: three layers moving slower than the
 * route (far 0.18, mid 0.5) or with it (near 1). Each item is given by the world Y at which it sits
 * level with the camera; the view places it at `y · factor` inside its layer, and the layer moves
 * by `camera · (1 − factor)`, so the item lines up exactly there and drifts slower around it.
 *
 * Every section has its own set (§3.1): S1 quarantine, S2 aquariums, S3 filtration (steam, gauge
 * tanks, slanted pipes, portholes), the airlock, S3b machine hall (cranes with hooks, conveyors,
 * working arm silhouettes), S4 lockdown (ribs, bulkhead rails) and S5 shaft (ribs, rails,
 * portholes, the ocean's cold glow at the top).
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
  | 'sign'
  /** Porthole onto the black ocean (near). */
  | 'porthole'
  /** Pressure tank whose gauge needle trembles (mid). */
  | 'gaugeTank'
  /** Steam drifting from a leak (far / mid, drifting and flickering). */
  | 'steam'
  /** Gantry crane with a swaying hook (far). */
  | 'crane'
  /** Conveyor belt (mid, 9-slice in width). */
  | 'conveyor'
  /** Silhouette of a working robot arm, swinging slowly (mid). */
  | 'arm'
  /** Massive riveted rib across the shaft (mid, 9-slice in width). */
  | 'rib'
  /** Bulkhead guide rail along a wall (near, 9-slice in length). */
  | 'rail'
  /** Hazard placard with an icon (near, untinted): `icon`. */
  | 'placard';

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
  /** Rotation (rad) for slanted pieces (pipes). */
  angle?: number;
  /** Placard icon (`placard` only). */
  icon?: 'warning' | 'bolt' | 'lock';
  /** Sign text (`sign` only). */
  text?: string;
}

const RAW_PARALLAX: readonly ParallaxItem[] = [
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
  { layer: 'near', piece: 'placard', x: 150, y: -1660, icon: 'bolt' },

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
  { layer: 'near', piece: 'placard', x: 120, y: -3180, icon: 'warning' },

  // --- S3 Filtration: dark steel blue, steam, gauge tanks, slanted copper pipes ----------------
  { layer: 'far', piece: 'steam', x: 120, y: -5200 },
  { layer: 'far', piece: 'steam', x: 330, y: -6100 },
  { layer: 'far', piece: 'steam', x: 160, y: -7100 },
  { layer: 'far', piece: 'truss', x: 380, y: -5600, flip: true },
  { layer: 'far', piece: 'truss', x: 70, y: -6900 },
  { layer: 'mid', piece: 'catwalk', x: 225, y: -5650, w: 450 },
  { layer: 'mid', piece: 'gaugeTank', x: 90, y: -5300 },
  { layer: 'mid', piece: 'gaugeTank', x: 360, y: -6200, flip: true },
  { layer: 'mid', piece: 'gaugeTank', x: 120, y: -7050 },
  { layer: 'mid', piece: 'steam', x: 300, y: -5500 },
  { layer: 'mid', piece: 'steam', x: 140, y: -6650 },
  { layer: 'near', piece: 'pipe', x: 64, y: -6300, h: 2900 },
  { layer: 'near', piece: 'pipe', x: 388, y: -6300, h: 2900 },
  { layer: 'near', piece: 'pipe', x: 150, y: -5900, h: 440, angle: 0.5 },
  { layer: 'near', piece: 'pipe', x: 300, y: -6950, h: 420, angle: -0.45 },
  { layer: 'near', piece: 'porthole', x: 70, y: -5450 },
  { layer: 'near', piece: 'porthole', x: 380, y: -6550 },
  { layer: 'near', piece: 'sign', x: 300, y: -7600, text: '2350 m · FILTRATION' },
  { layer: 'near', piece: 'placard', x: 300, y: -6780, icon: 'bolt' },
  { layer: 'near', piece: 'placard', x: 170, y: -7600, icon: 'warning' },

  // --- Airlock: a tight chamber, only its sign ---------------------------------------------------
  { layer: 'near', piece: 'sign', x: 225, y: -8120, text: 'AIRLOCK' },
  { layer: 'near', piece: 'placard', x: 140, y: -8120, icon: 'lock' },

  // --- S3b Machine hall: a huge space, cranes, conveyors, arms working behind --------------------
  { layer: 'far', piece: 'crane', x: 225, y: -8700 },
  { layer: 'far', piece: 'crane', x: 225, y: -9750 },
  { layer: 'far', piece: 'truss', x: 60, y: -9200 },
  { layer: 'far', piece: 'truss', x: 390, y: -9200, flip: true },
  { layer: 'mid', piece: 'conveyor', x: 225, y: -8550, w: 450 },
  { layer: 'mid', piece: 'conveyor', x: 225, y: -9500, w: 450 },
  { layer: 'mid', piece: 'arm', x: 110, y: -8650 },
  { layer: 'mid', piece: 'arm', x: 340, y: -9100, flip: true },
  { layer: 'mid', piece: 'arm', x: 140, y: -9600 },
  { layer: 'mid', piece: 'arm', x: 320, y: -10050, flip: true },
  { layer: 'near', piece: 'sign', x: 300, y: -10120, text: '2270 m · MACHINE HALL' },
  { layer: 'near', piece: 'placard', x: 190, y: -10120, icon: 'warning' },

  // --- S4 Lockdown: navy turning violet, massive ribs, bulkhead rails ----------------------------
  { layer: 'far', piece: 'truss', x: 225, y: -11200 },
  { layer: 'far', piece: 'caustic', x: 140, y: -10700 },
  { layer: 'far', piece: 'caustic', x: 300, y: -11900 },
  { layer: 'mid', piece: 'rib', x: 225, y: -10650, w: 450 },
  { layer: 'mid', piece: 'rib', x: 225, y: -11350, w: 450 },
  { layer: 'mid', piece: 'rib', x: 225, y: -12050, w: 450 },
  { layer: 'mid', piece: 'centrifuge', x: 330, y: -11000 },
  { layer: 'near', piece: 'rail', x: 48, y: -11300, h: 2200 },
  { layer: 'near', piece: 'rail', x: 402, y: -11300, h: 2200 },
  { layer: 'near', piece: 'sign', x: 130, y: -11800, text: '2180 m · LOCKDOWN NODE' },
  { layer: 'near', piece: 'placard', x: 330, y: -10640, icon: 'bolt' },
  { layer: 'near', piece: 'placard', x: 255, y: -11800, icon: 'lock' },

  // --- S5 Shaft: near-black, ribbed walls, rails, portholes, the ocean's cold glow on top ---------
  { layer: 'far', piece: 'caustic', x: 225, y: -15600 },
  { layer: 'far', piece: 'caustic', x: 150, y: -16000 },
  { layer: 'far', piece: 'caustic', x: 300, y: -16350 },
  { layer: 'mid', piece: 'rib', x: 225, y: -12900, w: 450 },
  { layer: 'mid', piece: 'rib', x: 225, y: -13600, w: 450 },
  { layer: 'mid', piece: 'rib', x: 225, y: -14300, w: 450 },
  { layer: 'mid', piece: 'rib', x: 225, y: -15000, w: 450 },
  { layer: 'mid', piece: 'rib', x: 225, y: -15700, w: 450 },
  { layer: 'near', piece: 'rail', x: 100, y: -14400, h: 4000 },
  { layer: 'near', piece: 'rail', x: 350, y: -14400, h: 4000 },
  { layer: 'near', piece: 'porthole', x: 140, y: -13100 },
  { layer: 'near', piece: 'porthole', x: 310, y: -14100 },
  { layer: 'near', piece: 'porthole', x: 140, y: -15100 },
  { layer: 'near', piece: 'sign', x: 225, y: -16330, text: 'PURGE // EXT' },
  { layer: 'near', piece: 'placard', x: 150, y: -16330, icon: 'warning' },
  { layer: 'near', piece: 'placard', x: 300, y: -16330, icon: 'warning' },
];

/**
 * The parallax as placed in the level: every item's Y goes through the gaps like the map does;
 * long straight pieces (pipes, rails) stretch over a gap instead of floating apart.
 */
export function shiftParallax(items: readonly ParallaxItem[], fn: (y: number) => number): ParallaxItem[] {
  return items.map((item) => {
    const stretches = item.h !== undefined && item.angle === undefined && (item.piece === 'pipe' || item.piece === 'rail');
    if (!stretches) return { ...item, y: fn(item.y) };
    const top = fn(item.y - item.h! / 2);
    const bottom = fn(item.y + item.h! / 2);
    return { ...item, y: (top + bottom) / 2, h: bottom - top };
  });
}

export const LEVEL1_PARALLAX: readonly ParallaxItem[] = shiftParallax(RAW_PARALLAX, Y);

/** Offset of a layer for the camera at world `cameraY` (the layer container's `y`). */
export function layerOffset(cameraY: number, factor: number): number {
  return cameraY * (1 - factor);
}

/** World Y of an item's centre for the camera at `cameraY`. */
export function itemWorldY(item: Pick<ParallaxItem, 'y' | 'layer'>, cameraY: number): number {
  const f = PARALLAX_FACTOR[item.layer];
  return item.y * f + layerOffset(cameraY, f);
}
