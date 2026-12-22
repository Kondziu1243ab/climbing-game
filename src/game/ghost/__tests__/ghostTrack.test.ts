import { describe, expect, it } from 'vitest';
import { GHOST_MAX_S, GhostRecorder, GhostTrack } from '../ghostTrack';

describe('ghost recording', () => {
  it('plays back what was recorded, smoothly between samples', () => {
    const rec = new GhostRecorder();
    for (let t = 0; t <= 2; t += 1 / 60) rec.record(t, { x: 100, y: -t * 300 });
    const track = GhostTrack.decode(rec.encode())!;
    expect(track.at(0)).toEqual({ x: 100, y: 0 });
    expect(track.at(1.05)!.y).toBeCloseTo(-315, -1);
    expect(track.at(5)).toBeNull();
  });

  it('shows a jump back to a checkpoint at once', () => {
    const rec = new GhostRecorder();
    rec.record(0, { x: 0, y: -5000 });
    rec.record(0.1, { x: 0, y: -1000 });
    expect(GhostTrack.decode(rec.encode())!.at(0.05)).toEqual({ x: 0, y: -5000 });
  });

  it('keeps nothing of a run over the limit and refuses damaged data', () => {
    const rec = new GhostRecorder();
    rec.record(GHOST_MAX_S + 1, { x: 0, y: 0 });
    expect(rec.encode()).toBeNull();
    for (const bad of [null, '', 'abc', '!!!!', 'QUJD']) expect(GhostTrack.decode(bad)).toBeNull();
  });
});
