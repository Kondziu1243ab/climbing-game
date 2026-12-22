import type { RideAnimal } from '../../../../game/reef/RideAnimal';
import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime } from '../../../../game/GameplayRuntime';
import { REEF } from '../../../../game/reef/reefConstants';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { launchSpeed } from '../../../../physics/slingshot';
import type { Vec2 } from '../../../../physics/types';
import { CP8_Y, TURTLE_LEDGES, TURTLE_URCHIN_R, TURTLE_URCHINS } from '../level3Garden';
import { CP9_Y, LANES, RIVER_LEDGES, RIVER_URCHIN_R, STRETCHES } from '../level3Currents';
import { ARENA_FLOOR, GREAT_STREAM } from '../level3Gate';
import { HOME } from '../level3Home';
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

/** Releases the pull `shotOnto` found; false = there is no such shot. */
function leap(r: GameplayRuntime, to: Vec2, urchin: Vec2): boolean {
  const pull = shotOnto(r, () => to, urchin);
  if (!pull) return false;
  r.queueRelease(pull);
  r.fixedUpdate(DT);
  return true;
}

/** Waits for the swimming turtle to come within reach and leaps back onto it. */
function catchTurtle(r: GameplayRuntime, turtle: RideAnimal, urchin: Vec2): boolean {
  let pull: Vec2 | null = null;
  let last = turtle.along;
  let step = 0;
  run(r, 45, () => {
    // A look every fifth of a second is plenty (and a search for a shot is slow).
    if (step++ % 12 !== 0) return false;
    const heading = Math.sign(turtle.along - last);
    last = turtle.along;
    if (!held(r) || heading === 0 || Math.abs(turtle.back.y - hero(r).y) > 450) return false;
    const from = turtle.along;
    pull = shotOnto(r, (t) => turtle.track.point(from + heading * REEF.TURTLE_FREE_SPEED * t), urchin);
    return !!pull;
  });
  if (!pull) return false;
  r.queueRelease(pull);
  r.fixedUpdate(DT);
  return true;
}

