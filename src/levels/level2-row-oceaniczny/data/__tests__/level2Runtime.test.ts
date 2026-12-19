import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime, type FailReason } from '../../../../game/GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { CANYON_LEDGE, CAPTAIN_LOG, MORAY_EYE_Y, RIVER, RIVER_ENTRY_CAP, RIVER_EXIT_SHELF, RIVER_LEDGE, RIVER_START_SHELF } from '../level2Map';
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

  it('a restart past the moray keeps the quakes going; the start has none', () => {
    const r = makeRuntime();
    r.respawn();
    expect(r.quakes?.phase).toBe('off');
    const crew = LEVEL2.checkpoints.findIndex((c) => c.spawn.y < MORAY_EYE_Y);
    r.restartAtCheckpoint(crew);
    expect(r.quakes?.phase).not.toBe('off');
    r.restartAtCheckpoint(0);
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

  it('the mast: the ledge is out of reach upright, in reach once it leans; the slide ends below the ledge', () => {
    const mast = new FallingMast(LEVEL2.mast!);
    const ledgeTop = { x: CANYON_LEDGE.x + CANYON_LEDGE.w, y: CANYON_LEDGE.y };
    const reach = () =>
      Math.min(...LEVEL2.mast!.yards.map((y) => Math.hypot(mast.point(y.at, -y.half).x - ledgeTop.x, mast.point(y.at, -y.half).y - ledgeTop.y)));
    expect(reach()).toBeGreaterThan(270);
    mast.start();
    let struck = false;
    for (let t = 0; t < 20 && !struck; t += C.FIXED_DT) struck = mast.update(C.FIXED_DT) === 'strike';
    expect(struck).toBe(true);
    expect(reach()).toBeLessThan(200);
    for (let t = 0; t < 20 && mast.state !== 'gone'; t += C.FIXED_DT) mast.update(C.FIXED_DT);
    expect(mast.tip.y).toBeGreaterThan(LEVEL2.mast!.safeY);
  });

  const cp = (id: string) => LEVEL2.checkpoints.findIndex((c) => c.id === id);

  it('the river entry: cling to the rotten wall, it crumbles, the hero drops onto the ledge, only then the view turns', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-chimney'));
    const on = (id: string) => r.physics.colliders.some((c) => c.id === id && c.enabled);
    expect(r.sideways).toBe(false);
    expect(on('river-gate-wall')).toBe(true);
    expect(on('door-river-entry-cap')).toBe(true);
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
    // Clinging to the wall: it cracks and breaks, and the hero is not caught in the air.
    body.state = 'SWIMMING';
    body.canAttach = true;
    body.position.x = RIVER_START_SHELF.x - C.PLAYER_PHYSICS_R - 4;
    body.position.y = RIVER_START_SHELF.y + 120;
    body.velocity.x = 150;
    body.velocity.y = 0;
    steps(r, 0.2);
    expect(body.state).toBe('ATTACHED');
    expect(on('river-gate-wall')).toBe(true);
    steps(r, 1);
    expect(on('river-gate-wall')).toBe(false);
    expect(r.controlsLocked).toBe(true);
    // It falls onto the ledge and holds on; the view is asked to turn, gravity is still down.
    steps(r, 3);
    expect(body.state).toBe('ATTACHED');
    expect(body.position.y).toBeGreaterThan(RIVER_LEDGE.y - 40);
    expect(r.viewTurned).toBe(true);
    expect(r.sideways).toBe(false);
    expect(on('door-river-entry-cap')).toBe(true);
    // Until the scene reports the turn done (a portrait phone never does) nothing changes.
    steps(r, 3);
    expect(r.sideways).toBe(false);
    r.script!.signal('viewTurned');
    steps(r, 0.4);
    expect(r.sideways).toBe(true);
    expect(on('door-river-seal')).toBe(true);
    expect(on('door-river-entry-cap')).toBe(true);
    steps(r, 1.2);
    expect(on('door-river-entry-cap')).toBe(false);
    expect(r.controlsLocked).toBe(false);
    expect(body.state).toBe('ATTACHED');
    // Restarts keep it: the wall stays fallen, the world on its side; before the river it all resets.
    r.restartAtCheckpoint(cp('cp-river'));
    expect(r.sideways).toBe(true);
    expect(r.viewTurned).toBe(true);
    expect(r.controlsLocked).toBe(false);
    expect(on('river-gate-wall')).toBe(false);
    expect(on('door-river-entry-cap')).toBe(false);
    r.restartAtCheckpoint(cp('cp-wreck'));
    expect(r.sideways).toBe(false);
    expect(r.viewTurned).toBe(false);
    r.restartAtCheckpoint(cp('cp-chimney'));
    expect(on('river-gate-wall')).toBe(true);
    expect(on('door-river-entry-cap')).toBe(true);
    expect(r.sideways).toBe(false);
  });

  it('the river entry: nothing carries the hero; the plate above shuts the way around the wall', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-chimney'));
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.position.x = 100;
    body.position.y = RIVER_ENTRY_CAP.y + RIVER_ENTRY_CAP.h + 30;
    body.velocity.x = 0;
    body.velocity.y = -200;
    steps(r, 1);
    expect(body.state).not.toBe('ATTACHED');
    expect(body.position.y).toBeGreaterThan(RIVER_ENTRY_CAP.y + RIVER_ENTRY_CAP.h - 1);
  });

  it('the river exit: walled off until the world turns back; then the way back closes and the wall breaks', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-river'));
    const on = (id: string) => r.physics.colliders.some((c) => c.id === `door-${id}` && c.enabled);
    expect(on('river-cap')).toBe(true);
    expect(on('river-exit-seal')).toBe(false);
    const body = r.player.body;
    // Holding the exit shelf starts the scene; the plate in front stays shut during the turn.
    body.state = 'ATTACHED';
    body.surfaceNormal.x = -1;
    body.surfaceNormal.y = 0;
    body.position.x = RIVER_EXIT_SHELF.x - C.PLAYER_PHYSICS_R;
    body.position.y = RIVER_EXIT_SHELF.y + 60;
    steps(r, 1);
    expect(r.controlsLocked).toBe(true);
    expect(r.viewTurned).toBe(false);
    expect(on('river-cap')).toBe(true);
    // Upright again: the plate behind grows first, then the one in front breaks; only then the controls return.
    steps(r, 1.4);
    expect(on('river-exit-seal')).toBe(true);
    expect(on('river-cap')).toBe(true);
    steps(r, 0.4);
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

  it('the river: sinking toward its floor puts the hero back on the last hold', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(cp('cp-river'));
    const body = r.player.body;
    steps(r, 0.2);
    expect(body.state).toBe('ATTACHED');
    const hold = { ...body.position };
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.position.x = RIVER.floorX - 20;
    steps(r, 0.05);
    expect(body.state).toBe('ATTACHED');
    expect(Math.hypot(body.position.x - hold.x, body.position.y - hold.y)).toBeLessThan(5);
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
