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
  // Level 1: laboratory (hooks only; no sound files yet)
  | 'jet_telegraph'
  | 'jet_burst'
  | 'net_warning'
  | 'net_extend'
  | 'net_retract'
  | 'sensor_blind'
  | 'wire_spark'
  | 'wire_arc'
  | 'clamp_warning'
  | 'clamp_close'
  | 'lid_pop'
  | 'power_down'
  | 'siren'
  | 'bulkhead_slam'
  | 'valve_open'
  | 'valve_slam'
  | 'checkpoint';

export interface AudioSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
}
