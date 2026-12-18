import { TANK_PALETTE } from '../../../art/palette';

/** The tank diode before (`contained`) and after (`breached`) the lid pops. */
export type TankDiodeState = 'contained' | 'breached';

export interface TankDiodeLook {
  color: number;
  /** Lens brightness (0–1). */
  lit: number;
  /** Glow alpha around the lens. */
  glow: number;
}

/** Blink rate of the breached diode (Hz). */
export const TANK_BLINK_HZ = 2.5;

/**
 * Status diode of the prologue tank (plan 03, L7, design §3.4): steady cyan while the specimen
 * is contained, a hard orange blink once the lid has popped. With reduced motion the blink
 * becomes a slow soft pulse that never goes dark.
 */
export function tankDiodeLook(state: TankDiodeState, time: number, reduced: boolean): TankDiodeLook {
  if (state === 'contained') {
    const breathe = 0.85 + 0.15 * Math.sin(time * 1.6);
    return { color: TANK_PALETTE.diodeIdle, lit: breathe, glow: 0.35 * breathe };
  }
  if (reduced) {
    const pulse = 0.75 + 0.25 * Math.sin(time * Math.PI * 0.8);
    return { color: TANK_PALETTE.diodeAlert, lit: pulse, glow: 0.45 * pulse };
  }
  const on = (time * TANK_BLINK_HZ) % 1 < 0.5;
  return { color: TANK_PALETTE.diodeAlert, lit: on ? 1 : 0.18, glow: on ? 0.7 : 0 };
}
