/**
 * Graphics quality presets (plan 03, H2, §3.11 point 7). Pure TypeScript.
 *
 * - `high`: full art (DPR up to 2, filters on whole layers, every particle).
 * - `low`: for weak phones (DPR 1, no filters, fewer particles and parallax layers).
 * - `auto` (default): starts as `high` and steps down while the frame time stays over budget.
 *
 * Views read `QualitySettings`; nothing in the game logic depends on it.
 */

export type QualityId = 'auto' | 'high' | 'low';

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

export const QUALITY_PRESETS: Record<'high' | 'low', QualitySettings> = {
  high: { maxResolution: 2, particles: 400, filters: true, parallaxLayers: 3 },
  low: { maxResolution: 1, particles: 120, filters: false, parallaxLayers: 2 },
};

/** Steps `auto` goes through, from the best. */
export const AUTO_STEPS: readonly QualitySettings[] = [
  QUALITY_PRESETS.high,
  { ...QUALITY_PRESETS.high, maxResolution: 1.5, filters: false },
  { ...QUALITY_PRESETS.high, maxResolution: 1.5, filters: false, particles: 200 },
  QUALITY_PRESETS.low,
];

/** Frame time budget (p95) the auto preset defends, in ms (plan 03 §3.10). */
export const FRAME_BUDGET_MS = 20;
/** How long the budget must be broken before stepping down, in seconds. */
export const AUTO_OVER_BUDGET_S = 3;
/** After a step the new setting gets this long before it is judged again. */
export const AUTO_SETTLE_S = 2;
/** Rest after a scene opens, before the frame times count. */
export const AUTO_SCENE_REST_S = 4;

/**
 * Auto quality: fed once in a while with the recent frame-time p95, it steps down one level after
 * `AUTO_OVER_BUDGET_S` seconds over budget. It never steps back up within a session: switching
 * back and forth is more visible than a slightly softer image.
 */
export class AutoQuality {
  private step = 0;
  private overFor = 0;
  private settle = 0;

  public get level(): number {
    return this.step;
  }

  public get settings(): QualitySettings {
    return AUTO_STEPS[this.step];
  }

  /** @returns true when the settings changed. */
  public update(dt: number, frameP95Ms: number): boolean {
    if (this.settle > 0) {
      this.settle = Math.max(0, this.settle - dt);
      return false;
    }
    if (frameP95Ms <= FRAME_BUDGET_MS) {
      this.overFor = 0;
      return false;
    }
    this.overFor += dt;
    if (this.overFor < AUTO_OVER_BUDGET_S || this.step >= AUTO_STEPS.length - 1) return false;
    this.step++;
    this.overFor = 0;
    this.settle = AUTO_SETTLE_S;
    return true;
  }

  /** Ignores the next `seconds` (a new scene: its first frames upload textures and say nothing about the phone). */
  public rest(seconds: number): void {
    this.overFor = 0;
    this.settle = Math.max(this.settle, seconds);
  }

  public reset(): void {
    this.step = 0;
    this.overFor = 0;
    this.settle = 0;
  }
}

/** Settings for a preset (for `auto`: its current step). */
export function qualitySettings(id: QualityId, auto: AutoQuality): QualitySettings {
  return id === 'auto' ? auto.settings : QUALITY_PRESETS[id];
}

const STORAGE_KEY = 'ucieczka_z_glebin_quality';
const IDS: readonly QualityId[] = ['auto', 'high', 'low'];

export function loadSavedQuality(): QualityId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw && (IDS as readonly string[]).includes(raw)) return raw as QualityId;
  } catch {
    // Ignore storage errors in restricted environments.
  }
  return 'auto';
}

export function saveQuality(id: QualityId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

/** The preset after `id` in the debug cycle (key `Q`). */
export function nextQuality(id: QualityId): QualityId {
  return IDS[(IDS.indexOf(id) + 1) % IDS.length];
}
