import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime } from '../../../../game/GameplayRuntime';
import type { RideAnimal } from '../../../../game/reef/RideAnimal';
import { REEF } from '../../../../game/reef/reefConstants';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { launchSpeed } from '../../../../physics/slingshot';
import type { Vec2 } from '../../../../physics/types';
import { ARENA_FLOOR, GREAT_STREAM } from '../level3Gate';
import { CHASE, CP2_Y, CP3_Y, LAIR_EXIT } from '../level3Lair';
import { LEVEL3 } from '../level3Script';

const DT = C.FIXED_DT;
const R = C.PLAYER_PHYSICS_R;

function start(checkpoint: number, rank = 1, level = LEVEL3): GameplayRuntime {
  const r = new GameplayRuntime(level, { time: new TimeController(), getPull: () => null, getMaxDrag: () => 200, maxHp: 3, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1, difficultyRank: rank });
  r.respawn();
  if (checkpoint > 0) r.restartAtCheckpoint(checkpoint);
  return r;
}
const run = (r: GameplayRuntime, s: number, each: () => void | boolean = () => {}) => {
  for (let t = 0; t < s; t += DT) {
    r.fixedUpdate(DT);
    if (each() === true) return t;
  }
  return s;
};
const hero = (r: GameplayRuntime) => r.player.body.position;
const held = (r: GameplayRuntime) => r.player.body.state === 'ATTACHED';

function put(r: GameplayRuntime, p: Vec2): void {
  Object.assign(r.player.body, { position: { ...p }, velocity: { x: 0, y: 0 }, state: 'SWIMMING', canAttach: true });
}

/** Shoots onto the ledge at `to` (its middle and top); false when no shot gets there. */
function hop(r: GameplayRuntime, to: Vec2): boolean {
  const from = hero(r);
  let best: { pull: Vec2; d: number } | null = null;
  for (const power of [1, 0.85, 0.7, 0.55, 0.4]) {
    for (let a = 4; a <= 56; a++) {
      const d = { x: -Math.cos((a / 60) * Math.PI), y: -Math.sin((a / 60) * Math.PI) };
      const v = launchSpeed(power);
      const dots = r.physics.predict(from, { x: d.x * v, y: d.y * v }, R, 1.8, 54);
      const end = dots[dots.length - 1];
      const off = Math.hypot(end.x - to.x, (end.y - (to.y - R)) * 3);
      if (dots.length < 54 && (!best || off < best.d)) best = { pull: { x: d.x, y: d.y }, d: off };
      if (best?.d === off) {
        const drag = C.MIN_DRAG_PX + (200 - C.MIN_DRAG_PX) * power ** (1 / C.POWER_CURVE_EXPONENT);
        best.pull = { x: d.x * drag, y: d.y * drag };
      }
    }
  }
  if (!best || best.d > 45) return false;
  r.queueRelease(best.pull);
  r.fixedUpdate(DT);
  return true;
}

/** A shot from the turtle's back that clears the urchin and comes down on the shell further on. */
function hopOver(r: GameplayRuntime, turtle: RideAnimal, urchin: Vec2): Vec2 | null {
  let best: { pull: Vec2; off: number } | null = null;
  for (const power of [0.05, 0.15, 0.25, 0.35, 0.5]) {
    for (let a = 6; a <= 54; a += 3) {
      const d = { x: Math.cos((a / 60) * Math.PI), y: -Math.sin((a / 60) * Math.PI) };
      const v = launchSpeed(power);
      const dots = r.physics.predict(hero(r), { x: d.x * v, y: d.y * v }, R, 1.3, 78);
      if (dots.some((p) => Math.hypot(p.x - urchin.x, p.y - urchin.y) < 15 + R + 5)) continue;
      // The turtle swims on under a short hop.
      const back = (i: number) => turtle.track.point(turtle.along + REEF.TURTLE.speed * ((i + 1) / 60));
      const land = dots.findIndex((p, i) => i > 10 && p.y > back(i).y - R && dots[i - 1].y <= back(i - 1).y - R);
      if (land < 0) continue;
      const off = Math.abs(dots[land].x - back(land).x);
      if (off < 34 && (!best || off < best.off)) {
        const drag = C.MIN_DRAG_PX + (200 - C.MIN_DRAG_PX) * power ** (1 / C.POWER_CURVE_EXPONENT);
        best = { pull: { x: d.x * drag, y: d.y * drag }, off };
      }
    }
  }
  return best?.pull ?? null;
}

