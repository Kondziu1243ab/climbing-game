/**
 * Pure "state → look" mappings for the hero (plan 03 §3.4, `designs/design-bohatera.md` §3).
 * No PixiJS here: the view reads these numbers, the tests pin them down.
 */

/** Ink fraction from which the spots shine at full strength (design: 70–100%). */
export const INK_FULL = 0.7;
/** Ink fraction below which the glow weakens and pulses (design: 1–35%). */
export const INK_LOW = 0.35;
/** Pulse rate of the low-ink glow (Hz). */
export const LOW_INK_PULSE_HZ = 1.6;

export interface GlowLook {
  /** Brightness of the bioluminescent spots (0 = out, 1 = full). */
  spots: number;
  /** Strength of the soft halo around the body (0..~1.4 with a boost). */
  glow: number;
  /** How pale the body is (0 = saturated, 1 = drained, no ink). */
  pale: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Ink on the body (design §3.1):
 * - 70–100%: full, vivid glow;
 * - 35–70%: glow eases down;
 * - 1–35%: weak glow that gently pulses (the last shot);
 * - 0%: spots out, the body pales until it attaches or eats a shrimp.
 *
 * `boost` (0..1, decaying) is a short flare on top: the stranded reserve or a membrane refill.
 */
export function inkGlow(inkFraction: number, time: number, boost = 0): GlowLook {
  const f = clamp01(inkFraction);
  let spots: number;
  let glow: number;
  if (f <= 0) {
    spots = 0;
    glow = 0.12;
  } else if (f < INK_LOW) {
    const k = f / INK_LOW;
    const pulse = 0.5 + 0.5 * Math.sin(time * Math.PI * 2 * LOW_INK_PULSE_HZ);
    const base = lerp(0.3, 0.55, k);
    spots = base * (0.55 + 0.45 * pulse);
    glow = lerp(0.25, 0.5, k) * (0.7 + 0.3 * pulse);
  } else if (f < INK_FULL) {
    const k = (f - INK_LOW) / (INK_FULL - INK_LOW);
    spots = lerp(0.6, 1, k);
    glow = lerp(0.55, 1, k);
  } else {
    spots = 1;
    glow = 1;
  }
  const pale = f <= 0 ? 1 : 0;
  const b = clamp01(boost);
  return { spots: Math.max(spots, b), glow: Math.max(glow, b * 1.4), pale: pale * (1 - b) };
}

export interface AimLook {
  /** Scale along the shot axis (< 1: the body is pressed back like a drawn bow). */
  along: number;
  /** Scale across the shot axis (> 1: bulges sideways). */
  across: number;
  /** How far the body is pulled back against the shot (px, view space). */
  pullBack: number;
  /** Tentacle tension 0..1: waves stop, tentacles spread and stretch like a bowstring. */
  tension: number;
  /** Eyelid closure 0..1 (focused squint toward the target). */
  squint: number;
}

export const AIM_REST: AimLook = { along: 1, across: 1, pullBack: 0, tension: 0, squint: 0 };

/** Aiming (design §3.2, §4): the squash is proportional to the slingshot power (0..1). */
export function aimLook(power: number): AimLook {
  const p = clamp01(power);
  return {
    along: 1 - 0.24 * p,
    across: 1 + 0.14 * p,
    pullBack: 5 * p,
    tension: p,
    squint: 0.15 + 0.2 * p,
  };
}

/** Exponential approach toward `target` (frame-rate independent smoothing). */
export function approach(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

/** Downward speed (px/s) from which a fall starts to worry the octopus. */
export const WORRY_FROM = 380;
/** Downward speed (px/s) at which the worry is full. */
export const WORRY_FULL = 820;

/**
 * Worry while falling fast (design §4, SWIMMING; plan 03 §3.4 "Opadanie"): 0 = calm, 1 = full
 * (wide eyes, tentacles flared up over the head). Only a mostly vertical fall counts: a fast
 * sideways flight after a shot is a dive, not a fall.
 */
export function fallWorry(vx: number, vy: number): number {
  if (vy <= 0) return 0;
  const speed = Math.hypot(vx, vy);
  const vertical = vy / speed;
  const k = clamp01((vy - WORRY_FROM) / (WORRY_FULL - WORRY_FROM));
  return k * clamp01((vertical - 0.55) / 0.3);
}

/**
 * Flight look (design §4, LAUNCHED): how strongly the tentacles stream and wave behind the head,
 * from the speed as a fraction of the maximum (0..1). Attached → 0.
 */
export function flightTrail(speedFraction: number): number {
  return clamp01((speedFraction - 0.12) / 0.6);
}
