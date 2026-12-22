import { describe, expect, it } from 'vitest';
import { checkSectionRoute, stretchBetween } from '../../../../game/bots/reachability';
import { LEVEL3 } from '../level3Script';

/**
 * Slow route bots of Level 3: `npm run test:slow`. Every stretch has a way up over ledges that
 * always stay (the bots ignore pufferfish, animals and ledges that break); in the currents the
 * streams carry. Left out: the turtle's tunnel (cp8 → cp9), which only the turtle gets through, see
 * `level3Play`; and the arena, whose holds all break, see the polygon's test.
 */
describe('level 3 map: route bots (slow)', () => {
  it.each(LEVEL3.checkpoints.slice(0, -1).map((c, i) => [c.id, LEVEL3.checkpoints[i + 1].id, i] as const).filter(([id]) => id !== 'cp8'))('%s → %s has a way up over firm holds', async (from, to, i) => {
    // Streams make long flights.
    const route = checkSectionRoute(stretchBetween(LEVEL3, from, to), 0, { maxFlightS: i >= 8 ? 6 : 2.6 });
    expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
  }, 60_000);
});
