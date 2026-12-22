import { LEVEL_TILE_PALETTE as PALETTES, START_MENU_PALETTE as MENU } from '../art/palette';
import type { LevelId } from '../levels/types';
import { css } from './css';

type Tones = Record<keyof (typeof PALETTES)[LevelId], string>;

const bubbles = (c: string, spots: ReadonlyArray<readonly [number, number, number]>): string =>
  spots.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="1.2" opacity="0.6"/>`).join('');

/** What stands on each tile (viewBox 160 × 120, over the water gradient). */
const SCENES: Record<LevelId, (c: Tones) => string> = {
  // The quarantine tank with the hero in it, lamps of the lab above.
  'level1-laboratorium': (c) => `
    <path d="M0 0h160v12H0z" fill="${c.dark}"/><path d="M30 12h20l14 60H16z M110 12h20l14 60H96z" fill="${c.light}" opacity="0.08"/>
    <path d="M52 34h56v64H52z" fill="${c.light}" opacity="0.14" stroke="${c.light}" stroke-width="2"/>
    <path d="M46 28h68v8H46z M46 96h68v10H46z" fill="${c.mid}"/><path d="M0 106h160v14H0z" fill="${c.dark}"/>
    <path d="M66 74a14 15 0 0128 0c0 6-2 9-2 9q8 2 6 10-4-6-9-4 0 8-6 8 2-7-3-9-5 2-3 9-6 0-6-8-5-2-9 4-2-8 6-10 0 0-2-9z" fill="${c.accent}"/>
    <circle cx="74" cy="72" r="2.6" fill="${c.bottom}"/><circle cx="86" cy="72" r="2.6" fill="${c.bottom}"/>
    ${bubbles(c.light, [[60, 52, 3], [98, 46, 2], [90, 58, 4]])}`,
  // The wreck with its leaning mast on the walls of the trench.
  'level2-row-oceaniczny': (c) => `
    <path d="M0 0h26l-8 26 14 22-12 30 16 42H0z M160 0h-22l6 34-16 24 18 30-10 32h24z" fill="${c.dark}"/>
    <path d="M28 82l12-14 70-10 26 8-12 28-84 8z" fill="${c.mid}"/><path d="M58 66l4-20 32-4 4 20z" fill="${c.mid}"/>
    <path d="M78 46L92 8m-18 16l28 6" stroke="${c.mid}" stroke-width="4" fill="none"/>
    <circle cx="52" cy="82" r="3.5" fill="${c.accent}"/><circle cx="72" cy="79" r="3.5" fill="${c.accent}" opacity="0.5"/><circle cx="92" cy="76" r="3.5" fill="${c.accent}"/>
    <path d="M118 30a9 9 0 0118 0z" fill="${c.light}" opacity="0.8"/><path d="M122 32q-3 8 1 14m4-14q4 8 0 16m5-16q4 6 1 12" stroke="${c.light}" fill="none" opacity="0.7"/>
    <path d="M0 108q40-12 80 0t80-4v16H0z" fill="${c.dark}"/>`,
  // Branching corals and fish.
  'level3-rafa': (c) => `
    <path d="M36 120V70q0-10-12-18m12 30q14-6 14-24M36 94q-16-2-22-18" stroke="${c.mid}" stroke-width="9" stroke-linecap="round" fill="none"/>
    <path d="M122 120V62q0-12 14-22m-14 42q-16-4-18-26m18 46q18-2 24-20" stroke="${c.accent}" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M62 120q-4-34 18-34t18 34z" fill="${c.light}"/>
    <path d="M62 36q14-12 28 0-14 12-28 0zm28 0l10-8v16z M94 62q9-8 18 0-9 8-18 0zm18 0l7-5v10z" fill="${c.light}"/>
    <path d="M0 108q40-10 80 2t80-6v16H0z" fill="${c.dark}"/>`,
  // A ship on the waves under the sun.
  'level4-statki': (c) => `
    <circle cx="124" cy="26" r="14" fill="${c.light}"/>
    <path d="M38 56h84l-14 20H54z" fill="${c.dark}"/><path d="M76 56V20l30 30z" fill="${c.light}"/><path d="M72 56V28L50 52z" fill="${c.accent}"/>
    <path d="M0 74q20-12 40 0t40 0 40 0 40 0v46H0z" fill="${c.mid}" opacity="0.85"/>
    <path d="M0 96q20-10 40 0t40 0 40 0 40 0v24H0z" fill="${c.dark}"/>
    ${bubbles(c.light, [[44, 90, 3], [118, 92, 2.5]])}`,
};

/** A locked level: every shape in one flat grey, like an undiscovered character. */
const SILHOUETTE = { top: MENU.pillOff, bottom: MENU.track, dark: MENU.pillOffStroke, mid: MENU.pillOffStroke, light: MENU.pillOffStroke, accent: MENU.pillOffStroke };

/** The level's small picture as inline SVG (the level select). */
export function levelTileArt(id: LevelId, locked = false): string {
  const colors = locked ? SILHOUETTE : PALETTES[id];
  const tones = Object.fromEntries(Object.entries(colors).map(([key, color]) => [key, css(color)])) as Tones;
  const water = `water-${id}${locked ? '-locked' : ''}`;
  return `<svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="display:block;width:100%;height:100%">
    <defs><linearGradient id="${water}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tones.top}"/><stop offset="1" stop-color="${tones.bottom}"/></linearGradient></defs>
    <rect width="160" height="120" fill="url(#${water})"/>${SCENES[id](tones)}</svg>`;
}
