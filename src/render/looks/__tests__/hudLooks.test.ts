import { describe, expect, it } from 'vitest';
import { UI_PALETTE } from '../../../art/palette';
import { inkBarLook } from '../hudLooks';

describe('inkBarLook', () => {
  it('shows the tank without a preview', () => {
    const look = inkBarLook(60, 100, null, 10, false);
    expect(look.keep).toBeCloseTo(0.6);
    expect(look.spend).toBe(0);
    expect(look.color).toBe(UI_PALETTE.ink);
  });

  it('splits off what the aimed shot would cost', () => {
    const look = inkBarLook(60, 100, 25, 10, false);
    expect(look.keep).toBeCloseTo(0.35);
    expect(look.spend).toBeCloseTo(0.25);
  });

  it('never previews more than the tank holds', () => {
    const look = inkBarLook(15, 100, 40, 10, false);
    expect(look.keep).toBe(0);
    expect(look.spend).toBeCloseTo(0.15);
  });

  it('turns amber below one minimum shot', () => {
    const look = inkBarLook(5, 100, null, 10, false);
    expect(look.low).toBe(true);
    expect(look.color).toBe(UI_PALETTE.inkLow);
  });

  it('infinite ink is a full bar without a preview', () => {
    expect(inkBarLook(0, 100, 30, 10, true)).toMatchObject({ keep: 1, spend: 0, low: false });
  });
});
