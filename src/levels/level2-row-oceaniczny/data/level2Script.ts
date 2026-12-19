import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { LevelDef } from '../../../game/level/LevelDef';
import {
  BAY,
  BAY_VALVE,
  BRIDGE_FLOOR,
  BRIDGE_WINDOWS,
  CABINS_FLOOR,
  COLLAR_GLINT,
  CREW_FLOOR,
  DECK_BILGE,
  ENGINE_TOP,
  ESCAPE_Y,
  FLASH_TIP_AT,
  JUNCTION_FLOOR,
  KEEL_Y,
  LEVEL2_MAP,
  MAIN_DECK,
  MAST_BASE,
  MAST_FALL_Y,
  MESS_FLOOR,
  MORAY_EYE_Y,
  PORTHOLE_ROW,
  SILENCE_Y,
  STAIRS_FLOOR,
} from './level2Map';

/**
 * Level 2 script (plan 09): out of the station's outflow pipe into the Abyss, up the living
 * platforms to the keel of the wreck, through the ship deck by deck; past the bulkhead door the
 * moray shows itself in the portholes and starts striking the hull (quakes, no timer). On the
 * main deck it coils round the mast — no warning, the hero has to notice and run. Triggers are
 * listed bottom → top.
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
      { type: 'bubbles', pos: { x: 225, y: -20 }, at: 0.15 },
      { type: 'controls', locked: false, at: 1.1 },
      { type: 'hint', at: 1.15 },
    ],
  },
  // The valve stays closed after a restart anywhere above.
  { id: 'valve-shut', when: { kind: 'above', y: -60 }, steps: [{ type: 'door', id: 'abyss-valve', open: false }] },

  // --- Section 1: the Abyss ---
  { id: 'flash-tip', when: { kind: 'above', y: -120 }, steps: [{ type: 'tip', id: 'inkFlash', target: FLASH_TIP_AT }] },
  { id: 'jelly-tip', when: { kind: 'above', y: -560 }, steps: [{ type: 'tip', id: 'jelly', target: { x: 290, y: -660 } }] },
  // Far away in the dark: a glint of a metal collar passing by (foreshadowing, no interaction).
  {
    id: 'collar-glint',
    when: { kind: 'above', y: COLLAR_GLINT.y + 220 },
    steps: [
      { type: 'moray', look: 'pass', at0: { x: COLLAR_GLINT.x + 160, y: COLLAR_GLINT.y }, at1: { x: COLLAR_GLINT.x - 60, y: COLLAR_GLINT.y - 80 }, duration: 3.5 },
      { type: 'sfx', sound: 'hall_down', at: 0.4 },
    ],
  },
  // Silence: every light around goes out for a moment. Something big is near.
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

  // Past the bulkhead door: the moray's eye slides along the portholes. Then the first strike.
  {
    id: 'moray-eye',
    when: { kind: 'above', y: MORAY_EYE_Y },
    steps: [
      { type: 'controls', locked: true },
      { type: 'cameraPan', target: PORTHOLE_ROW[1], duration: 0.8, hold: 3.2 },
      { type: 'moray', look: 'eye', at0: PORTHOLE_ROW[0], at1: PORTHOLE_ROW[PORTHOLE_ROW.length - 1], duration: 3.4, at: 0.6 },
      { type: 'sfx', sound: 'hall_down', at: 0.8 },
      { type: 'darkness', to: 0.98, duration: 0.6, at: 0.6 },
      { type: 'darkness', to: 0.96, duration: 1, at: 4 },
      { type: 'quakes', on: true, now: true, at: 4.2 },
      { type: 'controls', locked: false, at: 4.4 },
    ],
  },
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

  // The main deck: open water. Halfway up the mast the moray coils round its foot — no words.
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
    ],
  },
  { id: 'mast-strike', when: { kind: 'signal', name: 'mastStrike' }, steps: [{ type: 'shake', amount: 9 }, { type: 'sfx', sound: 'bulkhead_slam' }, { type: 'flicker' }] },

  // On the canyon ledge: the wreck is gone; the moray turns toward the hero (section 3 next).
  {
    id: 'escape',
    when: { kind: 'above', y: ESCAPE_Y },
    steps: [
      { type: 'controls', locked: true },
      { type: 'moray', look: 'turn', at0: { x: 260, y: ESCAPE_Y + 380 }, duration: 3 },
      { type: 'zoom', to: 0.75, duration: 2.2, at: 0.3 },
      { type: 'outro', duration: 3.2, at: 0.3 },
      { type: 'darkness', to: 1.1, duration: 2.5, at: 1.2 },
      { type: 'complete', at: 4.2 },
    ],
  },
];

/** The valve wheel at the bottom of the lower hold (exported for tests and tools). */
export const BAY_WHEEL = BAY_VALVE;
/** The crew deck floor: the checkpoint before the moray's first appearance. */
export const CREW_CHECKPOINT_Y = CREW_FLOOR;

/** Level 2 as played: the map with its script. */
export const LEVEL2: LevelDef = { ...LEVEL2_MAP, script: LEVEL2_SCRIPT };
