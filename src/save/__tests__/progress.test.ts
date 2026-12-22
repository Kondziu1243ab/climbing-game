import { describe, expect, it } from 'vitest';
import { loadProgress, recordCompletion, unlockedLevels, unlockLevels, type ProgressStore } from '../progress';

function memoryStore(): ProgressStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('progress', () => {
  it('starts with only level 1 unlocked', () => {
    const progress = loadProgress(memoryStore());
    expect(progress.unlocked).toEqual(['level1-laboratorium']);
    expect(progress.levels).toEqual({});
  });

  it('records a completion, unlocks the next level and keeps the best time', () => {
    const store = memoryStore();
    const first = recordCompletion('level1-laboratorium', 120, { next: 'level2-row-oceaniczny', store });
    expect(first.newRecord).toBe(true);
    expect(first.progress.unlocked).toContain('level2-row-oceaniczny');

    const slower = recordCompletion('level1-laboratorium', 130, { next: 'level2-row-oceaniczny', store });
    expect(slower.newRecord).toBe(false);
    expect(slower.previousBestS).toBe(120);

    const faster = recordCompletion('level1-laboratorium', 95.5, { store });
    expect(faster.newRecord).toBe(true);
    const saved = loadProgress(store);
    expect(saved.levels['level1-laboratorium']).toEqual({ completed: true, best: { normal: 95.5 }, course: 2 });
    expect(saved.unlocked).toEqual(['level1-laboratorium', 'level2-row-oceaniczny']);
  });

  it('a run with checkpoint restarts completes the level but sets no record', () => {
    const store = memoryStore();
    const result = recordCompletion('level1-laboratorium', 50, { fullRun: false, store });
    expect(result.newRecord).toBe(false);
    expect(loadProgress(store).levels['level1-laboratorium']).toEqual({ completed: true, best: {}, course: 2 });
  });

  it('drops a Level 2 time from the old course but keeps completion and unlocks (plan 11 E)', () => {
    const store = memoryStore();
    store.data.set(
      'ucieczka_z_glebin_progress',
      JSON.stringify({
        levels: { 'level1-laboratorium': { completed: true, best: { normal: 90 } }, 'level2-row-oceaniczny': { completed: true, best: { normal: 200 }, secrets: ['log'] } },
        unlocked: ['level1-laboratorium', 'level2-row-oceaniczny', 'level3-rafa'],
      }),
    );
    const loaded = loadProgress(store);
    expect(loaded.levels['level2-row-oceaniczny']).toEqual({ completed: true, secrets: ['log'] });
    expect(loaded.levels['level1-laboratorium']).toEqual({ completed: true });
    expect(loaded.unlocked).toContain('level3-rafa');

    const run = recordCompletion('level2-row-oceaniczny', 320, { store });
    expect(run.newRecord).toBe(true);
    expect(run.previousBestS).toBeNull();
    // The new record is kept from then on.
    expect(recordCompletion('level2-row-oceaniczny', 330, { store }).previousBestS).toBe(320);
  });

  it('survives broken or missing storage', () => {
    const store = memoryStore();
    store.data.set('ucieczka_z_glebin_progress', '{not json');
    expect(loadProgress(store).unlocked).toEqual(['level1-laboratorium']);
    expect(recordCompletion('level1-laboratorium', 10, { store: null }).newRecord).toBe(true);
  });
});

describe('level select', () => {
  const levels = [
    { id: 'level1-laboratorium', available: true },
    { id: 'level2-row-oceaniczny', available: true },
    { id: 'level3-rafa', available: false },
  ] as const;

  it('opens only the first level to a new player', () => {
    expect([...unlockedLevels(levels, loadProgress(memoryStore()))]).toEqual(['level1-laboratorium']);
  });

  it('opens the next level after a completion on this device', () => {
    const store = memoryStore();
    recordCompletion('level1-laboratorium', 100, { next: 'level2-row-oceaniczny', store });
    expect(unlockedLevels(levels, loadProgress(store)).has('level2-row-oceaniczny')).toBe(true);
  });

  it('trusts the ranking of the level or of the one before it', () => {
    const fresh = loadProgress(memoryStore());
    for (const id of ['level1-laboratorium', 'level2-row-oceaniczny'] as const) {
      expect(unlockedLevels(levels, fresh, new Set([id])).has('level2-row-oceaniczny')).toBe(true);
    }
  });

  it('keeps a level that is not built yet locked', () => {
    const store = memoryStore();
    unlockLevels(['level3-rafa'], store);
    expect(unlockedLevels(levels, loadProgress(store), new Set(['level2-row-oceaniczny'])).has('level3-rafa')).toBe(false);
  });
});

describe('records per difficulty', () => {
  it('keeps a separate best time for each difficulty, like the ranking', () => {
    const store = memoryStore();
    recordCompletion('level1-laboratorium', 100, { difficulty: 'easy', store });
    const hard = recordCompletion('level1-laboratorium', 150, { difficulty: 'hard', store });
    expect(hard.newRecord).toBe(true);
    expect(hard.previousBestS).toBeNull();
    expect(loadProgress(store).levels['level1-laboratorium']?.best).toEqual({ easy: 100, hard: 150 });
  });
});
