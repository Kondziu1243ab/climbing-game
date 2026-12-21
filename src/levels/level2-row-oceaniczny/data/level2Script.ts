import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { LevelDef } from '../../../game/level/LevelDef';
import {
  BAY,
  BAY_VALVE,
  BRIDGE_FLOOR,
  ABYSS_START,
  BRIDGE_WINDOWS,
  CHIMNEY,
  CHIMNEY_TIP_Y,
  RIVER,
  RIVER_CEILING_X,
  FIRST_JELLY,
  RIVER_EXIT_SHELF,
  RIVER_GATE_WALL,
  RIVER_LEDGE,
  RIVER_START_SHELF,
  SHOAL_TIP_AT,
  CABINS_FLOOR,
  COLLAR_GLINT,
  CREW_FLOOR,
  DECK_BILGE,
  ENGINE_TOP,
  FLASH_TIP_AT,
  JUNCTION_FLOOR,
  KEEL_Y,
  LEVEL2_MAP,
  MAIN_DECK,
  SIDE_EXIT,
  SIDE_PERCH,
  SIDE_START,
  MAST_BASE,
  MAST_FALL_Y,
  MESS_FLOOR,
  HULL_CRACK,
  HULL_CRACK_Y,
  RESCUE,
  RESCUE_RIDE_S,
  SILENCE_Y,
  STAIRS_FLOOR,
  COLLAPSE_S,
} from './level2Map';

/**
 * Level 2 script (plans 09–10): out of the station's outflow pipe into the Abyss — the garden, the
 * shoal, the chimney and the river, where the current turns the world on its side — up to the keel
 * of the wreck, through the ship deck by deck; past the bulkhead door the
 * moray shows itself in the portholes and starts striking the hull (quakes, no timer). On the
 * main deck it coils round the mast — no warning: the mast leans against the canyon wall and the
 * hero jumps from its tip to a small ledge, where the probe of the depths comes for them. Triggers
 * are listed bottom → top.
 */

