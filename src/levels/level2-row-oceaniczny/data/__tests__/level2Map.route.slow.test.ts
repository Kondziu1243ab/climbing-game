import { describe, expect, it } from 'vitest';
import { checkSectionRoute, stretchBetween } from '../../../../game/bots/reachability';
import { findPlayableRoute } from '../../../../game/bots/routeReplay';
import { LEVEL2 as MAP } from '../level2Script';

/** Many aims and powers: the coarse searches find only routes that touch a jellyfish in the chimney. */
const FINE_SEARCH = { angles: 60, powers: [1, 0.85, 0.7, 0.55, 0.4] };

/**
 * Slow route bots of Level 2: `npm run test:slow`. The bots climb the stretches made of ledges only.
 * Left out, because they need things the bots do not know: floating crates and giant jellies (start),
 * the world on its side (river, lying wreck), valve wheels, hooks and lifts (bilges, junction), and
 * windows that have to be broken (bridge).
 */
describe('level 2 map: route bots (slow)', () => {
  it.each([
    ['cp-shoal', 'cp-chimney'],
    ['cp-chimney', 'cp-river'],
  ])('%s → %s can be climbed without shrimps, with creatures running', async (from, to) => {
    const { route, run } = await findPlayableRoute(stretchBetween(MAP, from, to), 0, {}, [FINE_SEARCH]);
    expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
    const blocked = run.blockedAt !== null ? route.path[run.blockedAt].position : null;
    expect(run.blockedAt, blocked ? `shot to ${blocked.x.toFixed(0)},${blocked.y.toFixed(0)}: ${run.reason}` : '').toBeNull();
  }, 60_000);

  // The replay does not know floors that give way and pieces falling in quakes: only the way is checked.
  it.each([
    ['cp-crew', 'cp-stairs'],
    ['cp-stairs', 'cp-bridge'],
  ])('%s → %s has a way up over sticky ledges', async (from, to) => {
    const route = checkSectionRoute(stretchBetween(MAP, from, to), 0);
    expect(route.passable, `no route, highest attach y=${route.highestY.toFixed(0)}`).toBe(true);
  }, 60_000);
});
