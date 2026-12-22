import { describe, expect, it } from 'vitest';
import { medalFor, nextMedal } from '../medals';

describe('medals', () => {
  it('gives the best medal the time reaches, limits included', () => {
    expect(medalFor('level1-laboratorium', 170)).toBe('gold');
    expect(medalFor('level1-laboratorium', 170.1)).toBe('silver');
    expect(medalFor('level1-laboratorium', 280)).toBe('bronze');
    expect(medalFor('level1-laboratorium', 281)).toBeNull();
  });

  it('says what is missing to the next one', () => {
    expect(nextMedal('level3-rafa', 290)).toEqual({ medal: 'gold', gapS: 10 });
    expect(nextMedal('level3-rafa', 470)).toEqual({ medal: 'bronze', gapS: 10 });
    expect(nextMedal('level3-rafa', 100)).toBeNull();
  });
});
