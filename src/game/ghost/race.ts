import type { LevelDef } from '../level/LevelDef';
import type { GhostTrack } from './ghostTrack';

/** How far up a level a height is: 0 at the start, 1 at the finish. */
export function climbShare(level: Pick<LevelDef, 'checkpoints' | 'finish' | 'sections'>, y: number): number {
  const start = level.checkpoints[0].spawn.y;
  const goal = level.finish?.y ?? level.sections[level.sections.length - 1].top;
  return Math.min(1, Math.max(0, (start - y) / (start - goal)));
}

/** An earlier run to race: its time, and its recording when there is one. */
export interface Rival {
  timeS: number;
  track: GhostTrack | null;
}

/** How far up the rival was at `runTime`. Without a recording: a steady pace to its time. */
export function rivalShare(level: Parameters<typeof climbShare>[0], rival: Rival, runTime: number): number {
  if (runTime >= rival.timeS) return 1;
  if (!rival.track) return Math.max(0, runTime / rival.timeS);
  const at = rival.track.at(runTime);
  return at ? climbShare(level, at.y) : 1;
}
