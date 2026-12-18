import { describe, expect, it } from 'vitest';
import { LAB_CONSTANTS as L } from '../../../../game/hazards/labConstants';
import { GameplayRuntime } from '../../../../game/GameplayRuntime';
import { validateLevel } from '../../../../game/level/levelValidation';
import { TimeController } from '../../../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { LAB_BLACKOUT_SECTION, LAB_MECHANICS_MAP as MAP } from '../labMechanicsMap';

function runtime(): GameplayRuntime {
  return new GameplayRuntime(MAP, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => 200,
    maxHp: 3,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: 1,
  });
}

describe('lab mechanics polygon map', () => {
  it('passes the structural level checks', () => {
    expect(validateLevel(MAP)).toEqual([]);
  });

  it('has one section per stage B mechanic, the blackout included', () => {
    expect(MAP.sections.map((s) => s.id)).toEqual(['jets', 'membranes', 'wires', 'nets', 'clamps', 'blackout', 'chase', 'machines', 'platforms', 'finish']);
    expect(LAB_BLACKOUT_SECTION).toBe(5);
  });

  it('closed clamps always leave a gap of at least 2.5 player radii', () => {
    for (const clamp of MAP.clamps ?? []) {
      expect(clamp.gap).toBeGreaterThanOrEqual(L.CLAMP_MIN_GAP_RADII * C.PLAYER_PHYSICS_R);
    }
  });

  it('no hazard reaches a section spawn point at any moment of its cycle', () => {
    const r = runtime();
    for (let i = 0; i < 60 * 8; i++) {
      r.fixedUpdate(C.FIXED_DT);
      for (const section of MAP.sections) {
        const hit = r.physics.findHazardOverlap(section.spawn, C.PLAYER_PICKUP_R);
        expect(hit, `section ${section.id} at t=${(i / 60).toFixed(2)}`).toBeNull();
      }
    }
  });

  it('the chase starts above its trigger and stops at the safe pocket', () => {
    const chase = MAP.chase!;
    const section = MAP.sections.find((s) => s.id === 'chase')!;
    expect(chase.triggerY).toBeLessThan(section.spawn.y);
    expect(chase.stopY).toBeGreaterThan(section.top);
  });
});
