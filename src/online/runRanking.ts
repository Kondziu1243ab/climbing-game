import type { DifficultyId } from '../engine/difficulty';
import type { LevelId } from '../levels/types';
import { getNickname } from '../save/profile';
import type { RankingLoader } from '../ui/LevelCompleteOverlay';
import { submitAndFetch } from './leaderboard';

/**
 * The ranking for the "stage complete" panel: saves the run under the current player's name when
 * it was a full run (not started mid-level by a debug jump, like a local record; deaths and restarts count) and loads the level's ranking.
 */
export function runRanking(level: LevelId, difficulty: DifficultyId, timeS: number, fullRun: boolean): RankingLoader {
  const nick = getNickname();
  return () => submitAndFetch(level, difficulty, nick, timeS, fullRun);
}
