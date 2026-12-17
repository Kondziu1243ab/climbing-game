import gsap from 'gsap';

/**
 * Reduced motion (plan 03, H6): one `gsap.matchMedia()` for the whole game keeps this flag in sync
 * with the system setting, also when it changes while the game runs. Views read it through
 * `prefersReducedMotion()` instead of querying `window.matchMedia` themselves.
 */
const state = { reduced: false };
let media: gsap.MatchMedia | null = null;

function watch(): void {
  if (media || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
  media = gsap.matchMedia();
  // The handler runs while the query matches; its cleanup runs when it stops matching.
  media.add('(prefers-reduced-motion: reduce)', () => {
    state.reduced = true;
    return () => {
      state.reduced = false;
    };
  });
}

/** Whether the player asked the system for less motion (shakes, flicker and flashes are softened). */
export function prefersReducedMotion(): boolean {
  watch();
  return state.reduced;
}