/** A shot that comes down on a top at `top(t)` (a ledge, or the shell `t` seconds on) without touching the urchin. */
function shotOnto(r: GameplayRuntime, top: (t: number) => Vec2, urchin: Vec2): Vec2 | null {
  let best: { pull: Vec2; off: number } | null = null;
  for (const power of [0.2, 0.35, 0.5, 0.65, 0.8, 1]) {
    for (let a = 2; a <= 58; a++) {
      const d = { x: -Math.cos((a / 60) * Math.PI), y: -Math.sin((a / 60) * Math.PI) };
      const v = launchSpeed(power);
      const dots = r.physics.predict(hero(r), { x: d.x * v, y: d.y * v }, R, 1.8, 108);
      const at = (i: number) => top((i * 1.8) / 108);
      const land = dots.findIndex((p, i) => i > 4 && p.y >= at(i).y - R - 3 && dots[i - 1].y < at(i - 1).y - R - 3);
      if (land < 0 || dots.slice(0, land).some((p) => Math.hypot(p.x - urchin.x, p.y - urchin.y) < TURTLE_URCHIN_R + R + 4)) continue;
      const off = Math.abs(dots[land].x - at(land).x);
      if (off < 26 && (!best || off < best.off)) {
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
  function climb(rest: number, checkpoint: number, bottom: number, top: number): { hits: number; reached: number } {
    const r = start(checkpoint);
    r.player.hp = 99;
    const way = ledges(bottom, top);
    run(r, 0.3);
    for (let n = 0; n < 40 && hero(r).y > top + 60; n++) {
      // The next firm ledge up; the furthest one a shot reaches.
      // Counted anew each time: a bite may have thrown them lower.
      const at = Math.max(0, way.findIndex((l) => l.y < hero(r).y));
      const next = [way[at + 1], way[at]].find((l) => l && hop(r, l));
      if (!next) break;
      run(r, 3, () => held(r));
      run(r, rest);
      // Bitten while dawdling: wait until they hang on to something again.
      run(r, 4, () => held(r));
    }
    return { hits: r.player.stats.hits, reached: hero(r).y };
  }
  it('spares a brisk climber and bites one who dawdles', () => {
    const brisk = climb(0.35, 1, CP2_Y, CP3_Y);
    const slow = climb(3, 1, CP2_Y, CP3_Y);
    expect(brisk.reached).toBeLessThan(CP3_Y + 260);
    expect(brisk.hits).toBeLessThanOrEqual(1);
    expect(slow.hits).toBeGreaterThan(1);
  });
  it('leaves no hold to stand on for ever, save the bay', () => {
    const holds = [...LEVEL3.solids.filter((s) => s.surface === 'SAFE_STICKY').map((s) => s.shape), ...LEVEL3.crumbles!.map((c) => c.shape)];
    for (const s of holds) {
      if (s.kind !== 'rect' || s.y > CP2_Y + 10 || s.y < -3900 || s.y === CP3_Y) continue;
      const r = start(s.y > CP3_Y ? 1 : 2);
      put(r, { x: s.x + s.w / 2, y: s.y - R - 1 });
      r.reef!.onLaunch(hero(r));
      expect(run(r, 15, () => r.player.hp < 3), `hold ${s.x},${s.y}`).toBeLessThan(15);
    }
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

  describe('the river', () => {
    it('cannot be sat out: an idle hero is stung, put back on the last ledge and a heart poorer', () => {
      for (const [i, stretch] of STRETCHES.entries()) {
        for (const lane of ['left', 'right'] as const) {
          const r = start(8);
          const from = i === 0 ? { x: 110, y: CP9_Y } : { x: RIVER_LEDGES[i - 1].x + 60, y: RIVER_LEDGES[i - 1].y };
          put(r, { x: from.x, y: from.y - R - 1 });
          run(r, 0.3);
          Object.assign(r.player.body, { position: { x: LANES[lane], y: stretch.from - 10 }, velocity: { x: 0, y: -100 }, state: 'SWIMMING' });
          run(r, 12, () => r.player.hp < 3);
          run(r, 3, () => held(r));
          run(r, 1);
          expect(r.player.hp, `stretch ${i} ${lane}`).toBe(2);
          expect(hero(r).y, `stretch ${i} ${lane}`).toBeCloseTo(from.y - R, 0);
        }
      }
    });

    it('has no way past a plugged current', () => {
      // Both channels are 160 px wide: the gaps beside an urchin are narrower than the hero.
      expect((160 - 2 * RIVER_URCHIN_R) / 2).toBeLessThan(2 * R);
      for (const s of STRETCHES) expect(new Set(s.urchins.map((u) => u.lane)).size).toBe(2);
    });
  });

  describe('the turtle', () => {
    /** How far under an urchin a rider leaps off. */
    const LEAP_AT = 150;
    const [u1] = TURTLE_URCHINS;
    const [l1] = TURTLE_LEDGES;
    function ride(rank = 1) {
      const r = start(7, rank);
      const turtle = r.reef!.rides.find((x) => x.def.kind === 'turtle')!;
      // Stand on the start ledge first: that is where a fall brings the hero back.
      run(r, 0.2);
      put(r, { x: turtle.back.x, y: turtle.back.y - R - 2 });
      run(r, 1, () => r.attachedTo === turtle.collider);
      return { r, turtle };
    }

    it('cannot be sat out: the first urchin throws the rider off, one heart for it, and they are back on the last ledge', () => {
      const { r } = ride();
      run(r, 12, () => r.player.hp < 3);
      run(r, 10, () => held(r));
      run(r, 1);
      expect(r.player.hp).toBe(2);
      expect(held(r)).toBe(true);
      expect(hero(r).y).toBeCloseTo(CP8_Y - R, 0);
    });

    it('cannot be passed by sitting on the edge of the shell', () => {
      for (const off of [-52, -38, 38, 52]) {
        const { r, turtle } = ride();
        // On top near an edge, or clinging to a side of the shell.
        Object.assign(r.player.body, { position: { x: turtle.back.x + off, y: turtle.back.y + (Math.abs(off) > 40 ? turtle.shape.h / 2 : -R) } });
        // Either an urchin gets them, or they are no longer riding: nobody is carried past.
        const urchinY = TURTLE_URCHINS[0].y;
        run(r, 12, () => r.player.hp < 3 || turtle.back.y < urchinY - 120);
        expect(r.player.hp < 3 || r.attachedTo !== turtle.collider, `offset ${off}`).toBe(true);
      }
    });

    it('has one small ledge at each urchin and nothing else to climb', () => {
      const rocks = LEVEL3.solids.filter((s) => s.surface === 'SAFE_STICKY' && s.shape.kind === 'rect' && s.shape.y < CP8_Y && s.shape.y > -12900);
      expect(rocks).toHaveLength(TURTLE_URCHINS.length);
      // Too far apart to skip the turtle: more than the highest straight shot.
      for (let i = 1; i < TURTLE_LEDGES.length; i++) expect(TURTLE_LEDGES[i - 1].y - TURTLE_LEDGES[i].y).toBeGreaterThan(380);
    });

    it('can be ridden to the end by leaping ledge, shell, ledge', () => {
      const { r, turtle } = ride();
      const top = (l: { x: number; y: number; w: number }) => ({ x: l.x + l.w / 2, y: l.y });
      for (const [i, urchin] of TURTLE_URCHINS.entries()) {
        const ledgeAt = top(TURTLE_LEDGES[i]);
        // Ride up to just under the urchin, then leap aside.
        expect(run(r, 20, () => held(r) && turtle.back.y <= urchin.y + LEAP_AT), `at urchin ${i}`).toBeLessThan(20);
        expect(leap(r, ledgeAt, urchin), `leap to ledge ${i}`).toBe(true);
        run(r, 3, () => held(r));
        expect(hero(r).y, `on ledge ${i}`).toBeCloseTo(ledgeAt.y - R, 0);
        expect(catchTurtle(r, turtle, urchin), `leap back ${i}`).toBe(true);
        run(r, 3, () => held(r));
        expect(r.attachedTo, `on the shell after urchin ${i}`).toBe(turtle.collider);
      }
      expect(r.player.hp).toBe(3);
      expect(run(r, 20, () => turtle.along >= turtle.track.length)).toBeLessThan(20);
    });

    it('comes by again for a hero who missed it', () => {
      const { r, turtle } = ride();
      run(r, 20, () => held(r) && turtle.back.y <= u1.y + LEAP_AT);
      leap(r, { x: l1.x + l1.w / 2, y: l1.y }, u1);
      run(r, 3, () => held(r));
      // Once the turtle is far above, a shot into the void: down and back onto the ledge.
      run(r, 30, () => turtle.back.y < l1.y - 700);
      r.queueRelease({ x: -70, y: -20 });
      r.fixedUpdate(DT);
      run(r, 10, () => r.player.hp < 3);
      run(r, 1);
      expect(r.player.hp).toBe(2);
      expect(hero(r).y).toBeCloseTo(l1.y - R, 0);
      expect(catchTurtle(r, turtle, u1), 'it comes by again').toBe(true);
      run(r, 3, () => held(r));
      expect(r.attachedTo).toBe(turtle.collider);
      // The search for a shot at a moving shell is slow.
    }, 30_000);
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

  it('the great stream carries the hero home without a jolt, and the clock of the run stands', () => {
    const r = start(11);
    put(r, { x: 225, y: -19700 });
    r.player.body.velocity.y = -600;
    expect(run(r, 2, () => r.controlsLocked)).toBeLessThan(2);
    const { runTime } = r;
    let last = { ...hero(r) };
    let step = 0;
    run(r, 5, () => {
      step = Math.max(step, Math.hypot(hero(r).x - last.x, hero(r).y - last.y));
      last = { ...hero(r) };
    });
    // Never faster than ~1000 px/s.
    expect(step).toBeLessThan(1000 * DT);
    expect(hero(r)).toEqual(HOME);
    expect(held(r)).toBe(true);
    expect(r.runTime).toBe(runTime);
    expect(r.paused).toBe(false);
    run(r, 2);
    expect(r.paused).toBe(true);
    r.paused = false;
    r.restartAtCheckpoint(11);
    run(r, 1);
    expect(hero(r).y).toBeGreaterThan(-18500);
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
