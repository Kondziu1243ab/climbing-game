import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { PhysicsWorld } from '../../../physics/PhysicsWorld';
import type { Vec2 } from '../../../physics/types';
import { rect, slick, sticky, UP } from '../../level/mapKit';
import type { LevelDef } from '../../level/LevelDef';
import { TimeController } from '../../../engine/TimeController';
import { GameplayRuntime } from '../../GameplayRuntime';
import { Pufferfish } from '../Pufferfish';
import { Polyline } from '../polyline';
import { REEF as R } from '../reefConstants';

const DT = C.FIXED_DT;

function play(extra: Partial<LevelDef>, spawn: Vec2 = { x: 225, y: -16 }): GameplayRuntime {
  const level: LevelDef = {
    floorY: 60,
    topY: -2000,
    sections: [{ id: 'a', bottom: 0, top: -2000, spawn, spawnNormal: UP }],
    checkpoints: [{ id: 'a', spawn, spawnNormal: UP, activateY: 0 }],
    depth: [{ y: 0, meters: 10 }, { y: -2000, meters: 0 }],
    shrimpRespawnS: null,
    solids: [sticky(-40, 0, 530, 80), slick(-40, -2000, 40, 2000), slick(450, -2000, 40, 2000)],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    ...extra,
  };
  const r = new GameplayRuntime(level, { time: new TimeController(), getPull: () => null, getMaxDrag: () => 200, maxHp: 3, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1 });
  r.respawn();
  return r;
}
const steps = (r: GameplayRuntime, s: number, each: () => void = () => {}) => {
  for (let i = 0; i < s / DT; i++) {
    r.fixedUpdate(DT);
    each();
  }
};

describe('Pufferfish', () => {
  const far = { x: 900, y: 0 };
  const run = (p: Pufferfish, s: number, hero = far, flashes: { x: number; y: number; age: number }[] = []) => {
    for (let t = 0; t < s; t += DT) p.update(DT, hero, flashes);
  };
  it('puffs up for the hero or a flash nearby, warns and shrinks', () => {
    for (const [hero, flashes] of [[{ x: 60, y: 0 }, []], [far, [{ x: 100, y: 0, age: 0 }]]] as const) {
      const p = new Pufferfish('p', { x: 0, y: 0 }, 3);
      expect(p.collider.enabled).toBe(false);
      p.update(DT, hero, [...flashes]);
      expect(p.state).toBe('inflating');
      run(p, 0.4);
      expect(p.state).toBe('inflated');
      expect(p.shape.r).toBe(R.PUFF_R);
      run(p, 3);
      expect(p.state).toBe('warning');
      expect(p.collider.enabled).toBe(true);
      run(p, 1.1);
      expect(p.state).toBe('calm');
    }
  });
  it('a new flash renews it; a cork opens when left alone', () => {
    const p = new Pufferfish('p', { x: 0, y: 0 }, 3);
    p.update(DT, { x: 10, y: 0 }, []);
    run(p, 3);
    p.update(DT, far, [{ x: 0, y: 50, age: 0 }]);
    run(p, 2.8);
    expect(p.state).toBe('inflated');
    const cork = new Pufferfish('c', { x: 0, y: 0, cork: true }, 3);
    run(cork, 1.9, { x: 60, y: 0 });
    expect(cork.state).toBe('inflated');
    run(cork, 1.2, { x: 60, y: 0 });
    expect(cork.state).toBe('calm');
    run(cork, 3.7);
    expect(cork.collider.enabled).toBe(true);
  });
  it('throws a hero it grows into and refills their ink', () => {
    const r = play({ puffers: [{ x: 225, y: -76 }] });
    r.player.ink = 5;
    let fastest = 0;
    steps(r, 1.2, () => (fastest = Math.max(fastest, Math.hypot(r.player.body.velocity.x, r.player.body.velocity.y))));
    const p = r.player.body.position;
    expect(Math.hypot(p.x - 225, p.y + 76)).toBeGreaterThanOrEqual(C.PLAYER_PHYSICS_R + R.PUFF_R - 1);
    expect(r.player.hp).toBe(3);
    expect(r.player.body.state === 'ATTACHED' || fastest > 100).toBe(true);
  });
});

describe('ClamCatapult', () => {
  it('launches the hero after a moment, further than any shot', () => {
    const r = play({ clams: [{ x: 225, y: -30, dir: { x: 0, y: -1 } }] }, { x: 225, y: -46 });
    let top = 0;
    let left = -1;
    let t = 0;
    steps(r, 3, () => {
      t += DT;
      top = Math.min(top, r.player.body.position.y);
      if (left < 0 && r.player.body.state !== 'ATTACHED') left = t;
    });
    expect(left).toBeGreaterThan(R.CLAM_CHARGE_S - 0.05);
    expect(left).toBeLessThan(R.CLAM_CHARGE_S + 0.1);
    expect(-46 - top).toBeGreaterThan(450);
  });
  it('lets the hero leap off earlier', () => {
    const r = play({ clams: [{ x: 225, y: -30, dir: { x: 0, y: -1 } }] }, { x: 225, y: -46 });
    steps(r, 0.3);
    r.queueRelease({ x: 60, y: -80 });
    steps(r, 0.1);
    expect(r.player.body.velocity.x).toBeGreaterThan(50);
    expect(r.reef!.clams[0].state).toBe('open');
  });
});

