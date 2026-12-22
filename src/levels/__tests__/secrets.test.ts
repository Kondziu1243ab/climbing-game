import { describe, expect, it } from 'vitest';
import { LEVEL1 } from '../level1-laboratorium/data/level1Script';
import { LEVEL2 } from '../level2-row-oceaniczny/data/level2Script';
import { LEVEL3 } from '../level3-rafa/data/level3Script';
import { SECRET_IDS } from '../secretIds';

describe('secrets', () => {
  for (const [id, level] of [['level1-laboratorium', LEVEL1], ['level2-row-oceaniczny', LEVEL2], ['level3-rafa', LEVEL3]] as const) {
    it(`${id}: three, the listed ones, none inside rock`, () => {
      expect((level.secrets ?? []).map((s) => s.id).sort()).toEqual([...SECRET_IDS[id]].sort());
      expect(level.secrets).toHaveLength(3);
      for (const secret of level.secrets ?? []) {
        for (const { shape: s } of level.solids) {
          if (s.kind === 'rect') expect(secret.x > s.x - 4 && secret.x < s.x + s.w + 4 && secret.y > s.y - 4 && secret.y < s.y + s.h + 4, secret.id).toBe(false);
        }
      }
    });
  }
});
