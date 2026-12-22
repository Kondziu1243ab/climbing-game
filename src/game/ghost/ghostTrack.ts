/**
 * A recorded run: where the hero was every tenth of a second of `runTime` (the time the ranking
 * counts, fails included). Stored as whole pixels, two 16-bit numbers a sample, in base64
 * (about 16 kB for five minutes).
 */
export const GHOST_STEP_S = 0.1;
/** A longer run keeps no ghost. */
export const GHOST_MAX_S = 15 * 60;
const MAX_SAMPLES = Math.round(GHOST_MAX_S / GHOST_STEP_S);
/** Further than this between two samples is a jump back (respawn): shown at once, not as a swim. */
const SNAP_PX = 220;

export interface GhostPoint {
  x: number;
  y: number;
}

export class GhostRecorder {
  private readonly values: number[] = [];
  private tooLong = false;

  /** Call every frame with the run's time; keeps one sample per step. */
  public record(runTime: number, position: GhostPoint): void {
    while (!this.tooLong && this.values.length / 2 <= runTime / GHOST_STEP_S) {
      if (this.values.length / 2 >= MAX_SAMPLES) this.tooLong = true;
      else this.values.push(position.x, position.y);
    }
  }

  /** The recording, or null when there is none worth keeping. */
  public encode(): string | null {
    if (this.tooLong || this.values.length < 4) return null;
    const bytes = new Uint8Array(this.values.length * 2);
    const view = new DataView(bytes.buffer);
    this.values.forEach((v, i) => view.setInt16(i * 2, Math.max(-32768, Math.min(32767, Math.round(v))), true));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
}

export class GhostTrack {
  private constructor(private readonly values: Int16Array) {}

  /** Null for anything that is not a recording (damaged storage or server data). */
  public static decode(data: unknown): GhostTrack | null {
    if (typeof data !== 'string' || data.length === 0 || data.length > MAX_SAMPLES * 8) return null;
    let binary: string;
    try {
      binary = atob(data);
    } catch {
      return null;
    }
    if (binary.length < 8 || binary.length % 4 !== 0) return null;
    const view = new DataView(new ArrayBuffer(binary.length));
    for (let i = 0; i < binary.length; i++) view.setUint8(i, binary.charCodeAt(i));
    const values = new Int16Array(binary.length / 2);
    for (let i = 0; i < values.length; i++) values[i] = view.getInt16(i * 2, true);
    return new GhostTrack(values);
  }

  /** Where the run was at `runTime`; null once it has ended. */
  public at(runTime: number): GhostPoint | null {
    const k = Math.max(0, runTime / GHOST_STEP_S);
    const i = Math.floor(k);
    const count = this.values.length / 2;
    if (i >= count) return null;
    const a = { x: this.values[i * 2], y: this.values[i * 2 + 1] };
    if (i + 1 >= count) return a;
    const bx = this.values[i * 2 + 2];
    const by = this.values[i * 2 + 3];
    if (Math.hypot(bx - a.x, by - a.y) > SNAP_PX) return a;
    const f = k - i;
    return { x: a.x + (bx - a.x) * f, y: a.y + (by - a.y) * f };
  }
}
