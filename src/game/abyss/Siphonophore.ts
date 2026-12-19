import type { CircleShape, Collider, Vec2 } from '../../physics/types';

/**
 * The living ladder of the Abyss (plan 08 §3.4): a long glowing colony swaying in the water like a
 * rope. Its nodes are small grippy knots a hero can cling to (riding the sway, `deltas`). Touching
 * a node sends a wave of light up the rope (`touch`): for a moment it shows the way on.
 */
export interface SiphonophoreDef {
  x: number;
  /** Lowest and highest node (world Y). */
  bottom: number;
  top: number;
  /** Vertical gap between nodes (default 110). */
  gap?: number;
  /** Sway amplitude (px either way, default 45) and seconds of one sway (default 5). */
  amp?: number;
  period?: number;
}

export const SIPHONOPHORE_NODE_R = 11;
/** Seconds the light wave takes to run up the whole rope. */
export const SIPHONOPHORE_WAVE_S = 1.6;

export class Siphonophore {
  public readonly nodes: Collider[] = [];
  public readonly deltas: Vec2[] = [];
  /** Seconds since the last touch (the light wave), or −1 before any. */
  public waveAge = -1;
  /** Index of the touched node (the wave starts there). */
  public waveFrom = 0;
  private readonly omega: number;
  private t = 0;

  constructor(id: string, public readonly def: SiphonophoreDef, speedMultiplier = 1) {
    this.omega = ((Math.PI * 2) / (def.period ?? 5)) * Math.min(1.2, Math.max(0.8, speedMultiplier));
    const gap = def.gap ?? 110;
    const n = Math.max(2, Math.floor((def.bottom - def.top) / gap) + 1);
    for (let i = 0; i < n; i++) {
      const shape: CircleShape = { kind: 'circle', x: def.x, y: def.bottom - i * gap, r: SIPHONOPHORE_NODE_R };
      this.nodes.push({ id: `${id}-node-${i}`, shape, surface: 'SAFE_STICKY', enabled: true });
      this.deltas.push({ x: 0, y: 0 });
    }
    this.reset();
  }

  public touch(collider: Collider): boolean {
    const i = this.nodes.indexOf(collider);
    if (i < 0) return false;
    this.waveFrom = i;
    this.waveAge = 0;
    return true;
  }

  public update(dt: number): void {
    this.t += dt;
    if (this.waveAge >= 0) this.waveAge += dt;
    this.sync(true);
  }

  public reset(): void {
    this.t = 0;
    this.waveAge = -1;
    this.sync(false);
  }

  private sync(track: boolean): void {
    const amp = this.def.amp ?? 45;
    this.nodes.forEach((node, i) => {
      const s = node.shape as CircleShape;
      // The sway runs up the rope as a travelling wave; the bottom moves least.
      const k = 0.35 + 0.65 * (i / Math.max(1, this.nodes.length - 1));
      const x = this.def.x + amp * k * Math.sin(this.omega * this.t - i * 0.55);
      if (track) this.deltas[i].x = x - s.x;
      else this.deltas[i].x = 0;
      s.x = x;
    });
  }
}
