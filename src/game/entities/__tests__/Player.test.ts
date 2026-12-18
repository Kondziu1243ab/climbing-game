import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { Player } from '../Player';

const FULL_PULL = { x: 0, y: -500 };
const MAX_DRAG = 140;

describe('Player', () => {
  it('launches from a wall: SWIMMING, cooldown, ink spent', () => {
    const p = new Player();
    const shot = p.tryLaunch(FULL_PULL, MAX_DRAG);
    expect(shot.kind).toBe('launch');
    expect(p.state).toBe('SWIMMING');
    expect(p.reattachCooldown).toBeCloseTo(C.REATTACH_COOLDOWN_S);
    expect(p.ink).toBeCloseTo(C.INK_MAX - C.INK_COST_MAX);
    p.update(0.05);
    expect(p.body.canAttach).toBe(false);
    p.update(0.2);
    expect(p.body.canAttach).toBe(true);
  });

  it('mid-water dash overwrites velocity', () => {
    const p = new Player();
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    p.body.velocity.y = 500;
    p.tryLaunch({ x: 500, y: 0 }, MAX_DRAG);
    expect(p.body.velocity.y).toBeCloseTo(0);
    expect(p.body.velocity.x).toBeCloseTo(C.MAX_IMPULSE);
  });

  it('refills ink within ATTACH_INK_REFILL_S after attaching', () => {
    const p = new Player();
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    p.body.state = 'ATTACHED';
    p.onAttached();
    for (let t = 0; t < C.ATTACH_INK_REFILL_S + 0.02; t += 1 / 60) p.update(1 / 60);
    expect(p.ink).toBe(C.INK_MAX);
  });

  it('takes a hit: -1 HP, knockback, hitstun then SWIMMING, invulnerability', () => {
    const p = new Player();
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    expect(p.takeHit({ x: 1, y: 0 })).toBe(true);
    expect(p.hp).toBe(C.PLAYER_MAX_HP - 1);
    expect(p.state).toBe('HURT_KNOCKBACK');
    expect(p.body.velocity.x).toBeGreaterThan(0);
    expect(p.tryLaunch(FULL_PULL, MAX_DRAG).kind).toBe('cancelled');
    expect(p.takeHit({ x: 1, y: 0 })).toBe(false);
    p.update(C.HITSTUN_S + 0.01);
    expect(p.state).toBe('SWIMMING');
    p.update(C.INVULNERABILITY_S);
    expect(p.takeHit({ x: 1, y: 0 })).toBe(true);
  });

  it('shrimp restores ink and stops falling', () => {
    const p = new Player();
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    const before = p.ink;
    p.body.velocity.y = 300;
    p.collectShrimp();
    expect(p.ink).toBeCloseTo(before + C.SHRIMP_INK_RESTORE);
    expect(p.body.velocity.y).toBe(0);
  });

  it('god mode keeps HP', () => {
    const p = new Player();
    p.godMode = true;
    p.takeHit({ x: 0, y: -1 });
    expect(p.hp).toBe(p.maxHp);
  });

  it('grants a small ink reserve when stranded without ink', () => {
    const p = new Player();
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    p.ink = 0;
    p.body.velocity.x = 0;
    p.body.velocity.y = 0;
    for (let i = 0; i < 40; i++) p.update(0.025); // 1 s
    expect(p.ink).toBeGreaterThanOrEqual(C.INK_COST_MAX);
    expect(p.reserveGranted).toBe(true);
    expect(p.canAim).toBe(true);
  });

  it('does not grant the reserve while still moving fast', () => {
    const p = new Player();
    p.tryLaunch(FULL_PULL, MAX_DRAG);
    p.ink = 0;
    p.body.velocity.y = -400;
    for (let i = 0; i < 80; i++) p.update(0.025);
    expect(p.ink).toBe(0);
  });
});
