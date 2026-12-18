import { lerpColor } from '../../../art/palette';
import { LIGHT_PALETTE, STATION_LIGHT } from '../art/labPalette';
import type { StationStateId } from '../../../game/script/StationState';

/**
 * Station light as pure functions (plan 03, J4): station state + time → what the lamps, beacons,
 * colour wash and vignette look like. The view only copies these numbers onto sprites.
 */

/** Multiply wash = white mixed towards the state colour by `wash · WASH_GAIN` (multiply never brightens). */
export const WASH_GAIN = 1.6;
export const ALARM_PULSE_HZ = 0.8;
/** Beacon spin (radians per second); slower when reduced motion is preferred. */
export const BEACON_SPIN = 5;
export const BEACON_SPIN_REDUCED = 0.8;

const WHITE = 0xffffff;

/** Alarm pulse 0..1 (1 = brightest); flat when the state has no alarm, gentle with reduced motion. */
export function alarmPulse(state: StationStateId, time: number, reduced: boolean): number {
  if (!STATION_LIGHT[state].alarm) return 1;
  const depth = reduced ? 0.1 : 0.35;
  return 1 - depth + depth * Math.sin(time * ALARM_PULSE_HZ * Math.PI * 2);
}

/** Colour of the multiply wash over the world. */
export function washColor(state: StationStateId, pulse: number): number {
  const light = STATION_LIGHT[state];
  return lerpColor(WHITE, light.color, Math.min(0.6, light.wash * WASH_GAIN * pulse));
}

/** Vignette strength (alpha of the darkest edge). */
export function vignetteStrength(state: StationStateId, pulse: number): number {
  return STATION_LIGHT[state].vignette * (0.85 + 0.15 * pulse);
}

/** Deterministic 0..1 noise per integer step (lamp flicker without `Math.random`). */
export function stepNoise(step: number, seed: number): number {
  const x = Math.sin(step * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export interface LampLook {
  alpha: number;
  color: number;
}

/**
 * A ceiling lamp in a station state:
 * - normal states: steady cool white;
 * - WARNING: warm and weaker, with short random drop-outs (not with reduced motion);
 * - alarm states: dim red; BLACKOUT: off.
 */
export function lampLook(state: StationStateId, time: number, seed: number, reduced: boolean): LampLook {
  switch (state) {
    case 'BLACKOUT':
      return { alpha: 0, color: LIGHT_PALETTE.lamp };
    case 'WARNING': {
      const flicker = !reduced && stepNoise(Math.floor(time * 14), seed) < 0.07;
      return { alpha: flicker ? 0.25 : 0.8, color: LIGHT_PALETTE.lampWarm };
    }
    case 'ALARM':
    case 'LOCKDOWN':
    case 'CHASE':
      return { alpha: 0.55, color: LIGHT_PALETTE.alarm };
    default:
      return { alpha: 1, color: LIGHT_PALETTE.lamp };
  }
}

export interface BeaconLook {
  on: boolean;
  /** Beam rotation (radians). */
  rotation: number;
  /** Halo alpha 0..1. */
  glow: number;
  color: number;
}

/** A rotating alarm beacon: spins and glows in alarm states, a dark dome otherwise. */
export function beaconLook(state: StationStateId, time: number, seed: number, reduced: boolean): BeaconLook {
  if (!STATION_LIGHT[state].alarm) return { on: false, rotation: seed, glow: 0, color: LIGHT_PALETTE.beaconOff };
  const spin = reduced ? BEACON_SPIN_REDUCED : BEACON_SPIN;
  // Lockdown and the chase: every beacon of the station sweeps in unison (the chief's button, L6).
  const unison = state === 'LOCKDOWN' || state === 'CHASE';
  const rotation = (unison ? 0 : seed) + time * spin;
  // The halo flares each time a beam sweeps towards the viewer (twice per turn, two beams).
  const glow = reduced ? 0.6 : 0.45 + 0.55 * Math.abs(Math.cos(rotation));
  return { on: true, rotation, glow, color: LIGHT_PALETTE.alarm };
}
