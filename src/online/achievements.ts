import { rpc, type RankingOptions } from './leaderboard';

/** Hard finishes and secrets, kept on the server under the player's name (`save/achievements`). */

export async function sendAchievements(nick: string, keys: readonly string[], options: RankingOptions = {}): Promise<void> {
  await rpc<null>('add_achievements', { p_nick: nick, p_keys: keys }, options);
}

export async function fetchAchievements(nick: string, options: RankingOptions = {}): Promise<string[]> {
  const rows = await rpc<{ key: string }[] | null>('get_achievements', { p_nick: nick }, options);
  return (rows ?? []).map((row) => row.key);
}
