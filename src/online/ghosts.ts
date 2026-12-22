import type { DifficultyId } from '../engine/difficulty';
import { rankingKey } from '../levels/courseVersion';
import type { LevelId } from '../levels/types';
import type { GhostRun } from '../save/ghosts';
import { rpc, type RankingOptions } from './leaderboard';

/** The fastest recorded run of a level and difficulty, whoever made it. */
export interface LeaderGhost extends GhostRun {
  nick: string;
}

/** The server takes it only when the time is the player's ranking time and beats the kept run. */
export async function submitGhost(nick: string, level: LevelId, difficulty: DifficultyId, run: GhostRun, options: RankingOptions = {}): Promise<void> {
  await rpc<null>('submit_ghost', { p_nick: nick, p_level: rankingKey(level), p_difficulty: difficulty, p_time_ms: Math.round(run.timeS * 1000), p_skin: run.skin, p_data: run.data }, options);
}

export async function fetchGhost(level: LevelId, difficulty: DifficultyId, options: RankingOptions = {}): Promise<LeaderGhost | null> {
  const rows = await rpc<{ nick: string; time_ms: number; skin: string; data: string }[] | null>('get_ghost', { p_level: rankingKey(level), p_difficulty: difficulty }, options);
  const row = rows?.[0];
  return row ? { nick: row.nick, timeS: row.time_ms / 1000, skin: row.skin, data: row.data } : null;
}
