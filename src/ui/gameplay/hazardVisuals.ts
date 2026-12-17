import { HAZARD_PALETTE } from '../../art/palette';
import type { CyclePhase } from '../../entities/hazards/CycleTimeline';

/**
 * Pure "phase → look" mappings of the lab hazards (plan 03, K1, rule 7). The greybox and the art
 * views read the same numbers, so the look always matches the hitbox phase. No PixiJS here.
 * Telegraphs are never colour alone: they always come with motion (blink, shake, an outline).
 */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export interface DiodeLook {
  color: number;
  /** 0..1 (a blinking diode alternates between bright and dim). */
  alpha: number;
}

/** Status diode: green breathing at rest → blinking amber then red, faster and faster → red → amber. */
export function diodeLook(phase: CyclePhase, progress: number, time: number): DiodeLook {
  switch (phase) {
    case 'rest':
      return { color: HAZARD_PALETTE.ledSafe, alpha: 0.55 + 0.25 * Math.sin(time * 2) };
    case 'telegraph': {
      const freq = 4 + clamp01(progress) * 12;
      const on = Math.sin(time * freq * Math.PI) > 0;
      return { color: progress < 0.5 ? HAZARD_PALETTE.ledWarn : HAZARD_PALETTE.ledDanger, alpha: on ? 1 : 0.25 };
    }
    case 'active':
      return { color: HAZARD_PALETTE.ledDanger, alpha: 1 };
    case 'recover':
      return { color: HAZARD_PALETTE.ledWarn, alpha: 0.6 };
  }
}

/** Diode of a machine switched off by its sensor (dark, no blinking). */
export const DIODE_OFF: DiodeLook = { color: HAZARD_PALETTE.offline, alpha: 1 };

/**
 * Tremble of a housing or grille (px amplitude): only in the telegraph, growing toward the end.
 * Reduced motion keeps a third of it (the outline still tells the timing).
 */
export function housingShake(phase: CyclePhase, progress: number, reducedMotion = false): number {
  if (phase !== 'telegraph') return 0;
  const amp = 0.6 + 1.6 * clamp01(progress);
  return reducedMotion ? amp / 3 : amp;
}

export interface JetLook {
  /** Strength of the bubble stream 0..1 (speed and density of the bubbles). */
  stream: number;
  /** Big slow warning bubbles 0..1 (pulsed jets building up pressure). */
  warning: number;
  /** Glow inside the nozzle 0..1. */
  glow: number;
}

/**
 * Bubble jet. A continuous jet always streams; a pulsed one is calm at rest, gathers pressure in
 * the telegraph (big slow bubbles, the glow comes up), streams while active and dies out with a
 * few leftover bubbles in recover.
 */
export function jetLook(pulsed: boolean, phase: CyclePhase, progress: number): JetLook {
  if (!pulsed) return { stream: 1, warning: 0, glow: 0.7 };
  const p = clamp01(progress);
  switch (phase) {
    case 'rest':
      return { stream: 0, warning: 0, glow: 0.1 };
    case 'telegraph':
      return { stream: 0, warning: 0.4 + 0.6 * p, glow: 0.2 + 0.6 * p };
    case 'active':
      return { stream: 1, warning: 0, glow: 1 };
    case 'recover':
      return { stream: 0.35 * (1 - p), warning: 0, glow: 0.6 * (1 - p) + 0.1 };
  }
}

export interface NetLook {
  diode: DiodeLook;
  /** Housing tremble (px). */
  shake: number;
  /** Dashed reach outline alpha 0..1 (grows through the telegraph). */
  outline: number;
  /** Outline colour (amber, then red in the second half). */
  outlineColor: number;
  /** The net head is dangerous (red ring) or harmless (grey). */
  danger: boolean;
}

/** Net arm / hall arm. `armed` is false when switched off or blinded by ink. */
export function netLook(phase: CyclePhase, progress: number, time: number, armed: boolean, headDangerous: boolean, reducedMotion = false): NetLook {
  if (!armed) return { diode: DIODE_OFF, shake: 0, outline: 0, outlineColor: HAZARD_PALETTE.ledWarn, danger: false };
  const telegraph = phase === 'telegraph';
  return {
    diode: diodeLook(phase, progress, time),
    shake: housingShake(phase, progress, reducedMotion),
    outline: telegraph ? 0.35 + 0.65 * clamp01(progress) : 0,
    outlineColor: progress < 0.5 ? HAZARD_PALETTE.ledWarn : HAZARD_PALETTE.ledDanger,
    danger: headDangerous,
  };
}

export interface SensorLook {
  /** Angle of the scanning beam (rad) and its alpha. */
  beamAngle: number;
  beamAlpha: number;
  /** Pulse of the red eye 0..1 (0 when inked). */
  eye: number;
  /** Ink over the lens 0..1. */
  ink: number;
}

/** Group sensor: the beam sweeps ±50° while watching; once tripped the lens is inked and dark. */
export function sensorLook(tripped: boolean, time: number): SensorLook {
  if (tripped) return { beamAngle: 0, beamAlpha: 0, eye: 0, ink: 1 };
  return {
    beamAngle: Math.sin(time * 1.3) * 0.87,
    beamAlpha: 0.22 + 0.08 * Math.sin(time * 5),
    eye: 0.6 + 0.4 * Math.sin(time * 5),
    ink: 0,
  };
}

/**
 * Delay (s) before the cable spark of a tripped sensor reaches the `index`-th machine of its group
 * (the arms go dark one after another, design §3.3).
 */
export function shutdownDelay(index: number): number {
  return 0.25 + index * 0.18;
}

export interface WireLook {
  /** Speed of the charge pulse running along the cable (cycles / s); 0 = none. */
  pulse: number;
  /** Sparks per second from the tip. */
  sparks: number;
  /** The arc is on (the dangerous phase). */
  arc: boolean;
}

/** Live wire: calm sway at rest, a faster and faster pulse with sparks in the telegraph, the arc when active. */
export function wireLook(phase: CyclePhase, progress: number): WireLook {
  const p = clamp01(progress);
  switch (phase) {
    case 'rest':
      return { pulse: 0, sparks: 0, arc: false };
    case 'telegraph':
      return { pulse: 1 + 4 * p, sparks: 4 + 16 * p, arc: false };
    case 'active':
      return { pulse: 0, sparks: 10, arc: true };
    case 'recover':
      return { pulse: 0, sparks: 3 * (1 - p), arc: false };
  }
}

export interface ClampLook {
  /** Red light on the rail 0..1 (pulsing in the telegraph). */
  rail: number;
  /** Dashed outline of the closing path 0..1. */
  outline: number;
}

export function clampLook(phase: CyclePhase, progress: number, time: number): ClampLook {
  switch (phase) {
    case 'telegraph':
      return { rail: 0.5 + 0.5 * Math.sin(time * (8 + 10 * clamp01(progress))), outline: 0.4 + 0.6 * clamp01(progress) };
    case 'active':
      return { rail: 1, outline: 0 };
    default:
      return { rail: 0, outline: 0 };
  }
}
