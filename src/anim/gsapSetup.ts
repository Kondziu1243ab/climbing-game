import gsap from 'gsap';
import { CustomBounce } from 'gsap/CustomBounce';
import { CustomEase } from 'gsap/CustomEase';
import { CustomWiggle } from 'gsap/CustomWiggle';

/**
 * GSAP setup for the whole game (plan 03, H6, §2.2): plugins are registered once, here, and the
 * project's own eases get names that views use as strings (`ease: EASES.telegraph`).
 *
 * PixiPlugin is not used: it does support PixiJS v8, but needs `registerPIXI()` with the whole
 * `pixi.js` namespace. Pixi objects already expose `x`, `y`, `rotation`, `alpha` and `scale` as
 * plain properties GSAP can tween; colours are interpolated in our own code (palette helpers).
 *
 * GSDevTools is for the art gallery in dev builds only: `loadDevTools()` imports it lazily, so
 * production bundles never include it.
 */
gsap.registerPlugin(CustomEase, CustomWiggle, CustomBounce);

export const EASES = {
  /** Machine housing trembling before it fires (net arm, clamp telegraph). */
  telegraph: 'lab-telegraph',
  /** Airlock and bulkhead doors rattling under pressure. */
  rattle: 'lab-rattle',
  /** A switched-off arm dropping limp and bouncing to rest. */
  limpDrop: 'lab-limp-drop',
  /** Net shooting out: fast start, overshoot, settle. Logic owns the real overshoot; this is the look. */
  netShoot: 'lab-net-shoot',
} as const;

// GSAP installs plugins only where a `window` exists, so headless unit tests skip this
// (`gsapSetup.test.ts` provides a window to check the eases).
if (typeof window !== 'undefined') {
  CustomWiggle.create(EASES.telegraph, { wiggles: 7, type: 'uniform' });
  CustomWiggle.create(EASES.rattle, { wiggles: 5, type: 'easeOut' });
  CustomBounce.create(EASES.limpDrop, { strength: 0.45, squash: 0 });
  CustomEase.create(EASES.netShoot, 'M0,0 C0.12,0.7 0.2,1.12 0.42,1.08 0.62,1.04 0.78,0.99 1,1');
}

/** GSDevTools for scrubbing timelines; resolves to null outside dev builds. */
export async function loadDevTools(): Promise<typeof import('gsap/GSDevTools').GSDevTools | null> {
  if (!import.meta.env.DEV) return null;
  const { GSDevTools } = await import('gsap/GSDevTools');
  gsap.registerPlugin(GSDevTools);
  return GSDevTools;
}
