import { LEVEL2_ZONES, type ZoneDef, type ZoneId } from '../data/level2Look';

/**
 * Pure placement of Level 2's backdrop (plan 10 §3.11, Etap C): which silhouettes stand where in
 * the three parallax layers, how far the lonely background lights reach, and the explorer of the
 * depths (a small probe that drifts through the far background now and then). No PixiJS: tested;
 * `TrenchBackdropView` draws it.
 */

/** Camera factor of the three silhouette layers (far, mid, near). */
export const TRENCH_PARALLAX = { far: 0.3, mid: 0.5, near: 0.75 } as const;
export type TrenchLayerId = keyof typeof TRENCH_PARALLAX;

export type SilhouetteKind = 'ridge' | 'spire' | 'boulder' | 'hull' | 'rib' | 'chain';

export interface SilhouetteItem {
  layer: TrenchLayerId;
  kind: SilhouetteKind;
  /** Route Y at which the item stands level with the camera (parallax-space Y, like Level 1). */
  y: number;
  x: number;
  flip: boolean;
  scale: number;
  /** Rotation in radians (wrecks lie askew). */
  tilt: number;
}

/** A fixed pseudo-random number in [0, 1) (same look on every run). */
export function rand(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Silhouettes per zone and layer: `[kind, spacing on screen in px]`. The Abyss is empty and bleak
 * (a ridge far away, a few spires), the wreck's background is more hull and chain. Zero entries =
 * nothing there; the gloom is the point (decision 2026-12-19).
 */
const RECIPES: Record<ZoneId, Partial<Record<TrenchLayerId, readonly [SilhouetteKind, number]>>> = {
  start: { far: ['ridge', 900], mid: ['spire', 1100] },
  garden: { far: ['ridge', 900], mid: ['boulder', 1500] },
  shoal: { far: ['ridge', 800], mid: ['spire', 700] },
  chimney: { far: ['ridge', 900], mid: ['boulder', 900] },
  // The river has its own bed and ceiling rocks, drawn for the turned view (`RiverView`).
  river: {},
  ladder: { far: ['ridge', 1200] },
  wreck: { far: ['hull', 1100], mid: ['rib', 900], near: ['chain', 1500] },
  deck: { far: ['hull', 420], mid: ['spire', 620] },
};

/** Where on X the silhouettes may stand (world px; the channel is 0..450, the screen shows more). */
export const SILHOUETTE_X = { min: -160, max: 610 } as const;

/** Every silhouette of the level, in route order. Spacing on screen → spacing along the route is `/ factor`. */
export function layoutSilhouettes(zones: readonly ZoneDef[] = LEVEL2_ZONES): SilhouetteItem[] {
  const items: SilhouetteItem[] = [];
  let n = 0;
  for (const zone of zones) {
    const recipe = RECIPES[zone.id];
    for (const layer of ['far', 'mid', 'near'] as const) {
      const entry = recipe[layer];
      if (!entry) continue;
      const [kind, screenSpacing] = entry;
      const step = screenSpacing / TRENCH_PARALLAX[layer];
      // Start half a step in, so neighbouring zones do not stack silhouettes on their border.
      for (let y = zone.bottom - step * 0.5; y > zone.top; y -= step * (0.75 + 0.5 * rand(n, 3))) {
        const x = SILHOUETTE_X.min + (SILHOUETTE_X.max - SILHOUETTE_X.min) * rand(n, 1);
        items.push({
          layer,
          kind,
          y,
          x,
          flip: rand(n, 2) > 0.5,
          scale: 0.8 + 0.5 * rand(n, 4),
          // Wrecks lie askew; inside the wreck the whole ribcage leans with the listing ship.
          tilt: kind === 'hull' ? (rand(n, 5) - 0.5) * 0.9 : kind === 'rib' ? 0.16 + (rand(n, 5) - 0.5) * 0.12 : 0,
        });
        n++;
      }
    }
  }
  return items;
}

/** Y a silhouette stands at for the camera at `cameraY` (same rule as Level 1's `itemWorldY`). */
export function silhouetteWorldY(item: Pick<SilhouetteItem, 'y' | 'layer'>, cameraY: number): number {
  const f = TRENCH_PARALLAX[item.layer];
  return item.y * f + cameraY * (1 - f);
}

// ---------------------------------------------------------------------------
// Background lights (plan 10 §3.11)
// ---------------------------------------------------------------------------

/** At most this many background lights at once (the explorer included). */
export const MAX_BACKGROUND_LIGHTS = 5;

/** Brightest a background light may be, against the real lights of the game (§3.11: about 30%). */
export const BACKGROUND_LIGHT_MAX_ALPHA = 0.3;

export type DeepLightKind = 'jelly' | 'fish' | 'plankton';

export interface DeepLight {
  kind: DeepLightKind;
  /** Route Y it belongs to and where it drifts on X. */
  y: number;
  x: number;
  phase: number;
  /** Seconds of one drift cycle. */
  period: number;
}

/** Which deep lights a zone may have: the Abyss is gloomy, the wreck almost empty. */
const DEEP_LIGHTS: Record<ZoneId, DeepLightKind[]> = {
  start: ['plankton'],
  garden: ['jelly', 'plankton'],
  shoal: ['fish', 'plankton'],
  chimney: [],
  river: ['plankton', 'jelly'],
  ladder: ['jelly'],
  wreck: [],
  deck: ['plankton'],
};

/** Lonely far lights along the route, rare: about one per `500 / life` route px. */
export function layoutDeepLights(zones: readonly ZoneDef[] = LEVEL2_ZONES, looks: Record<string, { life: number }>): DeepLight[] {
  const out: DeepLight[] = [];
  let n = 0;
  for (const zone of zones) {
    const kinds = DEEP_LIGHTS[zone.id];
    if (kinds.length === 0) continue;
    const step = 500 / Math.max(0.1, looks[zone.id].life);
    for (let y = zone.bottom - step * 0.4; y > zone.top; y -= step * (0.8 + 0.4 * rand(n, 11))) {
      out.push({
        kind: kinds[Math.floor(rand(n, 12) * kinds.length)],
        y,
        x: SILHOUETTE_X.min + (SILHOUETTE_X.max - SILHOUETTE_X.min) * rand(n, 13),
        phase: rand(n, 14) * Math.PI * 2,
        period: 14 + 14 * rand(n, 15),
      });
      n++;
    }
  }
  return out;
}

/** Strength 0..1 of a light at `lightY` while the camera is at `cameraY`: gone when far away on the route. */
export function deepLightFade(lightY: number, cameraY: number, reach = 1100): number {
  const d = Math.abs(lightY - cameraY);
  return d >= reach ? 0 : 1 - (d / reach) ** 2;
}

// ---------------------------------------------------------------------------
// The explorer of the depths
// ---------------------------------------------------------------------------

/** One pass of the explorer lasts this long (s); between passes it is gone for `EXPLORER_GAP_S`. */
export const EXPLORER_PASS_S = 18;
const EXPLORER_GAP_S: readonly [number, number] = [38, 70];

/** Zones where the explorer may be seen (never in the wreck: there the dark is closed). */
export const EXPLORER_ZONES: ReadonlySet<ZoneId> = new Set<ZoneId>(['garden', 'shoal', 'river', 'ladder']);

export interface ExplorerPose {
  /** Position relative to the screen centre in world px (the view adds the parallax anchor). */
  x: number;
  y: number;
  /** Heading of its lamp (radians) and how far the beam sweeps. */
  heading: number;
  /** 0..1: fades in and out at the ends of a pass. */
  strength: number;
}

/**
 * Pose of the explorer `t` seconds into a pass (`0..EXPLORER_PASS_S`) of route `variant`: several
 * hand-written tracks so it cannot be learnt (decision 2026-12-19), each a lazy arc across the far
 * background with a sweeping lamp.
 */
export function explorerPose(t: number, variant: number): ExplorerPose {
  const k = Math.min(1, Math.max(0, t / EXPLORER_PASS_S));
  const track = Math.abs(Math.floor(variant)) % 4;
  const fade = Math.min(1, k / 0.15, (1 - k) / 0.15);
  // Eased progress, so it slows where it "looks around".
  const e = k * k * (3 - 2 * k) * 0.35 + k * 0.65;
  const sweep = Math.sin(k * Math.PI * 4 + track) * 0.55;
  const rightward = track % 2 === 0;
  const span = 760;
  const x = (rightward ? -span / 2 + span * e : span / 2 - span * e) + Math.sin(k * Math.PI * 2 + track) * 24;
  const y = [-70, 40, -10, 90][track] + Math.sin(k * Math.PI * (1.5 + track * 0.25)) * 70;
  const base = rightward ? 0.35 : Math.PI - 0.35;
  return { x, y, heading: base + sweep * (rightward ? 1 : -1), strength: Math.max(0, fade) };
}

/** Counts down to the next pass and says which pass is running. Pure; the view only feeds it time. */
export class ExplorerClock {
  /** Seconds into the pass being shown, or -1 while it is away. */
  public t = -1;
  /** Which pass this is (a different track each time). */
  public pass = 0;
  private wait: number;

  constructor(private readonly seed = 1) {
    // The first pass comes a little after the level starts, so it is seen early but not at once.
    this.wait = 14 + 10 * rand(seed, 21);
  }

  /** Advances; `allowed` = the camera is in a zone the explorer may appear in. */
  public update(dt: number, allowed: boolean): void {
    if (this.t >= 0) {
      this.t += dt;
      if (this.t >= EXPLORER_PASS_S) {
        this.t = -1;
        this.pass++;
        this.wait = EXPLORER_GAP_S[0] + (EXPLORER_GAP_S[1] - EXPLORER_GAP_S[0]) * rand(this.pass + this.seed, 22);
      }
      return;
    }
    if (!allowed) return;
    this.wait -= dt;
    if (this.wait <= 0) this.t = 0;
  }

  public reset(): void {
    this.t = -1;
    this.pass = 0;
    this.wait = 14 + 10 * rand(this.seed, 21);
  }
}

// ---------------------------------------------------------------------------
// Big animals passing far off (plan 16, Etap F)
// ---------------------------------------------------------------------------

export type PasserKind = 'whale' | 'bigfish';

/** One crossing lasts this long (s); then nothing passes for `PASSER_GAP_S`. */
export const PASSER_PASS_S = 26;
const PASSER_GAP_S: readonly [number, number] = [22, 40];

/** Open water only: not in the chimney, the turned river or inside the wreck. */
export const PASSER_ZONES: ReadonlySet<ZoneId> = new Set<ZoneId>(['start', 'garden', 'shoal', 'ladder', 'deck']);

export interface PasserPose {
  kind: PasserKind;
  /** Relative to the screen centre, world px. */
  x: number;
  y: number;
  /** 1 = swims right, -1 = left. */
  heading: 1 | -1;
  /** 0..1: fades in and out at the ends. */
  strength: number;
}

export function passerPose(t: number, pass: number): PasserPose {
  const k = Math.min(1, Math.max(0, t / PASSER_PASS_S));
  const track = Math.abs(Math.floor(pass)) % 4;
  const heading = track % 2 === 0 ? 1 : -1;
  const span = 820;
  return {
    kind: track < 2 ? 'whale' : 'bigfish',
    x: heading * (-span / 2 + span * k),
    y: [-160, 110, -40, 170][track] + Math.sin(k * Math.PI * 2 + track) * 30,
    heading,
    strength: Math.max(0, Math.min(1, k / 0.2, (1 - k) / 0.2)),
  };
}

/** Counts down to the next crossing, like `ExplorerClock`. */
export class PasserClock {
  public t = -1;
  public pass = 0;
  private wait = 6;

  public update(dt: number, allowed: boolean): void {
    if (this.t >= 0) {
      this.t += dt;
      if (this.t >= PASSER_PASS_S) {
        this.t = -1;
        this.pass++;
        this.wait = PASSER_GAP_S[0] + (PASSER_GAP_S[1] - PASSER_GAP_S[0]) * rand(this.pass, 31);
      }
      return;
    }
    if (!allowed) return;
    this.wait -= dt;
    if (this.wait <= 0) this.t = 0;
  }

  public reset(): void {
    this.t = -1;
    this.pass = 0;
    this.wait = 6;
  }
}
