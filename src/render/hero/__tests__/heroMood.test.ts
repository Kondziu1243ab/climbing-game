import { describe, expect, it } from 'vitest';
import { CALM_MOOD, heroMood, type MoodSource } from '../heroMood';

const seat = { id: 'seat' };

function source(over: { state?: 'ATTACHED' | 'SWIMMING'; held?: unknown; stream?: boolean; reef?: object | null }): MoodSource {
  const reef = over.reef === null ? null : { hunters: [], chases: [], burrows: [], rides: [], clams: [], hidden: false, glow: { level: 0 }, inBubbles: () => false, ...over.reef };
  return {
    reef,
    player: { body: { position: { x: 0, y: 0 }, state: over.state ?? 'ATTACHED' } },
    attachedTo: over.held ?? null,
    physics: { streamAt: () => (over.stream ? {} : null) },
  } as unknown as MoodSource;
}

describe('heroMood', () => {
  it('is calm outside the reef and in quiet water', () => {
    expect(heroMood(source({ reef: null }))).toEqual(CALM_MOOD);
    expect(heroMood(source({}))).toEqual(CALM_MOOD);
  });

  it('grows frightened as a moray comes close and watches it', () => {
    const hunter = (x: number) => ({ present: true, head: { x, y: 0 } });
    expect(heroMood(source({ reef: { hunters: [hunter(500)] } })).watch).toBeNull();
    expect(heroMood(source({ reef: { hunters: [hunter(100)] } })).fear).toBe(1);
    const half = heroMood(source({ reef: { hunters: [hunter(225)] } }));
    expect(half.fear).toBeCloseTo(0.5);
    expect(half.watch).toEqual({ x: 225, y: 0 });
  });

  it('knows the seat: a clam, a ride, a current only when swimming', () => {
    expect(heroMood(source({ held: seat, reef: { clams: [{ collider: seat }] } })).clam).toBe(1);
    expect(heroMood(source({ held: seat, reef: { rides: [{ collider: seat }] } })).ride).toBe(1);
    expect(heroMood(source({ state: 'SWIMMING', stream: true })).current).toBe(1);
    expect(heroMood(source({ stream: true })).current).toBe(0);
  });
});
