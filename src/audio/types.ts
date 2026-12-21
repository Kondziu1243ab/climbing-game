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
  | 'lock_hiss'
  | 'lid_pop'
  | 'power_down'
  | 'siren'
  | 'bulkhead_slam'
  | 'valve_open'
  | 'valve_slam'
  | 'checkpoint'
  // Plan 03 §3.8 (N2/N3): new hooks
  | 'bullet_in'
  | 'bullet_out'
  | 'glass_bump'
  | 'membrane_boing'
  | 'glass_tap'
  | 'panel_click'
  | 'airlock_door'
  | 'airlock_pump'
  | 'hall_down'
  | 'fail_sting'
  | 'section_sting'
  | 'ui_back'
  | 'platform_start'
  | 'glass_crack'
  | 'glass_break'
  // Level 2: the lying wreck (plan 11 D)
  | 'hull_creak';

/** Every `SoundId` (the gallery console and the completeness test walk this list). */
export const SOUND_IDS: readonly SoundId[] = [
  'slingshot_pull',
  'slingshot_release',
  'attach_suction',
  'shrimp_pickup',
  'hurt',
  'ink_empty',
  'ui_click',
  'jet_telegraph',
  'jet_burst',
  'net_warning',
  'net_extend',
  'net_retract',
  'sensor_blind',
  'wire_spark',
  'wire_arc',
  'clamp_warning',
  'clamp_close',
  'lock_hiss',
  'lid_pop',
  'power_down',
  'siren',
  'bulkhead_slam',
  'valve_open',
  'valve_slam',
  'checkpoint',
  'bullet_in',
  'bullet_out',
  'glass_bump',
  'membrane_boing',
  'glass_tap',
  'panel_click',
  'airlock_door',
  'airlock_pump',
  'hall_down',
  'fail_sting',
  'section_sting',
  'ui_back',
  'platform_start',
  'glass_crack',
  'glass_break',
  'hull_creak',
];

/** Looping sounds started and stopped by the game (machine hall). */
export type LoopId = 'hall_machines';
export const LOOP_IDS: readonly LoopId[] = ['hall_machines'];

export interface AudioSettings {
  muted: boolean;
  /** Music and ambience (0..1). */
  musicVolume: number;
  /** Sound effects (0..1). */
  sfxVolume: number;
}
