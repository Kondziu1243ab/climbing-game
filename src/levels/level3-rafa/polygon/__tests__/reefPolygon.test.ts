import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime, type FailReason } from '../../../../game/GameplayRuntime';
import { validateLevel } from '../../../../game/level/levelValidation';
import { inside } from '../../../../game/moray/lanes';
import { MORAY as M } from '../../../../game/moray/morayConstants';
import { launchSpeed } from '../../../../physics/slingshot';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import type { Vec2 } from '../../../../physics/types';
import { ARENA_BUBBLES, ARENA_ROOF } from '../../data/level3Gate';
import { REEF_MECHANICS_MAP as MAP } from '../reefMechanicsMap';

const DT = C.FIXED_DT;
const R = C.PLAYER_PHYSICS_R;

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
function perch(r: GameplayRuntime, p: Vec2, up = true): void {
  const b = r.player.body;
  b.position = { ...p };
  b.velocity = { x: 0, y: 0 };
  b.surfaceNormal = { x: 0, y: up ? -1 : 1 };
  b.state = 'ATTACHED';
}

/** Where the hero stands on each hold (floor first), and clings under the roof. */
const HOLDS: Vec2[] = [{ x: 225, y: -R }, ...MAP.crumbles!.map(({ shape: s }) => ({ x: (s as { x: number }).x + (s as { w: number }).w / 2, y: (s as { y: number }).y - R }))];
const ROOF_HOLDS: Vec2[] = [{ x: 48, y: -838 + R }, { x: 402, y: -838 + R }];
const CRACKS = MAP.moray!.cracks!;
const far = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

/** Breaks the first `n` cracks, as if the hero had won those phases. */
function phase(r: GameplayRuntime, n: number): void {
  for (let i = 0; i < n; i++) r.reef!.roof!.cracks[i].broken = true;
  if (n === 2) r.reef!.bubbles[0].on = true;
}

/** The shot from `from` that passes nearest to `target`, and when. */
function bestShot(r: GameplayRuntime, from: Vec2, target: Vec2): { pull: Vec2; miss: number; at: number } {
  let best = { pull: { x: 0, y: -1 }, miss: Infinity, at: 0 };
  for (let a = 0; a < 48; a++) {
    for (const power of [1, 0.75, 0.5]) {
      const d = { x: Math.cos((a / 24) * Math.PI), y: Math.sin((a / 24) * Math.PI) };
      const v = launchSpeed(power);
      r.physics.predict(from, { x: d.x * v, y: d.y * v }, R, 1.2, 36).forEach((p, i) => {
        if (far(p, target) < best.miss) best = { pull: { x: d.x * 200 * power, y: d.y * 200 * power }, miss: far(p, target), at: ((i + 1) / 36) * 1.2 };
      });
    }
  }
  return best;
}

