import type { LevelId } from '../levels/types';
import { getNickname } from '../save/profile';
import type { RankingLoader } from '../ui/LevelCompleteOverlay';
import { submitAndFetch } from './leaderboard';

/**
 * The ranking for the "stage complete" panel: saves the run under the current player's name when
 * it was a full run (no checkpoint restarts, like a local record) and loads the level's ranking.
 */
export function runRanking(level: LevelId, timeS: number, fullRun: boolean): RankingLoader {
  const nick = getNickname();
  return () => submitAndFetch(level, nick, timeS, fullRun);
}
