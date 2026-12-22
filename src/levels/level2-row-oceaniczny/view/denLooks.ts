/** Jaws shut on the hero this long after the bite. */
export const DEN_SNAP_S = 0.28;
const HOLD_S = 0.5;
const LEAVE_S = 0.7;
const HIDDEN_X = -260;

/** How wide the eyes in the den open for a hero this far away (0 = shut, 1 = wide). */
export function denEyes(distance: number): number {
  return Math.min(1, Math.max(0, (420 - distance) / 260));
}

/** The strike `t` seconds in: `back` = how far left of the bite the head is, `gape` 0..1. Null once it is gone. */
export function denStrike(t: number): { back: number; gape: number } | null {
  if (t < DEN_SNAP_S) {
    const u = t / DEN_SNAP_S;
    return { back: HIDDEN_X * (1 - u) ** 3, gape: u < 0.7 ? 1 : (1 - u) / 0.3 };
  }
  const u = (t - HOLD_S) / LEAVE_S;
  if (u >= 1) return null;
  return { back: u <= 0 ? 0 : HIDDEN_X * u * u, gape: 0 };
}
