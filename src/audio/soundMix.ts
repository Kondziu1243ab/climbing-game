import type { LoopId, SoundId } from './types';

/**
 * The game's sound mix (playtest 2026-12): a soundtrack in the background and only sporadic
 * effects on top. Every hook in the code may still call `playSfx`; this table decides which of
 * them actually sound during play, and how loud. Anything not listed (aim pull, release,
 * suction, bumps, hazard phase ticks, bullet-time swooshes) stays silent: played on every shot or
 * hazard cycle they blended into constant crackling.
 *
 * The art gallery previews every sound through `AudioManager.previewSfx`, which skips this table.
 */
export const GAMEPLAY_SFX: Readonly<Partial<Record<SoundId, number>>> = {
  // Failure and damage
  fail_sting: 1,
  hurt: 0.8,
  ink_empty: 0.7,
  // Progress
  checkpoint: 0.8,
  section_sting: 0.9,
  shrimp_pickup: 0.45,
  // Story beats (one-off script events)
  lock_hiss: 1,
  lid_pop: 1,
  sensor_blind: 1,
  power_down: 1,
  hall_down: 1,
  siren: 0.7,
  bulkhead_slam: 1,
  valve_open: 0.9,
  valve_slam: 1,
  airlock_door: 0.8,
  glass_tap: 0.8,
  // Player-caused or one-off machine events (plan 05, P); shuttle rides themselves stay silent.
  platform_start: 0.8,
  glass_crack: 0.7,
  glass_break: 1,
  // Menus
  ui_click: 1,
  ui_back: 1,
};

/** Sounds that duck the music for a moment (N6): damage, failure and the loudest story beats. */
export const DUCKING_SFX: ReadonlySet<SoundId> = new Set<SoundId>(['hurt', 'fail_sting', 'power_down', 'siren', 'bulkhead_slam', 'valve_slam', 'hall_down', 'lid_pop']);

/** Looping ambience allowed during play: none (the machine-hall drone read as noise). */
export const GAMEPLAY_LOOPS: ReadonlySet<LoopId> = new Set<LoopId>();

/** Gain multiplier for a sound during play; 0 = silent. */
export function gameplaySfxGain(id: SoundId): number {
  return GAMEPLAY_SFX[id] ?? 0;
}
