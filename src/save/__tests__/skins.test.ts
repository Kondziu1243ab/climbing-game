import { beforeEach, describe, expect, it } from 'vitest';
import { getSelectedOctopusSkin, setSelectedOctopusSkin } from '../../game/entities/skins';
import { flawlessKey, hardKey, recordAchievements, shrimpsKey } from '../achievements';
import { recordCompletion, type ProgressStore } from '../progress';
import { progressStorageKey, setNickname } from '../profile';
import { applySavedSkin, gainedSkins, unlockedSkins, wearSkin } from '../skins';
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

  it('names what a finish has just earned, also after the server took the skins back', () => {
    recordCompletion('level1-laboratorium', 100, { store });
    // The server's reset: nothing is finished any more.
    store.setItem(progressStorageKey(store), JSON.stringify({ ...loadProgress(store), done: [], pending: [] }));
    const before = loadProgress(store);
    const { progress } = recordCompletion('level1-laboratorium', 90, { store });
    expect(gainedSkins(before, progress)).toHaveLength(1);
    expect(gainedSkins(progress, recordCompletion('level1-laboratorium', 80, { store }).progress)).toEqual([]);
  });

  it('opens the chef for the shrimps of every stage and the hero for any stage without a scratch', () => {
    recordAchievements([shrimpsKey('level1-laboratorium'), shrimpsKey('level2-row-oceaniczny')], store);
    expect(ids(store)).toEqual(['oktus']);
    recordAchievements([shrimpsKey('level3-rafa')], store);
    expect(ids(store)).toEqual(['oktus', 'chef']);
    recordAchievements([flawlessKey('level2-row-oceaniczny')], store);
    expect(ids(store)).toEqual(['oktus', 'chef', 'hero']);
  });

  it('adds up the shrimps eaten over several finishes', () => {
    recordCompletion('level3-rafa', 100, { store, shrimps: { eaten: [0, 2], total: 4 } });
    const { progress } = recordCompletion('level3-rafa', 120, { store, shrimps: { eaten: [2, 3], total: 3 } });
    expect(progress.levels['level3-rafa']).toMatchObject({ shrimps: [0, 2, 3], shrimpTotal: 4 });
  });
});