describe('the arena', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('only the first crack has a hold beside it', () => {
    const near = (i: number) => [...HOLDS, ...ROOF_HOLDS].filter((h) => far(h, CRACKS[i]) < M.CRACK_R).length;
    expect(near(0)).toBeGreaterThan(0);
    expect(near(1)).toBe(0);
    expect(near(2)).toBe(0);
  });

  it('no shaft of light covers a later crack or a hold of its phase', () => {
    CRACKS.forEach((crack, i) => {
      for (const later of CRACKS.slice(i + 1)) {
        expect(inside(crack.sun, later)).toBe(false);
        for (const h of i === 0 ? HOLDS.slice(2) : ROOF_HOLDS) if (far(h, later) < 320 && far(h, CRACKS[0]) > M.CRACK_R) expect(inside(crack.sun, h)).toBe(false);
      }
    });
  });

  it.each([0, 1, 2])('sitting still on one hold ends with a bite (phase %i)', (n) => {
    for (const hold of n === 2 ? ROOF_HOLDS : HOLDS) {
      if (n > 0 && inside(CRACKS[0].sun, hold)) continue;
      const r = runtime(1, 3);
      phase(r, n);
      r.reef!.onLaunch(hold);
      let t = 0;
      // Bitten or thrown off the hold: a broken ledge counts, the hero has to move.
      for (; t < 20 && r.player.hp === 3; t += DT) {
        perch(r, hold, n < 2);
        r.fixedUpdate(DT);
      }
      expect(t, `hold ${hold.x},${hold.y}`).toBeLessThan(20);
    }
  });

  it('all three phases can be won with real shots', () => {
    const r = runtime();
    r.player.godMode = true;
    r.reef!.onLaunch({ x: 0, y: 0 });
    let time = 0;
    const step = (s: number) => {
      for (let t = 0; t < s; t += DT) r.fixedUpdate(DT);
      time += s;
    };
    const roof = r.reef!.roof!;
    // ① From the hold beside the crack.
    perch(r, HOLDS[1]);
    r.queueRelease({ x: 120, y: -40 });
    step(4);
    expect(roof.cracks[0].broken).toBe(true);
    // ② and ③: leap past the crack and shoot again right beside it.
    for (const i of [1, 2]) {
      const holds = i === 1 ? HOLDS : ROOF_HOLDS;
      for (let tries = 0; tries < 5 && !roof.cracks[i].broken; tries++) {
        // The moment to leap: the moray turns back after a series.
        const moray = r.reef!.hunters[0];
        for (let t = 0; t < 12 && moray.state !== 'waiting' && !(moray.state === 'recover' && moray.progress > 0.4); t += DT) step(DT);
        const shots = holds.map((h) => ({ h, ...bestShot(r, h, { x: CRACKS[i].x + (i === 1 ? -50 : 0), y: CRACKS[i].y + (i === 2 ? 50 : 0) }) })).sort((a, b) => a.miss - b.miss);
        const { h, pull, at } = shots[0];
        perch(r, h, i === 1);
        r.player.ink = C.INK_MAX;
        r.queueRelease(pull);
        step(at);
        r.queueRelease({ x: i === 1 ? -150 : 150, y: 40 });
        step(3.5);
      }
      expect(roof.cracks[i].broken, `crack ${i + 1}`).toBe(true);
      if (i === 1) {
        step(M.STUN_TURN_S);
        expect(r.reef!.bubbles.find((b) => b.def.id === ARENA_BUBBLES)!.on).toBe(true);
      }
    }
    step(0.2);
    expect(r.doors.get(ARENA_ROOF)!.enabled).toBe(false);
    step(5);
    expect(r.reef!.hunters[0].state).toBe('gone');
    expect(time).toBeLessThan(75);

    // A restart brings everything back.
    r.respawn();
    expect(roof.brokenCount).toBe(0);
    expect(r.reef!.bubbles[0].on).toBe(false);
    expect(r.doors.get(ARENA_ROOF)!.enabled).toBe(true);
    r.fixedUpdate(DT);
    expect(r.reef!.hunters[0].state).toBe('waiting');
  });

  it('at most two holds are down at once and they grow back', () => {
    const r = runtime();
    r.player.godMode = true;
    r.reef!.onLaunch({ x: 0, y: 0 });
    let most = 0;
    for (let t = 0; t < 40; t += DT) {
      perch(r, HOLDS[1 + (Math.floor(t / 3) % (HOLDS.length - 1))]);
      r.fixedUpdate(DT);
      most = Math.max(most, r.crumbles.filter((c) => c.state !== 'whole').length);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(M.BITE_MAX_DOWN);
  });

  it('a roar shakes a holding hero off without a scratch', () => {
    const r = runtime();
    phase(r, 2);
    r.reef!.onLaunch({ x: 0, y: 0 });
    let shaken = 0;
    let wasOn = false;
    for (let t = 0; t < 40; t += DT) {
      if (r.player.body.state !== 'ATTACHED' && t % 1 < DT) perch(r, ROOF_HOLDS[0], false);
      const hp = r.player.hp;
      const ring = r.reef!.hunters[0].ring;
      wasOn = r.player.body.state === 'ATTACHED';
      r.fixedUpdate(DT);
      if (ring && wasOn && r.player.body.state !== 'ATTACHED') {
        shaken++;
        expect(r.player.hp).toBe(hp);
      }
      r.player.hp = 3;
    }
    expect(shaken).toBeGreaterThan(0);
  });

  it('the jaws cost a heart on Normal and end the attempt on Hard; a last heart lost to them reads as caught', () => {
    for (const [rank, hp, after] of [[1, 3, null], [2, 3, 'caught'], [1, 1, 'caught']] as const) {
      let reason: FailReason | null = null;
      const r = runtime(rank, hp, (why) => (reason ??= why));
      r.reef!.onLaunch({ x: 0, y: 0 });
      for (let i = 0; i < 60 * 12 && r.player.hp === hp; i++) r.fixedUpdate(DT);
      expect(r.player.hp).toBe(hp - 1);
      expect(reason).toBe(after);
    }
  });

  it('a hero in the sun is out of reach of the jaws', () => {
    const r = runtime();
    phase(r, 1);
    r.reef!.onLaunch({ x: 0, y: 0 });
    for (let i = 0; i < 60 * 40; i++) {
      perch(r, HOLDS[1]);
      r.fixedUpdate(DT);
    }
    expect(r.player.hp).toBe(3);
    expect(r.reef!.glow.level).toBe(0);
  });
});
