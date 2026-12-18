import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime, type RuntimeEvents } from '../../../../game/GameplayRuntime';
import type { ScriptAction } from '../../../../game/script/LevelScript';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import type { Vec2 } from '../../../../physics/types';
import { AIRLOCK, HALL_GROUP, LAB_GROUP, LEVEL1_BLACKOUT_ZONE, SHAFT_DOOR_Y, TANK, Y } from '../level1Map';
import { POCKET_LIFT } from '../level1Extensions';
import { LEVEL1_BACKDROP } from '../level1Backdrop';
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
  it('every scientist the script directs stands in an observation window', () => {
    const cast = new Set(LEVEL1_BACKDROP.windows.flatMap((w) => w.scientists.map((s) => s.id)));
    const directed = LEVEL1.script!.flatMap((t) => t.steps).flatMap((s) => (s.type === 'scientist' ? [s.id] : []));
    expect(directed).toContain('hall-operator');
    for (const id of directed) expect(cast).toContain(id);
  });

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
    for (const y of [-300, -1000, -1900, -4900, -6100, -10300].map(Y)) {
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
    r.teleportToSection(4);
    expect(door(r, 'shaft-door')).toBe('closed');
    expect(r.chase!.armed).toBe(false);
    place(r, { x: 100, y: Y(-12100) - 16 });
    run(r, 0.5);
    expect(r.station.state).toBe('LOCKDOWN');
    expect(door(r, 'shaft-door')).toBe('closed');
    run(r, 1.5);
    expect(door(r, 'shaft-door')).toBe('open');
    expect(r.chase!.armed).toBe(true);
  });

  it('the closed shaft door blocks the way up', () => {
    const r = make({}, false);
    r.teleportToSection(4);
    place(r, { x: 225, y: Y(-12456) });
    r.player.body.state = 'SWIMMING';
    r.player.body.velocity.y = -900;
    run(r, 0.5);
    expect(r.player.body.position.y).toBeGreaterThan(SHAFT_DOOR_Y);
  });

  it('checkpoint 2 restores the lockdown: shaft open, chase armed, no blackout', () => {
    const r = make({}, false);
    place(r, { x: 225, y: LEVEL1_BLACKOUT_ZONE.bottom - 10 });
    run(r, 0.05);
    r.restartAtCheckpoint(LEVEL1.checkpoints.length - 1);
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
    r.teleportToSection(5);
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
    // The outro plays before the summary.
    expect(completed).toBe(false);
    run(r, 1.5);
    expect(completed).toBe(true);
    expect(r.paused).toBe(true);
    expect(types).toEqual(expect.arrayContaining(['launchPlayer', 'zoom', 'outro', 'complete']));
    expect(r.station.state).toBe('PURGE');
  });

  describe('restarts (plan 03, L12)', () => {
    /** The lasting look of the level, as the scene sees it through script actions. */
    function snapshot(r: GameplayRuntime, log: [ScriptAction, boolean][]) {
      const scientists: Record<string, string> = {};
      let zoom = 1;
      for (const [a] of log) {
        if (a.type === 'scientist') scientists[a.id] = a.reaction;
        if (a.type === 'zoom') zoom = a.to;
      }
      const doors = Object.fromEntries([...r.doors.keys()].map((id) => [id, door(r, id)]));
      return { station: r.station.state, blackout: r.blackout, controls: r.controlsLocked, doors, scientists, zoom };
    }

    for (const [index, cp] of LEVEL1.checkpoints.entries()) {
      it(`checkpoint "${cp.id}" restores the look of the climb at once, without effects`, () => {
        const replay: [ScriptAction, boolean][] = [];
        const restarted = make({ scriptAction: (a, instant) => replay.push([a, instant]) }, false);
        replay.length = 0;
        restarted.restartAtCheckpoint(index);
        // Only lasting actions, all applied instantly (no transitions, no sounds, no shakes).
        for (const [a, instant] of replay) {
          expect(instant).toBe(true);
          expect(['shake', 'flicker', 'bubbles', 'beat', 'sfx', 'fade', 'outro', 'complete', 'hint', 'tip']).not.toContain(a.type);
        }

        // The same stretch climbed: every trigger on the way fires and its cutscene plays out.
        const climb: [ScriptAction, boolean][] = [];
        const climbed = make({ scriptAction: (a, instant) => climb.push([a, instant]) }, false);
        const script = climbed.script!;
        // About 200 px/s: cutscenes on the way finish in the order a player meets them.
        for (let y = 0; y >= cp.spawn.y; y -= 10) {
          for (let x = 0; x <= C.WORLD_WIDTH; x += 15) script.update(x === 0 ? 0.05 : 0, { x, y });
        }
        for (let t = 0; t < 30; t += 0.1) script.update(0.1, cp.spawn);

        expect(snapshot(restarted, replay)).toEqual(snapshot(climbed, climb));
      });
    }
  });

  describe('extension: group sensors, airlock and machine hall', () => {
    const groupNets = (r: GameplayRuntime, group: string) => r.nets.filter((n) => n.def.group === group);
    const suction = (r: GameplayRuntime) => r.physics.forceZones.find((z) => z.kind === 'directional')!;

    it('a shot from the shelf beside the lab sensor shuts all its arms down until a restart', () => {
      const r = make({}, false);
      r.teleportToSection(1);
      place(r, { x: 40, y: Y(-3230) - C.PLAYER_PHYSICS_R });
      expect(groupNets(r, LAB_GROUP)).toHaveLength(3);
      r.queueRelease({ x: 60, y: -120 });
      run(r, 0.1);
      expect(r.isGroupOffline(LAB_GROUP)).toBe(true);
      expect(groupNets(r, LAB_GROUP).every((n) => n.offline && !n.armed)).toBe(true);
      // Other nets are not affected.
      expect(r.nets.filter((n) => n.def.group !== LAB_GROUP).some((n) => n.offline)).toBe(false);
      r.restartAtCheckpoint(0);
      expect(r.isGroupOffline(LAB_GROUP)).toBe(false);
      expect(groupNets(r, LAB_GROUP).some((n) => n.offline)).toBe(false);
    });

    it('the hall sensor switches off every hall arm and the suction current', () => {
      let tripped = 0;
      const r = make({ sensorTripped: () => tripped++ }, false);
      r.teleportToSection(3);
      const probe = { x: 225, y: Y(-9000) };
      expect(suction(r).kind === 'directional' && suction(r).contains(probe)).toBe(true);
      const sensor = r.sensors.find((s) => s.group === HALL_GROUP)!;
      r.tripSensor(sensor);
      r.tripSensor(sensor);
      expect(tripped).toBe(1);
      expect(groupNets(r, HALL_GROUP).length).toBeGreaterThanOrEqual(8);
      expect(groupNets(r, HALL_GROUP).every((n) => n.offline)).toBe(true);
      expect(suction(r).kind === 'directional' && suction(r).contains(probe)).toBe(false);
    });

    it('shorting the hall sensor plays the operator scene once; a restart puts him back at his post', () => {
      const seen: string[] = [];
      const r = make({ scriptAction: (a, instant) => a.type === 'scientist' && seen.push(`${a.id}:${a.reaction}:${instant}`) }, false);
      r.teleportToSection(3);
      run(r, 0.1);
      expect(seen.filter((x) => x.startsWith('hall-operator'))).toEqual([]);
      const sensor = r.sensors.find((s) => s.group === HALL_GROUP)!;
      r.tripSensor(sensor);
      run(r, 0.5);
      expect(seen.filter((x) => x.startsWith('hall-operator'))).toEqual(['hall-operator:slamConsole:false']);
      // The hall's own sensor only: the lab sensor does not wake the operator.
      expect(LEVEL1.script!.find((t) => t.id === 'hall-operator')!.when).toEqual({ kind: 'signal', name: `sensor:${HALL_GROUP}` });
      // A restart re-arms the machines (sensor reset) and does not replay the scene.
      r.teleportToSection(3);
      run(r, 0.5);
      expect(seen.filter((x) => x.startsWith('hall-operator'))).toHaveLength(1);
      expect(sensor.tripped).toBe(false);
    });

    it('the airlock shuts behind the player and opens into the hall with the camera pulled back', () => {
      const zooms: number[] = [];
      const r = make({ scriptAction: (a) => a.type === 'zoom' && zooms.push(a.to) }, false);
      r.teleportToSection(2);
      expect(door(r, 'airlock-low')).toBe('open');
      expect(door(r, 'airlock-high')).toBe('closed');
      place(r, { x: 120, y: AIRLOCK.bottom + 30 });
      r.player.body.state = 'SWIMMING';
      r.player.body.velocity.y = -500;
      run(r, 0.2);
      expect(r.controlsLocked).toBe(true);
      expect(door(r, 'airlock-low')).toBe('closed');
      expect(door(r, 'airlock-high')).toBe('closed');
      // The player is inside, above the closed lower door.
      expect(r.player.body.position.y).toBeLessThan(AIRLOCK.bottom);
      run(r, 1.8);
      expect(door(r, 'airlock-high')).toBe('open');
      expect(r.controlsLocked).toBe(false);
      expect(zooms.at(-1)).toBeLessThan(0.8);
    });

    it('restarting at the airlock checkpoint finds the airlock cycled; past the hall the zoom is back to 1', () => {
      const zooms: number[] = [];
      const r = make({ scriptAction: (a) => a.type === 'zoom' && zooms.push(a.to) }, false);
      r.restartAtCheckpoint(LEVEL1.checkpoints.findIndex((c) => c.id === 'cp-airlock'));
      expect(door(r, 'airlock-low')).toBe('closed');
      expect(door(r, 'airlock-high')).toBe('open');
      expect(r.controlsLocked).toBe(false);
      expect(zooms.at(-1)).toBeLessThan(0.8);
      r.restartAtCheckpoint(LEVEL1.checkpoints.findIndex((c) => c.id === 'cp-after-hall'));
      expect(zooms.at(-1)).toBe(1);
    });
  });

  describe('plan 05: the powered-down lift in the safe pocket', () => {
    it('stands still until its sensor is shorted, then runs; a restart powers it down again', () => {
      const r = make({}, false);
      const lift = r.platforms.find((p) => p.id === POCKET_LIFT.id)!;
      place(r, { x: 110, y: POCKET_LIFT.sensor.y + 24 });
      run(r, 2);
      expect(lift.running).toBe(false);
      r.tripSensor(r.sensors.find((s) => s.group === POCKET_LIFT.group)!);
      run(r, 0.3);
      expect(lift.running).toBe(false); // the click first, the lift a moment later
      run(r, 0.5);
      expect(lift.running).toBe(true);
      r.restartAtCheckpoint(LEVEL1.checkpoints.findIndex((c) => c.id === 'cp-after-hall'));
      expect(lift.running).toBe(false);
    });
  });
});
