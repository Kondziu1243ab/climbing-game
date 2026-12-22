/**
 * The game's two graphic modes (plan 03, H3): `greybox` ("Basic") is the plain mechanics view
 * used for feature tests and hitbox checks; `art` ("Docelowa") is the target look. Every world view
 * registers in `ViewSlots` for one of them, so the whole game can be played in either.
 * Only debug builds (`DEBUG_TOOLS`) offer Basic: the published game is always the target look.
 */
import { DEBUG_TOOLS } from '../devtools/flags';

export type ViewMode = 'art' | 'greybox';

const STORAGE_KEY = 'ucieczka_z_glebin_view_mode';

export function parseViewMode(raw: string | null | undefined): ViewMode {
  return raw === 'greybox' ? 'greybox' : 'art';
}

export function loadSavedViewMode(): ViewMode {
  // A player who once picked Basic has no switch any more.
  if (!DEBUG_TOOLS) return 'art';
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
