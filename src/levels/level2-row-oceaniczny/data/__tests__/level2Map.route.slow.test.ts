import { describe, expect, it } from 'vitest';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { LEVEL2 as MAP } from '../level2Script';

/**
 * Slow route bots of Level 2: `npm run test:slow`. The wreck (plan 08) adds hatches opened by valve
 * wheels, swinging hooks and isopods, which the bots do not know yet (the user adapts them).
 */
describe('level 2 map: route bots (slow)', () => {
  MAP.sections.forEach((s, i) => {
    it(`section ${i + 1} (${s.id}) can be climbed without shrimps, with creatures running`, () => {
      const { route, run } = findPlayableRoute(MAP, i);
      expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
      const blocked = run.blockedAt !== null ? route.path[run.blockedAt].position : null;
      expect(run.blockedAt, blocked ? `shot to ${blocked.x.toFixed(0)},${blocked.y.toFixed(0)}: ${run.reason}` : '').toBeNull();
      expect(Math.max(...run.waits)).toBeLessThan(4);
    }, 180_000);
  });
});
