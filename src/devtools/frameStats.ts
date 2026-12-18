/**
 * Frame-time statistics for the performance monitor (plan 03, H1). Pure TypeScript, no PixiJS.
 *
 * Two numbers per frame:
 * - `frameMs`: time between frames (what the player feels; 16.7 ms at 60 fps);
 * - `cpuMs`: time the frame's own work took (game update + building and submitting the render),
 *   measured from the first ticker listener to the last one. On a slow phone this is the part
 *   the code can change.
 */

/** A frame longer than this is a visible hitch. */
export const SPIKE_MS = 50;

export interface FrameSummary {
  frames: number;
  /** Average frames per second over the window. */
  fps: number;
  frameP50: number;
  frameP95: number;
  frameMax: number;
  cpuP50: number;
  cpuP95: number;
  cpuMax: number;
  /** Frames longer than `SPIKE_MS`. */
  spikes: number;
}

/** The `p`-th percentile (0–100) of `values`, nearest-rank on a sorted copy; 0 for no values. */
export function percentile(values: ArrayLike<number>, p: number): number {
  const n = values.length;
  if (n === 0) return 0;
  const sorted = Array.from(values).sort((a, b) => a - b);
  const rank = Math.ceil((Math.min(100, Math.max(0, p)) / 100) * n);
  return sorted[Math.min(n - 1, Math.max(0, rank - 1))];
}

/** Fixed-size ring buffer of the latest frames; no allocation per frame. */
export class FrameStats {
  private readonly frame: Float64Array;
  private readonly cpu: Float64Array;
  private count = 0;
  private next = 0;

  constructor(public readonly capacity = 600) {
    this.frame = new Float64Array(capacity);
    this.cpu = new Float64Array(capacity);
  }

  public get size(): number {
    return this.count;
  }

  public push(frameMs: number, cpuMs: number): void {
    this.frame[this.next] = frameMs;
    this.cpu[this.next] = cpuMs;
    this.next = (this.next + 1) % this.capacity;
    this.count = Math.min(this.count + 1, this.capacity);
  }

  public reset(): void {
    this.count = 0;
    this.next = 0;
  }

  public summary(): FrameSummary {
    const n = this.count;
    const frames = this.frame.subarray(0, n);
    const cpu = this.cpu.subarray(0, n);
    let total = 0;
    let frameMax = 0;
    let cpuMax = 0;
    let spikes = 0;
    for (let i = 0; i < n; i++) {
      total += frames[i];
      frameMax = Math.max(frameMax, frames[i]);
      cpuMax = Math.max(cpuMax, cpu[i]);
      if (frames[i] > SPIKE_MS) spikes++;
    }
    return {
      frames: n,
      fps: total > 0 ? (n * 1000) / total : 0,
      frameP50: percentile(frames, 50),
      frameP95: percentile(frames, 95),
      frameMax,
      cpuP50: percentile(cpu, 50),
      cpuP95: percentile(cpu, 95),
      cpuMax,
      spikes,
    };
  }
}
