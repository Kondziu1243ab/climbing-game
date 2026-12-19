import { describe, expect, it } from 'vitest';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { checkSectionRoute } from '../../../../game/bots/reachability';
import { LEVEL2 as MAP } from '../level2Script';

/** Slow route bots of Level 2: `npm run test:slow`. */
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

  it('the hanging plate is required in the wrecks', () => {
    const index = MAP.sections.findIndex((s) => s.id === 'wrecks');
    const without = { ...MAP, platforms: (MAP.platforms ?? []).filter((p) => p.id !== 'wreck-plate') };
    expect(checkSectionRoute(without, index).passable).toBe(false);
    expect(checkSectionRoute(MAP, index).passable).toBe(true);
  }, 120_000);
});
