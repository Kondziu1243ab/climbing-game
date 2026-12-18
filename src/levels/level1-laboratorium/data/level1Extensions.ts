import type { BreakableGlassDef, BubbleJetDef, DoorDef, LiveWireDef, MovingPlatformDef, NetArmDef, SideClampDef, SolidDef, ZoneDef } from '../../../game/level/LevelDef';
import type { Vec2 } from '../../../physics/types';
import { GAP_AQUARIUMS_GLASS, GAP_AQUARIUMS_LANES, GAP_FILTRATION_CHAMBER, GAP_FILTRATION_FLOATS, GAP_HALL, GAP_LOCKDOWN_MIXED, GAP_LOCKDOWN_POCKET, GAP_QUARANTINE, GAP_SHAFT_FIRST, GAP_SHAFT_SECOND, LEVEL1_GAPS } from './level1Gaps';
import { makeShift } from './levelShift';

/**
 * Content of the stretches inserted by `LEVEL1_GAPS`, written in final coordinates (plan 05,
 * stage W). Every stretch obeys the section's rules: a route of sticky ledges that needs no
 * platform and no shrimp (the route bots only use sticky surfaces), extras on top of it.
 */

export interface Level1Extension {
  solids: SolidDef[];
  shrimps: Vec2[];
  platforms?: MovingPlatformDef[];
  breakables?: BreakableGlassDef[];
  nets?: NetArmDef[];
  wires?: LiveWireDef[];
  jets?: BubbleJetDef[];
  clamps?: SideClampDef[];
  doors?: DoorDef[];
  zones?: ZoneDef[];
  /** Extra checkpoints: a respawn standing on top of a sticky ledge of this stretch. */
  checkpoints?: ExtensionCheckpoint[];
}

export interface ExtensionCheckpoint {
  id: string;
  /** Centre x and top y of the ledge the player respawns on. */
  x: number;
  ledgeTop: number;
}

const S = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: { kind: 'rect', x, y, w, h }, surface: 'SAFE_STICKY' });

/** Raw Y → final Y for a gap's own position (the stretch above it starts there and grows upward). */
const base = makeShift(LEVEL1_GAPS);

/** Final Y of the stretch's bottom (where the old Section 1 ledges end). */
const Q0 = GAP_QUARANTINE.at;

/**
 * Quarantine, +1200 px (final y -1400 … -2600): the zig-zag goes on, and the first moving platform
 * appears in the open water: a shuttle across the channel between two ledges. It is a shortcut and
 * a place to catch shrimps, never required (the ledges form the whole route), and it stands far
 * from every hazard, so the lesson is safe.
 */
const quarantine: Level1Extension = {
  solids: [
    S(40, Q0 - 80, 110, 18), // L1, left
    S(300, Q0 - 260, 110, 18), // R1, right
    S(40, Q0 - 440, 110, 18), // L2, left
    S(300, Q0 - 640, 110, 18), // R2, right
    S(40, Q0 - 800, 110, 18), // L3, left
    S(300, Q0 - 960, 110, 18), // R3, right
    S(40, Q0 - 1120, 110, 18), // L4, left (the old -1480 ledge sits at Q0 - 1280)
  ],
  shrimps: [
    { x: 225, y: Q0 - 360 }, // on the flight from R1 to L2
    { x: 345, y: Q0 - 585 }, // above the shuttle's right end: reached by riding it
    { x: 225, y: Q0 - 880 }, // between L3 and R3
  ],
  platforms: [
    { id: 'quarantine-shuttle', kind: 'shuttle', from: { x: 150, y: Q0 - 550 }, to: { x: 250, y: Q0 - 550 }, w: 100, h: 16, travel: 2.4, dwell: 1.4 },
  ],
};

/**
 * Aquariums A, +800 px: the glass lesson goes on. Sticky ledges alternate between the right wall
 * and the centre (the whole route); on the left wall two aquarium blocks of breakable glass crack
 * at the first hard bounce and break at the second, and the surge of water pushes toward the
 * centre, a gift when a jump went short. Shrimps hang in front of the glass.
 */
