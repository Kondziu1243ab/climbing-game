import { slick } from '../../../game/level/mapKit';
import { anemone, canyon, ledge, shrimps, urchin, type Piece } from './pieces';

/**
 * 3. The Living Garden (−6800 → −13000): light, colour and creatures that help. Anemones, pufferfish
 * (one, two, three, a cork), clams that throw, and a long ride on the turtle's back.
 */

export const CP6_Y = -6860;
export const PUFFER_1 = { x: 225, y: -7650 };
export const CORK_Y = -8890;
export const CP7_Y = -9000;
export const CLAM_1 = { x: 160, y: -9170 };
export const CP8_Y = -10760;
const L = 45;
const R = 405;

/** Up along a wall, across the tunnel, up along the other: the urchins wait in the middle of each crossing. */
export const TURTLE_TRACK = [
  { x: 100, y: -10790 },
  { x: 150, y: -10860 },
  { x: 150, y: -10960 },
  { x: 300, y: -11020 },
  { x: 300, y: -11330 },
  { x: 150, y: -11390 },
  { x: 150, y: -11700 },
  { x: 300, y: -11760 },
  { x: 300, y: -12070 },
  { x: 150, y: -12130 },
  { x: 150, y: -12440 },
  { x: 300, y: -12500 },
  { x: 300, y: -12660 },
  { x: 200, y: -12740 },
  { x: 200, y: -12890 },
];

export const GARDEN: Piece = {
  solids: [
    ...canyon(-13000, -6800, L, R),

    // 3A: the threshold of light
    ledge(165, CP6_Y, 120),
    ledge(R - 90, -7030),
    anemone(70, -7000),
    ledge(L, -7200),
    anemone(255, -7170),
    ledge(R - 90, -7370),

    // 3B: pufferfish
    ledge(L, -7550),
    ledge(R - 90, -7760),
    ledge(L, -7950),
    ledge(R - 75, -8150, 75),
    ledge(L, -8340, 75),
    ledge(R - 75, -8530, 75),
    ledge(L, -8690, 65),
    ledge(R - 85, -8800, 85),
    slick(L, -8905, 130, 30),
    slick(275, -8905, 130, 30),

    // 3C: clams; the walls keep a quiet way up
    ledge(L, CP7_Y, 110),
    ledge(L, -9350, 80),
    ledge(R - 80, -9530, 80),
    ledge(L, -9740, 80),
    ledge(R - 80, -9980, 80),
    ledge(L, -10190, 80),
    ledge(R - 80, -10430, 80),
    ledge(L, -10610, 80),
    urchin(R - 14, -9700),
    urchin(R - 14, -10160),
    urchin(L + 14, -10390),

    // 3D: the turtle's tunnel: urchins in the middle of each crossing, a hold on every bend
    ledge(R - 130, CP8_Y, 130),
    urchin(225, -10990),
    urchin(225, -11360),
    urchin(225, -11730),
    urchin(225, -12100),
    urchin(225, -12470),
    ...[-10970, -11210, -11450, -11690, -11930, -12170, -12410, -12640].map((y, i) => (i % 2 === 0 ? ledge(L, y, 55) : ledge(R - 55, y, 55))),
    ledge(245, -12835, 60),
  ],
  puffers: [
    PUFFER_1,
    { x: 150, y: -8050 },
    { x: 260, y: -8210 },
    { x: 195, y: -8430 },
    { x: 265, y: -8590 },
    { x: 185, y: -8740 },
    { x: 225, y: CORK_Y, cork: true },
  ],
  clams: [
    { ...CLAM_1, dir: { x: 0.35, y: -1 } },
    { x: 160, y: -9620, dir: { x: 0.33, y: -1 } },
    { x: 160, y: -10070, dir: { x: 0.33, y: -1 } },
    { x: 160, y: -10450, dir: { x: 0.25, y: -1 } },
  ],
  rides: [{ kind: 'turtle', points: TURTLE_TRACK }],
  enemies: [
    { path: { kind: 'line', from: { x: 120, y: -7860 }, to: { x: 320, y: -7860 }, speed: 45 }, radius: 20 },
    { path: { kind: 'line', from: { x: 150, y: -9800 }, to: { x: 300, y: -9800 }, speed: 45 }, radius: 20 },
    { path: { kind: 'line', from: { x: 240, y: -9290 }, to: { x: 370, y: -9290 }, speed: 45 }, radius: 20 },
  ],
  abyss: [{ top: -12990, bottom: CP8_Y - 40, fall: 430 }],
  shrimps: shrimps([110, -7100], [225, -7500], [225, -8120], [230, -8660], [225, -8960], [235, -9250], [330, -9760], [330, -10560], [225, -11440], [225, -12180]),
};
