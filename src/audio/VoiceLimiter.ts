/**
 * Voice budget of the sound effects (plan 03, N1): at most `maxVoices` at once (a burst of
 * contacts or hazards must not stack dozens of oscillators on a phone), and the same sound not
 * twice within `minGapS` (a sliding contact, two hazards firing in the same frame).
 * Pure logic: times are passed in (seconds, the audio clock).
 */
export class VoiceLimiter {
  private readonly ends: number[] = [];
  private readonly lastStart = new Map<string, number>();

  constructor(
    private readonly maxVoices = 12,
    private readonly minGapS = 0.04,
  ) {}

  /** Voices still sounding at `now`. */
  public active(now: number): number {
    this.prune(now);
    return this.ends.length;
  }

  /** Claims a voice for `duration` seconds; false when over budget or too soon after the same id. */
  public tryStart(id: string, now: number, duration: number): boolean {
    const last = this.lastStart.get(id);
    if (last !== undefined && now - last < this.minGapS) return false;
    this.prune(now);
    if (this.ends.length >= this.maxVoices) return false;
    this.ends.push(now + duration);
    this.lastStart.set(id, now);
    return true;
  }

  public clear(): void {
    this.ends.length = 0;
    this.lastStart.clear();
  }

  private prune(now: number): void {
    for (let i = this.ends.length - 1; i >= 0; i--) if (this.ends[i] <= now) this.ends.splice(i, 1);
  }
}
