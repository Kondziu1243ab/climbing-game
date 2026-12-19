import { describe, expect, it } from 'vitest';
import { PhysicsWorld } from '../../../physics/PhysicsWorld';
import type { LevelDef } from '../../level/LevelDef';
import { TrenchSystems } from '../TrenchSystems';

const level = {
  jellyfish: [{ x: 260, y: -300 }],
  anglers: [{ x: 100, y: -200 }],
  rocks: [{ x: 300, y: -800 }],
  darkness: [
    { y: 0, opacity: 0.8 },
    { y: -1000, opacity: 0.4 },
  ],
} as unknown as LevelDef;

function make() {
  const physics = new PhysicsWorld();
  const stunned: unknown[] = [];
  const trench = new TrenchSystems(level, 1, physics, { stunned: (t) => stunned.push(t) });
  return { trench, physics, stunned };
}

describe('TrenchSystems', () => {
  it('registers the hazards as colliders', () => {
    const { physics } = make();
    expect(physics.colliders.length).toBe(3);
  });

  it('is wanted only when the level has something of Level 2', () => {
    expect(TrenchSystems.wanted(level)).toBe(true);
    expect(TrenchSystems.wanted({} as LevelDef)).toBe(false);
  });

  it('an ink shot stuns an angler and slows a jellyfish within 110 px, and only those', () => {
    const { trench, stunned } = make();
    trench.onLaunch({ x: 120, y: -230 });
    expect(trench.anglers[0].state).toBe('stunned');
    expect(trench.jellyfish[0].stunned).toBe(0);
    trench.onLaunch({ x: 260, y: -300 });
    expect(trench.jellyfish[0].stunned).toBeGreaterThan(0);
    expect(stunned.length).toBe(2);
    expect(trench.flashes.length).toBe(2);
  });

  it('a shot far away changes nothing but leaves a flash that expires', () => {
    const { trench } = make();
    trench.onLaunch({ x: 400, y: -900 });
    expect(trench.anglers[0].state).toBe('idle');
    for (let i = 0; i < 60 * 3; i++) trench.update(1 / 60, 1 / 60, { x: 0, y: 0 });
    expect(trench.flashes.length).toBe(0);
  });

  it('the script eases the darkness and the aura, and a restart resets them', () => {
    const { trench } = make();
    expect(trench.darknessOpacity(0)).toBeCloseTo(0.8, 5);
    trench.setDarkness(0, 1);
    for (let i = 0; i < 30; i++) trench.update(1 / 60, 1 / 60, { x: 0, y: 0 });
    expect(trench.darknessOpacity(0)).toBeCloseTo(0.4, 1);
    for (let i = 0; i < 60; i++) trench.update(1 / 60, 1 / 60, { x: 0, y: 0 });
    expect(trench.darknessOpacity(0)).toBe(0);
    trench.setAura(0.3, 0.4);
    expect(trench.auraScale).toBe(0.3);
    for (let i = 0; i < 40; i++) trench.update(1 / 60, 1 / 60, { x: 0, y: 0 });
    expect(trench.auraScale).toBe(1);
    trench.reset();
    expect(trench.darknessScale).toBe(1);
  });

  it('the debug switch clears the darkness', () => {
    const { trench } = make();
    trench.darknessOff = true;
    expect(trench.darknessOpacity(0)).toBe(0);
  });
});
