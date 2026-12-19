import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { LevelDef } from '../../../game/level/LevelDef';
import { LEVEL2_MAP, CHASE_TRIGGER_Y, GROTTO_FLOOR_Y } from './level2Map';

/**
 * Level 2 script (`opis-eventow-mechanik.md` §3): the exit from the station, light and darkness
 * milestones, the grotto, the moray waking and the rim. Triggers are listed bottom → top.
 */

/** The hero reaches the first unlit ledge of the corridor: a hint about the ink flash. */
const FLASH_TIP_Y = -560;
const FLASH_TIP_AT = { x: 330, y: -520 };
const ANGLER_TIP_Y = -7950;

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
  { id: 's1-flash-tip', when: { kind: 'above', y: FLASH_TIP_Y }, steps: [{ type: 'tip', id: 'inkFlash', target: FLASH_TIP_AT }] },

  // Wreck graveyard: the first dust from above, the lamp of the old bathyscaphe.
  { id: 's2-enter', when: { kind: 'above', y: -3050 }, steps: [{ type: 'shake', amount: 2 }, { type: 'sfx', sound: 'section_sting' }] },

  // Zone of false lights: the blackest water; the first anglerfish is explained once.
  { id: 's3-enter', when: { kind: 'above', y: -7650 }, steps: [{ type: 'shake', amount: 2 }, { type: 'sfx', sound: 'section_sting' }] },
  { id: 's3-angler-tip', when: { kind: 'above', y: ANGLER_TIP_Y }, steps: [{ type: 'beat', scale: 0.3, duration: 0.9, push: true }, { type: 'tip', id: 'angler', target: { x: 60, y: -8150 } }] },

  // Vents: the water grows warm.
  { id: 's4-enter', when: { kind: 'above', y: -12250 }, steps: [{ type: 'shake', amount: 2 }, { type: 'sfx', sound: 'section_sting' }] },
  // The grotto: a breath of calm, far-off rumble (a beat with the camera pushing in).
  { id: 's4-grotto', when: { kind: 'above', y: GROTTO_FLOOR_Y - 20 }, steps: [{ type: 'beat', scale: 0.3, duration: 1.3, push: true }, { type: 'sfx', sound: 'power_down', at: 0.4 }] },

  // The moray wakes: a roar, the rubble seals the grotto below, the chase begins.
  {
    id: 's5-wake',
    when: { kind: 'above', y: CHASE_TRIGGER_Y },
    steps: [
      { type: 'shake', amount: 7 },
      { type: 'sfx', sound: 'siren', at: 0.1 },
      { type: 'door', id: 'grotto-rubble', open: false, at: 0.3 },
      { type: 'sfx', sound: 'bulkhead_slam', at: 0.3 },
      { type: 'shake', amount: 5, at: 0.3 },
      { type: 'armChase', at: 0.9 },
    ],
  },

  // The rim: the current throws the hero out; the water clears, the moray gives up and sinks back.
  {
    id: 'finale',
    when: { kind: 'signal', name: 'finish' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'darkness', to: 0, duration: 1.4, at: 0.1 },
      { type: 'launchPlayer', speed: 950, towardX: 225, at: 0.3 },
      { type: 'zoom', to: 0.92, duration: 1.2, at: 0.5 },
      { type: 'sfx', sound: 'valve_open', at: 0.5 },
      { type: 'zoom', to: 1, duration: 1.0, at: 2.2 },
      { type: 'fade', duration: 1.0, at: 2.8 },
      { type: 'complete', at: 3.9 },
    ],
  },
];

/** Level 2 as played: the map with its script. */
export const LEVEL2: LevelDef = { ...LEVEL2_MAP, script: LEVEL2_SCRIPT };
