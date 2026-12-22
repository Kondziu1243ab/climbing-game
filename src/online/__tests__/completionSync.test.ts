import { describe, expect, it } from 'vitest';
import { setNickname } from '../../save/profile';
import { doneLevels, loadProgress, recordCompletion, type ProgressStore } from '../../save/progress';
import { earnedKeys, recordAchievements } from '../../save/achievements';
import { syncCompletions } from '../completionSync';
import type { FetchLike } from '../leaderboard';

function memoryStore(): ProgressStore {
  const data = new Map<string, string>();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
}

function server(rows: string[]): FetchLike {
  return async (url, init) => {
    const body = JSON.parse(String(init?.body)) as { p_level?: string };
    if (url.endsWith('complete_level')) rows.push(body.p_level!);
    return new Response(url.endsWith('get_completions') ? JSON.stringify(rows.map((level) => ({ level }))) : '');
  };
}

const offline: FetchLike = async () => {
  throw new Error('offline');
};

describe('completion sync', () => {
  it('keeps a completion waiting while offline and sends it later', async () => {
    const store = memoryStore();
    setNickname('Ala', store);
    recordCompletion('level1-laboratorium', 100, { store });
    await expect(syncCompletions({ fetchImpl: offline }, store)).rejects.toThrow();
    expect(loadProgress(store).pending).toEqual(['level1-laboratorium']);

    const rows: string[] = [];
    expect(await syncCompletions({ fetchImpl: server(rows) }, store)).toBe(true);
    expect(rows).toEqual(['level1-laboratorium']);
    expect(loadProgress(store).pending).toEqual([]);
    expect(loadProgress(store).done).toEqual(['level1-laboratorium']);
  });

  it('takes the server\'s list as the truth', async () => {
    const store = memoryStore();
    setNickname('Ala', store);
    await syncCompletions({ fetchImpl: server(['level2-row-oceaniczny']) }, store);
    expect([...doneLevels(loadProgress(store))]).toEqual(['level2-row-oceaniczny']);
    await syncCompletions({ fetchImpl: server([]) }, store);
    expect([...doneLevels(loadProgress(store))]).toEqual([]);
  });

  it('does nothing without a name', async () => {
    expect(await syncCompletions({ fetchImpl: offline }, memoryStore())).toBe(false);
  });
});

describe('achievement sync', () => {
  it('keeps what was earned offline and sends it later, per player', async () => {
    const store = memoryStore();
    setNickname('Ala', store);
    recordAchievements(['hard:level1-laboratorium'], store);
    await expect(syncCompletions({ fetchImpl: offline }, store)).rejects.toThrow();
    setNickname('Ola', store);
    expect([...earnedKeys(loadProgress(store))]).toEqual([]);
    setNickname('Ala', store);

    const sent: string[] = [];
    const fetchImpl: FetchLike = async (url, init) => {
      if (url.endsWith('add_achievements')) sent.push(...(JSON.parse(String(init?.body)) as { p_keys: string[] }).p_keys);
      const rows = url.endsWith('get_achievements') ? ['secret:level3-rafa:pearl-crack', ...sent].map((key) => ({ key })) : [];
      return new Response(url.includes('get_') ? JSON.stringify(rows) : '');
    };
    await syncCompletions({ fetchImpl }, store);
    expect(sent).toEqual(['hard:level1-laboratorium']);
    expect(loadProgress(store).pendingEarned).toEqual([]);
    expect([...earnedKeys(loadProgress(store))].sort()).toEqual(['hard:level1-laboratorium', 'secret:level3-rafa:pearl-crack']);
  });
});
