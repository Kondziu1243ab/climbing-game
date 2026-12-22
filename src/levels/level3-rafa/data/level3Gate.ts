import type { ScriptTrigger } from '../../../game/script/LevelScript';
import type { CrumbleFloorDef } from '../../../game/level/LevelDef';
import { slick, sticky } from '../../../game/level/mapKit';
import { canyon, join, ledge, LEDGE_H, rect, shrimps, type Piece } from './pieces';

/**
 * 5. The Reef Gate (−16500 → −20500): back into the shade, a throat with three burrows, the arena
 * where the hero and the moray settle it, and the great stream out to the light.
 */

export const CP11_Y = -17060;
/** Floor of the arena. */
export const ARENA_Y = -18230;
export const ARENA_H = 850;
export const ARENA_MORAY = 'arena';
export const ARENA_FLOOR = 'arena-floor';
export const ARENA_ROOF = 'arena-roof';
export const ARENA_BUBBLES = 'arena-bubbles';
export const GREAT_STREAM = 'great-stream';

const L = 20;
const R = 430;

/** A hold of the arena: the moray breaks it, it grows back. */
const regrowing = (x: number, top: number, w: number): CrumbleFloorDef => ({ shape: rect(x, top, w, LEDGE_H), bite: true, backS: 5 });

/**
 * The arena over a floor at `y0` (its test has one of its own). Three cracks, one after another:
 * ① left, a hold right under it; ② right, nothing near it but a pufferfish; ③ the middle of the
 * roof, with gravity turned over by the bubbles.
 */
export function arena(y0: number): Piece {
  const y = (up: number) => y0 - up;
  const roof = y(ARENA_H);
  return {
    solids: [
      ...canyon(roof - 30, y0, L, R),
      // The roof: grippy only by the walls, slick around the crack
      slick(L, roof - 30, 110, 30),
      slick(320, roof - 30, 110, 30),
      sticky(L, roof - 1, 56, 13),
      sticky(R - 56, roof - 1, 56, 13),
    ],
    crumbles: [regrowing(L, y(230), 90), regrowing(345, y(140), 85), regrowing(185, y(340), 80), regrowing(345, y(330), 85), regrowing(L, y(480), 85), regrowing(L, y(680), 85)],
    puffers: [{ x: 358, y: y(505) }],
    bubbles: [{ id: ARENA_BUBBLES, rect: rect(L, roof, R - L, ARENA_H), off: true }],
    doors: [{ id: ARENA_ROOF, shape: rect(130, roof - 30, 190, 30), surface: 'NON_STICKY', style: 'wings' }],
    moray: {
      hunters: [{ id: ARENA_MORAY, water: rect(L, roof, R - L, ARENA_H), home: { x: 225, y: y(520) } }],
      cracks: [
        { x: 26, y: y(300), sun: rect(L, y(400), 90, 170) },
        { x: 424, y: y(600), sun: rect(R - 90, y(690), 90, 150) },
        { x: 225, y: roof + 6, sun: rect(180, roof, 90, 110) },
      ],
      arenaBubbles: ARENA_BUBBLES,
    },
  };
}

/** The fight from waking the moray to the open roof; `extra` steps run once it is won. */
export function arenaScript(y0: number, won: ScriptTrigger['steps'] = []): ScriptTrigger[] {
  return [
    { id: 'arena-in', when: { kind: 'enter', rect: rect(0, y0 - 400, 450, 400) }, steps: [{ type: 'morayWake', id: ARENA_MORAY }] },
    { id: 'arena-tip', when: { kind: 'above', y: y0 - 60 }, steps: [{ type: 'tip', id: 'morayRoof', target: { x: 26, y: y0 - 300 } }] },
    // The second crack has no hold beside it; the third comes with gravity turned over.
    { id: 'arena-second', when: { kind: 'signal', name: 'crackBroken' }, steps: [{ type: 'tip', id: 'morayAir', target: { x: 424, y: y0 - 600 }, at: 1 }] },
    { id: 'arena-flip', when: { kind: 'signal', name: 'bubblesOn' }, steps: [{ type: 'tip', id: 'morayFlip', target: { x: 225, y: y0 - ARENA_H }, at: 0.5 }] },
    {
      id: 'arena-won',
      when: { kind: 'signal', name: 'roofBroken' },
      steps: [{ type: 'door', id: ARENA_ROOF, open: true }, { type: 'morayLeave', id: ARENA_MORAY, at: 0.6 }, { type: 'darkness', to: 0, duration: 1.6, at: 0.4 }, ...won],
    },
  ];
}

const THROAT: Piece = {
  solids: [
    ...canyon(ARENA_Y, -16500, L, R),
    ledge(180, -16570),
    ledge(L, -16740),
    ledge(R - 90, -16900),
    ledge(165, CP11_Y, 120),
    ledge(R - 90, -17250),
    ledge(L, -17440),
    ledge(R - 90, -17630),
    ledge(L, -17820),
    ledge(R - 90, -18000),
    sticky(L, ARENA_Y, 165, 30),
    sticky(265, ARENA_Y, 165, 30),
  ],
  doors: [{ id: ARENA_FLOOR, shape: rect(185, ARENA_Y, 80, 30), surface: 'SAFE_STICKY', open: true, style: 'wings' }],
  puffers: [{ x: 225, y: -17740 }],
  moray: {
    burrows: [
      {
        left: L,
        right: R,
        burrows: [
          { x: L, y: -17355 },
          { x: R, y: -17540 },
          { x: L, y: -17730 },
        ],
      },
    ],
  },
  shrimps: shrimps([225, -16830], [225, -17350], [225, -17560], [225, -18110]),
  lights: [
    { x: 425, y: -16980, r: 60, strength: 0.6 },
    { x: 30, y: -17560, r: 60, strength: 0.6 },
    { x: 225, y: ARENA_Y + 15, r: 80, strength: 0.7 },
  ],
};

const WAY_OUT: Piece = {
  solids: canyon(-20500, ARENA_Y - ARENA_H - 30, 0, 450),
  streams: [{ id: GREAT_STREAM, off: true, speed: 660, halfWidth: 225, points: [{ x: 225, y: ARENA_Y - 100 }, { x: 225, y: -20900 }] }],
};

export const GATE: Piece = join(THROAT, arena(ARENA_Y), WAY_OUT);
