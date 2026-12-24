import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { BubbleJet } from '../BubbleJet';
import { BulkheadChase, chaseDifficultyFactor } from '../BulkheadChase';
import { PulsingHazard } from '../../enemies/PulsingHazard';
import { InkCloud } from '../InkCloud';
import { LAB_CONSTANTS as L } from '../labConstants';
import { LiveWire } from '../LiveWire';
import { NetArm } from '../NetArm';
import { SideClamp } from '../SideClamp';
import type { RectShape } from '../../../physics/types';

function advance(update: (dt: number) => void, seconds: number): void {
  for (let t = 0; t < seconds - 1e-9; t += C.FIXED_DT) update(C.FIXED_DT);
}

/** Past the rush to its place and the run-up. */
const settle = (chase: BulkheadChase, playerY: number) => {
  advance((dt) => chase.update(dt, playerY), L.CHASE_APPROACH_FROM / L.CHASE_APPROACH_SPEED + L.CHASE_RAMP_S + 0.1);
};

describe('BubbleJet', () => {
  it('continuous jets are always on; pulsed jets only in the active phase', () => {
    const continuous = new BubbleJet('a', { origin: { x: 100, y: 0 }, length: 300 });
    expect(continuous.zone.enabled).toBe(true);
    const pulsed = new BubbleJet('b', { origin: { x: 100, y: 0 }, length: 300, pulse: true });
    expect(pulsed.timeline?.phase).toBe('rest');
    expect(pulsed.zone.enabled).toBe(false);
    advance((dt) => pulsed.update(dt), L.JET_PULSE.rest + L.JET_PULSE.telegraph + 0.1);
    expect(pulsed.timeline?.phase).toBe('active');
    expect(pulsed.zone.enabled).toBe(true);
  });

  it('normalizes a slanted axis', () => {
    const jet = new BubbleJet('c', { origin: { x: 0, y: 0 }, axis: { x: 1, y: -1 }, length: 200 });
    expect(Math.hypot(jet.zone.axis.x, jet.zone.axis.y)).toBeCloseTo(1);
  });
});

describe('NetArm', () => {
  const headX = (net: NetArm) => (net.head.shape as RectShape).x;

  it('stays in during rest and telegraph, shoots out with an overshoot, then retracts', () => {
    const net = new NetArm('n', { side: 'left', y: -500 });
    expect(net.extension).toBe(0);
    expect(net.head.enabled).toBe(false);
    advance((dt) => net.update(dt), L.NET_TIMING.rest + L.NET_TIMING.telegraph - 0.05);
    expect(net.timeline.phase).toBe('telegraph');
    expect(net.extension).toBe(0);

    let maxExt = 0;
    advance((dt) => {
      net.update(dt);
      maxExt = Math.max(maxExt, net.extension);
    }, 0.05 + L.NET_EXTEND_S + 0.05);
    expect(net.timeline.phase).toBe('active');
    expect(maxExt).toBeGreaterThan(1);
    expect(net.head.enabled).toBe(true);
    expect(net.shaft.enabled).toBe(true);
    expect(headX(net)).toBeGreaterThan(net.faceX + net.reach * 0.8);

    advance((dt) => net.update(dt), L.NET_TIMING.active + L.NET_TIMING.recover);
    expect(net.timeline.phase).toBe('rest');
    expect(net.extension).toBe(0);
    expect(net.head.enabled).toBe(false);
  });

  it('a right-side net extends toward the left', () => {
    const net = new NetArm('r', { side: 'right', y: -500, offset: L.NET_TIMING.rest + L.NET_TIMING.telegraph + 0.3 });
    expect(net.extension).toBeCloseTo(1);
    expect(headX(net)).toBeLessThan(net.faceX - net.reach * 0.8);
  });

  it('blinding keeps it retracted and it only rejoins the rhythm at the next rest phase', () => {
    const net = new NetArm('s', { side: 'left', y: -500, sensor: true });
    expect(net.sensorPosition).not.toBeNull();
    advance((dt) => net.update(dt), L.NET_TIMING.rest + L.NET_TIMING.telegraph + 0.3);
    expect(net.extension).toBeGreaterThan(0.9);

    net.blind(1);
    advance((dt) => net.update(dt), L.NET_TIMING.recover + 0.05);
    expect(net.extension).toBe(0);
    expect(net.head.enabled).toBe(false);

    // Blindness is over in the middle of a later cycle: never extend without a fresh telegraph.
    const cycle = net.timeline.cycleLength;
    let extendedWithoutWarning = false;
    let sawRest = false;
    advance((dt) => {
      net.update(dt);
      if (net.timeline.phase === 'rest' && net.blindTimer === 0) sawRest = true;
      if (!sawRest && net.extension > 0) extendedWithoutWarning = true;
    }, cycle * 2);
    expect(extendedWithoutWarning).toBe(false);
    expect(net.armed).toBe(true);
  });

  it('nets without a sensor cannot be blinded', () => {
    const net = new NetArm('x', { side: 'left', y: 0 });
    net.blind();
    expect(net.blinded).toBe(false);
  });
});

