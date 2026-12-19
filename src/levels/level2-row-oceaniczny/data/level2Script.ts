import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { LevelDef } from '../../../game/level/LevelDef';
import {
  BRIDGE_FLOOR,
  CABINS_FLOOR,
  COLLAPSE_Y,
  DECK_STERN,
  ENGINE_TOP,
  ESCAPE_Y,
  FLASH_TIP_AT,
  HOLD_FLOOR,
  LEVEL2_MAP,
  SKYLIGHT,
} from './level2Map';

/**
 * Level 2 script (plan 08): the exit from the station's outflow pipe into the wreck, the rooms'
 * small moments, the collapse on the bridge and the escape through the skylight. Triggers are
 * listed bottom → top.
 */

/** Seconds from the wreck's lurch on the bridge to it sinking with the hero inside (Normal). */
export const COLLAPSE_S = 20;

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

  // Room 1: the first dark ledge — a shot lights the way; the first valve wheel.
  { id: 'flash-tip', when: { kind: 'above', y: -170 }, steps: [{ type: 'tip', id: 'inkFlash', target: FLASH_TIP_AT }] },
  { id: 'valve-tip', when: { kind: 'above', y: -760 }, steps: [{ type: 'tip', id: 'valve', target: { x: 393, y: -900 } }] },
  { id: 'stern-hatch', when: { kind: 'signal', name: 'valve:stern' }, steps: [{ type: 'sfx', sound: 'airlock_door' }, { type: 'shake', amount: 2 }] },

  // Room 2: the engine room groans; the first isopod on the engine.
  {
    id: 'engine-enter',
    when: { kind: 'above', y: DECK_STERN - 60 },
    steps: [
      { type: 'shake', amount: 3 },
      { type: 'sfx', sound: 'hall_down' },
    ],
  },
  { id: 'isopod-tip', when: { kind: 'above', y: ENGINE_TOP + 60 }, steps: [{ type: 'beat', scale: 0.3, duration: 0.9, push: true }, { type: 'tip', id: 'isopod', target: { x: 215, y: ENGINE_TOP - 15 } }] },

  // Room 3: the cargo hold opens up — the camera pulls back a little to show the hooks.
  {
    id: 'hold-enter',
    when: { kind: 'above', y: HOLD_FLOOR - 40 },
    steps: [
      { type: 'zoom', to: 0.88, duration: 1.2 },
      { type: 'sfx', sound: 'section_sting' },
    ],
  },
  { id: 'hook-tip', when: { kind: 'above', y: -3000 }, steps: [{ type: 'tip', id: 'hook', target: { x: 190, y: -3200 } }] },
  { id: 'hold-hatch', when: { kind: 'signal', name: 'valve:hold' }, steps: [{ type: 'sfx', sound: 'airlock_door' }, { type: 'shake', amount: 2 }] },

  // Room 4: the ship lists — a lurch and a creak as the hero enters the cabins.
  {
    id: 'cabins-enter',
    when: { kind: 'above', y: CABINS_FLOOR - 40 },
    steps: [
      { type: 'zoom', to: 1, duration: 1 },
      { type: 'shake', amount: 5 },
      { type: 'sfx', sound: 'bulkhead_slam' },
      { type: 'flicker', at: 0.2 },
    ],
  },

  // Room 5: the bridge. The wreck lurches and starts to slide: a countdown to break out.
  {
    id: 'collapse',
    when: { kind: 'above', y: COLLAPSE_Y },
    steps: [
      { type: 'shake', amount: 8 },
      { type: 'sfx', sound: 'siren' },
      { type: 'flicker', at: 0.1 },
      { type: 'timer', seconds: COLLAPSE_S, at: 0.3 },
      { type: 'tip', id: 'skylight', target: { x: SKYLIGHT.x + SKYLIGHT.w / 2, y: SKYLIGHT.y + SKYLIGHT.h }, at: 0.5 },
      { type: 'shake', amount: 4, at: 4 },
      { type: 'sfx', sound: 'hall_down', at: 4 },
      { type: 'shake', amount: 5, at: 9 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 9 },
      { type: 'shake', amount: 6, at: 14 },
      { type: 'flicker', at: 14.1 },
    ],
  },
  { id: 'skylight-cracked', when: { kind: 'signal', name: 'glass:skylight' }, steps: [{ type: 'shake', amount: 4 }] },

  // Out through the skylight: the wreck slides into the abyss below; the walls are gone.
  {
    id: 'escape',
    when: { kind: 'above', y: ESCAPE_Y },
    steps: [
      { type: 'timer', seconds: 0 },
      { type: 'controls', locked: true },
      { type: 'launchPlayer', speed: 520, towardX: 225 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.2 },
      { type: 'shake', amount: 7, at: 0.2 },
      { type: 'zoom', to: 0.75, duration: 2.2, at: 0.3 },
      { type: 'outro', duration: 3.2, at: 0.3 },
      { type: 'darkness', to: 1.1, duration: 2.5, at: 0.6 },
      { type: 'complete', at: 4.2 },
    ],
  },
];

/** The bridge floor (the checkpoint before the collapse), exported for tests and tools. */
export const BRIDGE_CHECKPOINT_Y = BRIDGE_FLOOR;

/** Level 2 as played: the map with its script. */
export const LEVEL2: LevelDef = { ...LEVEL2_MAP, script: LEVEL2_SCRIPT };
