export type MusicTrackId =
  | 'menu'
  | 'level1_lab'
  | 'level2_trench'
  | 'level3_reef'
  | 'level4_surface'
  | 'ending_island';

export type SoundId =
  | 'slingshot_pull'
  | 'slingshot_release'
  | 'attach_suction'
  | 'shrimp_pickup'
  | 'hurt'
  | 'ink_empty'
  | 'ui_click';

export interface AudioSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}
