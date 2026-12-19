import type { GroupSensorDef } from '../../../game/hazards/GroupSensor';
import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { BreakableGlassDef, BubbleJetDef, DoorDef, LiveWireDef, MovingPlatformDef, NetArmDef, SideClampDef, SolidDef, ZoneDef } from '../../../game/level/LevelDef';
import type { Vec2 } from '../../../physics/types';
import { GAP_AQUARIUMS_GLASS, GAP_AQUARIUMS_LANES, GAP_CARGO_ELEVATOR, GAP_FILTRATION_CHAMBER, GAP_FILTRATION_FLOATS, GAP_HALL, GAP_HALL_GANTRY, GAP_LOCKDOWN_MIXED, GAP_LOCKDOWN_POCKET, GAP_QUARANTINE, GAP_SHAFT_FIRST, GAP_SHAFT_SECOND, LEVEL1_GAPS } from './level1Gaps';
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
  /** Group sensors (also "call buttons" the script listens to). */
  sensors?: GroupSensorDef[];
  /** Script triggers of this stretch (appended to the level script). */
  script?: ScriptTrigger[];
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
/** Slick glass (or a machine casing): nothing to cling to. */
const G = (x: number, y: number, w: number, h: number): SolidDef => ({ shape: { kind: 'rect', x, y, w, h }, surface: 'NON_STICKY' });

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
    { x: 64, y: Q0 - 640 }, // the risky one, under the wire by the wall
  ],
  // Plan 05, U3: the first "risk for a reward": a shrimp tucked against the left wall under a
  // sparking wire, off the route (the ledges never need it).
  wires: [{ kind: 'hanging', anchor: { x: 110, y: Q0 - 720 }, length: 60, offset: 0.7 }],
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
 * Cargo elevator, +700 px (transition Aquariums → Filtration tower): from the fork's exit ledge the
 * way up is a shaft with slick walls, far too tall to jump. A wide cabin rides it on its own, stops
 * at the bottom and at the top for two seconds and trembles before it leaves: wait for it, step in,
 * ride, and jump off onto the filtration landing.
 */
const E0 = base(GAP_CARGO_ELEVATOR.at);
/** Bottom and top Y of the cabin's track (its top-left corner). */
export const CARGO_ELEVATOR = { id: 'cargo-elevator', bottom: E0 - 30, top: E0 - 690 };
const cargoElevator: Level1Extension = {
  solids: [
    // Shaft walls; below them the bottom stop stays open on both sides, so the cabin can be boarded
    G(0, E0 - 660, 90, 460),
    G(360, E0 - 660, 90, 460),
  ],
  platforms: [
    { id: CARGO_ELEVATOR.id, kind: 'shuttle', from: { x: 105, y: CARGO_ELEVATOR.bottom }, to: { x: 105, y: CARGO_ELEVATOR.top }, w: 240, h: 16, travel: 3.5, dwell: 2 },
  ],
  script: [
    {
      id: 'cargo-elevator-board',
      when: { kind: 'enter', rect: { kind: 'rect', x: 105, y: E0 - 110, w: 240, h: 70 } },
      steps: [
        { type: 'sfx', sound: 'lock_hiss' },
        { type: 'shake', amount: 2 },
        { type: 'station', state: 'WARNING', panel: 'CARGO LIFT' },
      ],
    },
  ],
  shrimps: [{ x: 225, y: E0 - 400 }],
};

/**
 * Filtration A, +800 px: the float lift. The walls are behind slick glass and the gap between the
 * two ledges is far beyond one jump (about 370 px at full power), so the only way up is the float
 * rising through the middle of the tank. Live wires sweep both side lanes: the float's lane is the
 * safe one, and the rider jumps off at the top onto the checkpoint ledge.
 */