const A0 = base(GAP_AQUARIUMS_GLASS.at);
const aquariumsGlass: Level1Extension = {
  solids: [
    S(330, A0 - 40, 120, 18), // right
    S(175, A0 - 210, 100, 18), // centre
    S(330, A0 - 380, 120, 18), // right
    S(175, A0 - 550, 100, 18), // centre
    S(330, A0 - 720, 120, 18), // right (the old first net ledge sits at A0 - 890)
  ],
  checkpoints: [{ id: 'cp-aquariums-mid', x: 390, ledgeTop: A0 - 720 }],
  breakables: [
    { shape: { kind: 'rect', x: 0, y: A0 - 330, w: 110, h: 110 } },
    { shape: { kind: 'rect', x: 0, y: A0 - 690, w: 110, h: 110 } },
  ],
  shrimps: [
    { x: 150, y: A0 - 300 },
    { x: 225, y: A0 - 470 },
    { x: 150, y: A0 - 640 },
  ],
};

/**
 * Aquariums B, +800 px: two lanes. A sticky zig-zag on the left and centre is the whole route; on
 * the right a vertical shuttle ("float") carries a rider from the bottom to the top of the stretch
 * in one ride, and a rhythm net guards the left lane's middle (the shuttle's lane is net-free).
 */
const B0 = base(GAP_AQUARIUMS_LANES.at);
const aquariumsLanes: Level1Extension = {
  solids: [
    S(40, B0 - 90, 110, 18),
    S(190, B0 - 260, 80, 18),
    S(40, B0 - 430, 110, 18),
    S(190, B0 - 600, 80, 18),
    S(40, B0 - 770, 110, 18),
  ],
  nets: [{ side: 'left', y: B0 - 515, offset: 1.1 }],
  platforms: [
    { id: 'aquarium-float', kind: 'shuttle', from: { x: 340, y: B0 - 120 }, to: { x: 340, y: B0 - 700 }, w: 90, h: 16, travel: 3.5, dwell: 1.4 },
  ],
  shrimps: [
    { x: 225, y: B0 - 180 },
    { x: 120, y: B0 - 520 },
    { x: 385, y: B0 - 410 }, // beside the float's lane: reached by riding it
  ],
};

/**
 * Filtration A, +800 px: the flipper ladder goes on in the tank. A zig-zag of sticky ledges on both
 * walls is the route; in the middle a vertical float carries a rider up the whole stretch, and a
 * continuous jet and a pulsing jet push from the first ledges (never over the float's lane).
 */
const F0 = base(GAP_FILTRATION_FLOATS.at);
const filtrationFloats: Level1Extension = {
  solids: [
    S(30, F0 - 90, 110, 18),
    S(300, F0 - 260, 110, 18),
    S(30, F0 - 430, 110, 18),
    S(300, F0 - 600, 110, 18),
    S(30, F0 - 770, 110, 18),
  ],
  checkpoints: [{ id: 'cp-filtration-mid', x: 85, ledgeTop: F0 - 770 }],
  jets: [
    { origin: { x: 85, y: F0 - 90 }, length: 260 },
    { origin: { x: 355, y: F0 - 600 }, length: 260, pulse: true, offset: 0.8 },
  ],
  platforms: [
    { id: 'filtration-float', kind: 'shuttle', from: { x: 175, y: F0 - 130 }, to: { x: 175, y: F0 - 710 }, w: 90, h: 16, travel: 3.5, dwell: 1.4 },
  ],
  shrimps: [
    { x: 220, y: F0 - 330 },
    { x: 85, y: F0 - 520 },
    { x: 355, y: F0 - 430 },
  ],
};

/**
 * Filtration B, +800 px: the approach to the equalisation chamber. Ledges alternate across the
 * channel, a rhythm net guards the right side's middle, a pulsing jet rises from the first left
 * ledge, and a horizontal float crosses the channel's centre as a shortcut.
 */
const G0 = base(GAP_FILTRATION_CHAMBER.at);
const filtrationChamber: Level1Extension = {
  solids: [
    S(190, G0 - 90, 100, 18),
    S(20, G0 - 260, 90, 18),
    S(340, G0 - 430, 100, 18),
    S(20, G0 - 600, 90, 18),
    S(250, G0 - 770, 100, 18),
  ],
  nets: [{ side: 'right', y: G0 - 515, offset: 0.5 }],
  jets: [{ origin: { x: 65, y: G0 - 260 }, length: 260, pulse: true, offset: 1.2 }],
  platforms: [
    { id: 'filtration-shuttle', kind: 'shuttle', from: { x: 140, y: G0 - 345 }, to: { x: 260, y: G0 - 345 }, w: 90, h: 16, travel: 2.6, dwell: 1.4 },
  ],
  shrimps: [
    { x: 225, y: G0 - 180 },
    { x: 65, y: G0 - 520 },
    { x: 225, y: G0 - 690 },
  ],
};

