import { LEVELS } from '../levels/registry';
import type { LevelId, Playtest, PlaytestKind } from '../levels/types';

/**
 * Playtest checklist ("Lista testów" in the Playground): the tests themselves live with their level
 * (`LevelModule.playtests`); this module groups them by kind and keeps the ticks. Two kinds:
 * - `feature`: one bug or one small mechanic, played only in the Basic graphics (greybox);
 * - `stage`: a real slice of a stage as in the game, playable in both graphic modes.
 */
export const PLAYTEST_KINDS: readonly { kind: PlaytestKind; title: string; note: string }[] = [
  { kind: 'feature', title: 'TESTY FUNKCJI', note: 'Pojedyncze błędy i małe kawałki mechaniki. Zawsze w grafice Basic.' },
  { kind: 'stage', title: 'PEŁNE TESTY ETAPÓW', note: 'Prawdziwe kawałki etapu jak w grze. Grafikę (Basic albo Docelowa) wybierasz przed startem.' },
];

/** Tests of one level (empty for a level without any). */
export function playtestsOf(level: LevelId): readonly Playtest[] {
  return LEVELS.find((module) => module.metadata.id === level)?.playtests ?? [];
}

/** Every test of every level. */
export function allPlaytests(): readonly Playtest[] {
  return LEVELS.flatMap((module) => module.playtests ?? []);
}

/** How many tests of a level are not ticked yet. */
export function openPlaytests(level: LevelId, done: ReadonlySet<string>): number {
  return playtestsOf(level).filter((test) => !done.has(test.id)).length;
}

/** Ticked tests, kept on the device. */
const STORAGE_KEY = 'ucieczka_z_glebin_bug_tests';

type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem'>;

function defaultStorage(): KeyValueStorage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Ids of the tests marked as done (unknown ids are dropped). */
export function loadDoneTests(storage: KeyValueStorage | null = defaultStorage()): Set<string> {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    const ids: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(ids)) return new Set();
    const known = new Set(allPlaytests().map((test) => test.id));
    return new Set(ids.filter((id): id is string => typeof id === 'string' && known.has(id)));
  } catch {
    return new Set();
  }
}

export function saveDoneTests(done: ReadonlySet<string>, storage: KeyValueStorage | null = defaultStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify([...done]));
  } catch {
    // Storage full or blocked: the ticks only live until reload.
  }
}
