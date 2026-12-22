import { afterEach, describe, expect, it } from 'vitest';
import { checkSectionRoute } from '../../../../game/bots/reachability';
import { LEVEL1 as MAP } from '../level1Script';

/**
 * Lifts that are the only way up. Part of `npm run test:slow`: run it after changing the level data, the physics,
 * `game/hazards` or `game/bots`. The parts are separate files, so Vitest runs them side by side.
 */
describe('level 1 map: required lifts (slow)', () => {
  // The bots block the thread; a breath between tests lets Vitest's worker report (it times out after 60 s).
  afterEach(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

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