/** Middle and top of the firm ledges between two heights, bottom first. */
const ledges = (bottom: number, top: number): Vec2[] =>
  LEVEL3.solids
    .flatMap(({ shape: s, surface }) => (surface === 'SAFE_STICKY' && s.kind === 'rect' && s.y < bottom && s.y > top ? [{ x: s.x + s.w / 2, y: s.y }] : []))
    .sort((a, b) => b.y - a.y);

describe('checkpoints', () => {
  it('are safe to stand on, on every difficulty', () => {
    for (let i = 0; i < LEVEL3.checkpoints.length; i++) {
      const r = start(i, 2);
      run(r, 9);
      expect(r.player.hp, `checkpoint ${i + 1}`).toBe(3);
      expect(held(r), `checkpoint ${i + 1}`).toBe(true);
    }
  });
  it('find the level as the hero left it', () => {
    const chase = (r: GameplayRuntime) => r.reef!.chases.find((c) => c.def.id === CHASE)!.state;
    expect(chase(start(0))).toBe('asleep');
    for (const i of [1, 2]) expect(chase(start(i))).toBe('waiting');
    expect(chase(start(3))).toBe('over');
    expect(start(2).doors.get(LAIR_EXIT)!.enabled).toBe(false);
    expect(start(3).doors.get(LAIR_EXIT)!.enabled).toBe(true);
    const arena = start(11);
    expect(arena.doors.get(ARENA_FLOOR)!.enabled).toBe(true);
    expect(arena.reef!.hunters[0].state).toBe('waiting');
    expect(arena.reef!.streams.find((s) => s.id === GREAT_STREAM)!.enabled).toBe(false);
  });
});

describe('the chase', () => {
  /** Climbs from a checkpoint ledge by ledge, resting `rest` s on each; hits taken. */
  function climb(rest: number, checkpoint: number, bottom: number, top: number): number {
    const r = start(checkpoint);
    r.player.hp = 99;
    const way = ledges(bottom, top);
    run(r, 0.3);
    let at = 0;
    for (let n = 0; n < 40 && hero(r).y > top + 60; n++) {
      // The next firm ledge up; the furthest one a shot reaches.
      while (at < way.length && way[at].y >= hero(r).y) at++;
      const next = [way[at + 1], way[at]].find((l) => l && hop(r, l));
      if (!next) break;
      run(r, 3, () => held(r));
      run(r, rest);
    }
    expect(hero(r).y).toBeLessThan(top + 260);
    return r.player.stats.hits;
  }
  it('spares a brisk climber and bites one who dawdles', () => {
    expect(climb(0.35, 1, CP2_Y, CP3_Y)).toBeLessThanOrEqual(1);
    expect(climb(3, 1, CP2_Y, CP3_Y)).toBeGreaterThan(1);
  });
  it('the bay in the middle is a place to breathe', () => {
    const r = start(2);
    r.reef!.onLaunch(hero(r));
    run(r, 15);
    expect(r.player.hp).toBe(3);
    expect(r.reef!.glow.level).toBe(0);
  });
});

