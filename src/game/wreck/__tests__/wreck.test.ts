import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { RectShape } from '../../../physics/types';
import { GameplayRuntime, type FailReason } from '../../GameplayRuntime';
import { TRENCH_CONSTANTS as T } from '../../hazards/trenchConstants';
import type { LevelDef } from '../../level/LevelDef';
import { Isopod } from '../Isopod';
import { SwingHook } from '../SwingHook';
import { ValveWheel } from '../ValveWheel';
import { TrenchSystems } from '../../trench/TrenchSystems';
import { PhysicsWorld } from '../../../physics/PhysicsWorld';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });

describe('SwingHook', () => {
  it('swings symmetrically around the pivot and reports its speed', () => {
    const hook = new SwingHook('h', { pivot: { x: 200, y: 0 }, length: 150, amp: 30, period: 3 });
    expect(hook.shape.x).toBeCloseTo(200);
    expect(hook.shape.y).toBeCloseTo(150);
    // At the bottom of the swing it moves fastest, sideways.
    expect(hook.velocity.x).toBeGreaterThan(100);
    expect(Math.abs(hook.velocity.y)).toBeLessThan(1);
    let minX = Infinity;
    let maxX = -Infinity;
    for (let t = 0; t < 3; t += 1 / 60) {
      hook.update(1 / 60);
      minX = Math.min(minX, hook.shape.x);
      maxX = Math.max(maxX, hook.shape.x);
    }
    const reach = Math.sin((30 * Math.PI) / 180) * 150;
    expect(maxX - 200).toBeCloseTo(reach, 0);
    expect(200 - minX).toBeCloseTo(reach, 0);
  });

  it('reports the step as delta and goes back to its phase on reset', () => {
    const hook = new SwingHook('h', { pivot: { x: 200, y: 0 }, length: 150, amp: 30, period: 3, phase: 0.25 });
    const start = { ...hook.rest, x: hook.shape.x };
    hook.update(0.1);
    expect(hook.delta.x).not.toBe(0);
    hook.reset();
    expect(hook.shape.x).toBeCloseTo(start.x);
  });
});

describe('ValveWheel', () => {
  it('opens after enough holding on, kept between attempts', () => {
    const wheel = new ValveWheel({ id: 'v', x: 0, y: 0, door: 'd' });
    expect(wheel.turn(T.VALVE_HOLD_S * 0.6)).toBe(false);
    expect(wheel.turn(T.VALVE_HOLD_S * 0.5)).toBe(true);
    expect(wheel.opened).toBe(true);
    expect(wheel.turn(1)).toBe(false);
    wheel.reset();
    expect(wheel.progress).toBe(0);
  });
});

describe('Isopod', () => {
  it('crawls back and forth along its path and hurts on touch', () => {
    const iso = new Isopod('i', { a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, speed: 50 });
    expect(iso.collider.surface).toBe('HAZARD');
    iso.update(1);
    expect(iso.shape.x).toBeCloseTo(50);
    iso.update(2);
    expect(iso.shape.x).toBeCloseTo(50);
    expect(iso.heading).toBe(-1);
  });

  it('curls into a harmless slick ball, twitches, then unrolls', () => {
    const iso = new Isopod('i', { a: { x: 0, y: 0 }, b: { x: 100, y: 0 } });
    expect(iso.scare()).toBe(true);
    expect(iso.collider.surface).toBe('NON_STICKY');
    const x = iso.shape.x;
    iso.update(T.ISOPOD_CURL_S - T.ISOPOD_WAKE_S + 0.05);
    expect(iso.state).toBe('waking');
    expect(iso.shape.x).toBe(x);
    iso.update(T.ISOPOD_WAKE_S);
    expect(iso.state).toBe('crawl');
    expect(iso.collider.surface).toBe('HAZARD');
  });
});

