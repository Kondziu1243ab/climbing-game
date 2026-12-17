import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../engine/TimeController';
import { GameplayRuntime, type RuntimeEvents } from '../../../game/GameplayRuntime';
import type { ScriptAction } from '../../../game/script/LevelScript';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { Vec2 } from '../../../physics/types';
import { LEVEL1_BLACKOUT_ZONE, SHAFT_DOOR_Y, TANK } from '../level1Map';
import { LEVEL1 } from '../level1Script';

function make(events: RuntimeEvents = {}, intro = true) {
  const runtime = new GameplayRuntime(LEVEL1, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 200,
    maxHp: 99,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    events,
  });
  runtime.respawn({ intro });
  return runtime;
}

const run = (r: GameplayRuntime, seconds: number) => {
  for (let t = 0; t < seconds; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
};

/** Puts the player on a sticky surface at `p` (attached, as after a landing). */
function place(r: GameplayRuntime, p: Vec2): void {
  r.player.respawn(p);
}

const door = (r: GameplayRuntime, id: string) => (r.doors.get(id)!.enabled ? 'closed' : 'open');

describe('level 1 script', () => {
  it('prologue: controls locked, the lid pops open, then the first-shot hint', () => {
    const actions: ScriptAction['type'][] = [];
    const r = make({ scriptAction: (a) => actions.push(a.type) });
    run(r, 0.05);
    expect(r.controlsLocked).toBe(true);
    expect(door(r, 'tank-lid')).toBe('closed');
    // A shot during the cutscene does nothing.
    r.queueRelease({ x: 0, y: -120 });
    run(r, 0.05);
    expect(r.player.state).toBe('ATTACHED');

    run(r, 1.3);
    expect(door(r, 'tank-lid')).toBe('open');
    expect(r.controlsLocked).toBe(false);
    expect(actions).toEqual(expect.arrayContaining(['flicker', 'shake', 'bubbles', 'hint']));
    // The run clock starts when control is handed over.
    expect(r.runTime).toBeLessThan(0.2);
  });

  it('a restart at the start skips the prologue (lid open, controls free)', () => {
    const r = make({}, false);
    expect(door(r, 'tank-lid')).toBe('open');
    expect(r.controlsLocked).toBe(false);
  });

  it('the lid closes the tank until the prologue opens it', () => {
    const r = make();
    r.player.respawn({ x: 225, y: -16 });
    r.player.body.state = 'SWIMMING';
    r.player.body.velocity.y = -900;
    run(r, 0.4);
    expect(r.player.body.position.y).toBeGreaterThan(TANK.top);
  });

  it('the station mood follows the climb', () => {
    const r = make({}, false);
    const states: string[] = [];
    for (const y of [-300, -1000, -1900, -4900, -6100, -7900]) {
      place(r, { x: 225, y });
      run(r, 0.05);
      states.push(`${r.station.state}:${r.station.panel}`);
    }
    expect(states).toEqual([
      'NOMINAL:NOMINAL',
      'ANOMALY:ANOMALY',
      'WARNING:BREACH — SECTOR 1',
      'WARNING:PRESSURE SURGE',
      'WARNING:HIGH VOLTAGE',
      'ALARM:ALERT',
    ]);
  });

  it('the blackout covers its stretch of section 4 and the power comes back in red', () => {
    const r = make({}, false);
    place(r, { x: 225, y: LEVEL1_BLACKOUT_ZONE.bottom - 10 });
    run(r, 0.05);
    expect(r.blackout).toBe(true);
    expect(r.station.state).toBe('BLACKOUT');
    place(r, { x: 225, y: LEVEL1_BLACKOUT_ZONE.top - 10 });
    run(r, 0.05);
    expect(r.blackout).toBe(false);
    expect(r.station.state).toBe('ALARM');
  });

  it('lockdown: the shaft opens after a short beat and arms the chase', () => {
    const r = make({}, false);
    r.teleportToSection(3);
    expect(door(r, 'shaft-door')).toBe('closed');
    expect(r.chase!.armed).toBe(false);
    place(r, { x: 100, y: -9700 - 16 });
    run(r, 0.5);
    expect(r.station.state).toBe('LOCKDOWN');
    expect(door(r, 'shaft-door')).toBe('closed');
    run(r, 1.5);
    expect(door(r, 'shaft-door')).toBe('open');
    expect(r.chase!.armed).toBe(true);
  });

  it('the closed shaft door blocks the way up', () => {
    const r = make({}, false);
    r.teleportToSection(3);
    place(r, { x: 225, y: -10056 });
    r.player.body.state = 'SWIMMING';
    r.player.body.velocity.y = -900;
    run(r, 0.5);
    expect(r.player.body.position.y).toBeGreaterThan(SHAFT_DOOR_Y);
  });

  it('checkpoint 2 restores the lockdown: shaft open, chase armed, no blackout', () => {
    const r = make({}, false);
    place(r, { x: 225, y: LEVEL1_BLACKOUT_ZONE.bottom - 10 });
    run(r, 0.05);
    r.restartAtCheckpoint(2);
    expect(r.station.state).toBe('LOCKDOWN');
    expect(r.blackout).toBe(false);
    expect(door(r, 'shaft-door')).toBe('open');
    expect(r.chase!.armed).toBe(true);
    expect(r.chase!.state).toBe('idle');

    // Back at the start everything is reset.
    r.restartAtCheckpoint(0);
    expect(r.station.state).toBe('NOMINAL');
    expect(door(r, 'shaft-door')).toBe('closed');
    expect(r.chase!.armed).toBe(false);
  });

  it('finale: the valve throws the octopus out of the station, closes behind it and completes the level', () => {
    let completed = false;
    const types: ScriptAction['type'][] = [];
    const r = make({ complete: () => (completed = true), scriptAction: (a) => types.push(a.type) }, false);
    r.teleportToSection(4);
    const valve = LEVEL1.finish!;
    const hatch = LEVEL1.doors!.find((d) => d.id === 'valve-hatch')!.shape;
    // Into the valve from below (the end of the final jet).
    place(r, { x: 225, y: valve.y + valve.h + 40 });
    r.player.body.state = 'SWIMMING';
    r.player.body.velocity.y = -300;
    run(r, 0.3);
    expect(r.finished).toBe(true);
    expect(r.controlsLocked).toBe(true);

    let highest = Infinity;
    for (let t = 0; t < 1.5; t += C.FIXED_DT) {
      r.fixedUpdate(C.FIXED_DT);
      highest = Math.min(highest, r.player.body.position.y);
    }
    // Out through the hatch before it shuts.
    expect(highest).toBeLessThan(hatch.y - C.PLAYER_PHYSICS_R);
    run(r, 2);
    expect(door(r, 'valve')).toBe('closed');
    expect(door(r, 'valve-hatch')).toBe('closed');
    expect(r.player.body.position.y).toBeLessThan(hatch.y);
    expect(completed).toBe(true);
    expect(r.paused).toBe(true);
    expect(types).toEqual(expect.arrayContaining(['launchPlayer', 'zoom', 'fade', 'complete']));
    expect(r.station.state).toBe('PURGE');
  });
});
