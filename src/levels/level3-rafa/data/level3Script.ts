import type { LevelDef } from '../../../game/level/LevelDef';
import { rect } from '../../../game/level/mapKit';
import type { ScriptTrigger } from '../../../game/script/LevelScript';
import { STREAMS } from './level3Currents';
import { CLAM_1, CP8_Y, PUFFER_1, TURTLE_TRACK } from './level3Garden';
import { ARENA_FLOOR, ARENA_Y, arenaScript, CP11_Y, GREAT_STREAM } from './level3Gate';
import { HOME, HOME_FLIGHT_S, HOME_OVER } from './level3Home';
import { CHASE, CP2_Y, LAIR_EXIT } from './level3Lair';
import { LEVEL3_MAP } from './level3Map';
import { GROTTO_Y, WINDOW_Y } from './level3Rocks';

/** The probe that brought the hero here lies on the floor of the lair. */
export const PROBE = { x: 335, y: -22 };

/**
 * Level 3's script (plan 13 §4). Tips wait for the hero to climb past their line: a trigger the
 * spawn already lies in counts as passed.
 */
const LEVEL3_SCRIPT: ScriptTrigger[] = [
  {
    id: 'crash',
    when: { kind: 'start' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'shake', amount: 4, at: 0.7 },
      { type: 'sfx', sound: 'hall_down', at: 0.7 },
      { type: 'probeCrash', pos: PROBE, at: 1.5 },
      { type: 'shake', amount: 13, at: 1.5 },
      { type: 'aura', from: 0.35, duration: 1.8, at: 1.6 },
      { type: 'hint', at: 2.6 },
      { type: 'controls', locked: false, at: 2.6 },
    ],
  },
  { id: 'burrow-tip', when: { kind: 'above', y: -600 }, steps: [{ type: 'tip', id: 'morayBurrow', target: { x: 60, y: -860 } }] },
  { id: 'glow-tip', when: { kind: 'signal', name: 'glowing' }, steps: [{ type: 'tip', id: 'morayGlow', target: { x: 225, y: -900 }, at: 0.3 }] },

  // The chase: it wakes as the hero lands on the ledge and starts at their next shot
  {
    id: 'chase',
    when: { kind: 'above', y: CP2_Y },
    steps: [
      { type: 'morayWake', id: CHASE },
      { type: 'shake', amount: 10, at: 0.1 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.1 },
    ],
  },
  {
    id: 'cave-in',
    when: { kind: 'above', y: -4030 },
    steps: [
      { type: 'door', id: LAIR_EXIT, open: false },
      { type: 'morayLeave', id: CHASE },
      { type: 'beat', scale: 0.35, duration: 0.5 },
      { type: 'shake', amount: 14 },
      { type: 'sfx', sound: 'bulkhead_slam' },
      { type: 'bubbles', pos: { x: 225, y: -3990 } },
    ],
  },

  { id: 'bubbles-tip', when: { kind: 'above', y: GROTTO_Y - 60 }, steps: [{ type: 'tip', id: 'bubbleWater', target: { x: 165, y: -5340 } }] },
  { id: 'window', when: { kind: 'above', y: WINDOW_Y - 60 }, steps: [{ type: 'whiteOut', duration: 1 }] },

  { id: 'puffer-tip', when: { kind: 'above', y: -7480 }, steps: [{ type: 'tip', id: 'puffer', target: PUFFER_1 }] },
  { id: 'clam-tip', when: { kind: 'above', y: -9060 }, steps: [{ type: 'tip', id: 'clam', target: CLAM_1 }] },
  { id: 'turtle-tip', when: { kind: 'perched', rect: rect(0, CP8_Y - 60, 450, 60) }, steps: [{ type: 'tip', id: 'turtle', target: TURTLE_TRACK[0] }] },
  { id: 'stream-tip', when: { kind: 'perched', rect: rect(0, -13090, 200, 80) }, steps: [{ type: 'tip', id: 'stream', target: STREAMS[0].points[0], at: 0.3 }] },

  // Back in the shade: far ahead something red lights up and goes out
  { id: 'shade', when: { kind: 'above', y: -16700 }, steps: [{ type: 'sfx', sound: 'power_down' }] },
  { id: 'throat', when: { kind: 'above', y: CP11_Y }, steps: [{ type: 'shake', amount: 5 }] },
  // The floor closes under the hero once they stand in the arena
  { id: 'arena-shut', when: { kind: 'above', y: ARENA_Y - 14 }, steps: [{ type: 'zoom', to: 0.94, duration: 1 }] },
  {
    id: 'arena-floor',
    when: { kind: 'perched', rect: rect(0, ARENA_Y - 260, 450, 250) },
    steps: [
      { type: 'door', id: ARENA_FLOOR, open: false },
      { type: 'shake', amount: 6 },
      { type: 'sfx', sound: 'clamp_close' },
    ],
  },
  ...arenaScript(ARENA_Y, [
    { type: 'stream', id: GREAT_STREAM, on: true, at: 1 },
    { type: 'sfx', sound: 'jet_burst', at: 1 },
    { type: 'zoom', to: 0.85, duration: 1.5, at: 1 },
  ]),
  {
    // The end of the game: over the crown of the reef, home among other octopuses (view: ReefHome)
    id: 'end',
    when: { kind: 'above', y: -19750 },
    steps: [
      { type: 'controls', locked: true },
      { type: 'homecoming', to: HOME, over: HOME_OVER, duration: HOME_FLIGHT_S },
      { type: 'zoom', to: 1, duration: 3 },
      { type: 'beat', scale: 0.5, duration: 0.6, at: 1.1 },
      // Room for the summary under the picture
      { type: 'cameraPan', target: { x: HOME.x, y: HOME.y + 300 }, duration: 1.8, hold: 600, at: 3.4 },
      { type: 'sfx', sound: 'checkpoint', at: 3.4 },
      { type: 'complete', at: 6.2 },
    ],
  },
];

export const LEVEL3: LevelDef = { ...LEVEL3_MAP, script: LEVEL3_SCRIPT };
