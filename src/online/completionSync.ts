import type { LevelId } from '../levels/types';
import { getNickname } from '../save/profile';
import { loadProgress, saveProgress, type ProgressStore } from '../save/progress';
import { fetchAchievements, sendAchievements } from './achievements';
import { fetchCompletions, sendCompletion } from './completions';
import type { RankingOptions } from './leaderboard';

/**
 * Brings the player's completed levels in line with the server: first sends what was finished here
 * and is not there yet (played offline, say), then takes the server's list as the truth. Rejects
 * when the network fails; what was not sent stays waiting. False = no name, or it changed meanwhile.
 */
export async function syncCompletions(options: RankingOptions = {}, store?: ProgressStore | null): Promise<boolean> {
  const nick = getNickname(store);
  if (!nick) return false;
  const waiting = loadProgress(store).pending ?? [];
  for (const level of waiting) await sendCompletion(nick, level, options);
  const server: LevelId[] = await fetchCompletions(nick, options);
  if (getNickname(store) !== nick) return false;
  // Read again: a level may have been finished while the requests were out.
  const progress = loadProgress(store);
  // What was just sent counts too, even if the list does not show it yet.
  progress.done = [...new Set([...server, ...waiting])];
  progress.pending = (progress.pending ?? []).filter((level) => !waiting.includes(level) && !server.includes(level));
  saveProgress(progress, store);
  return syncAchievements(nick, options, store);
}

/** The same for hard finishes and secrets, after the completions (which unlock levels). */
async function syncAchievements(nick: string, options: RankingOptions, store?: ProgressStore | null): Promise<boolean> {
  const waiting = loadProgress(store).pendingEarned ?? [];
  if (waiting.length > 0) await sendAchievements(nick, waiting, options);
  const server = await fetchAchievements(nick, options);
  if (getNickname(store) !== nick) return false;
  const progress = loadProgress(store);
  progress.earned = [...new Set([...server, ...waiting])];
  progress.pendingEarned = (progress.pendingEarned ?? []).filter((key) => !waiting.includes(key) && !server.includes(key));
  saveProgress(progress, store);
  return true;
}