/**
 * Machine hall, +1000 px: more staggered arms under the same suction (the hall sensor at the top
 * of the stretch still switches them all off). Ledges alternate wall / centre; a gantry (horizontal
 * shuttle) crosses the bottom of the stretch as a place to rest and to catch a shrimp.
 */
const H0 = base(GAP_HALL.at);
const HALL_NET = { group: 'hall', housingSurface: 'NON_STICKY' } as const;
const hall: Level1Extension = {
  solids: [
    S(370, H0 - 80, 80, 18),
    S(0, H0 - 280, 80, 18),
    S(180, H0 - 470, 90, 18),
    S(370, H0 - 660, 80, 18),
    S(0, H0 - 850, 80, 18),
    S(370, H0 - 1020, 80, 18),
  ],
  nets: [
    { side: 'left', y: H0 - 370, offset: 0.5, ...HALL_NET },
    { side: 'right', y: H0 - 570, offset: 1.8, ...HALL_NET },
    { side: 'left', y: H0 - 760, offset: 1.0, ...HALL_NET },
    { side: 'right', y: H0 - 935, offset: 2.6, ...HALL_NET },
  ],
  platforms: [
    { id: 'hall-gantry', kind: 'shuttle', from: { x: 130, y: H0 - 190 }, to: { x: 250, y: H0 - 190 }, w: 90, h: 16, travel: 2.6, dwell: 1.4 },
  ],
  shrimps: [
    { x: 225, y: H0 - 190 },
    { x: 225, y: H0 - 560 },
    { x: 225, y: H0 - 900 },
  ],
};

/**
 * Lockdown A, +600 px: a second mixed stretch before the net slalom: ledges across the channel, a
 * rhythm net on the right between the first two, a pendulum wire over the middle.
 */
const K0 = base(GAP_LOCKDOWN_MIXED.at);
const lockdownMixed: Level1Extension = {
  solids: [
    S(330, K0 - 80, 110, 18),
    S(150, K0 - 250, 100, 18),
    S(30, K0 - 420, 110, 18),
    S(330, K0 - 590, 110, 18),
  ],
  nets: [{ side: 'right', y: K0 - 340, offset: 1.2 }],
  wires: [{ kind: 'pendulum', anchor: { x: 225, y: K0 - 520 }, length: 100, amplitude: 0.7, period: 2.8 }],
  shrimps: [
    { x: 225, y: K0 - 170 },
    { x: 225, y: K0 - 420 },
  ],
};

/** Lockdown B, +600 px: in the safe pocket, only sticky ledges, a place to catch one's breath. */
const P0 = base(GAP_LOCKDOWN_POCKET.at);
const lockdownPocket: Level1Extension = {
  solids: [
    S(280, P0 - 90, 110, 18),
    S(70, P0 - 260, 110, 18),
    S(280, P0 - 430, 110, 18),
    S(70, P0 - 590, 110, 18),
  ],
  shrimps: [
    { x: 225, y: P0 - 180 },
    { x: 225, y: P0 - 510 },
  ],
};

/** Shaft: a zig-zag of narrow ledges in front of the chase, +600 px per stretch. */
const shaftStretch = (z0: number): Level1Extension => ({
  solids: [
    S(90, z0 - 100, 70, 18),
    S(290, z0 - 250, 70, 18),
    S(90, z0 - 400, 70, 18),
    S(290, z0 - 550, 70, 18),
  ],
  shrimps: [{ x: 225, y: z0 - 300 }],
});
const shaftFirst = shaftStretch(base(GAP_SHAFT_FIRST.at));
const shaftSecond = shaftStretch(base(GAP_SHAFT_SECOND.at));

export const LEVEL1_EXTENSIONS: readonly Level1Extension[] = [
  quarantine,
  aquariumsGlass,
  aquariumsLanes,
  filtrationFloats,
  filtrationChamber,
  hall,
  lockdownMixed,
  lockdownPocket,
  shaftFirst,
  shaftSecond,
];
