import { describe, expect, it } from 'vitest';
import { loadGhost, loadGhostSettings, saveGhost, saveGhostSettings } from '../ghosts';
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

  it('shows only the own ghost until told otherwise, and survives a full storage', () => {
    const store = memoryStore();
    expect(loadGhostSettings(store)).toEqual({ own: true, leader: false });
    saveGhostSettings({ own: false, leader: true }, store);
    expect(loadGhostSettings(store)).toEqual({ own: false, leader: true });
    const full: ProgressStore = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(() => saveGhost('level3-rafa', 'hard', { timeS: 1, skin: 'oktus', data: 'a' }, full)).not.toThrow();
  });
});
