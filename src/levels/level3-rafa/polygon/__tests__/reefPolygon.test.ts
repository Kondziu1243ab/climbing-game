import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime, type FailReason } from '../../../../game/GameplayRuntime';
import { validateLevel } from '../../../../game/level/levelValidation';
import { inside } from '../../../../game/moray/lanes';
import { MORAY as M } from '../../../../game/moray/morayConstants';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import type { Vec2 } from '../../../../physics/types';
import { ARENA_ROOF, REEF_MECHANICS_MAP as MAP } from '../reefMechanicsMap';

function runtime(rank = 1, maxHp = 3, onFail: (r: FailReason) => void = () => {}): GameplayRuntime {
  const r = new GameplayRuntime(MAP, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 200,
    maxHp,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    difficultyRank: rank,
    events: { fail: onFail },
  });
  r.respawn();
  return r;
}

/** Puts the hero on a hold. */
function perch(r: GameplayRuntime, p: Vec2): void {
  const b = r.player.body;
  b.position = { ...p };
  b.velocity = { x: 0, y: 0 };
  b.surfaceNormal = { x: 0, y: -1 };
  b.state = 'ATTACHED';
}

const HOLDS: Vec2[] = [
  { x: 65, y: -276 },
  { x: 385, y: -426 },
  { x: 225, y: -706 },
];

describe('reef mechanics polygon', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('has a hold beside every crack, and no shaft of light over another crack or its hold', () => {
    const cracks = MAP.moray!.cracks!;
    cracks.forEach((crack, i) => {
      expect(Math.hypot(crack.x - HOLDS[i].x, crack.y - HOLDS[i].y)).toBeLessThan(M.CRACK_R - 5);
      cracks.forEach((other, j) => {
        if (i === j) return;
        expect(inside(other.sun, crack)).toBe(false);
        expect(inside(other.sun, HOLDS[i])).toBe(false);
      });
    });
  });

  it.each([[[0, 1, 2]], [[2, 1, 0]], [[1, 2, 0]], [[2, 0, 1]]])('the fight can be won by baiting the cracks in the order %j', (order) => {
    const r = runtime();
    r.player.godMode = true;
    r.reef!.onLaunch();
    const hunter = r.reef!.hunters[0];
    let time = 0;
    for (const i of order) {
      const crack = r.reef!.roof!.cracks[i];
      const until = time + 25;
      while (!crack.broken && time < until) {
        // Waits on the hold; once the line shows, gets away to the floor.
        if (hunter.state === 'circle') perch(r, HOLDS[i]);
        else if (hunter.state === 'aim' && hunter.progress > 0.5) perch(r, { x: 225, y: -C.PLAYER_PHYSICS_R });
        r.fixedUpdate(C.FIXED_DT);
        time += C.FIXED_DT;
      }
      expect(crack.broken, `crack ${i}`).toBe(true);
      // The script answers the last crack a step later.
      for (let k = 0; k < 6; k++) r.fixedUpdate(C.FIXED_DT);
      expect(r.doors.get(ARENA_ROOF)!.enabled, 'roof').toBe(i !== order[2]);
    }
    expect(r.doors.get(ARENA_ROOF)!.enabled).toBe(false);
    for (let k = 0; k < 60 * 5; k++) r.fixedUpdate(C.FIXED_DT);
    expect(hunter.state).toBe('gone');
    expect(time).toBeLessThan(45);

    // A restart brings everything back.
    r.respawn();
    expect(r.reef!.roof!.brokenCount).toBe(0);
    expect(r.doors.get(ARENA_ROOF)!.enabled).toBe(true);
    r.fixedUpdate(C.FIXED_DT);
    expect(hunter.state).toBe('waiting');
  });

  it('the jaws cost a heart on Normal and end the attempt on Hard; a last heart lost to them reads as caught', () => {
    for (const [rank, hp, after] of [[1, 3, null], [2, 3, 'caught'], [1, 1, 'caught']] as const) {
      let reason: FailReason | null = null;
      const r = runtime(rank, hp, (why) => (reason ??= why));
      r.reef!.onLaunch();
      for (let i = 0; i < 60 * 12 && r.player.hp === hp; i++) r.fixedUpdate(C.FIXED_DT);
      expect(r.player.hp).toBe(hp - 1);
      expect(reason).toBe(after);
    }
  });

  it('a hero in the sun is out of reach of the jaws', () => {
    const r = runtime();
    r.reef!.onLaunch();
    r.reef!.roof!.cracks[0].broken = true;
    for (let i = 0; i < 60 * 40; i++) {
      perch(r, HOLDS[0]);
      r.fixedUpdate(C.FIXED_DT);
    }
    expect(r.player.hp).toBe(3);
  });

  it('a hidden hero is left alone by the burrows, but their light shrinks', () => {
    const r = runtime();
    for (let i = 0; i < 60 * 20; i++) {
      perch(r, { x: 350, y: -1386 });
      r.fixedUpdate(C.FIXED_DT);
    }
    expect(r.reef!.hidden).toBe(true);
    expect(r.reef!.auraScale).toBeCloseTo(M.HIDDEN_AURA);
    expect(r.player.hp).toBe(3);
    for (let i = 0; i < 60 * 8; i++) {
      perch(r, { x: 350, y: -1206 });
      r.fixedUpdate(C.FIXED_DT);
    }
    expect(r.player.hp).toBeLessThan(3);
  });

  it('no burrow strikes the start of the canyon', () => {
    const r = runtime();
    r.restartAtCheckpoint(1);
    for (let i = 0; i < 60 * 20; i++) r.fixedUpdate(C.FIXED_DT);
    expect(r.player.hp).toBe(3);
  });
});
