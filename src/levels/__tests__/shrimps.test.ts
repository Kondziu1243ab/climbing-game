import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { SHRIMP_RADIUS } from '../../game/entities/Shrimp';
import { LEVEL1 } from '../level1-laboratorium/data/level1Script';
import { LEVEL2 } from '../level2-row-oceaniczny/data/level2Script';
import { LEVEL3 } from '../level3-rafa/data/level3Script';

/** Eating every shrimp earns a skin, so none may be out of reach inside a wall. */
describe('shrimps', () => {
  it.each([
    ['1', LEVEL1],
    ['2', LEVEL2],
    ['3', LEVEL3],
  ])('level %s: none is buried in a solid', (_, level) => {
    const reach = C.PLAYER_PICKUP_R + SHRIMP_RADIUS - C.PLAYER_PHYSICS_R;
    const buried = level.shrimps.filter(({ x, y }) =>
      level.solids.some(({ shape: s }) => s.kind === 'rect' && x > s.x + reach && x < s.x + s.w - reach && y > s.y + reach && y < s.y + s.h - reach),
    );
    expect(level.shrimps.length).toBeGreaterThan(0);
    expect(buried).toEqual([]);
  });
});
