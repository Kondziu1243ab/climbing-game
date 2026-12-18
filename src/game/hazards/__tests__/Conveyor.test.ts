import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { RectShape } from '../../../physics/types';
import { GameplayRuntime } from '../../GameplayRuntime';
import type { LevelDef } from '../../level/LevelDef';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });

function make(speed: number): GameplayRuntime {
  const spawn = { x: 200, y: -300 - C.PLAYER_PHYSICS_R };
  const level = {
    floorY: 60,
    topY: -2000,
    solids: [
      { shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' },
      { shape: rect(150, -300, 200, 18), surface: 'SAFE_STICKY', conveyor: speed },
    ],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    sections: [{ id: 'a', bottom: 0, top: -2000, spawn, spawnNormal: UP }],
    checkpoints: [{ id: 'start', spawn, spawnNormal: UP, activateY: 0 }],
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

describe('conveyor belt (plan 05)', () => {
  it('carries an attached player along its top', () => {
    const r = make(50);
    run(r, 1);
    expect(r.player.body.state).toBe('ATTACHED');
    expect(r.player.body.position.x).toBeCloseTo(250, -1);
  });

  it('drops the player off its end into the water', () => {
    const r = make(-80);
    run(r, 1.5); // 200 → 80: past the left end at 150
    expect(r.player.body.state).not.toBe('ATTACHED');
    run(r, 0.5);
    expect(r.player.body.position.y).toBeGreaterThan(-300);
  });
});
