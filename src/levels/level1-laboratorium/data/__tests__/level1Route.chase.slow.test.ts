import { describe, expect, it } from 'vitest';
import { DIFFICULTY_PRESETS } from '../../../../engine/difficulty';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { LAB_CONSTANTS as L } from '../../../../game/hazards/labConstants';
import { LEVEL1 as MAP } from '../level1Script';

/**
 * The bulkhead chase against the bots. Part of `npm run test:slow`: run it after changing the level data, the physics,
 * `game/hazards` or `game/bots`. The parts are separate files, so Vitest runs them side by side.
 */
describe('level 1 map: chase (slow)', () => {
  // The chase and the faster hazards of the hard difficulty still leave the shaft beatable.
  it('section 5 (shaft) can be climbed on the hard difficulty', async () => {
    const shaft = MAP.sections.length - 1;
    const hard = DIFFICULTY_PRESETS.hard;
    const { run } = await findPlayableRoute(MAP, shaft, { hazardSpeedMultiplier: hard.hazardSpeedMultiplier, chaseSpeedMultiplier: hard.chaseSpeedMultiplier });
    expect(run.blockedAt, run.reason).toBeNull();
  }, 60_000);

  // Chase pace tuned after playtests: an efficient climber is never caught, and the bulkheads
  // start close enough to be seen at once.
  it('the chase presses an efficient climber without catching them', async () => {
    const shaft = MAP.sections.length - 1;
    const { run } = await findPlayableRoute(MAP, shaft);
    expect(run.blockedAt, run.reason).toBeNull();
    // The bot never waits to aim, so it pulls ahead during the run-up and stays there; humans lose
    // ground and get pressed.
    expect(run.minChaseGap).toBeLessThanOrEqual(400);
    expect(run.minChaseGap).toBeGreaterThan(100);
  }, 60_000);

  // R1: after the shaft grew to 4000 px the bulkheads caught a player who aims for 0.4 s per shot;
  // the tuned pace presses them hard (the proximity warning shows) but lets them through.
  it('the chase presses a careful climber (0.4 s of aiming per shot) without catching them', async () => {
    const shaft = MAP.sections.length - 1;
    const { run } = await findPlayableRoute(MAP, shaft, { aimDelayS: 0.4 });
    expect(run.blockedAt, run.reason).toBeNull();
    expect(run.minChaseGap).toBeLessThan(L.CHASE_NEAR_GAP);
    expect(run.minChaseGap).toBeGreaterThan(50);
  }, 60_000);
});
