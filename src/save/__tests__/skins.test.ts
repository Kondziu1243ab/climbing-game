import { beforeEach, describe, expect, it } from 'vitest';
import { getSelectedOctopusSkin, setSelectedOctopusSkin } from '../../game/entities/skins';
import { recordCompletion, unlockLevels, type ProgressStore } from '../progress';
import { setNickname } from '../profile';
import { applySavedSkin, markFinishedElsewhere, unlockedSkins, wearSkin } from '../skins';
import { loadProgress } from '../progress';

function memoryStore(): ProgressStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

const ids = (store: ProgressStore) => unlockedSkins(loadProgress(store)).map((s) => s.id);

describe('skins', () => {
  let store: ProgressStore;
  beforeEach(() => {
    store = memoryStore();
    setSelectedOctopusSkin(undefined);
  });

  it('starts with Oktuś only and adds one skin per finished stage', () => {
    expect(ids(store)).toEqual(['oktus']);
    recordCompletion('level1-laboratorium', 100, { next: 'level2-row-oceaniczny', store });
    expect(ids(store)).toEqual(['oktus', 'runaway']);
    recordCompletion('level2-row-oceaniczny', 100, { next: 'level3-rafa', store });
    expect(ids(store)).toEqual(['oktus', 'runaway', 'captain']);
    recordCompletion('level3-rafa', 100, { store });
    expect(ids(store)).toEqual(['oktus', 'runaway', 'captain', 'reef']);
  });

  it('keeps the reef skin of a save from the days of a fourth stage', () => {
    store.setItem('ucieczka_z_glebin_progress', JSON.stringify({ levels: { 'level3-rafa': { completed: true } }, unlocked: ['level1-laboratorium', 'level4-statki'], skin: 'reef' }));
    expect(ids(store)).toContain('reef');
    applySavedSkin(store);
    expect(getSelectedOctopusSkin().id).toBe('reef');
  });

  it('counts a stage opened or ranked elsewhere', () => {
    unlockLevels(['level2-row-oceaniczny'], store);
    expect(ids(store)).toEqual(['oktus', 'runaway']);
    markFinishedElsewhere(['level2-row-oceaniczny'], store);
    expect(ids(store)).toEqual(['oktus', 'runaway', 'captain']);
  });

  it('remembers the worn skin per player', () => {
    setNickname('Ala', store);
    recordCompletion('level1-laboratorium', 100, { next: 'level2-row-oceaniczny', store });
    wearSkin('runaway', store);
    setNickname('Ola', store);
    applySavedSkin(store);
    expect(getSelectedOctopusSkin().id).toBe('oktus');
    setNickname('Ala', store);
    applySavedSkin(store);
    expect(getSelectedOctopusSkin().id).toBe('runaway');
  });

  it('never puts on a skin that is locked or disabled', () => {
    wearSkin('captain', store);
    applySavedSkin(store);
    expect(getSelectedOctopusSkin().id).toBe('oktus');
    setSelectedOctopusSkin('king');
    expect(getSelectedOctopusSkin().id).toBe('oktus');
  });
});
