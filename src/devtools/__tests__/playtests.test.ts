import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../levels/registry';
import { parseViewMode } from '../../engine/viewMode';
import { PLAYTEST_KINDS, allPlaytests, loadDoneTests, saveDoneTests } from '../playtests';

const BUG_TESTS = allPlaytests();

function memoryStorage() {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

describe('playtest checklist', () => {
  it('has unique ids and, per level, valid start sections and complete instructions', () => {
    expect(new Set(BUG_TESTS.map((test) => test.id)).size).toBe(BUG_TESTS.length);
    for (const module of LEVELS) {
      for (const test of module.playtests ?? []) {
        expect(test.startSection, test.id).toBeGreaterThanOrEqual(0);
        if (test.polygon) expect(module.polygon, test.id).toBeDefined();
        else expect(test.startSection, test.id).toBeLessThan(module.sectionCount);
        expect(test.steps.length, test.id).toBeGreaterThan(0);
        expect(test.check.length, test.id).toBeGreaterThan(0);
        expect(test.report.length, test.id).toBeGreaterThan(0);
        expect(test.added, test.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it('splits tests into feature tests and full stage tests, each kind listed once', () => {
    expect(PLAYTEST_KINDS.map((k) => k.kind)).toEqual(['feature', 'stage']);
    for (const test of BUG_TESTS) expect(['feature', 'stage'], test.id).toContain(test.kind);
    expect(BUG_TESTS.some((test) => test.kind === 'stage')).toBe(true);
  });

  it('reads the saved graphic mode, defaulting to the target look', () => {
    expect(parseViewMode('greybox')).toBe('greybox');
    expect(parseViewMode('art')).toBe('art');
    expect(parseViewMode(null)).toBe('art');
    expect(parseViewMode('weird')).toBe('art');
  });

  it('keeps ticks on the device and drops unknown ids', () => {
    const storage = memoryStorage();
    expect(loadDoneTests(storage).size).toBe(0);
    saveDoneTests(new Set([BUG_TESTS[0].id, 'removed-test']), storage);
    expect([...loadDoneTests(storage)]).toEqual([BUG_TESTS[0].id]);
    storage.setItem('ucieczka_z_glebin_bug_tests', '{broken');
    expect(loadDoneTests(storage).size).toBe(0);
  });
});
