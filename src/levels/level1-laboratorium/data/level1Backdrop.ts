import { TANK, Y } from './level1Map';

/**
 * Background story layer of Level 1 (greybox, plan §3.14): observation windows with the
 * scientists, status panels, the other specimens' tanks, FEED tubes, alarm beacons and portholes.
 * Pure placement data; `view/LabBackdropView` draws it behind the route, so nothing here collides.
 */

export type ScientistKind = 'scientist' | 'young' | 'chief' | 'technician';
export type WindowProp = 'console' | 'panel' | 'levers' | 'lever' | 'button';

export interface ScientistPlacement {
  /** Id used by the level script's `scientist` actions. */
  id: string;
  kind: ScientistKind;
  /** X inside the window (px from its left edge). */
  x: number;
  /** Art look (plan 03, L1): what the right hand holds at the start. */
  item?: 'mug' | 'notes';
  /** Where the head looks at rest (-1 left … 0 at the glass … 1 right). */
  look?: number;
  /** How close to the glass they stand at rest (-0.4 … 1). */
  depth?: number;
  /** Loop while waiting: bent over the notes at a desk, or just breathing (default). */
  idle?: 'desk' | 'breathe';
}

export interface ObservationWindow {
  x: number;
  y: number;
  w: number;
  h: number;
  scientists: ScientistPlacement[];
  /** Machinery in the room, drawn at the right side of the window unless `propX` says otherwise. */
  prop?: WindowProp;
  propX?: number;
  /**
   * Control cables from the room to net housings (art look, L3): pressing the room's panel sends
   * light along them. Points are where the cables enter the housings.
   */
  cables?: { x: number; y: number }[];
}

export interface SpecimenTank {
  x: number;
  y: number;
  label: string;
  /** A faint glow of plankton (one tank is not quite empty). */
  plankton?: boolean;
  /** Art look of a tank without plankton: empty (default), cracked, or with something inside. */
  look?: 'cracked' | 'shadow';
}

export interface LabBackdropDef {
  windows: ObservationWindow[];
  /** Status panels (all show the station state). */
  panels: { x: number; y: number }[];
  tanks: SpecimenTank[];
  feeders: { x: number; y: number }[];
  /** Rotating alarm beacons (on in ALARM / LOCKDOWN / CHASE). */
  beacons: { x: number; y: number }[];
  /** Outer portholes showing the pitch-black ocean (foreshadowing level 2). */
  portholes: { x: number; y: number }[];
  /** Label on the prologue tank. */
  tankLabel: { x: number; y: number; text: string };
  /** Ceiling lamps casting a cone of light downwards (art lighting, J4). */
  lamps: { x: number; y: number }[];
  /** Wall grates breathing a thin column of bubbles (M2). `side` = the wall they sit on. */
  grates: { x: number; y: number; side: 'left' | 'right' }[];
  /** Leaky pipe joints puffing a short burst of bubbles now and then (M2). */
  leaks: { x: number; y: number }[];
  /** Hot exhaust vents of the machine hall: plumes of steam while the machines run (M4). */
  vents: { x: number; y: number; side: 'left' | 'right' }[];
}

