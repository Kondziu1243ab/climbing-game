import { describe, expect, it } from 'vitest';
import { loadGhost, loadGhostShown, saveGhost, saveGhostShown } from '../ghosts';
import { setNickname } from '../profile';
import type { ProgressStore } from '../progress';

function memoryStore(): ProgressStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

describe('own ghost', () => {
  it('keeps the fastest run per player, level and difficulty', () => {
    const store = memoryStore();
    setNickname('Ala', store);
    saveGhost('level3-rafa', 'hard', { timeS: 300, skin: 'oktus', data: 'a' }, store);
    saveGhost('level3-rafa', 'hard', { timeS: 320, skin: 'oktus', data: 'b' }, store);
    expect(loadGhost('level3-rafa', 'hard', store)?.data).toBe('a');
    expect(loadGhost('level3-rafa', 'normal', store)).toBeNull();
    setNickname('Ola', store);
    expect(loadGhost('level3-rafa', 'hard', store)).toBeNull();
  });

  it('shows the ghost until told otherwise, and survives a full storage', () => {
    const store = memoryStore();
    expect(loadGhostShown(store)).toBe(true);
    saveGhostShown(false, store);
    expect(loadGhostShown(store)).toBe(false);
    const full: ProgressStore = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(() => saveGhost('level3-rafa', 'hard', { timeS: 1, skin: 'oktus', data: 'a' }, full)).not.toThrow();
  });
});