const F0 = base(GAP_FILTRATION_FLOATS.at);
const filtrationFloats: Level1Extension = {
  solids: [
    S(30, F0 - 90, 110, 18),
    S(30, F0 - 770, 110, 18),
    G(0, F0 - 720, 14, 590), // glass over the left wall
    G(436, F0 - 720, 14, 590), // glass over the right wall
  ],
  checkpoints: [{ id: 'cp-filtration-mid', x: 85, ledgeTop: F0 - 770 }],
  wires: [
    { kind: 'gate', a: { x: 14, y: F0 - 330 }, b: { x: 150, y: F0 - 330 }, offset: 0.4 },
    { kind: 'gate', a: { x: 300, y: F0 - 500 }, b: { x: 436, y: F0 - 500 }, offset: 1.6 },
  ],
  platforms: [
    { id: 'filtration-float', kind: 'shuttle', from: { x: 175, y: F0 - 130 }, to: { x: 175, y: F0 - 710 }, w: 90, h: 16, travel: 3.5, dwell: 1.6 },
  ],
  shrimps: [
    { x: 220, y: F0 - 330 },
    { x: 220, y: F0 - 560 },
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
 * Machine hall, +1000 px: the gantry lift. The walls are behind slick casings and the suction makes
 * every jump short, so the way up is the lift rising through the middle of the hall. Arms with a
 * short reach shoot out on both sides: they never reach the lift's lane, but they guard the
 * boarding jump at the bottom (from a slow conveyor belt) and the jump off at the top, so both need timing. The hall sensor
 * above the stretch still shuts every arm down.
 */
const H0 = base(GAP_HALL.at);
const HALL_NET = { group: 'hall', housingSurface: 'NON_STICKY', reach: 110 } as const;
const hall: Level1Extension = {
  solids: [
    // A conveyor belt slowly carries the player left, toward the drop under the gantry lift: board
    // the lift before the belt's end (it never runs faster than the lift comes back).
    { ...S(270, H0 - 80, 180, 18), conveyor: -15 },
    S(370, H0 - 1020, 80, 18),
    G(0, H0 - 960, 14, 840), // casings over the walls
    G(436, H0 - 960, 14, 840),
  ],
  nets: [
    { side: 'right', y: H0 - 200, offset: 0.3, ...HALL_NET },
    { side: 'left', y: H0 - 420, offset: 1.0, ...HALL_NET },
    { side: 'right', y: H0 - 600, offset: 1.8, ...HALL_NET },
    { side: 'left', y: H0 - 780, offset: 0.6, ...HALL_NET },
    { side: 'right', y: H0 - 935, offset: 2.6, ...HALL_NET },
  ],
  platforms: [
    { id: 'hall-gantry', kind: 'shuttle', from: { x: 185, y: H0 - 150 }, to: { x: 185, y: H0 - 900 }, w: 80, h: 16, travel: 4, dwell: 1.6 },
  ],
  shrimps: [
    { x: 225, y: H0 - 420 },
    { x: 225, y: H0 - 720 },
  ],
};

/**
 * Gantry crossing, +500 px (transition Machine hall → Lockdown junction): above the last arm the
 * hall walls are cased and the suction makes the lockdown landing unreachable; a gantry hook runs
 * diagonally from the left shelf up to the exit, back and forth. Ride it out of the hall.
 */
const J0 = base(GAP_HALL_GANTRY.at);
export const HALL_EXIT_GANTRY = { id: 'hall-exit-gantry', from: { x: 40, y: J0 - 40 }, to: { x: 290, y: J0 - 470 } };
const hallExit: Level1Extension = {
  solids: [G(0, J0 - 480, 14, 460), G(436, J0 - 480, 14, 460)],
  platforms: [{ id: HALL_EXIT_GANTRY.id, kind: 'shuttle', from: HALL_EXIT_GANTRY.from, to: HALL_EXIT_GANTRY.to, w: 90, h: 16, travel: 4, dwell: 1.6 }],
  script: [
    {
      id: 'hall-exit-gantry-board',
      when: { kind: 'enter', rect: { kind: 'rect', x: 20, y: J0 - 120, w: 140, h: 70 } },
      steps: [
        { type: 'sfx', sound: 'hall_down' },
        { type: 'shake', amount: 2 },
      ],
    },
  ],
  shrimps: [{ x: 230, y: J0 - 300 }],
};

/**
 * Lockdown A, +600 px: a second mixed stretch before the net slalom: ledges across the channel, a
 * cyclic bulkhead between the centre and the left ledge (pass it while it is open), a pendulum
 * wire over the middle.
 */
const K0 = base(GAP_LOCKDOWN_MIXED.at);
const lockdownMixed: Level1Extension = {
  solids: [
    S(330, K0 - 80, 110, 18),
    S(150, K0 - 250, 100, 18),
    S(30, K0 - 420, 110, 18),
    S(330, K0 - 590, 110, 18),
  ],
  // A cyclic bulkhead across the channel between the centre ledge and the left one (plan 05, U2):
  // open, amber lamps blink, it slams shut for a moment, opens again.
  doors: [
    { id: 'lockdown-bulkhead', shape: { kind: 'rect', x: 0, y: K0 - 345, w: 450, h: 14 }, surface: 'NON_STICKY', style: 'slide', open: true, cycle: { rest: 1.6, telegraph: 0.8, active: 1.6, recover: 0, offset: 0.5 } },
  ],
  wires: [{ kind: 'pendulum', anchor: { x: 225, y: K0 - 520 }, length: 100, amplitude: 0.7, period: 2.8 }],
  shrimps: [
    { x: 225, y: K0 - 170 },
    { x: 225, y: K0 - 420 },
  ],
};

/**
 * Lockdown B, +600 px: the powered-down lift in the safe pocket. The walls are behind glass and the
 * top ledge is out of reach; the lift beside the bottom ledge stands still until the player shoots
 * off right next to the red sensor on the wall (the ink shorts it). Then the lift runs back and
 * forth for good: nobody can be stranded, and a restart powers it down again.
 */
const P0 = base(GAP_LOCKDOWN_POCKET.at);
export const POCKET_LIFT = { id: 'pocket-lift', group: 'pocket-lift', sensor: { x: 62, y: P0 - 120 } };
const lockdownPocket: Level1Extension = {
  solids: [
    S(62, P0 - 80, 110, 18), // bottom ledge, the sensor on the wall above it
    S(330, P0 - 600, 70, 18), // top ledge
    G(50, P0 - 560, 12, 420), // glass over the pocket walls
    G(388, P0 - 560, 12, 460),
  ],
  sensors: [{ id: 'pocket-lift-sensor', pos: POCKET_LIFT.sensor, group: POCKET_LIFT.group }],
  platforms: [
    { id: POCKET_LIFT.id, kind: 'shuttle', idle: true, from: { x: 195, y: P0 - 60 }, to: { x: 195, y: P0 - 560 }, w: 110, h: 16, travel: 3, dwell: 1.6 },
  ],
  script: [
    { id: 'pocket-lift-tip', when: { kind: 'above', y: P0 - 40 }, steps: [{ type: 'tip', id: 'liftCall', target: POCKET_LIFT.sensor }] },
    {
      id: 'pocket-lift-call',
      when: { kind: 'signal', name: `sensor:${POCKET_LIFT.group}` },
      steps: [
        { type: 'sfx', sound: 'panel_click' },
        { type: 'platform', id: POCKET_LIFT.id, at: 0.6 },
      ],
    },
  ],
  shrimps: [
    { x: 250, y: P0 - 300 },
    { x: 250, y: P0 - 480 },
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
  cargoElevator,
  filtrationFloats,
  filtrationChamber,
  hall,
  hallExit,
  lockdownMixed,
  lockdownPocket,
  shaftFirst,
  shaftSecond,
];
