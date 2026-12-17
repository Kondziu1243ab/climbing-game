import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../engine/TimeController';
import { BubbleJet } from '../../../entities/hazards/BubbleJet';
import { LAB_CONSTANTS as L } from '../../../entities/hazards/labConstants';
import { LiveWire } from '../../../entities/hazards/LiveWire';
import { depthAtY } from '../../../game/depthMapping';
import { GameplayRuntime } from '../../../game/GameplayRuntime';
import { staticWorldFor, validateLevel } from '../../../game/levelValidation';
import { checkSectionRoute } from '../../../game/reachability';
import { replayRoute } from '../../../game/routeReplay';
import { closestSegmentT } from '../../../physics/collision';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { PhysicsBody, Vec2 } from '../../../physics/types';
import { LEVEL1_BLACKOUT_ZONE, SHAFT_LEFT, SHAFT_RIGHT } from '../level1Map';
import { LEVEL1 as MAP } from '../level1Script';

const section = (id: string) => MAP.sections.find((s) => s.id === id)!;

describe('level 1 map: structure', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('has the five sections from the design, bottom to top', () => {
    expect(MAP.sections.map((s) => s.id)).toEqual(['quarantine', 'aquariums', 'filtration', 'lockdown', 'shaft']);
  });

  it('maps section boundaries to the story depth milestones (3000 → 2000 m)', () => {
    const milestones = [2850, 2600, 2350, 2180, 2000];
    expect(depthAtY(MAP.depth, 0)).toBe(3000);
    MAP.sections.forEach((s, i) => {
      expect(depthAtY(MAP.depth, s.top)).toBeCloseTo(milestones[i]);
    });
  });

  it('places CP1 at the start of section 3 and CP2 right before the chase section', () => {
    const [start, cp1, cp2] = MAP.checkpoints;
    expect(start.spawn.y).toBeLessThanOrEqual(0);
    expect(cp1.activateY).toBe(MAP.sections[2].bottom);
    expect(cp2.activateY).toBe(MAP.sections[4].bottom);
    expect(MAP.checkpoints).toHaveLength(3);
  });

  it('keeps eaten shrimps eaten until a restart', () => {
    expect(MAP.shrimpRespawnS).toBeNull();
  });

  it('puts no shrimp inside a solid', () => {
    const world = staticWorldFor(MAP);
    for (const p of MAP.shrimps) {
      const body: PhysicsBody = {
        position: { ...p }, velocity: { x: 0, y: 0 }, mass: 1, radius: 8, state: 'SWIMMING',
        surfaceNormal: { x: 0, y: -1 }, speedMultiplier: 1, impulseMultiplier: 1, canAttach: false,
      };
      world.step(body, C.FIXED_DT, 0.001);
      expect(Math.hypot(body.position.x - p.x, body.position.y - p.y), `shrimp at ${p.x},${p.y}`).toBeLessThan(1);
    }
  });
});

