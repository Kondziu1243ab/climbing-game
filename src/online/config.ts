/**
 * Ranking backend (Supabase project "ucieczka-z-glebin"). The publishable key is meant to sit in
 * the page: it can only call the four ranking and completion functions (`submit_score`, `get_leaderboard`, `complete_level`, `get_completions`), the
 * table itself is closed by row level security. Can be overridden at build time with
 * `VITE_SUPABASE_URL` / `VITE_SUPABASE_KEY`.
 */
const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const SUPABASE_URL: string = env.VITE_SUPABASE_URL || 'https://gkhtixwwkruaxvflbxlt.supabase.co';
export const SUPABASE_KEY: string = env.VITE_SUPABASE_KEY || 'sb_publishable_rEIzl0zwH2nYPNlPGDgOWA_RmcjMY0a';
/** How long the game waits for the ranking before it shows "no connection". */
export const REQUEST_TIMEOUT_MS = 7000;
