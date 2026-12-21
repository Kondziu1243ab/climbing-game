import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime } from '../../../../game/GameplayRuntime';
import { TRENCH_CONSTANTS as T } from '../../../../game/hazards/trenchConstants';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { HULL_L, HULL_R } from '../level2Map';
import { LEVEL2 } from '../level2Script';

function makeRuntime() {
  return new GameplayRuntime(LEVEL2, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 160,
    maxHp: 99,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    failDelayS: 0.5,
  });
}

const steps = (r: GameplayRuntime, s: number) => {
  for (let t = 0; t < s; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
};

const checkpoint = (id: string) => LEVEL2.checkpoints.findIndex((c) => c.id === id);
const weak = (r: GameplayRuntime) => r.crumbles.filter((f) => f.def.behindY !== undefined);

describe('level 2: the wreck coming apart (plan 11 B)', () => {
  it('a weak deck holds while the hero is near it and gives way once they climb past', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-crew'));
    const floor = weak(r)[0];
    const behindY = floor.def.behindY!;
    steps(r, 1);
    expect(floor.state).toBe('whole');
    r.player.body.state = 'SWIMMING';
    r.player.body.position.y = behindY - 20;
    steps(r, 0.1);
    expect(floor.state).toBe('cracking');
    steps(r, 1);
    expect(floor.state).toBe('fallen');
  });

  it('a restart finds the decks below already gone and those above whole', () => {
    const r = makeRuntime();
    r.respawn();
    const i = checkpoint('cp-stairs');
    r.restartAtCheckpoint(i);
    const y = LEVEL2.checkpoints[i].spawn.y;
    const floors = weak(r);
    expect(floors.length).toBe(4);
    for (const f of floors) expect(f.state, f.collider.id).toBe(y < f.def.behindY! ? 'fallen' : 'whole');
    expect(floors.some((f) => f.state === 'fallen')).toBe(true);
    expect(floors.some((f) => f.state === 'whole')).toBe(true);
  });

  it('no checkpoint stands on a weak deck', () => {
    for (const cp of LEVEL2.checkpoints) {
      for (const f of LEVEL2.crumbles!.filter((c) => c.behindY !== undefined)) {
        const s = f.shape as { x: number; y: number; w: number };
        const onIt = Math.abs(cp.spawn.y + C.PLAYER_PHYSICS_R - s.y) < 2 && cp.spawn.x > s.x - C.PLAYER_PHYSICS_R && cp.spawn.x < s.x + s.w + C.PLAYER_PHYSICS_R;
        expect(onIt, `${cp.id} on ${f.id}`).toBe(false);
      }
    }
  });

  it('a pipe stays whole until a quake strikes near it, then blows in pulses', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-crew'));
    const pipe = r.jets[0];
    r.player.body.position.y = pipe.zone.origin.y;
    expect(pipe.intact).toBe(true);
    expect(pipe.zone.enabled).toBe(false);
    r.quakes!.start(true);
    steps(r, r.quakes!.def.telegraph + 0.1);
    expect(pipe.intact).toBe(false);
    const seen = new Set<boolean>();
    for (let i = 0; i < 40; i++) {
      steps(r, 0.2);
      seen.add(pipe.zone.enabled);
    }
    expect(seen).toEqual(new Set([true, false]));
    r.restartAtCheckpoint(checkpoint('cp-crew'));
    expect(pipe.intact).toBe(true);
  });

  it('every ceiling plate leaves a way past, even with everything that falls with it', () => {
    const rocks = LEVEL2.rocks!.filter((o) => o.onQuake);
    const plates = rocks.filter((o) => o.w);
    expect(plates.length).toBeGreaterThanOrEqual(3);
    for (const p of plates) {
      const top = p.y;
      const bottom = p.y + p.fall!;
      const taken = rocks
        .filter((o) => o.y < bottom && o.y + (o.fall ?? 800) > top)
        .map((o) => {
          const half = o.w ? o.w / 2 : T.ROCK_HURT_R;
          return [o.x - half, o.x + half];
        })
        .sort((a, b) => a[0] - b[0]);
      let edge = HULL_L;
      let widest = 0;
      for (const [from, to] of taken) {
        widest = Math.max(widest, from - edge);
        edge = Math.max(edge, to);
      }
      widest = Math.max(widest, HULL_R - edge);
      expect(widest, `plate at y ${p.y}`).toBeGreaterThanOrEqual(2 * C.PLAYER_PHYSICS_R + 16);
    }
  });
});