describe('RideAnimal', () => {
  const points = [{ x: 120, y: -100 }, { x: 330, y: -200 }, { x: 120, y: -500 }, { x: 330, y: -700 }];
  it('the turtle carries its rider without drift and waits at the meeting place of the ledge they stand on', () => {
    const stops = [
      { ledge: 0, at: points[0] },
      { ledge: -300, at: points[2] },
    ];
    const r = play({ rides: [{ kind: 'turtle', points, stops }], solids: [sticky(-40, 0, 530, 80), sticky(0, -300, 40, 20)] }, { x: 120, y: -116 });
    const turtle = r.reef!.rides[0];
    steps(r, 0.1);
    const off = r.player.body.position.x - turtle.back.x;
    steps(r, 6);
    expect(r.player.body.state).toBe('ATTACHED');
    expect(r.player.body.position.x - turtle.back.x).toBeCloseTo(off, 3);
    expect(turtle.back.y - r.player.body.position.y).toBeCloseTo(C.PLAYER_PHYSICS_R, 3);
    expect(turtle.along).toBeGreaterThan(500);
    const stopAt = (along: number) => expect(turtle.along).toBeCloseTo(along, 0);
    // On the higher ledge: it comes to that ledge's place and stays.
    Object.assign(r.player.body, { position: { x: 20, y: -300 - C.PLAYER_PHYSICS_R }, velocity: { x: 0, y: 0 }, state: 'SWIMMING', canAttach: true });
    steps(r, 8);
    const second = turtle.track.nearest(points[2]);
    stopAt(second);
    // Down on the floor: back to the first place.
    Object.assign(r.player.body, { position: { x: 40, y: -C.PLAYER_PHYSICS_R }, velocity: { x: 0, y: 0 }, state: 'SWIMMING', canAttach: true });
    steps(r, 8);
    stopAt(0);
  });
  it('the manta goes to and fro on its own', () => {
    const r = play({ rides: [{ kind: 'manta', points: points.slice(0, 2) }] });
    const xs: number[] = [];
    steps(r, 12, () => xs.push(r.reef!.rides[0].back.x));
    expect(Math.min(...xs)).toBeCloseTo(120, 0);
    expect(Math.max(...xs)).toBeCloseTo(330, 0);
  });
  it('a track keeps its ends and knows the nearest place', () => {
    const line = new Polyline(points);
    expect(line.point(0)).toEqual(points[0]);
    expect(line.point(line.length)).toEqual(points[3]);
    expect(line.nearest(line.point(300))).toBeCloseTo(300, 0);
  });
});

describe('bubble water', () => {
  it('carries the hero up to the ceiling, where they cling upside down', () => {
    const r = play({ bubbles: [{ rect: rect(0, -400, 450, 400) }], solids: [sticky(-40, 0, 530, 80), sticky(0, -430, 450, 30)] });
    r.queueRelease({ x: 0, y: -60 });
    steps(r, 3);
    expect(r.player.body.state).toBe('ATTACHED');
    expect(r.player.body.position.y).toBeCloseTo(-400 + C.PLAYER_PHYSICS_R, 0);
    expect(r.player.body.surfaceNormal.y).toBeCloseTo(1);
  });
});

describe('streams', () => {
  const flow = { points: [{ x: 225, y: -200 }, { x: 225, y: -1500 }], speed: 400 };
  const swim = (r: GameplayRuntime, p: Vec2) => {
    r.player.body.position = { ...p };
    r.player.body.velocity = { x: 0, y: 0 };
    r.player.body.state = 'SWIMMING';
    r.physics.launched();
  };
  it('carries at its own speed, near the middle, without sinking', () => {
    const r = play({ streams: [flow] });
    swim(r, { x: 255, y: -300 });
    steps(r, 2);
    expect(r.player.body.velocity.y).toBeCloseTo(-400, -1);
    expect(Math.abs(r.player.body.position.x - 225)).toBeLessThan(10);
  });
  it('lets the hero leap out sideways at every speed', () => {
    for (const speed of [300, 400, 520]) {
      const r = play({ streams: [{ ...flow, speed }] });
      swim(r, { x: 225, y: -300 });
      steps(r, 1.2);
      r.queueRelease({ x: 200, y: 0 });
      steps(r, 0.5);
      expect(r.player.body.position.x).toBeGreaterThan(225 + 60);
    }
  });
  it('the preview matches the flight, also across the edge of a stream', () => {
    const w = new PhysicsWorld();
    w.addForceZone({ kind: 'stream', id: 's', points: flow.points, halfWidth: 60, speed: 400, edge: 18, enabled: true });
    const start = { x: 100, y: -500 };
    const v = { x: 500, y: -300 };
    const dots = w.predict(start, v, 16, 0.9, 9);
    const body = { position: { ...start }, velocity: { ...v }, mass: 1, radius: 16, state: 'SWIMMING' as const, surfaceNormal: UP, speedMultiplier: 1, impulseMultiplier: 1, canAttach: false };
    w.launched();
    for (let i = 0; i < 54; i++) w.step(body, DT);
    expect(body.position.x).toBeCloseTo(dots[8].x, 3);
    expect(body.position.y).toBeCloseTo(dots[8].y, 3);
  });
});
