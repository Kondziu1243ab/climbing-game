import { describe, expect, it } from 'vitest';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { itemWorldY, LEVEL1_PARALLAX, PARALLAX_FACTOR } from '../../data/level1Parallax';
import { LEVEL1 } from '../../data/level1Script';

describe('level 1 parallax', () => {
  it('lines an item up with the camera at its own Y, and drifts slower around it', () => {
    const item = { layer: 'far' as const, y: -900 };
    expect(itemWorldY(item, -900)).toBeCloseTo(-900);
    // The camera moves 1000 px up: a far item moves only 18 % of that on screen.
    const before = itemWorldY(item, -900) - -900;
    const after = itemWorldY(item, -1900) - -1900;
    expect(after - before).toBeCloseTo(1000 * PARALLAX_FACTOR.far);
  });

  it('keeps near items fixed in the world', () => {
    expect(itemWorldY({ layer: 'near', y: -1234 }, -5000)).toBeCloseTo(-1234);
  });

  it('places everything inside the channel and the level', () => {
    const top = LEVEL1.sections[LEVEL1.sections.length - 1].top;
    for (const item of LEVEL1_PARALLAX) {
      expect(item.x).toBeGreaterThanOrEqual(0);
      expect(item.x).toBeLessThanOrEqual(C.WORLD_WIDTH);
      expect(item.y).toBeLessThanOrEqual(0);
      expect(item.y).toBeGreaterThan(top);
    }
  });

  it('dresses every section of the level', () => {
    for (const section of LEVEL1.sections) {
      const inside = LEVEL1_PARALLAX.filter((i) => i.y <= section.bottom && i.y > section.top);
      expect(inside.length, section.id).toBeGreaterThanOrEqual(6);
    }
  });

  it('gives stretchable pieces a size and signs a text', () => {
    for (const item of LEVEL1_PARALLAX) {
      if (item.piece === 'pipe' || item.piece === 'rail') expect(item.h).toBeGreaterThan(0);
      if (item.piece === 'rib' || item.piece === 'conveyor') expect(item.w).toBeGreaterThan(0);
      if (item.piece === 'bigWindow') expect(item.w! * item.h!).toBeGreaterThan(0);
      if (item.piece === 'sign') expect(item.text).toBeTruthy();
      if (item.piece === 'placard') expect(item.icon).toBeTruthy();
    }
  });
});