describe('InkCloud', () => {
  it('sits behind the launch point and fades out', () => {
    const cloud = new InkCloud({ x: 100, y: 100 }, { x: 0, y: -1 });
    expect(cloud.position.y).toBeGreaterThan(100);
    expect(cloud.touchesCircle({ x: 100, y: 100 + cloud.radius }, 5)).toBe(true);
    expect(cloud.touchesCircle({ x: 100, y: 100 + cloud.radius + 40 }, 5)).toBe(false);
    cloud.update(cloud.life + 0.01);
    expect(cloud.alive).toBe(false);
    expect(cloud.touchesCircle(cloud.position, 5)).toBe(false);
  });
});

describe('LiveWire', () => {
  it('is harmless at rest and dangerous only while discharging', () => {
    const wire = new LiveWire('w', { kind: 'hanging', anchor: { x: 200, y: -300 }, length: 120 });
    expect(wire.collider.enabled).toBe(false);
    expect(wire.b).toEqual({ x: 200, y: -180 });
    advance((dt) => wire.update(dt), L.WIRE_TIMING.rest + L.WIRE_TIMING.telegraph + 0.1);
    expect(wire.timeline.phase).toBe('active');
    expect(wire.collider.enabled).toBe(true);
    expect(wire.collider.tag).toBe('electric');
  });

  it('a pendulum swings around its anchor', () => {
    const wire = new LiveWire('p', { kind: 'pendulum', anchor: { x: 225, y: 0 }, length: 100, amplitude: 0.8, period: 2 });
    expect(wire.b.x).toBeCloseTo(225);
    advance((dt) => wire.update(dt), 0.5);
    expect(wire.angle).toBeCloseTo(0.8, 1);
    expect(wire.b.x).toBeGreaterThan(225 + 60);
    expect(Math.hypot(wire.b.x - 225, wire.b.y)).toBeCloseTo(100);
  });
});

describe('SideClamp', () => {
  it('closes after the telegraph, always leaving the middle gap, faces dangerous only when closing', () => {
    const clamp = new SideClamp('c', { y: -400, height: 40, gap: 120 });
    expect(clamp.closure).toBe(0);
    expect(clamp.left.enabled).toBe(false);
    advance((dt) => clamp.update(dt), L.CLAMP_TIMING.rest + L.CLAMP_TIMING.telegraph + L.CLAMP_CLOSE_S + 0.05);
    expect(clamp.closure).toBeCloseTo(1, 2);
    expect(clamp.left.enabled).toBe(true);
    const left = clamp.left.shape as RectShape;
    const right = clamp.right.shape as RectShape;
    const gap = right.x - (left.x + left.w);
    expect(gap).toBeCloseTo(120, 0);
    expect(clamp.left.knockback?.kind).toBe('up-inward');
  });
});

