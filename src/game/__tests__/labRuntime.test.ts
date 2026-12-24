import { describe, expect, it } from 'vitest';
import { TimeController } from '../../engine/TimeController';
import { LAB_CONSTANTS as L } from '../hazards/labConstants';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { RectShape, Vec2 } from '../../physics/types';
import { GameplayRuntime, type RuntimeEvents } from '../GameplayRuntime';
import type { LevelDef } from '../level/LevelDef';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });

function level(extra: Partial<LevelDef>): LevelDef {
  return {
    floorY: 60,
    topY: -4000,
    solids: [
      { shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' },
      { shape: rect(-40, -4000, 40, 4000), surface: 'SAFE_STICKY' },
      { shape: rect(450, -4000, 40, 4000), surface: 'SAFE_STICKY' },
    ],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    sections: [{ id: 'a', bottom: 0, top: -4000, spawn: { x: 225, y: -16 }, spawnNormal: UP }],
    checkpoints: [{ id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 }],
    depth: [
      { y: 0, meters: 3000 },
      { y: -4000, meters: 2600 },
    ],
    shrimpRespawnS: null,
    ...extra,
  };
}

function runtimeFor(def: LevelDef, events: RuntimeEvents = {}, time = new TimeController()) {
  const pull: { value: Vec2 | null } = { value: null };
  const runtime = new GameplayRuntime(def, {
    time,
    getPull: () => pull.value,
    getMaxDrag: () => 160,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    failDelayS: 0.5,
    events,
  });
  runtime.respawn();
  return { runtime, pull, time };
}

const steps = (r: GameplayRuntime, s: number) => {
  for (let t = 0; t < s; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
};

describe('Level 1 mechanics in the runtime', () => {
  it('a shot next to a net sensor leaves ink that blinds it', () => {
    const blinded: unknown[] = [];
    const { runtime } = runtimeFor(level({ nets: [{ side: 'left', y: -50, sensor: true }] }), { netBlinded: (n) => blinded.push(n) });
    const net = runtime.nets[0];
    // Player on the floor just below the housing; shoots right, away from the lens.
    runtime.player.respawn({ x: 40, y: -16 }, UP);
    runtime.queueRelease({ x: 150, y: -10 });
    runtime.fixedUpdate(C.FIXED_DT);
    expect(runtime.inkClouds).toHaveLength(1);
    expect(blinded).toEqual([net]);
    expect(net.blinded).toBe(true);
    steps(runtime, L.INK_CLOUD_LIFE_S + 0.1);
    expect(runtime.inkClouds).toHaveLength(0);
  });

  it('a shot far from the sensor does not blind it', () => {
    const { runtime } = runtimeFor(level({ nets: [{ side: 'left', y: -600, sensor: true }] }));
    runtime.queueRelease({ x: 0, y: -150 });
    runtime.fixedUpdate(C.FIXED_DT);
    expect(runtime.nets[0].blinded).toBe(false);
  });

  it('the chase runs in real time: aim slow-motion does not slow it down', () => {
    const def = level({ chase: { triggerY: -10, stopY: -3900 } });
    const normal = runtimeFor(def).runtime;
    const slowTime = new TimeController();
    const slowed = runtimeFor(def, {}, slowTime).runtime;
    for (const r of [normal, slowed]) {
      r.player.respawn({ x: 225, y: -300 }, UP); // above the trigger, attached in water
      r.player.body.state = 'ATTACHED';
    }
    for (let i = 0; i < 60; i++) {
      slowTime.target = C.AIM_TIME_SCALE;
      slowTime.scale = C.AIM_TIME_SCALE;
      normal.fixedUpdate(C.FIXED_DT);
      slowed.fixedUpdate(C.FIXED_DT);
    }
    expect(normal.chase!.running).toBe(true);
    expect(slowed.chase!.lineY).toBeCloseTo(normal.chase!.lineY, 5);
  });

  it('being caught by the bulkheads fails the run with reason "caught" and resets the chase', () => {
    const fails: string[] = [];
    const { runtime } = runtimeFor(level({ chase: { triggerY: -100, stopY: -3900, startGap: 60 } }), { fail: (r) => fails.push(r) });
    runtime.player.respawn({ x: 225, y: -300 }, UP);
    steps(runtime, 2); // the rush in and the run-up
    expect(fails).toEqual(['caught']);
    steps(runtime, 1.2);
    expect(runtime.chase!.state).toBe('idle');
    expect(runtime.player.body.position).toEqual({ x: 225, y: -16 });
  });

  it('a hit inside a no-downward zone never throws the player down', () => {
    const { runtime } = runtimeFor(
      level({
        solids: [{ shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' }, { shape: rect(100, -520, 250, 20), surface: 'HAZARD' }],
        noDownwardKnockback: [{ top: -1000, bottom: -100 }],
      }),
    );
    runtime.player.respawn({ x: 225, y: -490 }, UP); // just below the hazard → normal points down
    runtime.player.body.state = 'SWIMMING';
    runtime.fixedUpdate(C.FIXED_DT);
    expect(runtime.player.hp).toBe(2);
    expect(runtime.player.body.velocity.y).toBeLessThan(0);
  });

  it('membranes bounce without refilling ink', () => {
    const { runtime } = runtimeFor(
      level({ solids: [{ shape: rect(-40, 0, 530, 80), surface: 'BOUNCE_PAD', bounceSpeed: L.MEMBRANE_SPEED }] }),
    );
    runtime.player.respawn({ x: 225, y: -200 }, UP);
    runtime.player.body.state = 'SWIMMING';
    runtime.player.ink = 30;
    steps(runtime, 0.6);
    expect(runtime.player.ink).toBe(30);
    expect(runtime.player.state).toBe('SWIMMING');
  });
});
