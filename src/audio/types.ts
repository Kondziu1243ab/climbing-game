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
  | 'ui_click'
  | 'bullet_time_in'
  | 'bullet_time_out'
  | 'bounce_non_sticky'
  | 'bounce_pad'
  | 'jet_loop'
  | 'jet_telegraph'
  | 'net_telegraph'
  | 'net_extend'
  | 'net_retract'
  | 'cable_telegraph'
  | 'cable_arc'
  | 'bulkhead_siren'
  | 'bulkhead_slam'
  | 'valve_purge'
  | 'checkpoint'
  | 'game_over'
  | 'prologue_quake';

export interface AudioSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}
