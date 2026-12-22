import { describe, expect, it } from 'vitest';
import { fetchLeaderboard, fetchOwnTimes, pickRankingRows, submitAndFetch, submitScore, type FetchLike } from '../leaderboard';

function fakeFetch(responses: Array<{ status?: number; body?: unknown }>): { fn: FetchLike; calls: Array<{ url: string; body: unknown; headers: Record<string, string> }> } {
  const calls: Array<{ url: string; body: unknown; headers: Record<string, string> }> = [];
  let i = 0;
  const fn: FetchLike = async (url, init) => {
    calls.push({ url, body: JSON.parse(String(init?.body)), headers: init?.headers as Record<string, string> });
    const r = responses[Math.min(i++, responses.length - 1)];
    const status = r.status ?? 200;
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status });
  };
  return { fn, calls };
}

const base = { baseUrl: 'https://x.test', apiKey: 'key' };

describe('leaderboard client', () => {
  it('sends the time in milliseconds to submit_score', async () => {
    const { fn, calls } = fakeFetch([{ status: 204 }]);
    await submitScore('Ola', 'level1-laboratorium', 'hard', 91.2346, { ...base, fetchImpl: fn });
    expect(calls[0].url).toBe('https://x.test/rest/v1/rpc/submit_score');
    expect(calls[0].body).toEqual({ p_nick: 'Ola', p_level: 'level1-laboratorium-v2', p_difficulty: 'hard', p_time_ms: 91235 });
    expect(calls[0].headers.apikey).toBe('key');
  });

  it('Level 2 has a new ranking since the lying wreck lengthened it (plan 11 E); old results stay under the old name', async () => {
    const { fn, calls } = fakeFetch([{ status: 204 }, { body: [] }]);
    await submitAndFetch('level2-row-oceaniczny', 'normal', 'Ola', 300, true, { ...base, fetchImpl: fn });
    const levels = calls.map((c) => (c.body as { p_level: string }).p_level);
    expect(levels).toEqual(['level2-row-oceaniczny-v3', 'level2-row-oceaniczny-v3']);
    // The server's format for a level name.
    for (const level of levels) expect(level).toMatch(/^level[0-9]+-[a-z0-9-]{1,40}$/);
  });

  it('maps ranking rows to seconds and numbers', async () => {
    const { fn } = fakeFetch([{ body: [{ rank: '1', nick: 'Ola', time_ms: 90500, is_me: false }, { rank: 14, nick: 'Ja', time_ms: 120000, is_me: true }] }]);
    const rows = await fetchLeaderboard('level1-laboratorium', 'easy', 'Ja', 10, { ...base, fetchImpl: fn });
    expect(rows).toEqual([
      { rank: 1, nick: 'Ola', timeS: 90.5, isMe: false },
      { rank: 14, nick: 'Ja', timeS: 120, isMe: true },
    ]);
  });

  it('rejects on an HTTP error', async () => {
    const { fn } = fakeFetch([{ status: 500 }]);
    await expect(fetchLeaderboard('level1-laboratorium', 'easy', null, 10, { ...base, fetchImpl: fn })).rejects.toThrow('HTTP 500');
  });

  it('saves only when asked to and only with a name', async () => {
    const a = fakeFetch([{ body: [] }]);
    await submitAndFetch('level1-laboratorium', 'normal', 'Ola', 100, false, { ...base, fetchImpl: a.fn });
    expect(a.calls.map((c) => c.url.split('/').pop())).toEqual(['get_leaderboard']);
    const b = fakeFetch([{ status: 204 }, { body: [] }]);
    await submitAndFetch('level1-laboratorium', 'normal', 'Ola', 100, true, { ...base, fetchImpl: b.fn });
    expect(b.calls.map((c) => c.url.split('/').pop())).toEqual(['submit_score', 'get_leaderboard']);
    const c = fakeFetch([{ body: [] }]);
    await submitAndFetch('level1-laboratorium', 'normal', null, 100, true, { ...base, fetchImpl: c.fn });
    expect(c.calls.map((x) => x.url.split('/').pop())).toEqual(['get_leaderboard']);
  });
});

describe('pickRankingRows', () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ rank: i + 1, nick: `P${i + 1}`, timeS: 60 + i, isMe: false }));
  it('shows everything that fits', () => {
    expect(pickRankingRows(rows.slice(0, 3), 6)).toHaveLength(3);
  });
  it('cuts to the top when the player is inside it', () => {
    const mine = rows.map((r) => (r.rank === 2 ? { ...r, isMe: true } : r));
    expect(pickRankingRows(mine, 5).map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
  });
  it('keeps the own row last when it is further down', () => {
    const mine = rows.map((r) => (r.rank === 12 ? { ...r, isMe: true } : r));
    expect(pickRankingRows(mine, 5).map((r) => r.rank)).toEqual([1, 2, 3, 4, 12]);
  });
});

describe('levels the ranking knows the player on', () => {
  it('returns the player\'s times per difficulty, only for levels with one', async () => {
    const fn: FetchLike = async (_url, init) => {
      const { p_level, p_difficulty } = JSON.parse(String(init?.body)) as { p_level: string; p_difficulty: string };
      const mine = p_level === 'level1-laboratorium-v2' && p_difficulty === 'hard';
      return new Response(JSON.stringify([{ rank: 1, nick: 'Ktoś', time_ms: 90000, is_me: mine }]));
    };
    const times = await fetchOwnTimes('Ola', ['level1-laboratorium', 'level2-row-oceaniczny'], { ...base, fetchImpl: fn });
    expect([...times]).toEqual([['level1-laboratorium', { hard: 90 }]]);
  });
});