export const LEVEL2_SCRIPT: ScriptTrigger[] = [
  // The exit: the station's valve slams shut below, the glow dies, the eyes adapt to the dark.
  {
    id: 'intro',
    when: { kind: 'start' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'aura', from: 0.3, duration: 0.6, at: 0.3 },
      { type: 'sfx', sound: 'valve_slam', at: 0.15 },
      { type: 'door', id: 'abyss-valve', open: false, at: 0.15 },
      { type: 'shake', amount: 4, at: 0.15 },
      { type: 'bubbles', pos: { x: 225, y: ABYSS_START - 20 }, at: 0.15 },
      { type: 'controls', locked: false, at: 1.1 },
      { type: 'hint', at: 1.15 },
    ],
  },
  // The valve stays closed after a restart anywhere above.
  { id: 'valve-shut', when: { kind: 'above', y: ABYSS_START - 60 }, steps: [{ type: 'door', id: 'abyss-valve', open: false }] },

  // --- Section 1: the Abyss ---
  // A. The jellyfish garden.
  { id: 'flash-tip', when: { kind: 'above', y: ABYSS_START - 120 }, steps: [{ type: 'tip', id: 'inkFlash', target: FLASH_TIP_AT }] },
  // The first shrimp of the garden: it refills the ink (and what happens when the ink runs out).
  { id: 'shrimp-tip', when: { kind: 'above', y: ABYSS_START - 250 }, steps: [{ type: 'tip', id: 'shrimp', target: { x: 225, y: ABYSS_START - 320 } }] },
  { id: 'jelly-tip', when: { kind: 'above', y: FIRST_JELLY.y + 90 }, steps: [{ type: 'tip', id: 'jelly', target: FIRST_JELLY }] },
  // B. The shoal: the little lights are fish.
  { id: 'shoal-tip', when: { kind: 'above', y: SHOAL_TIP_AT.y + 170 }, steps: [{ type: 'tip', id: 'shoal', target: SHOAL_TIP_AT }] },
  // Far away in the dark: a glint of a metal collar passing by (foreshadowing, no interaction).
  {
    id: 'collar-glint',
    when: { kind: 'above', y: COLLAR_GLINT.y + 220 },
    steps: [
      { type: 'moray', look: 'pass', at0: { x: COLLAR_GLINT.x + 160, y: COLLAR_GLINT.y }, at1: { x: COLLAR_GLINT.x - 60, y: COLLAR_GLINT.y - 80 }, duration: 3.5 },
      { type: 'sfx', sound: 'hall_down', at: 0.4 },
    ],
  },
  // C. The rock chimney: a hard climb, a fall drops you to its floor.
  { id: 'chimney-tip', when: { kind: 'above', y: CHIMNEY.floor - 10 }, steps: [{ type: 'tip', id: 'chimney', target: { x: CHIMNEY.x1 - 17, y: CHIMNEY_TIP_Y } }] },
  // The first small jellyfish (they sting) hangs in the middle of the chimney, 400 px above its floor.
  { id: 'sting-tip', when: { kind: 'above', y: CHIMNEY.floor - 240 }, steps: [{ type: 'tip', id: 'sting', target: { x: 225, y: CHIMNEY.floor - 400 } }] },
  // D. The river. The way in: a rotten wall over a ledge. Jump up and cling to it: it crumbles, the
  // hero falls back onto the ledge and the world turns while they fall (a portrait phone is asked to
  // turn). Once the turn is done and the hero is on the ledge, a shelf grows beside it, gravity turns
  // sideways and the hero lets go and falls onto it: after the turn it is beneath them, so they stand
  // on it. Nothing ever catches them in mid-air.
  {
    id: 'river-wall',
    when: { kind: 'signal', name: 'crumble:river-gate-wall' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'sfx', sound: 'hall_down' },
      { type: 'shake', amount: 6 },
      { type: 'bubbles', pos: { x: 175, y: RIVER_GATE_WALL.y + 60 } },
      { type: 'flicker', at: 0.2 },
      { type: 'turnView', on: true, at: 0.3 },
    ],
  },
  {
    id: 'river-gate',
    when: { kind: 'perched', after: 'river-wall', rect: { kind: 'rect', x: RIVER_LEDGE.x - 10, y: RIVER_LEDGE.y - 50, w: RIVER_LEDGE.w + 20, h: 70 } },
    // (the turn is asked for again so a restart past this point replays it)
    steps: [{ type: 'controls', locked: true }, { type: 'turnView', on: true }],
  },
  {
    id: 'river-turned',
    when: { kind: 'signal', name: 'viewTurned', after: 'river-gate' },
    steps: [
      { type: 'door', id: 'river-shelf', open: false },
      { type: 'door', id: 'river-seal', open: false },
      { type: 'sfx', sound: 'bulkhead_slam' },
      { type: 'shake', amount: 6 },
      { type: 'gravity', side: true, drop: true, at: 0.5 },
      { type: 'door', id: 'river-gate-0', open: true, at: 1.2 },
      { type: 'door', id: 'river-gate-1', open: true, at: 1.2 },
      { type: 'shake', amount: 5, at: 1.2 },
      // Safety: the shelf is a short fall away, but never leave the controls locked.
      { type: 'controls', locked: false, at: 4 },
    ],
  },
  {
    id: 'river-landed',
    when: { kind: 'perched', after: 'river-turned', rect: { kind: 'rect', x: RIVER_START_SHELF.x - 40, y: RIVER_START_SHELF.y - 10, w: 50, h: RIVER_START_SHELF.h + 20 } },
    steps: [
      { type: 'controls', locked: false, at: 0.3 },
      { type: 'tip', id: 'river', target: { x: 230, y: RIVER.bottom - 410 }, at: 0.6 },
    ],
  },
  // The walking worms (isopods) crawl on the river's ceiling already, so their tip belongs here (the
  // engine-room one below stays for starts from a later checkpoint; the tip shows once per session).
  { id: 'river-worm-tip', when: { kind: 'above', y: RIVER.bottom - 450 }, steps: [{ type: 'tip', id: 'isopod', target: { x: RIVER_CEILING_X + 25, y: RIVER.bottom - 800 } }] },
  // The way out: the hero holds the far shelf, the world turns back, and they let go and fall onto
  // the plate that grows beneath them; then the wall in front breaks apart.
  {
    id: 'river-exit',
    when: { kind: 'perched', rect: { kind: 'rect', x: RIVER_EXIT_SHELF.x - 40, y: RIVER_EXIT_SHELF.y - 10, w: RIVER_EXIT_SHELF.w + 80, h: RIVER_EXIT_SHELF.h + 20 } },
    steps: [
      { type: 'controls', locked: true },
      { type: 'sfx', sound: 'section_sting' },
      { type: 'shake', amount: 4 },
      { type: 'bubbles', pos: { x: RIVER_EXIT_SHELF.x - 20, y: RIVER_EXIT_SHELF.y + 90 } },
      { type: 'door', id: 'river-exit-seal', open: false, at: 0.4 },
      { type: 'gravity', side: false, drop: true, at: 0.5 },
      { type: 'turnView', on: false, at: 0.5 },
      { type: 'shake', amount: 6, at: 1.4 },
      { type: 'door', id: 'river-cap', open: true, at: 2.0 },
      { type: 'shake', amount: 5, at: 2.0 },
      { type: 'bubbles', pos: { x: 225, y: RIVER_EXIT_SHELF.y - 30 }, at: 2.0 },
      { type: 'controls', locked: false, at: 2.5 },
    ],
  },
  // E. Silence: every light around goes out for a moment. Something big is near.
  {
    id: 'silence',
    when: { kind: 'above', y: SILENCE_Y },
    steps: [
      { type: 'darkness', to: 0.99, duration: 1.2 },
      { type: 'beat', scale: 0.4, duration: 1.4, push: true },
      { type: 'darkness', to: 0.97, duration: 2, at: 3 },
    ],
  },

  // --- Section 2: the wreck ---
  {
    id: 'wreck-enter',
    when: { kind: 'above', y: KEEL_Y - 20 },
    steps: [
      { type: 'sfx', sound: 'section_sting' },
      { type: 'shake', amount: 2 },
    ],
  },
  { id: 'valve-tip', when: { kind: 'above', y: -3380 }, steps: [{ type: 'tip', id: 'valve', target: { x: 393, y: -3540 } }] },
  { id: 'bilge-hatch', when: { kind: 'signal', name: 'valve:bilge' }, steps: [{ type: 'sfx', sound: 'airlock_door' }, { type: 'shake', amount: 2 }] },

  // The engine room: the first isopod on the engine (land on its back to stun it).
  { id: 'engine-enter', when: { kind: 'above', y: DECK_BILGE - 60 }, steps: [{ type: 'shake', amount: 3 }, { type: 'sfx', sound: 'hall_down' }] },
  {
    id: 'isopod-tip',
    when: { kind: 'above', y: ENGINE_TOP + 80 },
    steps: [
      { type: 'beat', scale: 0.3, duration: 0.9, push: true },
      { type: 'tip', id: 'isopod', target: { x: 215, y: ENGINE_TOP - 15 } },
    ],
  },

  // The junction: three ways. The hooks tip when the hero looks down the hole.
  { id: 'junction-enter', when: { kind: 'above', y: JUNCTION_FLOOR - 30 }, steps: [{ type: 'sfx', sound: 'section_sting' }] },
  { id: 'hook-tip', when: { kind: 'enter', rect: { kind: 'rect', x: BAY.x0, y: BAY.top - 10, w: BAY.x1 - BAY.x0, h: 400 } }, steps: [{ type: 'tip', id: 'hook', target: { x: 255, y: BAY.top + 170 } }] },
  // The wheel below: the bulkhead door far above opens with a slam, the crane lift comes down.
  {
    id: 'bay-wheel',
    when: { kind: 'signal', name: 'valve:bay' },
    steps: [
      { type: 'sfx', sound: 'airlock_door' },
      { type: 'shake', amount: 3 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.6 },
      { type: 'platform', id: 'bay-lift', at: 1 },
      { type: 'sfx', sound: 'platform_start', at: 1 },
    ],
  },

  // Past the bulkhead door the wreck starts to give (plan 11 B): the hull tears open, the lamps die,
  // then the first strike.
  {
    id: 'hull-crack',
    when: { kind: 'above', y: HULL_CRACK_Y },
    steps: [
      { type: 'controls', locked: true },
      { type: 'cameraPan', target: { x: 225, y: (HULL_CRACK.from.y + HULL_CRACK.to.y) / 2 }, duration: 0.6, hold: 1.9 },
      { type: 'hullCrack', from: HULL_CRACK.from, to: HULL_CRACK.to, duration: 1.6, at: 0.5 },
      { type: 'sfx', sound: 'glass_crack', at: 0.5 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.6 },
      { type: 'shake', amount: 6, at: 0.6 },
      { type: 'sfx', sound: 'hall_down', at: 1.2 },
      { type: 'shake', amount: 4, at: 1.4 },
      { type: 'darkness', to: 0.99, duration: 0.2, at: 1.6 },
      { type: 'flicker', at: 1.8 },
      { type: 'darkness', to: 0.96, duration: 0.8, at: 2.2 },
      { type: 'quakes', on: true, now: true, at: 2.4 },
      { type: 'collapse', seconds: COLLAPSE_S.crew, at: 2.4 },
      { type: 'controls', locked: false, at: 2.8 },
    ],
  },
  // The hidden collapse clock (plan 11): a fresh stretch where each checkpoint is (just below its
  // floor, so a restart there replays it and the stretch starts with its whole time).
  { id: 'collapse-stairs', when: { kind: 'above', y: STAIRS_FLOOR + 10 }, steps: [{ type: 'collapse', seconds: COLLAPSE_S.stairs }] },
  { id: 'collapse-bridge', when: { kind: 'above', y: BRIDGE_FLOOR + 10 }, steps: [{ type: 'collapse', seconds: COLLAPSE_S.bridge }] },
  { id: 'mess-enter', when: { kind: 'above', y: MESS_FLOOR - 30 }, steps: [{ type: 'sfx', sound: 'section_sting' }] },
  { id: 'stairs-enter', when: { kind: 'above', y: STAIRS_FLOOR - 30 }, steps: [{ type: 'flicker' }] },
  { id: 'cabins-enter', when: { kind: 'above', y: CABINS_FLOOR - 40 }, steps: [{ type: 'zoom', to: 0.92, duration: 1 }] },
  {
    id: 'bridge-enter',
    when: { kind: 'above', y: BRIDGE_FLOOR - 60 },
    steps: [
      { type: 'zoom', to: 1, duration: 1 },
      { type: 'tip', id: 'skylight', target: { x: BRIDGE_WINDOWS.x + BRIDGE_WINDOWS.w / 2, y: BRIDGE_WINDOWS.y + BRIDGE_WINDOWS.h } },
    ],
  },
  { id: 'bridge-windows', when: { kind: 'signal', name: 'glass:bridge-windows' }, steps: [{ type: 'shake', amount: 4 }, { type: 'sfx', sound: 'section_sting' }] },

  // Out through the bridge windows the wreck rolls onto its side (plan 11 C): the hero is caught on
  // the roof, the view turns, and only then gravity pulls toward the hull's side.
  {
    id: 'side-enter',
    when: { kind: 'above', y: SIDE_START - 20 },
    steps: [
      { type: 'controls', locked: true },
      { type: 'catch', pos: SIDE_PERCH, normal: { x: 0, y: -1 } },
      { type: 'door', id: 'side-seal', open: false },
      { type: 'sfx', sound: 'hall_down' },
      { type: 'shake', amount: 10 },
      { type: 'flicker', at: 0.2 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.3 },
      { type: 'sfx', sound: 'hull_creak', at: 0.3 },
      { type: 'tumble', way: 'over', at: 0.1 },
      { type: 'turnView', on: true, at: 0.4 },
    ],
  },
  {
    id: 'side-turned',
    when: { kind: 'signal', name: 'viewTurned', after: 'side-enter' },
    steps: [
      { type: 'sfx', sound: 'bulkhead_slam' },
      { type: 'shake', amount: 8 },
      { type: 'gravity', side: true, drop: true, at: 0.4 },
      { type: 'collapse', seconds: COLLAPSE_S.side, at: 0.4 },
      { type: 'controls', locked: false, at: 1.6 },
    ],
  },
  // The far ledge: the wreck slides onto a rock and rights itself; the hero drops onto the plate that
  // shuts beneath them, and the hatch of the main deck opens above.
  {
    id: 'side-exit',
    when: { kind: 'perched', after: 'side-turned', rect: { kind: 'rect', x: SIDE_EXIT.x - 40, y: SIDE_EXIT.y - 10, w: SIDE_EXIT.w + 80, h: SIDE_EXIT.h + 20 } },
    steps: [
      { type: 'controls', locked: true },
      { type: 'sfx', sound: 'hall_down' },
      { type: 'shake', amount: 8 },
      { type: 'sfx', sound: 'hull_creak', at: 0.2 },
      { type: 'tumble', way: 'upright', at: 0.3 },
      { type: 'door', id: 'side-exit-seal', open: false, at: 0.3 },
      { type: 'gravity', side: false, drop: true, at: 0.6 },
      { type: 'turnView', on: false, at: 0.6 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 1.5 },
      { type: 'shake', amount: 16, at: 1.5 },
      { type: 'flicker', at: 1.6 },
      { type: 'door', id: 'bridge-hatch', open: true, at: 2.0 },
      { type: 'controls', locked: false, at: 2.6 },
    ],
  },

  // The main deck: open water. Halfway up the mast the moray coils round its foot — no words.
  // The mast leans and holds while the probe of the depths glides in above its tip; then the whole wreck
  // topples. Jump from the tip onto the probe — whoever stays is crushed.
  // Out through the bridge windows the escape from the wreck is done: no more strikes, the clock
  // stops (plan 11). Below the deck checkpoint, so a restart there replays it.
  { id: 'wreck-escaped', when: { kind: 'above', y: MAIN_DECK - 2 }, steps: [{ type: 'quakes', on: false }, { type: 'collapse', seconds: 0 }] },
  { id: 'deck-enter', when: { kind: 'above', y: MAIN_DECK - 60 }, steps: [{ type: 'zoom', to: 0.85, duration: 1.5 }] },
  {
    id: 'mast-fall',
    when: { kind: 'above', y: MAST_FALL_Y },
    steps: [
      { type: 'quakes', on: false },
      { type: 'door', id: 'bridge-hatch', open: false },
      { type: 'moray', look: 'coil', at0: { x: MAST_BASE.x, y: MAST_BASE.y + 30 }, duration: 6 },
      { type: 'sfx', sound: 'bulkhead_slam' },
      { type: 'shake', amount: 5 },
      { type: 'sfx', sound: 'hall_down', at: 0.4 },
      { type: 'mast', at: 0.5 },
      // Pull the camera back a little: the probe hovers high above the tip, and you aim at it.
      { type: 'zoom', to: 0.62, duration: 2.5, at: 0.8 },
      // The probe's lamp comes into view from the right.
      { type: 'rescue', at: 1.2 },
      { type: 'sfx', sound: 'section_sting', at: 1.2 },
      { type: 'sfx', sound: 'platform_start', at: 2.2 },
    ],
  },
  { id: 'mast-strike', when: { kind: 'signal', name: 'mastStrike' }, steps: [{ type: 'shake', amount: 9 }, { type: 'sfx', sound: 'bulkhead_slam' }, { type: 'flicker' }] },
  // The wreck goes over: the deck groans, the camera shakes and the lights flicker.
  {
    id: 'mast-topple',
    when: { kind: 'signal', name: 'mastTopple' },
    steps: [
      { type: 'shake', amount: 12 },
      { type: 'sfx', sound: 'hall_down' },
      { type: 'flicker' },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.9 },
      { type: 'shake', amount: 14, at: 1.6 },
    ],
  },

  // On the probe's back: it lifts away from the falling wreck, the camera pulls back to show the wreck
  // in the crevice and the probe rises with its lamp lit; far above, the coral reef glows. Then the
  // level is complete.
  {
    id: 'escape',
    when: { kind: 'signal', name: 'boarded' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'sfx', sound: 'attach_suction' },
      { type: 'shake', amount: 5 },
      { type: 'darkness', to: 0.7, duration: 1.5 },
      { type: 'sfx', sound: 'section_sting', at: 0.5 },
      // The wide shot: the wreck far below, the probe climbing.
      { type: 'zoom', to: 0.26, duration: 3.2, at: 0.9 },
      { type: 'cameraPan', target: { x: 225, y: RESCUE.hover.y + 700 }, duration: 3.2, hold: 9, at: 0.9 },
      { type: 'darkness', to: 0.4, duration: 5, at: 2 },
      { type: 'fade', duration: 1.6, at: RESCUE_RIDE_S - 1.8 },
      { type: 'complete', at: RESCUE_RIDE_S + 0.1 },
    ],
  },
];

/** The valve wheel at the bottom of the lower hold (exported for tests and tools). */
export const BAY_WHEEL = BAY_VALVE;
/** The crew deck floor: the checkpoint before the moray's first appearance. */
export const CREW_CHECKPOINT_Y = CREW_FLOOR;

/** Level 2 as played: the map with its script. */
export const LEVEL2: LevelDef = { ...LEVEL2_MAP, script: LEVEL2_SCRIPT };
