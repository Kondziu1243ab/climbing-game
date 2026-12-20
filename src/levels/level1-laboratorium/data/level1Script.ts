import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { LevelDef } from '../../../game/level/LevelDef';
import { LEVEL1_EXTENSIONS } from './level1Extensions';
import { AIRLOCK, AIRLOCK_TRIGGER_Y, CHASE_TRIGGER_Y, HALL, HALL_GROUP, LAB_SENSOR, LEVEL1_BLACKOUT_ZONE, LEVEL1_MAP, TANK, Y } from './level1Map';

/**
 * Level 1 script: route milestones → station mood, scientists' reactions and cutscenes
 * (`opis-eventow-mechanik.md` §3, `opis-fabuly-poziomu.md` §3–4, plan §3.11–3.14).
 * Triggers are listed bottom → top; `after` triggers follow the trigger they wait for.
 */

/** Y of the entry into the safe pocket at the end of section 4. */
const POCKET_ENTRY_Y = Y(-12040);
/** How long the lockdown keeps the shaft closed (the tension beat). */
const LOCKDOWN_OPEN_DELAY_S = 1.8;
const VALVE_X = LEVEL1_MAP.finish!.x + LEVEL1_MAP.finish!.w / 2;
const VALVE_Y = LEVEL1_MAP.finish!.y;
/** Airlock cycle: lower door shuts at once, pumps run, the upper door opens after this. */
const AIRLOCK_OPEN_S = 1.5;
/** Camera zoom in the machine hall (shows how far a fall goes). */
const HALL_ZOOM = 0.62;

