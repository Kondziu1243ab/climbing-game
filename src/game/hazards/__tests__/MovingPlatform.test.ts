import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { RectShape } from '../../../physics/types';
import { GameplayRuntime } from '../../GameplayRuntime';
import type { LevelDef } from '../../level/LevelDef';
import { validateLevel } from '../../level/levelValidation';
import { MIN_PLATFORM_DWELL_S, MovingPlatform, PLATFORM_TELEGRAPH_S, type MovingPlatformDef } from '../MovingPlatform';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });
const DT = C.FIXED_DT;

const shuttleDef: MovingPlatformDef = { kind: 'shuttle', from: { x: 100, y: -300 }, to: { x: 300, y: -300 }, w: 80, h: 16, travel: 2, dwell: 1.5 };

function run(platform: MovingPlatform, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) platform.update(DT);
}

describe('MovingPlatform: shuttle', () => {
  it('stands at A, rides to B, stands there and rides back', () => {
    const p = new MovingPlatform('p', shuttleDef);
    expect(p.shape.x).toBe(100);
    expect(p.phase).toBe('dwell');
    run(p, 1.5 + 1); // dwell at A, half of the ride
    expect(p.moving).toBe(true);
    expect(p.shape.x).toBeGreaterThan(190);
    expect(p.shape.x).toBeLessThan(210);
    run(p, 1.1); // end of the ride
    expect(p.shape.x).toBeCloseTo(300, 0);
    expect(p.moving).toBe(false);
    run(p, 1.5 + 2.1); // dwell at B and the ride back
    expect(p.shape.x).toBeCloseTo(100, 0);
  });

  it('trembles (telegraph) shortly before every ride, never while riding', () => {
    const p = new MovingPlatform('p', shuttleDef);
    run(p, 1.5 - PLATFORM_TELEGRAPH_S / 2);
    expect(p.phase).toBe('telegraph');
    expect(p.telegraphProgress).toBeGreaterThan(0.3);
    run(p, PLATFORM_TELEGRAPH_S / 2 + 0.5);
    expect(p.phase).toBe('ride');
    expect(p.telegraphProgress).toBe(0);
  });

  it('reports the position change of every step (the runtime carries the player by it)', () => {
    const p = new MovingPlatform('p', shuttleDef);
    run(p, 1.5);
    let sum = 0;
    for (let t = 0; t < 2.01; t += DT) {
      const before = p.shape.x;
      p.update(DT);
      expect(p.delta.x).toBeCloseTo(p.shape.x - before, 9);
      sum += p.delta.x;
    }
    expect(sum).toBeCloseTo(200, 0);
  });

  it('honours the start offset and resets to it', () => {
    const p = new MovingPlatform('p', { ...shuttleDef, offset: 1.5 + 1 });
    expect(p.shape.x).toBeGreaterThan(190);
    expect(p.shape.x).toBeLessThan(210);
    run(p, 3);
    p.reset();
    expect(p.shape.x).toBeGreaterThan(190);
    expect(p.shape.x).toBeLessThan(210);
    expect(p.delta).toEqual({ x: 0, y: 0 });
  });

  it('keeps dwell and ride readable on the fastest difficulty', () => {
    const p = new MovingPlatform('p', { ...shuttleDef, dwell: 1, travel: 1.2 }, 3);
    run(p, MIN_PLATFORM_DWELL_S - 0.05);
    expect(p.shape.x).toBe(100); // still standing
  });
});

describe('MovingPlatform: lift', () => {
  const liftDef: MovingPlatformDef = { id: 'lift', kind: 'lift', from: { x: 100, y: -100 }, to: { x: 100, y: -900 }, w: 120, h: 16, travel: 3 };

  it('waits until started, rides once and stays at the top', () => {
    const p = new MovingPlatform('lift', liftDef);
    run(p, 5);
    expect(p.shape.y).toBe(-100);
    p.start();
    run(p, 1.5);
    expect(p.moving).toBe(true);
    run(p, 2);
    expect(p.shape.y).toBeCloseTo(-900, 0);
    expect(p.moving).toBe(false);
    run(p, 5);
    expect(p.shape.y).toBeCloseTo(-900, 0);
  });

  it('can jump to the end at once and back to the start on reset', () => {
    const p = new MovingPlatform('lift', liftDef);
    p.finishRide();
    expect(p.shape.y).toBe(-900);
    p.reset();
    expect(p.shape.y).toBe(-100);
  });
});

