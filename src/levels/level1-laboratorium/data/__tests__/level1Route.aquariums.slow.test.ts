import { describe, expect, it } from 'vitest';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { LEVEL1 as MAP } from '../level1Script';

/**
 * Route bots in the aquariums (the longest search). Part of `npm run test:slow`: run it after changing the level data, the physics,
 * `game/hazards` or `game/bots`. The parts are separate files, so Vitest runs them side by side.
 */
describe('level 1 map: route bots, aquariums (slow)', () => {
  // Stage C7 automated run-through: a bot finds a route that only shoots from sticky surfaces
  // (no shrimps, no mid-water shots), then plays it in the real runtime with every hazard and the
  // chase running, waiting on the wall for safe moments like a careful player.
  MAP.sections.forEach((s, i) => {
    if (s.id !== 'aquariums') return;
    it(`section ${i + 1} (${s.id}) can be climbed without shrimps, with hazards running`, async () => {
      const { route, run } = await findPlayableRoute(MAP, i);
      expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
      const blocked = run.blockedAt !== null ? route.path[run.blockedAt].position : null;
      expect(run.blockedAt, blocked ? `shot to ${blocked.x.toFixed(0)},${blocked.y.toFixed(0)}: ${run.reason}` : '').toBeNull();
      // Hazards never make the player wait longer than one net cycle.
      expect(Math.max(...run.waits)).toBeLessThan(4);
    }, 240_000);
  });
});
