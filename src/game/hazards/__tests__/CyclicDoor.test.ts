import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { RectShape } from '../../../physics/types';
import { GameplayRuntime } from '../../GameplayRuntime';
import type { DoorDef, LevelDef } from '../../level/LevelDef';
import { closedDoorsAt } from '../../bots/reachability';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });
const bulkhead: DoorDef = { id: 'b', shape: rect(0, -400, 450, 14), surface: 'NON_STICKY', style: 'slide', open: true, cycle: { rest: 1, telegraph: 0.5, active: 1, recover: 0 } };

function make(door: DoorDef = bulkhead): GameplayRuntime {
  const level = {
    floorY: 60,
    topY: -2000,
    solids: [{ shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' }],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    doors: [door],
    sections: [{ id: 'a', bottom: 0, top: -2000, spawn: { x: 225, y: -16 }, spawnNormal: UP }],
    checkpoints: [{ id: 'start', spawn: { x: 225, y: -16 }, spawnNormal: UP, activateY: 0 }],
    depth: [{ y: 0, meters: 0 }],
    shrimpRespawnS: null,
  } as unknown as LevelDef;
  const r = new GameplayRuntime(level, { time: new TimeController(), getPull: () => null, getMaxDrag: () => 200, maxHp: 99, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1 });
  r.respawn();
  return r;
}
const run = (r: GameplayRuntime, s: number) => {
  for (let t = 0; t < s; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
};

describe('cyclic bulkhead (plan 05, U2)', () => {
  it('is open, warns, closes for a moment and opens again', () => {
    const r = make();
    const door = r.cyclicDoors[0];
    expect(door.collider.enabled).toBe(false);
    run(r, 1.2);
    expect(door.timeline.phase).toBe('telegraph');
    expect(door.collider.enabled).toBe(false);
    run(r, 0.5);
    expect(door.collider.enabled).toBe(true);
    run(r, 1);
    expect(door.collider.enabled).toBe(false);
  });

  it('pushes a player caught in it out to the nearer side, without a hit', () => {
    const r = make();
    run(r, 1.4);
    r.player.respawn({ x: 225, y: -390 }); // just below the slab's middle line
    const hpBefore = r.player.hp;
    run(r, 0.2);
    const p = r.player.body.position;
    expect(p.y).toBeGreaterThan(-386 + r.player.body.radius - 1); // out below the slab
    expect(r.player.hp).toBe(hpBefore);
  });

  it('counts as open for the route bots (the replay waits for it)', () => {
    expect(closedDoorsAt({ doors: [bulkhead] } as unknown as LevelDef, 0)).toEqual([]);
  });
});