const RAW_BACKDROP: LabBackdropDef = {
  windows: [
    // S1: night watch at the console
    { x: 230, y: -470, w: 150, h: 90, scientists: [{ id: 'night-watch', kind: 'scientist', x: 50, item: 'mug', look: 0.8, idle: 'desk' }], prop: 'console', propX: 105 },
    // S2: observation gallery (the tapper, the one at the panel, the young researcher)
    {
      x: 120,
      y: -2720,
      w: 210,
      h: 100,
      prop: 'panel',
      propX: 185,
      scientists: [
        { id: 'gallery-tapper', kind: 'scientist', x: 40, depth: 0.5, look: 0.25 },
        { id: 'gallery-clicker', kind: 'scientist', x: 140, look: -0.3 },
        { id: 'gallery-young', kind: 'young', x: 95, item: 'notes', depth: -0.1, look: 0.15 },
      ],
      // The first net, the alternating pair and the sensor-lesson net (all of section 2 B–C).
      cables: [
        { x: 13, y: -2900 },
        { x: 13, y: -3330 },
        { x: 437, y: -3330 },
        { x: 437, y: -3700 },
      ],
    },
    // S3: technical catwalk (a long window, the technician runs to the levers)
    { x: 60, y: -5650, w: 330, h: 70, scientists: [{ id: 'technician', kind: 'technician', x: 30, look: 0.5 }], prop: 'levers', propX: 300 },
    // S4: power room (the operator cuts the power)
    // Machine hall control room (right wall, level with the sensor at 2/3 of the hall): the
    // operator slams the console when ink shorts the sensor, then spreads his arms helplessly.
    { x: 220, y: -9690, w: 125, h: 75, scientists: [{ id: 'hall-operator', kind: 'technician', x: 35, look: 0.7, idle: 'desk' }], prop: 'console', propX: 92 },
    { x: 160, y: -11550, w: 130, h: 80, scientists: [{ id: 'operator', kind: 'scientist', x: 45, look: 0.5 }], prop: 'lever', propX: 95 },
    // S4 safe pocket: lockdown control (the chief and the young researcher)
    {
      x: 150,
      y: -12390,
      w: 150,
      h: 95,
      prop: 'button',
      propX: 120,
      scientists: [
        { id: 'chief', kind: 'chief', x: 80, look: -0.2 },
        { id: 'young-lockdown', kind: 'young', x: 35, item: 'notes', look: 0.4 },
      ],
    },
  ],
  panels: [
    { x: 300, y: -250 },
    { x: 330, y: -1060 },
    { x: 60, y: -2000 },
    { x: 225, y: -2860 },
    { x: 330, y: -4180 },
    { x: 225, y: -4950 },
    { x: 225, y: -6150 },
    { x: 280, y: -7320 },
    { x: 225, y: -10470 },
    { x: 225, y: -11920 },
    { x: 225, y: -12230 },
    { x: 225, y: -13040 },
    { x: 225, y: -14040 },
  ],
  tanks: [
    { x: 80, y: -1010, label: '#04', look: 'cracked' },
    { x: 300, y: -1210, label: '#06', plankton: true },
    { x: 70, y: -1390, label: '#07', look: 'shadow' },
  ],
  feeders: [
    { x: 225, y: -520 },
    { x: 120, y: -1320 },
    { x: 225, y: -5230 },
    { x: 225, y: -6640 },
  ],
  beacons: [
    { x: 30, y: -10400 },
    { x: 420, y: -11000 },
    { x: 30, y: -11700 },
    { x: 420, y: -12100 },
    { x: 105, y: -12800 },
    { x: 345, y: -13300 },
    { x: 105, y: -13800 },
    { x: 345, y: -14300 },
  ],
  portholes: [
    { x: 225, y: -5900 },
    { x: 225, y: -7700 },
    { x: 225, y: -13480 },
  ],
  tankLabel: { x: (TANK.left + TANK.right) / 2, y: -70, text: 'ABYSS-08 · 3000 m' },
  lamps: [
    // S1
    { x: 110, y: -330 },
    { x: 340, y: -870 },
    { x: 110, y: -1450 },
    // S2
    { x: 330, y: -2150 },
    { x: 130, y: -2560 },
    { x: 330, y: -3250 },
    { x: 120, y: -3800 },
    { x: 320, y: -4450 },
    // S3
    { x: 225, y: -5400 },
    { x: 120, y: -6300 },
    { x: 330, y: -7000 },
    // Machine hall
    { x: 130, y: -8300 },
    { x: 320, y: -9100 },
    { x: 225, y: -9900 },
    // S4
    { x: 120, y: -10700 },
    { x: 330, y: -11300 },
    // S5
    { x: 225, y: -13000 },
    { x: 225, y: -14500 },
  ],
  grates: [
    // S1
    { x: 58, y: -640, side: 'left' },
    { x: 392, y: -1280, side: 'right' },
    // S2
    { x: 392, y: -2380, side: 'right' },
    { x: 58, y: -3150, side: 'left' },
    { x: 392, y: -3950, side: 'right' },
    { x: 58, y: -4550, side: 'left' },
  ],
  leaks: [
    // Flanges of the supply pipes (parallax near layer, same world position).
    { x: 64, y: -1170 },
    { x: 388, y: -420 },
    { x: 64, y: -2630 },
    { x: 388, y: -3770 },
  ],
  vents: [
    { x: 4, y: -8330, side: 'left' },
    { x: 446, y: -8620, side: 'right' },
    { x: 4, y: -9120, side: 'left' },
    { x: 446, y: -9420, side: 'right' },
    { x: 4, y: -9860, side: 'left' },
  ],
};

/** Shifts a list of placements by the level's gaps (`LEVEL1_GAPS`). */
const shifted = <T extends { y: number }>(list: readonly T[]): T[] => list.map((p) => ({ ...p, y: Y(p.y) }));

/** The backdrop as placed in the level: every position goes through the gaps like the map does. */
export const LEVEL1_BACKDROP: LabBackdropDef = {
  windows: RAW_BACKDROP.windows.map((w) => ({ ...w, y: Y(w.y), cables: w.cables ? shifted(w.cables) : undefined })),
  panels: shifted(RAW_BACKDROP.panels),
  tanks: shifted(RAW_BACKDROP.tanks),
  feeders: shifted(RAW_BACKDROP.feeders),
  beacons: shifted(RAW_BACKDROP.beacons),
  portholes: shifted(RAW_BACKDROP.portholes),
  tankLabel: { ...RAW_BACKDROP.tankLabel, y: Y(RAW_BACKDROP.tankLabel.y) },
  lamps: shifted(RAW_BACKDROP.lamps),
  grates: shifted(RAW_BACKDROP.grates),
  leaks: shifted(RAW_BACKDROP.leaks),
  vents: shifted(RAW_BACKDROP.vents),
};
