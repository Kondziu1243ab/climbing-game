import type { CircleShape, Collider, Vec2 } from '../../physics/types';

/**
 * A shoal of small deep-sea fish with glowing lures on their foreheads (plan 10, "Ławica"): in the
 * dark only the little lights show, circling between the rocks. Each fish bites (a small HAZARD
 * circle). An ink flash nearby scatters them and their lights go out for a while — the way gets
 * clear, but the fish are still there, unseen, and they drift back.
 */
export interface LureShoalDef {
  /** Middle of the area the shoal circles in, and its half-size (px). */
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Number of fish (default 8). */
  count?: number;
  /** Seconds for one loop (default 7; each fish varies a little). */
  period?: number;
  /** Seed for the fish's orbits (keeps the layout stable). */
  seed?: number;
}

export const LURE_FISH_R = 8;
/** Seconds the lights stay out after a flash, and how far the fish scatter (px). */
export const LURE_DARK_S = 3.2;
export const LURE_SCATTER = 130;

export interface LureFish {
  readonly collider: Collider;
  readonly shape: CircleShape;
  /** Orbit: radii as a fraction of the area, angular phase and speed (rad/s, sign = direction). */
  readonly fx: number;
  readonly fy: number;
  readonly phase: number;
  readonly omega: number;
  /** Scatter offset (px) and its decay. */
  scatterX: number;
  scatterY: number;
  /** Seconds until the light is back on (0 = lit). */
  darkFor: number;
  /** Direction it swims (for the view): unit vector. */
  heading: Vec2;
}

/** Deterministic 0..1 from an integer. */
function rand(n: number): number {
  const s = Math.sin(n * 91.345 + 47.853) * 43758.5453;
  return s - Math.floor(s);
}

export class LureShoal {
  public readonly fish: LureFish[] = [];
  private t = 0;
  private readonly speed: number;

  constructor(id: string, public readonly def: LureShoalDef, speedMultiplier = 1) {
    this.speed = Math.min(1.25, Math.max(0.75, speedMultiplier));
    const n = def.count ?? 8;
    const seed = def.seed ?? 1;
    const period = def.period ?? 7;
    for (let i = 0; i < n; i++) {
      const shape: CircleShape = { kind: 'circle', x: def.x, y: def.y, r: LURE_FISH_R };
      const dir = rand(seed * 31 + i) < 0.5 ? -1 : 1;
      this.fish.push({
        collider: { id: `${id}-fish-${i}`, shape, surface: 'HAZARD', enabled: true, tag: 'bite' },
        shape,
        fx: 0.35 + 0.65 * rand(seed * 17 + i * 3),
        fy: 0.3 + 0.7 * rand(seed * 13 + i * 5),
        phase: rand(seed * 7 + i * 11) * Math.PI * 2,
        omega: (dir * Math.PI * 2) / (period * (0.75 + 0.5 * rand(seed * 5 + i * 7))),
        scatterX: 0,
        scatterY: 0,
        darkFor: 0,
        heading: { x: 1, y: 0 },
      });
    }
    this.reset();
  }

  public get colliders(): Collider[] {
    return this.fish.map((f) => f.collider);
  }

  /** An ink flash at `pos`: fish within `radius` scatter away from it and go dark. */
  public flash(pos: Vec2, radius: number): boolean {
    let any = false;
    for (const f of this.fish) {
      const dx = f.shape.x - pos.x;
      const dy = f.shape.y - pos.y;
      const d = Math.hypot(dx, dy);
      if (d > radius) continue;
      const k = LURE_SCATTER / (d || 1);
      f.scatterX += dx * k;
      f.scatterY += dy * k;
      f.darkFor = LURE_DARK_S;
      any = true;
    }
    return any;
  }

  public update(dt: number): void {
    this.t += dt * this.speed;
    const decay = Math.exp(-0.6 * dt);
    for (const f of this.fish) {
      f.scatterX *= decay;
      f.scatterY *= decay;
      if (f.darkFor > 0) f.darkFor = Math.max(0, f.darkFor - dt);
    }
    this.sync(dt);
  }

  public reset(): void {
    this.t = 0;
    for (const f of this.fish) {
      f.scatterX = 0;
      f.scatterY = 0;
      f.darkFor = 0;
    }
    this.sync(0);
  }

  private sync(dt: number): void {
    const { x, y, rx, ry } = this.def;
    // The whole shoal also drifts slowly side to side.
    const drift = Math.sin(this.t * 0.35) * rx * 0.15;
    for (const f of this.fish) {
      const a = this.phase(f);
      const nx = x + drift + Math.cos(a) * rx * f.fx + f.scatterX;
      const ny = y + Math.sin(a * 1.5) * ry * f.fy + f.scatterY;
      if (dt > 0) {
        const vx = nx - f.shape.x;
        const vy = ny - f.shape.y;
        const len = Math.hypot(vx, vy);
        if (len > 0.01) f.heading = { x: vx / len, y: vy / len };
      }
      f.shape.x = nx;
      f.shape.y = ny;
    }
  }

  private phase(f: LureFish): number {
    return f.phase + f.omega * this.t;
  }
}