export const LEVEL1_SCRIPT: ScriptTrigger[] = [
  // Prologue: a tremor, the lights dip, the tank lid pops open, control is handed over.
  {
    id: 'intro',
    when: { kind: 'start' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'flicker', at: 0.15 },
      { type: 'shake', amount: 5, at: 0.15 },
      { type: 'sfx', sound: 'lock_hiss', at: 0.8 },
      { type: 'door', id: 'tank-lid', open: true, at: 0.85 },
      { type: 'sfx', sound: 'lid_pop', at: 0.85 },
      { type: 'bubbles', pos: { x: (TANK.left + TANK.right) / 2, y: TANK.top }, at: 0.85 },
      { type: 'shake', amount: 3, at: 0.85 },
      { type: 'controls', locked: false, at: 1.25 },
      { type: 'hint', at: 1.25 },
      // Once per session, after the first-shot hint: what the ink is and how it runs out (shrimp live here too).
      { type: 'tip', id: 'ink', target: { x: (TANK.left + TANK.right) / 2, y: TANK.top }, at: 1.4 },
      // Then the restart button (↻): it opens once the ink tip is closed (the target is the button, not this point).
      { type: 'tip', id: 'restart', target: { x: (TANK.left + TANK.right) / 2, y: TANK.top }, at: 1.5 },
    ],
  },

  // Section 1: the night watch notices the specimen; the station switches to ANOMALY.
  { id: 's1-notice', when: { kind: 'above', y: Y(-260) }, steps: [{ type: 'scientist', id: 'night-watch', reaction: 'notice' }, { type: 'beat', scale: 0.3, duration: 1.1, push: true }] },
  { id: 's1-anomaly', when: { kind: 'above', y: Y(-900) }, steps: [{ type: 'station', state: 'ANOMALY' }] },

  // Section 2: breach warning; the gallery wakes the nets, the young researcher backs away.
  { id: 's2-breach', when: { kind: 'above', y: Y(-1800) }, steps: [{ type: 'station', state: 'WARNING' }] },
  // Transition: the quarantine hatch slams shut under the player standing on the aquariums landing.
  {
    id: 's2-hatch',
    when: { kind: 'above', y: Y(-1850) },
    steps: [
      { type: 'door', id: 'quarantine-hatch', open: false },
      { type: 'sfx', sound: 'bulkhead_slam' },
      { type: 'shake', amount: 4 },
      { type: 'bubbles', pos: { x: 225, y: Y(-1810) } },
    ],
  },
  {
    id: 's2-gallery',
    when: { kind: 'above', y: Y(-2640) },
    steps: [
      { type: 'beat', scale: 0.3, duration: 1.1, push: true },
      { type: 'scientist', id: 'gallery-tapper', reaction: 'tapGlass' },
      { type: 'scientist', id: 'gallery-clicker', reaction: 'pressPanel', at: 0.3 },
      { type: 'scientist', id: 'gallery-young', reaction: 'backAway', at: 0.6 },
    ],
  },

  // First net sensor (section 2 C): a one-off tip on how to switch the net off with ink.
  // First group sensor (section 2 B): the game freezes and a bubble points at it, once.
  { id: 's2-sensor-tip', when: { kind: 'above', y: Y(-3080) }, steps: [{ type: 'tip', id: 'sensor', target: LAB_SENSOR }] },

  // Section 3: the filtration tower fails; a technician runs along the catwalk to the levers.
  { id: 's3-surge', when: { kind: 'above', y: Y(-4800) }, steps: [{ type: 'station', state: 'WARNING', panel: 'PRESSURE SURGE' }] },
  { id: 's3-technician', when: { kind: 'above', y: Y(-5500) }, steps: [{ type: 'scientist', id: 'technician', reaction: 'runLevers' }, { type: 'beat', scale: 0.3, duration: 1.1, push: true }] },
  { id: 's3-voltage', when: { kind: 'above', y: Y(-6000) }, steps: [{ type: 'station', state: 'WARNING', panel: 'HIGH VOLTAGE' }] },

  // Section 3b: the airlock cycles behind the player and opens into the machine hall; the camera
  // pulls far back for the hall and returns to normal at its top.
  // The art look adds the heavy rattling doors, the amber cycle lamp and the pumps (L8, LabDoorArt).
  {
    id: 's3b-airlock',
    when: { kind: 'above', y: AIRLOCK_TRIGGER_Y },
    steps: [
      { type: 'controls', locked: true },
      { type: 'door', id: 'airlock-low', open: false },
      { type: 'sfx', sound: 'airlock_door' },
      { type: 'shake', amount: 3 },
      { type: 'station', state: 'WARNING', panel: 'AIRLOCK CYCLE' },
      { type: 'bubbles', pos: { x: (AIRLOCK.left + AIRLOCK.right) / 2, y: AIRLOCK.bottom - 10 }, at: 0.4 },
      { type: 'sfx', sound: 'airlock_pump', at: 0.3 },
      { type: 'door', id: 'airlock-high', open: true, at: AIRLOCK_OPEN_S },
      { type: 'sfx', sound: 'airlock_door', at: AIRLOCK_OPEN_S },
      { type: 'zoom', to: HALL_ZOOM, duration: 1.4, at: AIRLOCK_OPEN_S },
      { type: 'controls', locked: false, at: AIRLOCK_OPEN_S + 0.3 },
    ],
  },
  { id: 's3b-hall', when: { kind: 'above', y: AIRLOCK.top }, steps: [{ type: 'station', state: 'WARNING', panel: 'MACHINE HALL' }] },
  { id: 's3b-hall-exit', when: { kind: 'above', y: HALL.top + 60 }, steps: [{ type: 'zoom', to: 1, duration: 1 }] },

  // The hall sensor is shorted by ink: the machines stop and the operator in the control room
  // slams his console, then spreads his arms (plan 03 §3.5). Not replayed on restarts: the
  // sensor resets with them, so the hall is running again and the operator is back at his post.
  {
    id: 'hall-operator',
    when: { kind: 'signal', name: `sensor:${HALL_GROUP}` },
    steps: [
      { type: 'beat', scale: 0.5, duration: 0.6, push: true },
      { type: 'sfx', sound: 'hall_down' },
      { type: 'scientist', id: 'hall-operator', reaction: 'slamConsole', at: 0.15 },
      { type: 'flicker', at: 0.45 },
    ],
  },

  // Section 4: red alarm, then the scientists cut the power (the blackout stretch).
  { id: 's4-alarm', when: { kind: 'above', y: Y(-10200) }, steps: [{ type: 'station', state: 'ALARM' }] },
  {
    id: 'blackout-on',
    when: { kind: 'above', y: LEVEL1_BLACKOUT_ZONE.bottom },
    steps: [
      { type: 'beat', scale: 0.3, duration: 1.1, push: true },
      { type: 'scientist', id: 'operator', reaction: 'cutPower' },
      { type: 'sfx', sound: 'power_down' },
      { type: 'station', state: 'BLACKOUT' },
      { type: 'blackout', on: true },
    ],
  },
  {
    id: 'blackout-off',
    when: { kind: 'above', y: LEVEL1_BLACKOUT_ZONE.top },
    steps: [
      { type: 'blackout', on: false },
      { type: 'station', state: 'ALARM', panel: 'EMERGENCY POWER' },
    ],
  },

  // Safe pocket: the chief slams the lockdown button, the young researcher tries to stop him.
  // After a short siren beat the shaft opens and the bulkhead chase is armed.
  {
    id: 'lockdown',
    when: { kind: 'above', y: POCKET_ENTRY_Y },
    steps: [
      { type: 'beat', scale: 0.3, duration: 1.4, push: true },
      { type: 'scientist', id: 'chief', reaction: 'pressButton' },
      // The slam of the button (0.45 s into the chief's move) switches the station to lockdown:
      // every beacon sweeps in unison, LOCKDOWN panels, the siren.
      { type: 'station', state: 'LOCKDOWN', at: 0.45 },
      { type: 'sfx', sound: 'siren', at: 0.45 },
      { type: 'scientist', id: 'young-lockdown', reaction: 'restrain', at: 0.2 },
      { type: 'shake', amount: 4, at: 0.4 },
      { type: 'door', id: 'shaft-door', open: true, at: LOCKDOWN_OPEN_DELAY_S },
      { type: 'sfx', sound: 'bulkhead_slam', at: LOCKDOWN_OPEN_DELAY_S },
      { type: 'armChase', at: LOCKDOWN_OPEN_DELAY_S },
      { type: 'shake', amount: 6, at: LOCKDOWN_OPEN_DELAY_S },
    ],
  },
  { id: 'chase', when: { kind: 'above', y: CHASE_TRIGGER_Y }, steps: [{ type: 'station', state: 'CHASE' }] },

  // Finale: the valve takes the octopus out of the station (no control), then fade to the trench.
  {
    id: 'finale',
    when: { kind: 'signal', name: 'finish' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'station', state: 'PURGE' },
      { type: 'door', id: 'valve', open: true, at: 0.2 },
      { type: 'door', id: 'valve-hatch', open: true, at: 0.2 },
      { type: 'sfx', sound: 'valve_open', at: 0.2 },
      { type: 'bubbles', pos: { x: VALVE_X, y: VALVE_Y }, at: 0.2 },
      { type: 'launchPlayer', speed: 1000, towardX: VALVE_X, at: 0.35 },
      { type: 'zoom', to: 0.9, duration: 1.2, at: 0.35 },
      { type: 'door', id: 'valve', open: false, at: 1.2 },
      { type: 'door', id: 'valve-hatch', open: false, at: 1.6 },
      { type: 'sfx', sound: 'valve_slam', at: 1.6 },
      { type: 'shake', amount: 5, at: 1.6 },
      // The hero is out: the trench outro (the slam at 1.6 lands as a flash on the dome hatch).
      { type: 'outro', duration: 3.4, at: 1.0 },
      { type: 'complete', at: 4.5 },
    ],
  },
];

/** Level 1 as played: the map with its script. */
// The script of the inserted stretches goes in by height (the list runs bottom → top, and a restart
// replays it in order: the station state must end up as the highest trigger left it). Signals and
// `after` chains have no height of their own: they go at the end.
const heightOf = (t: ScriptTrigger): number | null =>
  t.when.kind === 'above' ? t.when.y : t.when.kind === 'enter' ? t.when.rect.y + t.when.rect.h : null;
for (const trigger of LEVEL1_EXTENSIONS.flatMap((e) => e.script ?? [])) {
  const h = heightOf(trigger);
  const at = h === null ? -1 : LEVEL1_SCRIPT.findIndex((t) => {
    const th = heightOf(t);
    return th !== null && th < h;
  });
  if (at < 0) LEVEL1_SCRIPT.push(trigger);
  else LEVEL1_SCRIPT.splice(at, 0, trigger);
}

export const LEVEL1: LevelDef = { ...LEVEL1_MAP, script: LEVEL1_SCRIPT };
