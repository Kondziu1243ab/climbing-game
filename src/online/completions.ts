import type { LevelId } from '../levels/types';
import { rpc, type RankingOptions } from './leaderboard';

/** Who finished which level, kept on the server under the player's name. */

export async function sendCompletion(nick: string, level: LevelId, options: RankingOptions = {}): Promise<void> {
  await rpc<null>('complete_level', { p_nick: nick, p_level: level }, options);
}

export async function fetchCompletions(nick: string, options: RankingOptions = {}): Promise<LevelId[]> {
  const rows = await rpc<{ level: string }[] | null>('get_completions', { p_nick: nick }, options);
  return (rows ?? []).map((row) => row.level as LevelId);
}
