/**
 * The game's two graphic modes (plan 03, H3): `greybox` ("Basic") is the plain mechanics view
 * used for feature tests and hitbox checks; `art` ("Docelowa") is the target look. Every world view
 * registers in `ViewSlots` for one of them, so the whole game can be played in either.
 * The player's choice is saved on the device.
 */
export type ViewMode = 'art' | 'greybox';

const STORAGE_KEY = 'ucieczka_z_glebin_view_mode';

export function parseViewMode(raw: string | null | undefined): ViewMode {
  return raw === 'greybox' ? 'greybox' : 'art';
}

export function loadSavedViewMode(): ViewMode {
  try {
    return parseViewMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'art';
  }
}

export function saveViewMode(mode: ViewMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors in restricted environments.
  }
}
