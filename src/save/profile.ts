import type { ProgressStore } from './progress';

/**
 * The player's name (localStorage): just a nickname, no password. It is who the ranking shows and
 * whose saved progress is loaded. Pure functions over a `Storage`-like object, testable without a
 * browser.
 */

export const NICK_STORAGE_KEY = 'ucieczka_z_glebin_nick';
/** Progress saved before player names existed; the first name picked adopts it. */
export const LEGACY_PROGRESS_KEY = 'ucieczka_z_glebin_progress';

export const NICK_MIN = 2;
export const NICK_MAX = 16;

function defaultStore(): ProgressStore | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Trims, collapses spaces, drops odd characters and cuts to the maximum length. */
export function sanitizeNickname(raw: string): string {
  return raw
    .replace(/[^\p{L}\p{N} _.\-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, NICK_MAX)
    .trim();
}

export function isValidNickname(nick: string): boolean {
  return nick.length >= NICK_MIN && nick.length <= NICK_MAX && sanitizeNickname(nick) === nick;
}

/** Lower-cased form used to tell players apart (the ranking ignores letter case too). */
export function nicknameKey(nick: string): string {
  return nick.toLowerCase();
}

export function getNickname(store: ProgressStore | null = defaultStore()): string | null {
  if (!store) return null;
  try {
    const nick = sanitizeNickname(store.getItem(NICK_STORAGE_KEY) ?? '');
    return isValidNickname(nick) ? nick : null;
  } catch {
    return null;
  }
}

/** Where this player's progress lives: the old shared key until a name is chosen. */
export function progressStorageKey(store: ProgressStore | null = defaultStore()): string {
  const nick = getNickname(store);
  return nick ? `${LEGACY_PROGRESS_KEY}:${nicknameKey(nick)}` : LEGACY_PROGRESS_KEY;
}

/**
 * Switches to a player. Returns the saved name, or null when the name is not valid.
 * The very first name chosen on this device adopts the progress saved before names existed.
 */
export function setNickname(raw: string, store: ProgressStore | null = defaultStore()): string | null {
  const nick = sanitizeNickname(raw);
  if (!isValidNickname(nick) || !store) return isValidNickname(nick) ? nick : null;
  try {
    if (getNickname(store) === null) {
      const key = `${LEGACY_PROGRESS_KEY}:${nicknameKey(nick)}`;
      const legacy = store.getItem(LEGACY_PROGRESS_KEY);
      if (legacy && !store.getItem(key)) store.setItem(key, legacy);
    }
    store.setItem(NICK_STORAGE_KEY, nick);
  } catch {
    // Storage blocked: the name lasts until the page is reloaded.
  }
  return nick;
}
