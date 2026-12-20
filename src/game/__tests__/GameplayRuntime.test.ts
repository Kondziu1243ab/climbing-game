import { describe, expect, it } from 'vitest';
import { TimeController } from '../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { RectShape, Vec2 } from '../../physics/types';
import { GameplayRuntime, type RuntimeEvents } from '../GameplayRuntime';
import type { LevelDef } from '../level/LevelDef';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });
const FINISH = rect(150, -1500, 150, 20);

/** Floor at y = 0, a ledge at y = -800 (checkpoint), a finish ledge at -1500, a hazard strip and a shrimp. */
function testLevel(): LevelDef {
  return {
    floorY: 60,
    topY: -2000,
    finish: FINISH,
    solids: [
      { shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' },
      { shape: rect(150, -800, 150, 20), surface: 'SAFE_STICKY' },
      { shape: FINISH, surface: 'SAFE_STICKY' },
      { shape: rect(0, -400, 60, 20), surface: 'HAZARD' },
    ],
    zones: [],
    enemies: [{ path: { kind: 'line', from: { x: 100, y: -1200 }, to: { x: 350, y: -1200 }, speed: 100 } }],
    pulsing: [{ shape: rect(0, -1000, 450, 10), timing: { warning: 0.5, active: 0.5, off: 1 } }],
    shrimps: [{ x: 225, y: -300 }],
    sections: [
      { id: 'a', bottom: 0, top: -800, spawn: { x: 225, y: -16 }, spawnNormal: UP },
      { id: 'b', bottom: -800, top: -2000, spawn: { x: 225, y: -816 }, spawnNormal: UP },
    ],
    checkpoints: [
      { id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 },
      { id: 'cp1', spawn: { x: 225, y: -816 }, spawnNormal: UP, activateY: -800 },
    ],
    depth: [
      { y: 0, meters: 3000 },
      { y: -2000, meters: 2800 },
    ],
    shrimpRespawnS: null,
  };
}

function makeRuntime(events: RuntimeEvents = {}, pull: { value: Vec2 | null } = { value: null }) {
  const runtime = new GameplayRuntime(testLevel(), {
    time: new TimeController(),
    getPull: () => pull.value,
    getMaxDrag: () => 160,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    failDelayS: 0.5,
    events,
  });
  runtime.respawn();
  return runtime;
}

function steps(runtime: GameplayRuntime, seconds: number): void {
  for (let t = 0; t < seconds; t += C.FIXED_DT) runtime.fixedUpdate(C.FIXED_DT);
}

describe('GameplayRuntime', () => {
  it('spawns attached at the first checkpoint and reports the depth', () => {
    const runtime = makeRuntime();
    expect(runtime.player.state).toBe('ATTACHED');
    expect(runtime.player.body.position).toEqual({ x: 225, y: -16 });
    expect(runtime.depthMeters).toBeCloseTo(3000 - (16 / 2000) * 200);
  });

  it('applies a queued release on the next step and reports the launch', () => {
    let launches = 0;
    const runtime = makeRuntime({ launch: () => launches++ });
    runtime.queueRelease({ x: 0, y: -150 }); // pull = launch direction (dragStart − dragCurrent): up
    expect(runtime.player.state).toBe('ATTACHED');
    runtime.fixedUpdate(C.FIXED_DT);
    expect(launches).toBe(1);
    expect(runtime.player.state).toBe('SWIMMING');
    expect(runtime.player.body.velocity.y).toBeLessThan(0);
  });

  it('ignores releases while controls are locked (cutscenes)', () => {
    const runtime = makeRuntime();
    runtime.controlsLocked = true;
    runtime.queueRelease({ x: 0, y: -150 });
    runtime.fixedUpdate(C.FIXED_DT);
    expect(runtime.player.state).toBe('ATTACHED');
    expect(runtime.aimPreview()).toBeNull();
  });

  it('activates a checkpoint when the player attaches above it', () => {
    const activated: number[] = [];
    const runtime = makeRuntime({ checkpoint: (i) => activated.push(i) });
    runtime.player.respawn({ x: 225, y: -830 }, UP);
    runtime.player.body.state = 'SWIMMING';
    steps(runtime, 0.5);
    expect(runtime.player.state).toBe('ATTACHED');
    expect(activated).toEqual([1]);
    expect(runtime.checkpoints.index).toBe(1);
  });

  it('on losing all HP: fails once, then restarts from the active checkpoint with entities reset', () => {
    const fails: string[] = [];
    let respawns = 0;
    let enemyXAtRespawn = Number.NaN;
    let runtimeRef: GameplayRuntime | null = null;
    const runtime = makeRuntime({
      fail: (r) => fails.push(r),
      respawn: () => {
        respawns++;
        if (runtimeRef) enemyXAtRespawn = runtimeRef.enemies[0].shape.x;
      },
    });
    runtimeRef = runtime;
    respawns = 0;
    runtime.checkpoints.activate(1);

    // Eat the shrimp and move the hazards, then lose all HP.
    runtime.shrimps[0].collect();
    steps(runtime, 0.7);
    const enemyX = runtime.enemies[0].shape.x;
    expect(enemyX).not.toBe(100);
    runtime.player.hp = 0;
    runtime.fixedUpdate(C.FIXED_DT);
    runtime.fixedUpdate(C.FIXED_DT);
    expect(fails).toEqual(['no-hp']);
    expect(runtime.isFailing).toBe(true);

    steps(runtime, 0.52);
    expect(respawns).toBe(1);
    expect(runtime.isFailing).toBe(false);
    expect(runtime.player.hp).toBe(3);
    expect(runtime.player.ink).toBe(C.INK_MAX);
    expect(runtime.player.body.position).toEqual({ x: 225, y: -816 });
    expect(runtime.shrimps[0].collected).toBe(false);
    expect(enemyXAtRespawn).toBe(100);
    expect(runtime.pulsing[0].phase).toBe('warning');
  });

  it('eaten shrimps stay eaten until a restart when shrimpRespawnS is null', () => {
    const runtime = makeRuntime();
    runtime.shrimps[0].collect();
    steps(runtime, 10);
    expect(runtime.shrimps[0].collected).toBe(true);
  });

  it('a hazard hit costs one HP and triggers a hitstop', () => {
    let hits = 0;
    const runtime = makeRuntime({ hit: () => hits++ });
    runtime.player.respawn({ x: 30, y: -395 }, UP);
    runtime.player.body.state = 'SWIMMING';
    runtime.fixedUpdate(C.FIXED_DT);
    expect(hits).toBe(1);
    expect(runtime.player.hp).toBe(2);
  });

  it('reports the finish once when attaching to the finish ledge', () => {
    let finishes = 0;
    const runtime = makeRuntime({ finish: () => finishes++ });
    runtime.player.respawn({ x: 225, y: -1530 }, UP);
    runtime.player.body.state = 'SWIMMING';
    steps(runtime, 0.5);
    expect(finishes).toBe(1);
    expect(runtime.finished).toBe(true);
    const time = runtime.runTime;
    steps(runtime, 0.5);
    expect(runtime.runTime).toBe(time);
  });

  it('teleportToSection restarts at the section spawn and keeps it as a temporary checkpoint', () => {
    const runtime = makeRuntime();
    runtime.teleportToSection(1);
    expect(runtime.player.body.position).toEqual({ x: 225, y: -816 });
    expect(runtime.sectionIndex).toBe(1);
    runtime.respawn();
    expect(runtime.player.body.position).toEqual({ x: 225, y: -816 });
  });

  it('the run clock stops while the world is paused (tips, pause) or the controls are locked (turn the phone)', () => {
    const runtime = makeRuntime();
    steps(runtime, 1);
    expect(runtime.runTime).toBeGreaterThan(0.9);
    const afterPlay = runtime.runTime;
    runtime.paused = true;
    steps(runtime, 2);
    expect(runtime.runTime).toBe(afterPlay);
    runtime.paused = false;
    runtime.controlsLocked = true;
    steps(runtime, 2);
    expect(runtime.runTime).toBe(afterPlay);
    runtime.controlsLocked = false;
    steps(runtime, 1);
    expect(runtime.runTime).toBeGreaterThan(afterPlay + 0.9);
  });

  it('deaths and restarts keep the run a full run; only jumping ahead does not', () => {
    const runtime = makeRuntime();
    runtime.respawn();
    expect(runtime.restarts).toBe(1);
    expect(runtime.skippedAhead).toBe(false);
    runtime.teleportToSection(1);
    expect(runtime.skippedAhead).toBe(true);
    runtime.resetRun();
    expect(runtime.skippedAhead).toBe(false);
  });
});
