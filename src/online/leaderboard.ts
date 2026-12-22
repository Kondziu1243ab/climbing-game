import { DIFFICULTY_ORDER, type DifficultyId } from '../engine/difficulty';
import { rankingKey } from '../levels/courseVersion';
import type { LevelId } from '../levels/types';
import { REQUEST_TIMEOUT_MS, SUPABASE_KEY, SUPABASE_URL } from './config';

/** One line of a level's ranking. */
export interface RankingRow {
  rank: number;
  nick: string;
  /** Best full-run time in seconds. */
  timeS: number;
  /** The row of the player asking. */
  isMe: boolean;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface RankingOptions {
  fetchImpl?: FetchLike;
  baseUrl?: string;
  apiKey?: string;
  timeoutMs?: number;
}

export async function rpc<T>(name: string, body: unknown, options: RankingOptions): Promise<T> {
  const fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${options.baseUrl ?? SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: options.apiKey ?? SUPABASE_KEY },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`ranking ${name}: HTTP ${response.status}`);
    const text = await response.text();
    return (text ? JSON.parse(text) : null) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface RawRow {
  rank: number | string;
  nick: string;
  time_ms: number;
  is_me: boolean;
}

/** Saves a full run (the server keeps only the player's best time for the level). */
export async function submitScore(nick: string, level: LevelId, difficulty: DifficultyId, timeS: number, options: RankingOptions = {}): Promise<void> {
  await rpc<null>('submit_score', { p_nick: nick, p_level: rankingKey(level), p_difficulty: difficulty, p_time_ms: Math.round(timeS * 1000) }, options);
}

/** Top of a level's ranking, plus the player's own row when they are outside the top. */
export async function fetchLeaderboard(level: LevelId, difficulty: DifficultyId, nick: string | null, limit = 10, options: RankingOptions = {}): Promise<RankingRow[]> {
  const rows = await rpc<RawRow[] | null>('get_leaderboard', { p_level: rankingKey(level), p_difficulty: difficulty, p_limit: limit, p_nick: nick }, options);
  return (rows ?? []).map((row) => ({ rank: Number(row.rank), nick: row.nick, timeS: row.time_ms / 1000, isMe: row.is_me }));
}

/** The player's ranking times per difficulty. */
export type OwnTimes = Partial<Record<DifficultyId, number>>;

/** The levels (of `levels`) whose ranking holds this player, with the player's times. Rejects when the network fails. */
export async function fetchOwnTimes(nick: string, levels: readonly LevelId[], options: RankingOptions = {}): Promise<Map<LevelId, OwnTimes>> {
  const found = new Map<LevelId, OwnTimes>();
  await Promise.all(
    levels.flatMap((level) =>
      DIFFICULTY_ORDER.map(async (difficulty) => {
        const mine = (await fetchLeaderboard(level, difficulty, nick, 1, options)).find((row) => row.isMe);
        if (mine) found.set(level, { ...found.get(level), [difficulty]: mine.timeS });
      }),
    ),
  );
  return found;
}

/**
 * What the "stage complete" panel shows: saves the run when it counts (a full run, no checkpoints)
 * and returns the ranking. Rejects when the network fails, so the panel can offer a retry.
 */
export async function submitAndFetch(
  level: LevelId,
  difficulty: DifficultyId,
  nick: string | null,
  timeS: number,
  submit: boolean,
  options: RankingOptions = {},
): Promise<RankingRow[]> {
  if (submit && nick) await submitScore(nick, level, difficulty, timeS, options);
  return fetchLeaderboard(level, difficulty, nick, 10, options);
}

/** The rows to draw in `slots` lines: the top, and the player's own row last when it is further down. */
export function pickRankingRows(rows: readonly RankingRow[], slots: number): RankingRow[] {
  if (rows.length <= slots) return [...rows];
  const me = rows.findIndex((row) => row.isMe);
  if (me < slots) return rows.slice(0, slots);
  return [...rows.slice(0, Math.max(0, slots - 1)), rows[me]];
}