function levelWith(platforms: MovingPlatformDef[]): LevelDef {
  return {
    floorY: 60,
    topY: -2000,
    solids: [
      { shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' },
      { shape: rect(-40, -2000, 40, 2000), surface: 'SAFE_STICKY' },
      { shape: rect(450, -2000, 40, 2000), surface: 'SAFE_STICKY' },
    ],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    sections: [{ id: 'a', bottom: 0, top: -2000, spawn: { x: 225, y: -16 }, spawnNormal: UP }],
    checkpoints: [{ id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 }],
    depth: [
      { y: 0, meters: 3000 },
      { y: -2000, meters: 2800 },
    ],
    shrimpRespawnS: null,
    platforms,
  };
}

function runtimeFor(def: LevelDef): GameplayRuntime {
  const runtime = new GameplayRuntime(def, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 160,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    failDelayS: 0.5,
    events: {},
  });
  runtime.respawn();
  return runtime;
}

describe('GameplayRuntime: platforms', () => {
  const lift: MovingPlatformDef = { id: 'lift', kind: 'lift', from: { x: 100, y: -200 }, to: { x: 300, y: -200 }, w: 100, h: 16, travel: 2 };

  it('carries an attached player along and lets go at the end of the ride', () => {
    const runtime = runtimeFor(levelWith([lift]));
    const body = runtime.player.body;
    // Drop the player onto the platform from above.
    body.position.x = 150;
    body.position.y = -200 - C.PLAYER_PHYSICS_R - 6;
    body.state = 'SWIMMING';
    body.velocity.x = 0;
    body.velocity.y = 60;
    body.canAttach = true;
    for (let i = 0; i < 120 && runtime.player.state !== 'ATTACHED'; i++) runtime.fixedUpdate(DT);
    expect(runtime.player.state).toBe('ATTACHED');
    const startX = body.position.x;

    expect(runtime.startPlatform('lift')).toBe(true);
    for (let t = 0; t < 2.3; t += DT) runtime.fixedUpdate(DT);
    expect(runtime.player.state).toBe('ATTACHED');
    expect(body.position.x - startX).toBeCloseTo(200, 0);
    expect(runtime.platforms[0].shape.x).toBeCloseTo(300, 0);
  });

  it('does not carry a player who is attached to something else', () => {
    const runtime = runtimeFor(levelWith([lift]));
    const x = runtime.player.body.position.x;
    runtime.startPlatform('lift');
    for (let t = 0; t < 2.3; t += DT) runtime.fixedUpdate(DT);
    expect(runtime.player.body.position.x).toBe(x);
  });

  it('puts platforms back at their start on restart', () => {
    const runtime = runtimeFor(levelWith([lift]));
    runtime.startPlatform('lift');
    for (let t = 0; t < 2.3; t += DT) runtime.fixedUpdate(DT);
    runtime.respawn();
    expect(runtime.platforms[0].shape.x).toBe(100);
  });

  it('returns false for an unknown platform id', () => {
    expect(runtimeFor(levelWith([lift])).startPlatform('nope')).toBe(false);
  });
});

describe('validateLevel: platforms', () => {
  it('accepts a clear track', () => {
    expect(validateLevel(levelWith([shuttleDef]))).toEqual([]);
  });

  it('rejects a track that runs into a wall, a short dwell, a lift without an id and duplicate ids', () => {
    const wall: MovingPlatformDef = { ...shuttleDef, from: { x: 100, y: -300 }, to: { x: 440, y: -300 } };
    expect(validateLevel(levelWith([wall])).join()).toMatch(/runs into a solid/);
    expect(validateLevel(levelWith([{ ...shuttleDef, dwell: 0.3 }])).join()).toMatch(/dwell shorter/);
    expect(validateLevel(levelWith([{ ...shuttleDef, kind: 'lift' }])).join()).toMatch(/needs an id/);
    const twin: MovingPlatformDef = { ...shuttleDef, id: 'a' };
    expect(validateLevel(levelWith([twin, { ...twin, from: { x: 100, y: -600 }, to: { x: 300, y: -600 } }])).join()).toMatch(/duplicate id/);
  });
});

