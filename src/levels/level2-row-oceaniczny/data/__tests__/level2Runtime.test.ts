import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime, type FailReason } from '../../../../game/GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { CAPTAIN_LOG, COLLAPSE_S, MAIN_DECK, HULL_CRACK_Y, RIVER, RIVER_CEILING_X, RIVER_EXIT_SEAL, RIVER_EXIT_SHELF, RIVER_GATE_WALL, RIVER_LEDGE, RIVER_START_SHELF } from '../level2Map';
import { TRENCH_CONSTANTS as T } from '../../../../game/hazards/trenchConstants';
import { FallingMast } from '../../../../game/wreck/FallingMast';
import { LEVEL2 } from '../level2Script';

function makeRuntime(fails: FailReason[] = [], abyssFallCostsHp = true) {
  return new GameplayRuntime(LEVEL2, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 160,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
    abyssFallCostsHp,
    failDelayS: 0.5,
    events: { fail: (r) => fails.push(r) },
  });
}

const steps = (r: GameplayRuntime, s: number) => {
  for (let t = 0; t < s; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
};

describe('level 2 in the runtime (plan 09)', () => {
  it('every checkpoint spawns the hero safely (no fail in the first seconds)', () => {
    LEVEL2.checkpoints.forEach((cp, i) => {
      const fails: FailReason[] = [];
      const rt = makeRuntime(fails);
      rt.respawn();
      rt.restartAtCheckpoint(i);
      steps(rt, 2);
      expect(fails, cp.id).toEqual([]);
      expect(rt.player.hp, cp.id).toBe(3);
    });
  });

  it('the den by the chimney swallows whoever leaves the map there, but nobody on the way in', () => {
    const den = LEVEL2.den!;
    const jumpLeft = (checkpoint: string) => {
      const fails: FailReason[] = [];
      const r = makeRuntime(fails);
      r.respawn();
      r.restartAtCheckpoint(LEVEL2.checkpoints.findIndex((c) => c.id === checkpoint));
      Object.assign(r.player.body, { position: { x: 60, y: den.mouth.y + 70 }, velocity: { x: -700, y: -60 }, state: 'SWIMMING' });
      let minX = Infinity;
      for (let i = 0; i < 40 && fails.length === 0; i++) {
        r.fixedUpdate(C.FIXED_DT);
        minX = Math.min(minX, r.player.body.position.x);
      }
      return { fails, minX };
    };
    expect(jumpLeft('cp-chimney').fails).toEqual(['swallowed']);
    const before = jumpLeft('cp-shoal');
    expect(before.fails).toEqual([]);
    expect(before.minX).toBeGreaterThan(den.biteX);
  });

  it('a restart past the hull crack keeps the quakes going; the start has none', () => {
    const r = makeRuntime();
    r.respawn();
    expect(r.quakes?.phase).toBe('off');
    const crew = LEVEL2.checkpoints.findIndex((c) => c.spawn.y < HULL_CRACK_Y);
    r.restartAtCheckpoint(crew);
    expect(r.quakes?.phase).not.toBe('off');
    r.restartAtCheckpoint(0);
    expect(r.quakes?.phase).toBe('off');
  });

  it('the wreck caves in when its hidden time is up (plan 11); the main deck stops it', () => {
    const fails: FailReason[] = [];
    const r = makeRuntime(fails);
    r.respawn();
    r.restartAtCheckpoint(LEVEL2.checkpoints.findIndex((c) => c.id === 'cp-bridge'));
    expect(r.collapse?.active).toBe(true);
    expect(r.collapse?.total).toBeCloseTo(COLLAPSE_S.bridge);
    // Stand still on the bridge: no shrimp, no light — the decks come down.
    r.player.hp = 99;
    steps(r, COLLAPSE_S.bridge + 3);
    expect(fails).toContain('collapsed');
    // From the main deck on, nothing shakes any more.
    r.restartAtCheckpoint(LEVEL2.checkpoints.findIndex((c) => c.id === 'cp-deck'));
    expect(r.collapse?.active).toBe(false);
    expect(r.quakes?.phase).toBe('off');
  });

  it("finds the captain's log when the hero reaches it", () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(LEVEL2.checkpoints.findIndex((c) => c.id === 'cp-junction'));
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.position.x = CAPTAIN_LOG.x;
    body.position.y = CAPTAIN_LOG.y;
    body.velocity.x = 0;
    body.velocity.y = 0;
    steps(r, 0.1);
    expect(r.secretsFound.has('captain-log')).toBe(true);
  });

  it('a fall into the abyss puts the hero back on the last hold, for 1 HP (none on Easy)', () => {
    for (const costs of [true, false]) {
      const r = makeRuntime([], costs);
      r.respawn();
      const crate = r.crates[0];
      const body = r.player.body;
      // Cling to the top of the first container, then drop far below it.
      body.state = 'SWIMMING';
      body.canAttach = true;
      body.position.x = crate.shape.x + crate.shape.w / 2;
      body.position.y = crate.shape.y - C.PLAYER_PHYSICS_R - 6;
      body.velocity.x = 0;
      body.velocity.y = 150;
      steps(r, 0.3);
      expect(body.state).toBe('ATTACHED');
      body.state = 'SWIMMING';
      body.canAttach = false;
      body.position.y += 700;
      steps(r, 0.05);
      expect(body.state).toBe('ATTACHED');
      expect(Math.abs(body.position.y - (crate.shape.y - C.PLAYER_PHYSICS_R))).toBeLessThan(30);
      expect(r.player.hp).toBe(costs ? 2 : 3);
    }
  });

  const cp = (id: string) => LEVEL2.checkpoints.findIndex((c) => c.id === id);

  const finaleRuntime = (fails: FailReason[], complete?: () => void, difficultyRank = 1) =>
    new GameplayRuntime(LEVEL2, {
      time: new TimeController(),
      getPull: () => null,
      getMaxDrag: () => 160,
      maxHp: 3,
      inkRestoreMultiplier: 1,
      hazardSpeedMultiplier: 1,
      difficultyRank,
      failDelayS: 0.5,
      events: { fail: (reason) => fails.push(reason), complete },
    });

  /**
   * A runtime on the main deck with the mast leaning and holding and the probe waiting above its tip
   * (as it is a few seconds after the mast gives way), the hero holding on at `at`.
   */
  const onTheMast = (fails: FailReason[], at: { x: number; y: number }, normal: { x: number; y: number }, complete?: () => void) => {
    const r = finaleRuntime(fails, complete);
    r.respawn();
    r.restartAtCheckpoint(cp('cp-deck'));
    r.mast!.start();
    r.rescue!.arrive();
    for (let t = 0; t < 10 && r.mast!.state !== 'holding'; t += C.FIXED_DT) {
      r.mast!.update(C.FIXED_DT);
      r.rescue!.update(C.FIXED_DT);
    }
    expect(r.mast!.state).toBe('holding');
    expect(r.rescue!.phase).toBe('wait');
    const body = r.player.body;
    body.state = 'ATTACHED';
    body.position.x = at.x;
    body.position.y = at.y;
    body.velocity.x = 0;
    body.velocity.y = 0;
    body.surfaceNormal.x = normal.x;
    body.surfaceNormal.y = normal.y;
    body.canAttach = true;
    return r;
  };

  /** Where the hero hangs on the end of a yard of the leaning mast, and which way that surface faces. */
  const atYardEnd = (r: GameplayRuntime, yard: number, end: -1 | 1, face: 'up' | 'out') => {
    const m = r.mast!;
    const y = LEVEL2.mast!.yards[yard];
    const foot = m.point(y.at, end * y.half);
    const c = Math.cos(m.angle);
    const s = Math.sin(m.angle);
    const n = face === 'up' ? { x: s, y: -c } : { x: end * c, y: end * s };
    return { at: { x: foot.x + n.x * (C.PLAYER_PHYSICS_R + 9), y: foot.y + n.y * (C.PLAYER_PHYSICS_R + 9) }, n };
  };

  /** The jumps from the top yard of the held mast: a ring of shots from both ends; returns how many boarded the probe. */
  const topYardJumps = () => {
    const top = LEVEL2.mast!.yards.length - 1;
    const shots: { end: -1 | 1; face: 'up' | 'out'; ang: number; boarded: boolean }[] = [];
    for (const [end, face] of [[-1, 'up'], [1, 'out']] as const) {
      for (let a = 0; a < 36; a++) {
        const probe = onTheMast([], { x: 0, y: 0 }, { x: 0, y: -1 });
        const { at, n } = atYardEnd(probe, top, end, face);
        const r = onTheMast([], at, n);
        const ang = (a / 36) * Math.PI * 2;
        r.queueRelease({ x: Math.cos(ang) * 150, y: Math.sin(ang) * 150 });
        let boarded = false;
        for (let t = 0; t < 3 && !boarded; t += C.FIXED_DT) {
          r.fixedUpdate(C.FIXED_DT);
          boarded = r.rescue!.aboard;
        }
        shots.push({ end, face, ang, boarded });
      }
    }
    return shots;
  };

  it('the mast: leans and holds while the probe waits above its tip, out of reach upright and in reach from the top yard', () => {
    const mast = new FallingMast(LEVEL2.mast!);
    const probe = LEVEL2.rescue!.hover;
    const top = LEVEL2.mast!.yards[LEVEL2.mast!.yards.length - 1];
    const gap = () => Math.min(Math.hypot(mast.point(top.at, -top.half).x - probe.x, mast.point(top.at, -top.half).y - probe.y), Math.hypot(mast.point(top.at, top.half).x - probe.x, mast.point(top.at, top.half).y - probe.y));
    expect(gap()).toBeGreaterThan(250);
    mast.start();
    let struck = false;
    for (let t = 0; t < 20 && !struck; t += C.FIXED_DT) struck = mast.update(C.FIXED_DT) === 'strike';
    expect(struck).toBe(true);
    expect(gap()).toBeLessThan(230);
    expect(mast.colliders.every((c) => c.enabled)).toBe(true);
  });

  it('a jump from the top yard of the held mast can land on the probe (in many ways, not by accident, and not always)', () => {
    const shots = topYardJumps();
    const landed = shots.filter((s) => s.boarded).length;
    expect(landed).toBeGreaterThanOrEqual(8);
    expect(landed).toBeLessThan(shots.length * 0.6);
  });

  it('whoever stays on the wreck when it has toppled is crushed; a short slip down to a lower yard is not', () => {
    // A slip: the hero lets go of the top yard and drops onto the one under it, well before the wreck goes over.
    const slip: FailReason[] = [];
    const a = onTheMast(slip, { x: 0, y: 0 }, { x: 0, y: -1 });
    const top = atYardEnd(a, LEVEL2.mast!.yards.length - 1, 1, 'out');
    const r1 = onTheMast(slip, top.at, top.n);
    steps(r1, 0.1);
    r1.player.body.state = 'SWIMMING';
    steps(r1, 0.3);
    expect(slip).toEqual([]);
    // Clinging to the yard while the wreck goes over: crushed, once, when it lies down (about 3 s after the hold).
    const waiting: FailReason[] = [];
    const r2 = onTheMast(waiting, top.at, top.n);
    const body2 = r2.player.body;
    body2.state = 'SWIMMING';
    body2.velocity.x = -top.n.x * 80;
    body2.velocity.y = -top.n.y * 80;
    steps(r2, 0.4);
    expect(body2.state).toBe('ATTACHED');
    expect(body2.surfaceNormal.x * top.n.x + body2.surfaceNormal.y * top.n.y).toBeGreaterThan(0.5);
    steps(r2, 4);
    expect(waiting).toEqual(['crushed']);
    const deck: FailReason[] = [];
    const r3 = finaleRuntime(deck);
    r3.respawn();
    r3.restartAtCheckpoint(cp('cp-deck'));
    r3.mast!.start();
    steps(r3, 14);
    expect(deck).toEqual(['crushed']);
    // A fall far below the last hold, toward the deck: the run is lost at once.
    const fails: FailReason[] = [];
    const r4 = onTheMast(fails, top.at, top.n);
    steps(r4, 0.1);
    const body = r4.player.body;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.position.x = 20;
    body.position.y += 700;
    steps(r4, 1);
    expect(fails).toEqual(['crushed']);
    // Before the mast leans there is no such rule: only the deck below.
    const standing: FailReason[] = [];
    const r5 = makeRuntime(standing);
    r5.respawn();
    r5.restartAtCheckpoint(cp('cp-deck'));
    expect(r5.mast!.state).toBe('standing');
    steps(r5, 2);
    expect(standing).toEqual([]);
  });

  it('the finale: landing on the probe takes the controls and carries the hero up; the level completes, nobody is crushed', () => {
    const shot = topYardJumps().find((s) => s.boarded)!;
    expect(shot).toBeDefined();
    const fails: FailReason[] = [];
    let completed = 0;
    const probe = onTheMast([], { x: 0, y: 0 }, { x: 0, y: -1 });
    const { at, n } = atYardEnd(probe, LEVEL2.mast!.yards.length - 1, shot.end, shot.face);
    const r = onTheMast(fails, at, n, () => completed++);
    const startY = r.player.body.position.y;
    r.queueRelease({ x: Math.cos(shot.ang) * 150, y: Math.sin(shot.ang) * 150 });
    for (let t = 0; t < 3 && !r.rescue!.aboard; t += C.FIXED_DT) r.fixedUpdate(C.FIXED_DT);
    const ride = r.rescue!;
    expect(ride.aboard).toBe(true);
    // The script took the controls; the hero sits on the probe's back.
    steps(r, 0.5);
    expect(r.script?.hasFired('escape')).toBe(true);
    expect(r.controlsLocked).toBe(true);
    const body = r.player.body;
    expect(body.state).toBe('ATTACHED');
    expect(Math.hypot(body.position.x - ride.probe.x, body.position.y - ride.probe.y)).toBeLessThan(60);
    // The probe carries them far up, past the moment the wreck would have toppled; the level completes.
    steps(r, 11);
    expect(body.position.y).toBeLessThan(startY - ride.def.rise * 0.9);
    expect(fails).toEqual([]);
    expect(completed).toBe(1);
  });

  it('the shrimps beside the mast: two on Easy and Normal, one on Hard', () => {
    const near = (rank: number) => finaleRuntime([], undefined, rank).shrimps.filter((s) => s.position.y > MAIN_DECK - 1000 && s.position.y < MAIN_DECK).length;
    expect([near(0), near(1), near(2)]).toEqual([2, 2, 1]);
  });

  it('before the world turns, the hero cannot fly off to the left of the ledge (and out of the screen)', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-chimney'));
    const body = r.player.body;
    for (const y of [RIVER_LEDGE.y - 60, RIVER_LEDGE.y + 30, RIVER_LEDGE.y + 70]) {
      body.state = 'SWIMMING';
      body.canAttach = false;
      body.position.x = 100;
      body.position.y = y;
      body.velocity.x = -700;
      body.velocity.y = 0;
      steps(r, 3);
      expect(body.position.x, `y=${y}`).toBeGreaterThan(-C.PLAYER_PHYSICS_R);
    }
  });

  const riverWormsOf = (difficultyRank: number) => {
    const r = new GameplayRuntime(LEVEL2, {
      time: new TimeController(),
      getPull: () => null,
      getMaxDrag: () => 160,
      maxHp: 3,
      inkRestoreMultiplier: 1,
      hazardSpeedMultiplier: 1,
      difficultyRank,
    });
    r.respawn();
    return { r, worms: r.trench!.isopods.filter((i) => i.def.minDifficulty !== undefined) };
  };

  it('worms crawl on the river ceiling: 1 on Easy, 2 on Normal, 3 on Hard', () => {
    const counts = [0, 1, 2].map((rank) => {
      const { r, worms } = riverWormsOf(rank);
      steps(r, 2);
      for (const w of worms) {
        // Hanging on the ceiling, inside the river's length.
        expect(w.shape.x - T.ISOPOD_R).toBeCloseTo(RIVER_CEILING_X, 0);
        expect(w.shape.y).toBeLessThan(RIVER.bottom);
        expect(w.shape.y).toBeGreaterThan(RIVER.top);
      }
      return worms.length;
    });
    expect(counts).toEqual([1, 2, 3]);
  });

  it('a worm hit once curls up, hit again it rolls off, falls and dies on the first thing it hits', () => {
    const { r, worms } = riverWormsOf(1);
    const w = worms[0];
    const body = r.player.body;
    const strike = () => {
      body.state = 'SWIMMING';
      body.canAttach = false;
      body.position.x = w.shape.x + w.shape.r + C.PLAYER_PHYSICS_R + 4;
      body.position.y = w.shape.y;
      body.velocity.x = -400;
      body.velocity.y = 0;
      steps(r, 0.1);
    };
    strike();
    expect(w.state).toBe('curled');
    strike();
    expect(w.state).toBe('rolling');
    expect(w.collider.enabled).toBe(true);
    let dead = false;
    for (let t = 0; t < 8 && !dead; t += 0.05) {
      // (The hero stays out of the way: a fall of its own must not restart the level.)
      body.state = 'SWIMMING';
      body.position.x = 200;
      body.position.y = w.shape.y + 400;
      body.velocity.x = 0;
      body.velocity.y = 0;
      steps(r, 0.05);
      dead = w.state === 'dead';
    }
    expect(w.state).toBe('dead');
    expect(w.collider.enabled).toBe(false);
    // Back at a checkpoint it crawls again.
    r.restartAtCheckpoint(cp('cp-river'));
    expect(w.state).toBe('crawl');
    expect(w.collider.enabled).toBe(true);
  });

  it('the lower hold: dying after turning the wheel shuts its door again (the wheel has to be turned once more)', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-junction'));
    const body = r.player.body;
    const wheel = r.valves.find((v) => v.def.id === 'bay')!;
    const door = () => r.doors.get('door-bulkhead')?.enabled ?? false;
    expect(door()).toBe(true);
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = wheel.shape.x + wheel.shape.r + C.PLAYER_PHYSICS_R + 4;
    body.position.y = wheel.shape.y;
    body.velocity.x = -120;
    body.velocity.y = 0;
    steps(r, 2);
    expect(wheel.opened).toBe(true);
    expect(door()).toBe(false);
    r.respawn();
    expect(wheel.opened).toBe(false);
    expect(door()).toBe(true);
  });

  it('the river entry: jump up and cling to the wall, it crumbles, the hero falls onto the ledge while the view turns', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-chimney'));
    const on = (id: string) => r.physics.colliders.some((c) => c.id === id && c.enabled);
    expect(r.sideways).toBe(false);
    expect(on('river-gate-wall')).toBe(true);
    const body = r.player.body;
    // Holding on to the ledge alone changes nothing: the wall has to give way first.
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = 200;
    body.position.y = RIVER_LEDGE.y - C.PLAYER_PHYSICS_R - 6;
    body.velocity.x = 0;
    body.velocity.y = 100;
    steps(r, 1);
    expect(body.state).toBe('ATTACHED');
    expect(r.controlsLocked).toBe(false);
    expect(r.viewTurned).toBe(false);
    // Flying up into the wall's underside: it grips...
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = 200;
    body.position.y = RIVER_GATE_WALL.y + RIVER_GATE_WALL.h + C.PLAYER_PHYSICS_R + 8;
    body.velocity.x = 0;
    body.velocity.y = -150;
    steps(r, 0.3);
    expect(body.state).toBe('ATTACHED');
    expect(body.position.y).toBeLessThan(RIVER_GATE_WALL.y + 100);
    expect(on('river-gate-wall')).toBe(true);
    expect(r.viewTurned).toBe(false);
    // ...then crumbles: the controls lock, the view starts to turn, the hero falls (nothing catches them).
    steps(r, 0.8);
    expect(on('river-gate-wall')).toBe(false);
    expect(r.controlsLocked).toBe(true);
    expect(body.state).toBe('SWIMMING');
    steps(r, 0.5);
    expect(r.viewTurned).toBe(true);
    expect(r.sideways).toBe(false);
    // It lands on the ledge; until the scene reports the turn done (a portrait phone never does) gravity stays.
    steps(r, 2);
    expect(body.state).toBe('ATTACHED');
    expect(body.position.y).toBeGreaterThan(RIVER_LEDGE.y - 40);
    expect(r.sideways).toBe(false);
    r.script!.signal('viewTurned');
    steps(r, 0.3);
    expect(on('door-river-shelf')).toBe(true);
    expect(r.sideways).toBe(false);
    steps(r, 0.4);
    expect(r.sideways).toBe(true);
    expect(on('door-river-seal')).toBe(true);
    // The hero lets go and falls onto the shelf that is now beneath them (they do not hang on its side).
    expect(body.state).toBe('SWIMMING');
    steps(r, 3);
    expect(body.state).toBe('ATTACHED');
    expect(body.surfaceNormal.x).toBeCloseTo(-1, 3);
    expect(body.position.x).toBeCloseTo(RIVER_START_SHELF.x - C.PLAYER_PHYSICS_R, 0);
    expect(on('door-river-gate-0')).toBe(false);
    expect(on('door-river-gate-1')).toBe(false);
    expect(r.controlsLocked).toBe(false);
    // Restarts keep it: the wall stays fallen, the world on its side; before the river it all resets.
    r.restartAtCheckpoint(cp('cp-river'));
    expect(r.sideways).toBe(true);
    expect(r.viewTurned).toBe(true);
    expect(r.controlsLocked).toBe(false);
    expect(on('river-gate-wall')).toBe(false);
    steps(r, 0.3);
    expect(r.player.body.state).toBe('ATTACHED');
    expect(r.player.body.position.x).toBeCloseTo(RIVER_START_SHELF.x - C.PLAYER_PHYSICS_R, 0);
    r.restartAtCheckpoint(cp('cp-wreck'));
    expect(r.sideways).toBe(false);
    expect(r.viewTurned).toBe(false);
    r.restartAtCheckpoint(cp('cp-chimney'));
    expect(on('river-gate-wall')).toBe(true);
    expect(r.sideways).toBe(false);
  });

  it('the river entry: the wall spans the whole way, so there is no flying around it', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-chimney'));
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.position.x = 40;
    body.position.y = RIVER_GATE_WALL.y + RIVER_GATE_WALL.h + 60;
    body.velocity.x = 0;
    body.velocity.y = -250;
    steps(r, 0.5);
    expect(body.position.y).toBeGreaterThan(RIVER_GATE_WALL.y + RIVER_GATE_WALL.h - 1);
  });

  it('the river exit: walled off until the world turns back; the hero falls onto the plate that grows beneath them, then the wall breaks', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-river'));
    const on = (id: string) => r.physics.colliders.some((c) => c.id === `door-${id}` && c.enabled);
    expect(on('river-cap')).toBe(true);
    expect(on('river-exit-seal')).toBe(false);
    const body = r.player.body;
    // Holding the exit shelf starts the scene; the wall in front stays shut.
    body.state = 'ATTACHED';
    body.surfaceNormal.x = -1;
    body.surfaceNormal.y = 0;
    body.position.x = RIVER_EXIT_SHELF.x - C.PLAYER_PHYSICS_R;
    body.position.y = RIVER_EXIT_SHELF.y + 60;
    steps(r, 0.3);
    expect(r.controlsLocked).toBe(true);
    steps(r, 0.3);
    expect(on('river-exit-seal')).toBe(true);
    expect(on('river-cap')).toBe(true);
    // Gravity is down again, the hero let go and lands on the plate (it is beneath them, not beside).
    steps(r, 1.2);
    expect(r.sideways).toBe(false);
    expect(r.viewTurned).toBe(false);
    expect(body.state).toBe('ATTACHED');
    expect(body.surfaceNormal.y).toBeCloseTo(-1, 3);
    expect(body.position.y).toBeCloseTo(RIVER_EXIT_SEAL.y - C.PLAYER_PHYSICS_R, 0);
    expect(on('river-cap')).toBe(true);
    // The wall in front breaks, then the controls return.
    steps(r, 0.3);
    expect(on('river-cap')).toBe(false);
    expect(r.controlsLocked).toBe(true);
    steps(r, 0.6);
    expect(r.controlsLocked).toBe(false);
    // A restart behind the river keeps it that way (open way forward, sealed way back).
    r.restartAtCheckpoint(cp('cp-wreck'));
    expect(on('river-cap')).toBe(false);
    expect(on('river-exit-seal')).toBe(true);
    // A restart before the river puts the plates back.
    r.restartAtCheckpoint(cp('cp-river'));
    expect(on('river-cap')).toBe(true);
    expect(on('river-exit-seal')).toBe(false);
  });

  it('the river jellies: a hero on top slides off toward the nearer end; the whole underside stings', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-river'));
    const jelly = r.giantJellies.find((j) => j.def.side)!;
    expect(jelly.def.slide).toBeGreaterThan(0);
    // The sting covers the bell's whole width (not just the middle of the tentacles).
    const tent = jelly.tentacles.shape as { y: number; h: number };
    expect(tent.h).toBeCloseTo(jelly.w, 5);
    for (const side of [-1, 1]) {
      r.restartAtCheckpoint(cp('cp-river'));
      const body = r.player.body;
      const cap = jelly.cap.shape as { x: number; y: number; h: number };
      body.state = 'ATTACHED';
      body.canAttach = true;
      body.surfaceNormal.x = -1;
      body.surfaceNormal.y = 0;
      body.position.x = cap.x - C.PLAYER_PHYSICS_R;
      body.position.y = cap.y + cap.h / 2 + side * 20;
      // Hand the collider to the runtime the way a landing would.
      (r as unknown as { attachedCollider: unknown }).attachedCollider = jelly.cap;
      const start = body.position.y - (cap.y + cap.h / 2);
      steps(r, 0.3);
      const moved = body.position.y - (jelly.cap.shape as { y: number }).y - cap.h / 2;
      expect(Math.sign(moved)).toBe(side);
      expect(Math.abs(moved)).toBeGreaterThan(Math.abs(start));
      // Past the rim it lets go (sinking on to the river's floor would put it back at the start).
      let letGo = false;
      for (let t = 0; t < 3 && !letGo; t += C.FIXED_DT) {
        r.fixedUpdate(C.FIXED_DT);
        letGo = body.state !== 'ATTACHED';
      }
      expect(letGo).toBe(true);
    }
  });

  it('the river jellies: landing on a bell does not refill the ink (a bell in the garden does)', () => {
    const land = (jelly: GameplayRuntime['giantJellies'][number], r: GameplayRuntime): number => {
      const body = r.player.body;
      const cap = jelly.cap.shape as { x: number; y: number; w: number; h: number };
      r.player.ink = 10;
      body.state = 'SWIMMING';
      body.canAttach = true;
      r.player.reattachCooldown = 0;
      if (jelly.def.side) {
        body.position.x = cap.x - C.PLAYER_PHYSICS_R - 4;
        body.position.y = cap.y + cap.h / 2 + 5;
        body.velocity.x = 60;
        body.velocity.y = 0;
      } else {
        body.position.x = cap.x + cap.w / 2;
        body.position.y = cap.y - C.PLAYER_PHYSICS_R - 4;
        body.velocity.x = 0;
        body.velocity.y = 60;
      }
      steps(r, 0.4);
      expect(body.state).toBe('ATTACHED');
      return r.player.ink;
    };
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-river'));
    expect(land(r.giantJellies.find((j) => j.def.side)!, r)).toBeCloseTo(10, 5);
    r.restartAtCheckpoint(0);
    expect(land(r.giantJellies.find((j) => !j.def.side)!, r)).toBeCloseTo(C.INK_MAX, 5);
  });

  it('the river: sinking toward its floor puts the hero back at the START of the river, for 1 HP', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-river'));
    const body = r.player.body;
    steps(r, 0.2);
    expect(body.state).toBe('ATTACHED');
    // Cling to a shelf high up the river ...
    const shelf = r.crumbles.find((f) => f.collider.id === 'river-shelf-1')!.collider.shape as { x: number; y: number };
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = shelf.x - C.PLAYER_PHYSICS_R - 4;
    body.position.y = shelf.y + 50;
    body.velocity.x = 100;
    body.velocity.y = 0;
    steps(r, 0.15);
    expect(body.state).toBe('ATTACHED');
    expect(body.position.y).toBeLessThan(RIVER_START_SHELF.y - 150);
    // ... (the last hold gave no ink, as on a jelly) then sink to the river's floor: back on the landing shelf.
    r.player.onAttached(true);
    r.player.ink = 10;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.position.x = RIVER.floorX - 20;
    steps(r, 0.05);
    expect(body.state).toBe('ATTACHED');
    expect(body.position.x).toBeCloseTo(RIVER_START_SHELF.x - C.PLAYER_PHYSICS_R, 0);
    expect(body.position.y).toBeCloseTo(RIVER_START_SHELF.y + 70, 0);
    expect(body.surfaceNormal.x).toBeCloseTo(-1, 3);
    expect(r.player.hp).toBe(2);
    // Clinging to the start shelf gives the ink back.
    steps(r, 0.5);
    expect(r.player.ink).toBeGreaterThan(10);
    // It holds on to the shelf (no second fall right away).
    expect(body.state).toBe('ATTACHED');
    expect(r.player.hp).toBe(2);
  });

  it('the shoal: a flash scatters the fish and puts their lights out', () => {
    const r = makeRuntime();
    r.respawn();
    const shoal = r.shoals[0];
    const f = shoal.fish[0];
    expect(shoal.flash({ x: f.shape.x + 10, y: f.shape.y }, T.INK_FLASH_RADIUS)).toBe(true);
    expect(f.darkFor).toBeGreaterThan(0);
    const x0 = f.shape.x;
    shoal.update(0.05);
    expect(Math.abs(f.shape.x - x0)).toBeGreaterThan(20);
  });
});
