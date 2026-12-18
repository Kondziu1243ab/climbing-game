import { UI_PALETTE } from '../../art/palette';

export interface InkBarLook {
  /** Fraction of the tank that stays after the previewed shot (0–1). */
  keep: number;
  /** Fraction the previewed shot would spend, drawn after `keep` (0 without a preview). */
  spend: number;
  color: number;
  /** The tank is below one minimum shot. */
  low: boolean;
}

/**
 * Ink bar of the HUD (plan 03, O1, §3.9): the full tank in bright cyan; while aiming, the part the
 * shot would cost is split off (a pulsing ghost) so the player sees what stays. Low ink turns
 * amber; infinite ink (debug) is a full accent bar without a preview.
 */
export function inkBarLook(ink: number, max: number, cost: number | null, minCost: number, infinite: boolean): InkBarLook {
  if (infinite) return { keep: 1, spend: 0, color: UI_PALETTE.accent, low: false };
  const fill = Math.max(0, Math.min(1, ink / max));
  const spend = cost === null ? 0 : Math.min(fill, Math.max(0, cost) / max);
  const low = ink < minCost;
  return { keep: fill - spend, spend, color: low ? UI_PALETTE.inkLow : UI_PALETTE.ink, low };
}
