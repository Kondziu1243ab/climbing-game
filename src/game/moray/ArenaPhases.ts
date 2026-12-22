import type { MorayTuning } from './morayConstants';

export interface ArenaPhase {
  /** Scales the circling before an attack. */
  circle: number;
  /** Attacks in a row (the second one always goes for the hero). */
  strikes: number;
  /** A roar after every n-th series (0 = never). */
  roarEvery: number;
}

/** The three phases of the final fight, by the number of cracks broken so far (plan 13 §3.1). */
const PHASES: readonly ArenaPhase[] = [
  { circle: 1, strikes: 1, roarEvery: 0 },
  { circle: 0.9, strikes: 2, roarEvery: 2 },
  { circle: 0.8, strikes: 2, roarEvery: 1 },
];

export function arenaPhase(broken: number, tuning: MorayTuning): ArenaPhase {
  const i = Math.min(broken, PHASES.length - 1);
  const phase = PHASES[i];
  return i < tuning.secondStrikeFrom ? { ...phase, strikes: 1 } : phase;
}