describe('level 1 map: design rules', () => {
  // Stage C7 automated run-through: a bot finds a route that only shoots from sticky surfaces
  // (no shrimps, no mid-water shots), then plays it in the real runtime with every hazard and the
  // chase running, waiting on the wall for safe moments like a careful player.
  MAP.sections.forEach((s, i) => {
    it(`section ${i + 1} (${s.id}) can be climbed without shrimps, with hazards running`, () => {
      const route = checkSectionRoute(MAP, i);
      expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
      const run = replayRoute(MAP, i, route.path);
      const blocked = run.blockedAt !== null ? route.path[run.blockedAt].position : null;
      expect(run.blockedAt, blocked ? `shot to ${blocked.x.toFixed(0)},${blocked.y.toFixed(0)}: ${run.reason}` : '').toBeNull();
      // Hazards never make the player wait longer than one net cycle.
      expect(Math.max(...run.waits)).toBeLessThan(4);
    }, 120_000);
  });

  // The chase and the faster hazards of the hard difficulty still leave the shaft beatable.
  it('section 5 (shaft) can be climbed on the hard difficulty', () => {
    const shaft = MAP.sections.length - 1;
    const route = checkSectionRoute(MAP, shaft);
    const run = replayRoute(MAP, shaft, route.path, { hazardSpeedMultiplier: 1.25 });
    expect(run.blockedAt, run.reason).toBeNull();
  }, 60_000);

  // Chase pace tuned in F3: a fluent climber (0.4 s of aiming per shot) feels the bulkheads
  // close behind (within ~350 px) but is not caught; a careful one (0.8 s) still escapes.
  it('the chase presses a fluent climber without catching a careful one', () => {
    const shaft = MAP.sections.length - 1;
    const route = checkSectionRoute(MAP, shaft);
    const fluent = replayRoute(MAP, shaft, route.path, { aimDelayS: 0.4 });
    expect(fluent.blockedAt, fluent.reason).toBeNull();
    expect(fluent.minChaseGap).toBeLessThan(400);
    const careful = replayRoute(MAP, shaft, route.path, { aimDelayS: 0.8 });
    expect(careful.blockedAt, careful.reason).toBeNull();
    expect(careful.minChaseGap).toBeGreaterThan(50);
  }, 60_000);

  it('no hazard ever reaches a section spawn or a checkpoint', () => {
    const runtime = new GameplayRuntime(MAP, {
      time: new TimeController(),
      getPull: () => null,
      getMaxDrag: () => 200,
      maxHp: 3,
      inkRestoreMultiplier: 1,
      hazardSpeedMultiplier: 1,
    });
    const points = [...MAP.sections.map((s) => s.spawn), ...MAP.checkpoints.map((c) => c.spawn)];
    for (let i = 0; i < 60 * 10; i++) {
      runtime.fixedUpdate(C.FIXED_DT);
      for (const p of points) {
        expect(runtime.physics.findHazardOverlap(p, C.PLAYER_PICKUP_R), `spawn ${p.x},${p.y} at t=${(i / 60).toFixed(2)}`).toBeNull();
      }
    }
  });

  it('closed clamps always leave a gap of at least 2.5 player radii', () => {
    expect(MAP.clamps?.length).toBeGreaterThan(0);
    for (const clamp of MAP.clamps ?? []) {
      expect(clamp.gap).toBeGreaterThanOrEqual(L.CLAMP_MIN_GAP_RADII * C.PLAYER_PHYSICS_R);
    }
  });

  it('the channel narrows toward the finale (the chase shaft is narrower than the quarantine)', () => {
    expect(SHAFT_RIGHT - SHAFT_LEFT).toBeLessThan(370);
  });

  it('the blackout stretch only contains hazard types met earlier in the level', () => {
    type Kind = 'jet' | 'net' | 'wire' | 'clamp' | 'membrane' | 'glass';
    const items: { kind: Kind; y: number }[] = [
      ...(MAP.jets ?? []).map((j) => ({ kind: 'jet' as const, y: j.origin.y })),
      ...(MAP.nets ?? []).map((n) => ({ kind: 'net' as const, y: n.y })),
      ...(MAP.wires ?? []).map((w) => ({ kind: 'wire' as const, y: w.kind === 'gate' ? w.a.y : w.anchor.y })),
      ...(MAP.clamps ?? []).map((c) => ({ kind: 'clamp' as const, y: c.y })),
      ...MAP.solids
        .filter((s) => s.surface === 'BOUNCE_PAD' || s.surface === 'NON_STICKY')
        .map((s) => ({ kind: (s.surface === 'BOUNCE_PAD' ? 'membrane' : 'glass') as Kind, y: (s.shape as { y: number }).y })),
    ];
    const { top, bottom } = LEVEL1_BLACKOUT_ZONE;
    const inZone = items.filter((it) => it.y <= bottom && it.y >= top);
    expect(inZone.length).toBeGreaterThan(0);
    for (const it of inZone) {
      const metBefore = items.some((o) => o.kind === it.kind && o.y > bottom);
      expect(metBefore, `${it.kind} at y=${it.y} first appears in the blackout`).toBe(true);
    }
  });

  it('the first jet carries a passive player up without touching any wire (safe outlet)', () => {
    const world = staticWorldFor(MAP);
    const def = MAP.jets![0];
    const jet = new BubbleJet('first', def);
    jet.update(0);
    world.addForceZone(jet.zone);
    const wires = (MAP.wires ?? []).map((w, i) => new LiveWire(`w${i}`, w));
    const body: PhysicsBody = {
      position: { x: def.origin.x, y: def.origin.y - C.PLAYER_PHYSICS_R - 30 },
      velocity: { x: 0, y: 0 }, mass: 1, radius: C.PLAYER_PHYSICS_R, state: 'SWIMMING',
      surfaceNormal: { x: 0, y: -1 }, speedMultiplier: 1, impulseMultiplier: 1, canAttach: false,
    };
    let apex = body.position.y;
    for (let i = 0; i < 60 * 6; i++) {
      world.step(body, C.FIXED_DT);
      apex = Math.min(apex, body.position.y);
      for (const wire of wires) {
        const a: Vec2 = { x: wire.shape.ax, y: wire.shape.ay };
        const b: Vec2 = { x: wire.shape.bx, y: wire.shape.by };
        const t = closestSegmentT(body.position.x, body.position.y, a.x, a.y, b.x, b.y);
        const d = Math.hypot(a.x + (b.x - a.x) * t - body.position.x, a.y + (b.y - a.y) * t - body.position.y);
        expect(d, `wire ${wire.collider.id} at t=${(i / 60).toFixed(2)}`).toBeGreaterThan(C.PLAYER_HURTBOX_R + L.WIRE_RADIUS_ARC);
      }
    }
    // The stream really lifts the player well above its outlet.
    expect(apex).toBeLessThan(def.origin.y - def.length);
  });

  it('the bulkhead chase arms inside the shaft and stops before the valve', () => {
    const shaft = section('shaft');
    const chase = MAP.chase!;
    expect(chase.triggerY).toBeLessThan(shaft.spawn.y);
    expect(chase.triggerY).toBeGreaterThan(shaft.top);
    expect(chase.stopY).toBeGreaterThan(MAP.finish!.y);
    expect(MAP.noDownwardKnockback?.[0]).toEqual({ top: shaft.top, bottom: shaft.bottom });
  });
});