describe('Isopod: stomp and flash (plan 09 §2)', () => {
  const trench = (): TrenchSystems => {
    const level: LevelDef = { ...wreckLevel(), isopods: [{ a: { x: 100, y: 0 }, b: { x: 300, y: 0 }, speed: 50, phase: 0.25 }] };
    return new TrenchSystems(level, 1, new PhysicsWorld());
  };

  it('a landing on its back stuns it and bounces the hero, without a hit', () => {
    const t = trench();
    const iso = t.isopods[0];
    const pos = { x: iso.shape.x, y: iso.shape.y - (C.PLAYER_PHYSICS_R + T.ISOPOD_R) };
    const bounce = t.tryStomp(pos, { x: 0, y: 400 }, C.PLAYER_PHYSICS_R);
    expect(bounce).not.toBeNull();
    expect(bounce!.y).toBeLessThan(0);
    expect(iso.state).toBe('curled');
    expect(iso.collider.surface).toBe('NON_STICKY');
  });

  it('a touch from the side or a slow drift onto it is no stomp', () => {
    const t = trench();
    const iso = t.isopods[0];
    const side = { x: iso.shape.x - (C.PLAYER_PHYSICS_R + T.ISOPOD_R), y: iso.shape.y };
    expect(t.tryStomp(side, { x: 400, y: 0 }, C.PLAYER_PHYSICS_R)).toBeNull();
    const above = { x: iso.shape.x, y: iso.shape.y - (C.PLAYER_PHYSICS_R + T.ISOPOD_R) };
    expect(t.tryStomp(above, { x: 0, y: 40 }, C.PLAYER_PHYSICS_R)).toBeNull();
    expect(iso.state).toBe('crawl');
  });

  it('an ink flash turns it away from the light and it hurries off', () => {
    const t = trench();
    const iso = t.isopods[0];
    expect(iso.heading).toBe(1);
    t.onLaunch({ x: iso.shape.x + 60, y: iso.shape.y - 20 });
    expect(iso.state).toBe('crawl');
    expect(iso.heading).toBe(-1);
    const x = iso.shape.x;
    t.update(0.5, 0.5, { x: 0, y: 0 });
    expect(iso.shape.x).toBeLessThan(x - 50 * 0.5 * 1.5);
  });
});

/** A floor, a hatch door above it opened by a valve wheel, a hook, a checkpoint above the hatch. */
function wreckLevel(): LevelDef {
  return {
    floorY: 60,
    topY: -2000,
    solids: [{ shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' }, { shape: rect(150, -900, 150, 20), surface: 'SAFE_STICKY' }],
    doors: [{ id: 'hatch', shape: rect(0, -500, 450, 20), surface: 'SAFE_STICKY' }],
    valves: [{ id: 'v1', x: 60, y: -17 - T.VALVE_R, door: 'hatch' }],
    hooks: [{ id: 'hook', pivot: { x: 300, y: -400 }, length: 200, amp: 30, period: 3 }],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    sections: [{ id: 'a', bottom: 0, top: -2000, spawn: { x: 225, y: -16 }, spawnNormal: UP }],
    checkpoints: [
      { id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 },
      { id: 'cp1', spawn: { x: 225, y: -916 }, spawnNormal: UP, activateY: -900 },
    ],
    depth: [
      { y: 0, meters: 2000 },
      { y: -2000, meters: 1900 },
    ],
    shrimpRespawnS: null,
    script: [{ id: 'collapse', when: { kind: 'start' }, steps: [{ type: 'timer', seconds: 2 }] }],
  };
}

function makeRuntime(onFail?: (r: FailReason) => void) {
  const runtime = new GameplayRuntime(wreckLevel(), {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 160,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    failDelayS: 0.5,
    events: { fail: onFail },
  });
  return runtime;
}

const steps = (r: GameplayRuntime, s: number) => {
  for (let t = 0; t < s; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
};

describe('wreck mechanics in the runtime', () => {
  it('holding on to the valve wheel opens the hatch; a restart above keeps it open', () => {
    const r = makeRuntime();
    r.respawn();
    const hatch = r.doors.get('hatch')!;
    expect(hatch.enabled).toBe(true);
    // Drop the hero onto the wheel.
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = 60;
    body.position.y = -17 - 2 * T.VALVE_R - 20;
    body.velocity.x = 0;
    body.velocity.y = 200;
    steps(r, 1.5);
    expect(r.valves[0].opened).toBe(true);
    expect(hatch.enabled).toBe(false);
    r.restartAtCheckpoint(1);
    expect(hatch.enabled).toBe(false);
    r.restartAtCheckpoint(0);
    expect(hatch.enabled).toBe(true);
  });

  it('the hook carries the attached hero and adds its swing to a shot', () => {
    const r = makeRuntime();
    r.respawn();
    const hook = r.hooks[0];
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = hook.shape.x;
    body.position.y = hook.shape.y - T.HOOK_R - C.PLAYER_PHYSICS_R - 4;
    body.velocity.x = 0;
    body.velocity.y = 100;
    steps(r, 0.1);
    expect(body.state).toBe('ATTACHED');
    const offset = body.position.x - hook.shape.x;
    steps(r, 0.5);
    expect(body.position.x - hook.shape.x).toBeCloseTo(offset, 3);
  });

  it('the script countdown fails the run when it runs out', () => {
    const reasons: FailReason[] = [];
    const r = makeRuntime((reason) => reasons.push(reason));
    r.respawn({ intro: true });
    steps(r, 1.5);
    expect(reasons).toEqual([]);
    expect(r.timer?.left).toBeGreaterThan(0);
    steps(r, 1);
    expect(reasons).toEqual(['timeout']);
  });
});
