import { describe, expect, it } from 'vitest';
import { getNickname, isValidNickname, progressStorageKey, sanitizeNickname, setNickname } from '../profile';
import { loadProgress, recordCompletion, type ProgressStore } from '../progress';

function memoryStore(): ProgressStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('profile', () => {
  it('cleans a nickname', () => {
    expect(sanitizeNickname('  Ola   Żółć <b>  ')).toBe('Ola Żółć b');
    expect(sanitizeNickname('a'.repeat(40))).toHaveLength(16);
    expect(isValidNickname('A')).toBe(false);
    expect(isValidNickname('Ola')).toBe(true);
  });

  it('has no name until one is chosen, then remembers it', () => {
    const store = memoryStore();
    expect(getNickname(store)).toBeNull();
    expect(setNickname('x', store)).toBeNull();
    expect(setNickname(' Dominik ', store)).toBe('Dominik');
    expect(getNickname(store)).toBe('Dominik');
  });

  it('keeps separate progress for each player', () => {
    const store = memoryStore();
    setNickname('Ola', store);
    recordCompletion('level1-laboratorium', 100, { next: 'level2-row-oceaniczny', store });
    setNickname('Ala', store);
    expect(loadProgress(store).unlocked).toEqual(['level1-laboratorium']);
    setNickname('ola', store);
    expect(loadProgress(store).levels['level1-laboratorium']?.best?.normal).toBe(100);
    expect(progressStorageKey(store)).toBe(progressStorageKey(store));
  });

  it('gives the first chosen name the progress saved before names existed', () => {
    const store = memoryStore();
    recordCompletion('level1-laboratorium', 80, { next: 'level2-row-oceaniczny', store });
    setNickname('Dominik', store);
    expect(loadProgress(store).levels['level1-laboratorium']?.best?.normal).toBe(80);
    setNickname('Ola', store);
    expect(loadProgress(store).levels).toEqual({});
  });
});
