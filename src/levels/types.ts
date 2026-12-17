import type { MusicTrackId } from '../audio/types';

export type LevelId =
  | 'level1-laboratorium'
  | 'level2-row-oceaniczny'
  | 'level3-rafa'
  | 'level4-statki';

export interface LevelMetadata {
  id: LevelId;
  name: string;
  startDepthMeters: number;
  endDepthMeters: number;
  musicTrack: MusicTrackId;
}

export interface LevelLaunchOptions {
  startAltitudePx?: number;
  section?: number;
  skipPrologue?: boolean;
}
