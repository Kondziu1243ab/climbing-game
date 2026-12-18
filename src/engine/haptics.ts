/**
 * Vibrations (plan 03, N8): a short buzz on a hit, a failure and a slamming bulkhead, on phones that
 * support `navigator.vibrate`. A saved on/off setting (pause panel); on by default.
 */
const STORAGE_KEY = 'ucieczka_z_glebin_vibration';

let enabled = load();

function load(): boolean {
  try {
    return typeof window === 'undefined' || window.localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function vibrationEnabled(): boolean {
  return enabled;
}

export function setVibration(on: boolean): void {
  enabled = on;
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

/** The device can vibrate at all (the setting is hidden where it cannot). */
export function canVibrate(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function vibrate(pattern: number | number[]): void {
  if (!enabled || !canVibrate()) return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Some browsers throw without a user gesture: harmless.
  }
}
