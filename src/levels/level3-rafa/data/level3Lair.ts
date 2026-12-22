import type { CrumbleFloorDef } from '../../../game/level/LevelDef';
import { slick, sticky } from '../../../game/level/mapKit';
import { canyon, join, ledge, LEDGE_H, rect, shrimps, type Piece } from './pieces';

/**
 * 1. The Moray's Lair (0 → −4000): two burrows and a niche to learn that it strikes light, then the
 * chase up the canyon (−1500 → −3950) and the gap it cannot follow through.
 */

/** The chasing moray (script id). */
export const CHASE = 'chase';
/** The gap at the top: it caves in behind the hero. */
export const LAIR_EXIT = 'lair-exit';
export const CP2_Y = -1500;
export const CP3_Y = -2740;
/** Underside of the rock with the gap. */
export const GAP_Y = -3950;

/** A ledge the moray's jaws break: a short cut, never the only way. */
const brittle = (x: number, top: number, w = 80): CrumbleFloorDef => ({ shape: rect(x, top, w, LEDGE_H), bite: true });

const BURROW_WALL: Piece = {
  solids: [
    sticky(-40, 0, 530, 80),
    ...canyon(CP2_Y, 0, 60, 390, [{ side: 'right', top: -1400, bottom: -1330, depth: 75 }]),
    ledge(300, -170),
    ledge(60, -340),
    ledge(300, -510),
    ledge(60, -690),
    ledge(300, -870),
    ledge(60, -1040),
    ledge(300, -1210),
    ledge(60, -1360),
  ],
  hides: [
    { kind: 'niche', shape: rect(60, -410, 76, 70) },
    { kind: 'niche', shape: rect(60, -1110, 76, 70) },
  ],
  moray: {
    burrows: [
      {
        left: 60,
        right: 390,
        burrows: [
          { x: 60, y: -860 },
          { x: 390, y: -1050 },
        ],
      },
    ],
  },
  secrets: [{ id: 'pearl-burrow', kind: 'pearl', x: 435, y: -1352 }],
  shrimps: shrimps([225, -420], [225, -960], [90, -1420]),
  lights: [
    { x: 385, y: -230, r: 60, strength: 0.6 },
    { x: 66, y: -560, r: 60, strength: 0.6 },
    { x: 384, y: -1290, r: 50, strength: 0.5 },
  ],
};

const CANYON: Piece = {
  solids: [
    ...canyon(-4000, CP2_Y, 40, 410),
    ledge(150, CP2_Y, 150),
    // The way that always stays: from wall to wall
    ledge(325, -1690, 85),
    ledge(40, -1875, 85),
    ledge(325, -2060, 85),
    // Two ways past the pillar: right the firm one
    slick(205, -2470, 40, 330),
    ledge(245, -2240, 60),
    ledge(345, -2420, 65),
    ledge(40, -2600, 85),
    ledge(310, CP3_Y, 100),
    ledge(40, -2920, 85),
    ledge(325, -3090, 85),
    ledge(40, -3270, 85),
    ledge(325, -3430, 85),
    ledge(40, -3600, 85),
    ledge(325, -3770, 85),
    // The gap
    slick(40, -4000, 130, 50),
    slick(280, -4000, 130, 50),
  ],
  crumbles: [
    brittle(185, -1720),
    brittle(185, -1920),
    brittle(40, -2230, 65),
    brittle(140, -2390, 65),
    brittle(185, -3010),
    brittle(185, -3200),
    brittle(185, -3520),
    brittle(185, -3700),
  ],
  hides: [
    { kind: 'niche', shape: rect(300, CP3_Y - 90, 110, 90), safe: true },
    { kind: 'smoke', shape: { kind: 'circle', x: 85, y: -3310, r: 46 } },
    { kind: 'smoke', shape: { kind: 'circle', x: 365, y: -3470, r: 46 } },
  ],
  moray: {
    chases: [
      {
        id: CHASE,
        left: 40,
        right: 410,
        top: -3960,
        burrows: [
          { x: 40, y: -1770 },
          { x: 410, y: -1960 },
          { x: 40, y: -2120 },
          { x: 410, y: -2560 },
          { x: 40, y: -3090 },
          { x: 410, y: -3260 },
          { x: 40, y: -3440 },
          { x: 410, y: -3600 },
        ],
      },
    ],
  },
  // Open until the hero is through
  doors: [{ id: LAIR_EXIT, shape: rect(170, -3980, 110, 30), surface: 'SAFE_STICKY', open: true, style: 'wings' }],
  shrimps: shrimps([225, -2010], [90, -2480]),
  lights: [
    { x: 405, y: -1800, r: 55, strength: 0.6 },
    { x: 225, y: -2130, r: 60, strength: 0.6 },
    { x: 45, y: -2780, r: 55, strength: 0.6 },
    { x: 225, y: -3930, r: 95, strength: 0.9 },
  ],
};

export const LAIR: Piece = join(BURROW_WALL, CANYON);