describe('script action: platform (lift)', () => {
  const lift: MovingPlatformDef = { id: 'lift', kind: 'lift', from: { x: 100, y: -200 }, to: { x: 100, y: -600 }, w: 120, h: 16, travel: 2 };

  function liftLevel(): LevelDef {
    const def = levelWith([lift]);
    return {
      ...def,
      script: [{ id: 'ride', when: { kind: 'enter', rect: { kind: 'rect', x: 100, y: -230, w: 120, h: 30 } }, steps: [{ type: 'platform', id: 'lift' }] }],
    };
  }

  it('starts the lift when the trigger fires and carries the rider up', () => {
    const runtime = runtimeFor(liftLevel());
    const body = runtime.player.body;
    body.position.x = 160;
    body.position.y = -200 - C.PLAYER_PHYSICS_R - 6;
    body.state = 'SWIMMING';
    body.velocity.x = 0;
    body.velocity.y = 60;
    body.canAttach = true;
    for (let t = 0; t < 4; t += DT) runtime.fixedUpdate(DT);
    expect(runtime.platforms[0].shape.y).toBeCloseTo(-600, 0);
    expect(runtime.player.state).toBe('ATTACHED');
    expect(body.position.y).toBeCloseTo(-600 - C.PLAYER_PHYSICS_R, 0);
  });

  it('a restart past the ride finds the lift at its end', () => {
    const def = liftLevel();
    def.checkpoints = [
      { id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 },
      { id: 'top', spawn: { x: 160, y: -600 - C.PLAYER_PHYSICS_R }, spawnNormal: UP, activateY: -590 },
    ];
    const runtime = runtimeFor(def);
    runtime.teleportToSection(0);
    runtime.checkpoints.setCustom({ spawn: def.checkpoints[1].spawn, spawnNormal: UP });
    runtime.respawn();
    expect(runtime.platforms[0].shape.y).toBe(-600);
  });

  it('validation rejects a script that starts an unknown lift', () => {
    const def = liftLevel();
    def.script = [{ id: 'x', when: { kind: 'above', y: -300 }, steps: [{ type: 'platform', id: 'nope' }] }];
    expect(validateLevel(def).join()).toMatch(/unknown lift/);
  });
});

describe('MovingPlatform: idle shuttle (called with a sensor)', () => {
  const idleDef: MovingPlatformDef = { id: 'call', kind: 'shuttle', idle: true, from: { x: 100, y: -100 }, to: { x: 100, y: -600 }, w: 100, h: 16, travel: 2, dwell: 1 };

  it('stands at A until started, then runs back and forth for good', () => {
    const p = new MovingPlatform('p', idleDef);
    run(p, 10);
    expect(p.shape.y).toBe(-100);
    expect(p.running).toBe(false);
    p.start();
    expect(p.running).toBe(true);
    run(p, 1 + 2.05); // dwell at A, the ride up
    expect(p.shape.y).toBeCloseTo(-600, 0);
    run(p, 1 + 2.05); // and back down: it never strands anyone at the top
    expect(p.shape.y).toBeCloseTo(-100, 0);
  });

  it('powers down again on a reset, and a restart past the call powers it up at once', () => {
    const p = new MovingPlatform('p', idleDef);
    p.start();
    run(p, 2);
    p.reset();
    expect(p.running).toBe(false);
    expect(p.shape.y).toBe(-100);
    p.finishRide();
    expect(p.running).toBe(true);
  });

  it('may be started by the script (validation accepts it like a lift)', () => {
    const level = levelWith([idleDef]);
    level.script = [{ id: 'go', when: { kind: 'above', y: -50 }, steps: [{ type: 'platform', id: 'call' }] }];
    expect(validateLevel(level).filter((p) => p.includes('lift'))).toEqual([]);
  });
});