describe('helpers', () => {
  it('every clam throws the hero onto a hold much higher', () => {
    for (const clam of LEVEL3.clams!) {
      const r = start(7);
      r.player.godMode = true;
      put(r, { x: clam.x, y: clam.y - R - 1 });
      run(r, 0.3);
      run(r, 1.2, () => !held(r));
      run(r, 4, () => held(r));
      expect(held(r) && r.attachedTo!.id, `clam ${clam.y}`).toBeTruthy();
      expect(clam.y - hero(r).y, `clam ${clam.y} landed at ${hero(r).x.toFixed(0)},${hero(r).y.toFixed(0)}`).toBeGreaterThan(300);
    }
  });

  it('every stream carries an idle hero up to a hold, unhurt', () => {
    for (const s of LEVEL3.streams!.filter((d) => !d.off)) {
      const r = start(8);
      put(r, { x: s.points[0].x, y: s.points[0].y - 40 });
      run(r, 9, () => held(r) && hero(r).y < s.points[0].y - 200);
      expect(held(r), `stream ${s.points[0].y}: ${hero(r).x.toFixed(0)},${hero(r).y.toFixed(0)}`).toBe(true);
      expect(hero(r).y).toBeLessThan(s.points[0].y - 200);
      expect(r.player.hp).toBe(3);
    }
  });

  it('the turtle carries its rider the whole way; whoever does not hop meets the urchins', () => {
    const r = start(7, 1, { ...LEVEL3, solids: LEVEL3.solids.filter((s) => s.shape.kind !== 'circle') });
    const turtle = r.reef!.rides.find((x) => x.def.kind === 'turtle')!;
    put(r, { x: turtle.back.x, y: turtle.back.y - R - 2 });
    run(r, 40, () => turtle.along >= turtle.track.length);
    expect(r.attachedTo).toBe(turtle.collider);
    expect(turtle.along).toBe(turtle.track.length);
    const careless = start(7);
    put(careless, { x: turtle.def.points[0].x, y: turtle.def.points[0].y - R - 2 });
    run(careless, 12);
    expect(careless.player.hp).toBeLessThan(3);
  });

  it('a hop over each urchin brings the rider back onto the shell', () => {
    const r = start(7);
    const turtle = r.reef!.rides.find((x) => x.def.kind === 'turtle')!;
    const urchins = LEVEL3.solids.filter((s) => s.surface === 'HAZARD' && s.shape.kind === 'circle' && s.shape.y < -10800).map((s) => s.shape as { x: number; y: number });
    put(r, { x: turtle.back.x, y: turtle.back.y - R - 2 });
    let hops = 0;
    run(r, 45, () => {
      const next = urchins.find((u) => u.y < turtle.back.y && turtle.back.y - u.y < 60);
      if (held(r) && next) {
        const pull = hopOver(r, turtle, next);
        if (pull) {
          r.queueRelease(pull);
          hops++;
        }
      }
      return turtle.along >= turtle.track.length || r.player.hp < 1;
    });
    expect(hops).toBeGreaterThan(3);
    expect(r.player.hp, `hp after ${hops} hops`).toBeGreaterThan(0);
    expect(turtle.along).toBeGreaterThan(turtle.track.length * 0.95);
  });

  it('the cork lets the hero through when left alone, and blocks the gap while puffed up', () => {
    const cork = LEVEL3.puffers!.find((p) => p.cork)!;
    const r = start(5);
    const fish = r.reef!.puffers.find((p) => p.def === cork)!;
    run(r, 1);
    expect(fish.shape.r).toBe(REEF.PUFF_R);
    expect(run(r, 6, () => fish.state === 'calm')).toBeLessThan(4);
  });
});

describe('the way out', () => {
  it('opens with the last crack: one leap from the floor of the arena and the great stream does the rest', () => {
    const r = start(11);
    r.player.godMode = true;
    r.reef!.onLaunch(hero(r));
    const moray = r.reef!.hunters[0];
    r.reef!.roof!.cracks.slice(0, 2).forEach((c) => (c.broken = true));
    // The moray already rushes at the last crack.
    const crack = LEVEL3.moray!.cracks![2];
    moray.head.x = crack.x;
    moray.head.y = crack.y + 120;
    r.trench!.flashes.push({ x: crack.x, y: crack.y + 30, age: 0 });
    expect(run(r, 6, () => r.reef!.roof!.allBroken)).toBeLessThan(6);
    run(r, 1.5);
    expect(r.doors.get('arena-roof')!.enabled).toBe(false);
    r.queueRelease({ x: 80, y: -180 });
    expect(run(r, 8, () => hero(r).y < -19750 && r.controlsLocked)).toBeLessThan(5);
  });
});

describe('extras', () => {
  it('31 shrimps and 2 pearls, none inside rock', () => {
    expect(LEVEL3.shrimps).toHaveLength(31);
    expect(LEVEL3.secrets).toHaveLength(2);
    for (const p of [...LEVEL3.shrimps, ...LEVEL3.secrets!]) {
      const inRock = LEVEL3.solids.some(({ shape: s }) => (s.kind === 'rect' ? p.x > s.x - 8 && p.x < s.x + s.w + 8 && p.y > s.y - 8 && p.y < s.y + s.h + 8 : s.kind === 'circle' && Math.hypot(p.x - s.x, p.y - s.y) < s.r + 14));
      expect(inRock, `${p.x},${p.y}`).toBe(false);
    }
  });
  it('bubbles never leave a hero floating without a hold', () => {
    for (const b of LEVEL3.bubbles!.filter((z) => !z.off)) {
      for (let i = 1; i < 6; i++) {
        for (const y of [b.rect.y + 30, b.rect.y + b.rect.h / 2, b.rect.y + b.rect.h - 5]) {
          const r = start(3);
          put(r, { x: b.rect.x + (b.rect.w * i) / 6, y });
          run(r, 4, () => held(r));
          expect(held(r), `${b.rect.x + (b.rect.w * i) / 6},${y}`).toBe(true);
        }
      }
    }
  });
});
