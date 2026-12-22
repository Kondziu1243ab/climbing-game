import { beforeEach, describe, expect, it } from 'vitest';
import { getSelectedOctopusSkin, setSelectedOctopusSkin } from '../../game/entities/skins';
import { hardKey, recordAchievements } from '../achievements';
import { recordCompletion, type ProgressStore } from '../progress';
import { setNickname } from '../profile';
import { applySavedSkin, unlockedSkins, wearSkin } from '../skins';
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
    recordCompletion('level1-laboratorium', 100, { store });
    expect(ids(store)).toEqual(['oktus', 'runaway']);
    recordCompletion('level2-row-oceaniczny', 100, { store });
    expect(ids(store)).toEqual(['oktus', 'runaway', 'captain']);
    recordCompletion('level3-rafa', 100, { store });
    expect(ids(store)).toEqual(['oktus', 'runaway', 'captain', 'reef']);
  });

  it('does not count levels finished on the device before the server kept them', () => {
    store.setItem('ucieczka_z_glebin_progress', JSON.stringify({ levels: { 'level1-laboratorium': { completed: true } }, unlocked: ['level1-laboratorium', 'level2-row-oceaniczny'], skin: 'runaway' }));
    expect(ids(store)).toEqual(['oktus']);
    applySavedSkin(store);
    expect(getSelectedOctopusSkin().id).toBe('oktus');
  });

  it('opens the dread skin only when every stage is finished on hard', () => {
    recordAchievements([hardKey('level1-laboratorium'), hardKey('level2-row-oceaniczny')], store);
    expect(ids(store)).not.toContain('dread');
    recordAchievements([hardKey('level3-rafa')], store);
    expect(ids(store)).toContain('dread');
  });

  it('remembers the worn skin per player', () => {
    setNickname('Ala', store);
    recordCompletion('level1-laboratorium', 100, { store });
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
