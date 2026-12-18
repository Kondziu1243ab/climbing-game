import { describe, expect, it } from 'vitest';
import { LAB_CONSTANTS as L } from '../../../../game/hazards/labConstants';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { checkSectionRoute } from '../../../../game/bots/reachability';
import { LEVEL1 as MAP } from '../level1Script';
import { DIFFICULTY_PRESETS } from '../../../../engine/difficulty';

/**
 * Slow route bots of Level 1 (about 45 s): `npm run test:slow`. Run them after changing the level
 * data, the physics, `game/hazards` or `game/bots`; the everyday `npm test` skips them.
 */
describe('level 1 map: route bots (slow)', () => {
  // Stage C7 automated run-through: a bot finds a route that only shoots from sticky surfaces
  // (no shrimps, no mid-water shots), then plays it in the real runtime with every hazard and the
  // chase running, waiting on the wall for safe moments like a careful player.
  MAP.sections.forEach((s, i) => {
    it(`section ${i + 1} (${s.id}) can be climbed without shrimps, with hazards running`, () => {
      const { route, run } = findPlayableRoute(MAP, i);
      expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
      const blocked = run.blockedAt !== null ? route.path[run.blockedAt].position : null;
      expect(run.blockedAt, blocked ? `shot to ${blocked.x.toFixed(0)},${blocked.y.toFixed(0)}: ${run.reason}` : '').toBeNull();
      // Hazards never make the player wait longer than one net cycle.
      expect(Math.max(...run.waits)).toBeLessThan(4);
    }, 120_000);
  });

  // The chase and the faster hazards of the hard difficulty still leave the shaft beatable.
  it('section 5 (shaft) can be climbed on the hard difficulty', () => {
    const shaft = MAP.sections.length - 1;
    const hard = DIFFICULTY_PRESETS.hard;
    const { run } = findPlayableRoute(MAP, shaft, { hazardSpeedMultiplier: hard.hazardSpeedMultiplier, chaseSpeedMultiplier: hard.chaseSpeedMultiplier });
    expect(run.blockedAt, run.reason).toBeNull();
  }, 60_000);

  // Chase pace tuned after playtests: an efficient climber is never caught, and the bulkheads
  // start close enough to be seen at once.
  it('the chase presses an efficient climber without catching them', () => {
    const shaft = MAP.sections.length - 1;
    const { run } = findPlayableRoute(MAP, shaft);
    expect(run.blockedAt, run.reason).toBeNull();
    // The bot never waits to aim, so it only keeps the start gap; humans lose ground and get pressed.
    expect(run.minChaseGap).toBeLessThanOrEqual(L.CHASE_START_GAP);
    expect(run.minChaseGap).toBeGreaterThan(100);
  }, 60_000);

  // R1: after the shaft grew to 4000 px the bulkheads caught a player who aims for 0.4 s per shot;
  // the tuned pace presses them hard (the proximity warning shows) but lets them through.
  it('the chase presses a careful climber (0.4 s of aiming per shot) without catching them', () => {
    const shaft = MAP.sections.length - 1;
    const { run } = findPlayableRoute(MAP, shaft, { aimDelayS: 0.4 });
    expect(run.blockedAt, run.reason).toBeNull();
    expect(run.minChaseGap).toBeLessThan(L.CHASE_NEAR_GAP);
    expect(run.minChaseGap).toBeGreaterThan(50);
  }, 60_000);

  // Plan 05: some lifts are the only way up (slick walls, a gap far beyond one jump). Without them
  // the bot finds no route, with them it rides (the section tests above play those rides).
  it.each([
    ['cargo-elevator', 'aquariums'],
    ['filtration-float', 'filtration'],
    ['hall-gantry', 'machine-hall'],
    ['pocket-lift', 'lockdown'],
    ['hall-exit-gantry', 'machine-hall'],
  ])('%s is required in %s', (platformId, sectionId) => {
    const index = MAP.sections.findIndex((s) => s.id === sectionId);
    const without = { ...MAP, platforms: (MAP.platforms ?? []).filter((p) => p.id !== platformId) };
    expect(checkSectionRoute(without, index).passable).toBe(false);
    const route = checkSectionRoute(MAP, index);
    const rideOn = (MAP.platforms ?? []).findIndex((p) => p.id === platformId);
    expect(route.path.some((n) => n.ride && n.platform === rideOn)).toBe(true);
  }, 120_000);
});
