import { describe, expect, it } from 'vitest';
import { TANK_PALETTE } from '../../../../art/palette';
import { TANK_BLINK_HZ, tankDiodeLook } from '../tankLook';

describe('tankDiodeLook', () => {
  it('stays cyan and lit while the specimen is contained', () => {
    for (const t of [0, 0.3, 1.7, 5]) {
      const look = tankDiodeLook('contained', t, false);
      expect(look.color).toBe(TANK_PALETTE.diodeIdle);
      expect(look.lit).toBeGreaterThan(0.6);
    }
  });

  it('blinks orange once the lid has popped', () => {
    const period = 1 / TANK_BLINK_HZ;
    const on = tankDiodeLook('breached', period * 0.1, false);
    const off = tankDiodeLook('breached', period * 0.6, false);
    expect(on.color).toBe(TANK_PALETTE.diodeAlert);
    expect(on.lit).toBe(1);
    expect(off.lit).toBeLessThan(0.3);
    expect(off.glow).toBe(0);
  });

  it('only pulses softly with reduced motion, never going dark', () => {
    for (let t = 0; t < 3; t += 0.05) {
      const look = tankDiodeLook('breached', t, true);
      expect(look.color).toBe(TANK_PALETTE.diodeAlert);
      expect(look.lit).toBeGreaterThanOrEqual(0.5);
    }
  });
});
