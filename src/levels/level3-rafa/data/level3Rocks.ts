import type { CrumbleFloorDef, FallingRockDef } from '../../../game/level/LevelDef';
import { slick, sticky } from '../../../game/level/mapKit';
import { canyon, ledge, LEDGE_H, rect, shrimps, type Piece } from './pieces';

/**
 * 2. The Crags (−4000 → −6800), without the moray: narrow cracks with two forks, the Bubble Grotto
 * where gravity turns over, crabs dropping down a chimney, and the window of light.
 */

export const CP4_Y = -4130;
export const GROTTO_Y = -5080;
export const CP5_Y = -5950;
/** Here the dark ends. */
export const WINDOW_Y = -6640;

const cracked = (x: number, top: number, w = 45): CrumbleFloorDef => ({ shape: rect(x, top, w, LEDGE_H), holdS: 1, backS: 3 });

/** A crab lets go of the rock at (x, y) again and again. */
const crab = (x: number, y: number, fall: number, offset: number, rest = 2): FallingRockDef => ({ kind: 'crab', x, y, fall, speed: 420, warn: 0.8, rest, offset });

export const ROCKS: Piece = {
  solids: [
    // 2A: behind the cave-in
    ...canyon(-4300, -4000, 150, 300),
    ledge(250, -4040, 50),
    ledge(150, CP4_Y, 85),
    ledge(250, -4280, 50),

    // 2B: two forks; one way cracks underfoot
    ...canyon(GROTTO_Y, -4300, 75, 375, [{ side: 'right', top: -5010, bottom: -4940, depth: 75 }]),
    slick(205, -4660, 40, 300),
    ledge(330, -4440, 45),
    ledge(245, -4600, 45),
    ledge(180, -4745, 90),
    slick(205, GROTTO_Y, 40, 260),
    ledge(75, -4890, 45),
    ledge(160, -5050, 45),

    // 2C: the grotto. Each column of bubbles ends under a grippy roof: from there out to the side
    ...canyon(-5890, GROTTO_Y, 75, 375),
    ledge(300, -5170, 75),
    sticky(75, -5510, 180, 20),
    ledge(310, -5540, 65),
    sticky(195, -5850, 180, 20),
    ledge(75, -5870, 65),

    // 2D: the chimney of the crabs
    ...canyon(-6540, -5890, 95, 355),
    ledge(180, CP5_Y, 90),
    ledge(95, -6110, 65),
    ledge(290, -6260, 65),
    ledge(95, -6400, 65),
    ledge(290, -6540, 65),

    // 2E: the window
    ...canyon(-6800, -6540, 75, 375),
    ledge(75, -6690, 80),
  ],
  crumbles: [cracked(75, -4430), cracked(160, -4590), cracked(245, -4880), cracked(330, -5050)],
  bubbles: [{ rect: rect(75, -5490, 180, 300) }, { rect: rect(195, -5830, 180, 270) }],
  rocks: [
    crab(195, -6340, 330, 0),
    crab(255, -6340, 330, 1.7),
    crab(225, -6640, 280, 0.6, 1.6),
    crab(322, -6640, 85, 2.2, 2.4),
  ],
  secrets: [{ id: 'pearl-crack', kind: 'pearl', x: 430, y: -4962 }],
  shrimps: shrimps([100, -4510], [225, -4790], [350, -4830], [165, -5440], [285, -5780], [225, -6180], [225, -6470]),
  lights: [
    { x: 295, y: -4200, r: 70, strength: 0.7 },
    { x: 225, y: -4690, r: 70, strength: 0.7 },
    { x: 80, y: -5000, r: 60, strength: 0.6 },
    { x: 165, y: -5340, r: 130, strength: 0.8 },
    { x: 285, y: -5700, r: 130, strength: 0.8 },
    { x: 100, y: -6030, r: 60, strength: 0.6 },
    { x: 225, y: -6780, r: 200, strength: 1 },
  ],
};