describe('BulkheadChase', () => {
  it('comes close, waits for as long as the player holds on, and sets off with their first jump', () => {
    const chase = new BulkheadChase({ waitY: -900, triggerY: -1000, stopY: -3000 });
    expect(chase.update(0.1, -950, false)).toBeNull();
    expect(chase.state).toBe('idle');
    const seen: unknown[] = [];
    advance((dt) => seen.push(chase.update(dt, -950, true)), 5);
    expect(seen.filter(Boolean)).toEqual(['halted']);
    expect(chase.state).toBe('waiting');
    expect(chase.lineY).toBe(-950 + L.CHASE_START_GAP);
    expect(chase.update(0.01, -955, false)).toBe('started');
    chase.update(0.1, -955, false);
    expect(chase.speed).toBeLessThan(L.CHASE_BASE_SPEED / 4);
    expect(chase.lineY).toBeLessThan(-950 + L.CHASE_START_GAP);
  });

  it('a jump before it arrives does not hide it: it still rushes in close first', () => {
    const chase = new BulkheadChase({ waitY: 0, triggerY: -1000, stopY: -9000 });
    chase.update(0.01, -10, true);
    expect(chase.update(0.01, -20, false)).toBe('started');
    advance((dt) => chase.update(dt, -200), L.CHASE_APPROACH_FROM / L.CHASE_APPROACH_SPEED);
    expect(chase.lineY).toBeCloseTo(-10 + L.CHASE_START_GAP, 0);
  });

  it('starts below the player once triggered and climbs at the base speed', () => {
    const chase = new BulkheadChase({ triggerY: -1000, stopY: -3000 });
    expect(chase.update(0.1, -900)).toBeNull();
    expect(chase.update(0.1, -1001)).toBe('started');
    settle(chase, -2000);
    const before = chase.lineY;
    chase.update(0.5, before - 300);
    expect(before - chase.lineY).toBeCloseTo(L.CHASE_BASE_SPEED / 2);
  });

  it('speeds up when the player is far ahead (rubber band) and slows after a hit', () => {
    const chase = new BulkheadChase({ triggerY: 0, stopY: -10000 });
    chase.start(0);
    settle(chase, -2000);
    chase.update(0.01, -3000); // far ahead → capped catch-up
    expect(chase.speed).toBe(L.CHASE_MAX_SPEED);
    chase.update(0.01, chase.lineY - 200); // close: base speed
    expect(chase.speed).toBeCloseTo(L.CHASE_BASE_SPEED);
    chase.onPlayerHit();
    chase.update(0.01, chase.lineY - 200);
    expect(chase.speed).toBeCloseTo(L.CHASE_BASE_SPEED * L.CHASE_HIT_SLOW_FACTOR);
  });

  it('catches a player who stays still, and stops for good at the valve', () => {
    const chase = new BulkheadChase({ triggerY: 0, stopY: -5000 });
    chase.start(0);
    let result = null;
    for (let i = 0; i < 600 && result !== 'caught'; i++) result = chase.update(C.FIXED_DT, 0);
    expect(result).toBe('caught');

    const other = new BulkheadChase({ triggerY: 0, stopY: -5000 });
    other.start(0);
    expect(other.update(0.1, -5001)).toBe('stopped');
    expect(other.update(5, 0)).toBeNull();
    expect(other.proximity(0)).toBe(0);
  });

  it('proximity grows as the line gets closer', () => {
    const chase = new BulkheadChase({ triggerY: 0, stopY: -5000 });
    chase.start(0);
    expect(chase.proximity(0)).toBe(0); // still far below, rushing in
    expect(chase.proximity(chase.lineY - L.CHASE_NEAR_GAP / 2)).toBeCloseTo(0.5);
  });
});

describe('difficulty (hazard speed multiplier)', () => {
  it('swings the pendulum wire faster on hard', () => {
    const def = { kind: 'pendulum' as const, anchor: { x: 0, y: 0 }, length: 100, amplitude: 0.8, period: 4 };
    const normal = new LiveWire('n', def, 1);
    const hard = new LiveWire('h', def, 2);
    normal.update(1);
    hard.update(0.5);
    expect(hard.angle).toBeCloseTo(normal.angle);
  });

  it('speeds up pulsing hazards but keeps the warning readable', () => {
    const shape: RectShape = { kind: 'rect', x: 0, y: 0, w: 10, h: 10 };
    const timing = { warning: 1, active: 1, off: 2 };
    const hard = new PulsingHazard('h', shape, timing, 2);
    advance((dt) => hard.update(dt), 0.6);
    // The 1 s warning becomes 0.5 s (never shorter): the hazard is already active at 0.6 s.
    expect(hard.collider.enabled).toBe(true);
  });

  it('applies only half of the difficulty to the chase', () => {
    expect(chaseDifficultyFactor(1)).toBe(1);
    expect(chaseDifficultyFactor(1.25)).toBeCloseTo(1.125);
    expect(chaseDifficultyFactor(0.8)).toBeCloseTo(0.9);
    const easy = new BulkheadChase({ triggerY: 0, stopY: -5000 }, chaseDifficultyFactor(0.8));
    const hard = new BulkheadChase({ triggerY: 0, stopY: -5000 }, chaseDifficultyFactor(1.25));
    easy.update(0.016, 0);
    hard.update(0.016, 0);
    for (const chase of [easy, hard]) {
      settle(chase, -1000);
      chase.update(0.01, chase.lineY - 200);
    }
    expect(hard.speed).toBeGreaterThan(easy.speed);
    expect(hard.speed).toBeCloseTo(L.CHASE_BASE_SPEED * 1.125);
  });
});
