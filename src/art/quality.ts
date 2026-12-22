/**
 * Graphics quality presets (plan 03, H2, §3.11 point 7). Pure TypeScript.
 *
 * - `high` (default): full art (DPR up to 2, filters on whole layers, every particle).
 * - `low`: for weak phones (DPR 1, no filters, fewer particles and parallax layers); picked by the
 *   player in the pause panel. The game never changes it by itself: a change in mid-play blinks.
 *
 * Views read `QualitySettings`; nothing in the game logic depends on it.
 */

export type QualityId = 'high' | 'low';

export interface QualitySettings {
  /** Upper limit of the renderer resolution (the screen's DPR is the other limit). */
  maxResolution: number;
  /** Particle pool size. */
  particles: number;
  /** Filters on whole layers (background blur, bloom). Never needed for gameplay. */
  filters: boolean;
  /** Background parallax layers drawn (far, middle, near). */
  parallaxLayers: number;
}

export const QUALITY_PRESETS: Record<QualityId, QualitySettings> = {
  high: { maxResolution: 2, particles: 400, filters: true, parallaxLayers: 3 },
  low: { maxResolution: 1, particles: 120, filters: false, parallaxLayers: 2 },
};

const STORAGE_KEY = 'ucieczka_z_glebin_quality';

export function loadSavedQuality(): QualityId {
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === 'low') return 'low';
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 'high';
}

export function saveQuality(id: QualityId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

/** The other preset (the pause panel's button, key `Q`). */
export function nextQuality(id: QualityId): QualityId {
  return id === 'high' ? 'low' : 'high';
}
