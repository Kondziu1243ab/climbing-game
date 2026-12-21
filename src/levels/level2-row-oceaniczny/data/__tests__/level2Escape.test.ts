import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime } from '../../../../game/GameplayRuntime';
import { TRENCH_CONSTANTS as T } from '../../../../game/hazards/trenchConstants';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { COLLAPSE_S, HULL_L, HULL_R, MAIN_DECK, SIDE_BREACHES, SIDE_EXIT, SIDE_LANDING, SIDE_LEDGES, SIDE_PERCH, SIDE_START } from '../level2Map';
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
    r.player.body.state = 'SWIMMING';
    expect(pipe.intact).toBe(true);
    expect(pipe.zone.enabled).toBe(false);
    // Up here the hull-crack cutscene plays first: the wreck waits it out, then strikes.
    steps(r, 0.5);
    expect(r.controlsLocked).toBe(true);
    expect(pipe.intact).toBe(true);
    steps(r, 6);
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

/** Climbs out of the broken bridge windows and lets the view finish turning. */
function rollOver(r: GameplayRuntime) {
  r.respawn();
  r.restartAtCheckpoint(checkpoint('cp-bridge'));
  const body = r.player.body;
  body.state = 'SWIMMING';
  body.position.x = 225;
  body.position.y = SIDE_START - 30;
  steps(r, 1);
  expect(r.viewTurned).toBe(true);
  expect(r.controlsLocked).toBe(true);
  expect(r.sideways).toBe(false);
  expect(body.state).toBe('ATTACHED');
  // The scene reports the turn once the picture has turned.
  r.script!.signal('viewTurned');
  steps(r, 3);
}

function cling(r: GameplayRuntime, x: number, y: number) {
  const body = r.player.body;
  body.position.x = x;
  body.position.y = y;
  body.velocity.x = body.velocity.y = 0;
  body.state = 'ATTACHED';
  body.canAttach = true;
  body.surfaceNormal = { x: -1, y: 0 };
}

describe('level 2: the wreck on its side (plan 11 C)', () => {
  it('rolls over past the bridge windows: view, gravity, and a landing on the floor plate', () => {
    const r = makeRuntime();
    rollOver(r);
    expect(r.sideways).toBe(true);
    expect(r.controlsLocked).toBe(false);
    expect(r.player.body.state).toBe('ATTACHED');
    expect(r.player.body.position.x).toBeCloseTo(SIDE_LANDING.x - C.PLAYER_PHYSICS_R, 0);
    expect(r.collapse!.total).toBeCloseTo(COLLAPSE_S.side);
    expect(r.checkpoints.index).toBe(checkpoint('cp-side'));
  });

  it('turns a second time after the river (an earlier turn is not taken for this one)', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-bridge'));
    r.script!.signal('viewTurned');
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.position.x = 225;
    body.position.y = SIDE_START - 30;
    steps(r, 1);
    expect(r.viewTurned).toBe(true);
    expect(r.sideways).toBe(false);
  });

  it('the wreck waits while the view turns: no clock, no strikes', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-bridge'));
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.position.x = 225;
    body.position.y = SIDE_START - 30;
    steps(r, 0.2);
    const left = r.collapse!.left;
    const strikes = r.quakes!.strikes;
    steps(r, 10);
    expect(r.collapse!.left).toBe(left);
    expect(r.quakes!.strikes).toBe(strikes);
  });

  it('a restart on the lying stretch is already turned, on the floor plate', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-side'));
    expect(r.sideways).toBe(true);
    expect(r.viewTurned).toBe(true);
    expect(r.collapse!.total).toBeCloseTo(COLLAPSE_S.side);
    steps(r, 1);
    expect(r.player.body.state).toBe('ATTACHED');
    expect(r.player.body.position.x).toBeCloseTo(SIDE_LANDING.x - C.PLAYER_PHYSICS_R, 0);
  });

  it('through a breach in the floor and back to the last ledge', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-side'));
    const ledge = SIDE_LEDGES[2];
    cling(r, ledge.x - C.PLAYER_PHYSICS_R, ledge.y + ledge.h / 2);
    steps(r, 0.1);
    const hp = r.player.hp;
    const [a, b] = SIDE_BREACHES[0];
    const body = r.player.body;
    body.state = 'SWIMMING';
    body.position.x = HULL_R - 20;
    body.position.y = SIDE_START - (a + b) / 2;
    steps(r, 2);
    expect(r.player.hp).toBe(hp - 1);
    expect(body.state).toBe('ATTACHED');
    expect(body.position.x).toBeCloseTo(ledge.x - C.PLAYER_PHYSICS_R, 0);
  });

  it('the far ledge rights the wreck: the hero drops under the main deck and the hatch opens', () => {
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-side'));
    cling(r, SIDE_EXIT.x - C.PLAYER_PHYSICS_R, SIDE_EXIT.y + SIDE_EXIT.h / 2);
    steps(r, 4);
    expect(r.sideways).toBe(false);
    expect(r.viewTurned).toBe(false);
    expect(r.controlsLocked).toBe(false);
    expect(r.player.body.position.y).toBeGreaterThan(MAIN_DECK);
    expect(r.player.body.position.y).toBeLessThan(MAIN_DECK + 351);
    // Still in the wreck: the hidden clock runs until the hero is out on the deck.
    expect(r.collapse!.active).toBe(true);
    r.player.body.state = 'SWIMMING';
    r.player.body.position.y = MAIN_DECK - 20;
    steps(r, 0.1);
    expect(r.collapse!.active).toBe(false);
    expect(r.quakes!.phase).toBe('off');
  });

  it('pieces tear off and fall toward the floor, and every ledge has room beside them', () => {
    const falls = LEVEL2.rocks!.filter((o) => o.side);
    expect(falls.length).toBeGreaterThanOrEqual(10);
    for (const ledge of SIDE_LEDGES) {
      let clear = 0;
      for (let y = ledge.y; y <= ledge.y + ledge.h; y += 2) {
        if (falls.every((o) => Math.abs(o.y - y) > (o.w ? o.w / 2 : T.ROCK_HURT_R) + C.PLAYER_HURTBOX_R)) clear += 2;
      }
      expect(clear, `ledge at y ${ledge.y}`).toBeGreaterThanOrEqual(30);
    }
    const r = makeRuntime();
    r.respawn();
    r.restartAtCheckpoint(checkpoint('cp-side'));
    const piece = r.trench!.rocks.find((o) => o.def.side)!;
    piece.trigger();
    const x = piece.position.x;
    steps(r, 1.2);
    expect(piece.falling).toBe(true);
    expect(piece.position.x).toBeGreaterThan(x);
    expect(piece.position.y).toBe(piece.def.y);
    expect(SIDE_PERCH.y).toBeGreaterThan(SIDE_START - 30);
    expect(HULL_L).toBeLessThan(piece.position.x);
  });
});
