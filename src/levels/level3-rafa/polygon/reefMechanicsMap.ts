import type { CheckpointDef, LevelDef, SectionDef } from '../../../game/level/LevelDef';
import { onTop, rect, slick, sticky, UP } from '../../../game/level/mapKit';

/**
 * Level 3 mechanics polygon (plan 13 §8 B): the arena with the free moray and its three cracks, then
 * a canyon wall with burrows. Every section is a checkpoint; the roof of the arena is the floor of
 * the canyon above it.
 */

const ROOF = -800;
const CANYON = -830;
const TOP_LEDGE = -1800;
const TOP = -2160;
const FINISH = rect(130, -2000, 190, 20);
/** The free moray of the arena (script id). */
export const ARENA_MORAY = 'arena';
export const ARENA_ROOF = 'arena-roof';

const SECTIONS: SectionDef[] = [
  { id: 'arena', bottom: 0, top: CANYON, spawn: onTop(225, 0), spawnNormal: UP },
  { id: 'burrows', bottom: CANYON, top: TOP_LEDGE, spawn: onTop(100, CANYON), spawnNormal: UP },
  { id: 'finish', bottom: TOP_LEDGE, top: TOP, spawn: onTop(225, TOP_LEDGE), spawnNormal: UP },
];

const CHECKPOINTS: CheckpointDef[] = SECTIONS.map((s) => ({ id: s.id, spawn: s.spawn, spawnNormal: s.spawnNormal, activateY: s.bottom }));

export const REEF_MECHANICS_MAP: LevelDef = {
  floorY: 60,
  topY: TOP,
  finish: FINISH,
  sections: SECTIONS,
  checkpoints: CHECKPOINTS,
  depth: [
    { y: 0, meters: 350 },
    { y: TOP, meters: 200 },
  ],
  shrimpRespawnS: null,
  solids: [
    // 1. The arena: slick walls, a hold beside each crack and two more to get away to
    sticky(-40, 0, 530, 80),
    slick(-40, CANYON, 60, -CANYON),
    slick(430, CANYON, 60, -CANYON),
    sticky(350, -140, 80, 20),
    sticky(20, -260, 90, 20),
    sticky(340, -410, 90, 20),
    sticky(20, -560, 80, 20),
    sticky(180, -690, 90, 20),
    sticky(20, CANYON, 110, 30),
    sticky(320, CANYON, 110, 30),

    // 2. The canyon with burrows
    slick(-40, TOP_LEDGE, 100, CANYON - TOP_LEDGE),
    slick(390, TOP_LEDGE, 100, CANYON - TOP_LEDGE),
    sticky(310, -1010, 80, 20),
    sticky(60, -1190, 80, 20),
    sticky(310, -1370, 80, 20),
    sticky(60, -1550, 80, 20),
    sticky(310, -1690, 80, 20),

    // 3. Finish
    slick(-40, TOP, 60, TOP_LEDGE - TOP),
    slick(430, TOP, 60, TOP_LEDGE - TOP),
    sticky(150, TOP_LEDGE, 150, 20),
    { shape: FINISH, surface: 'SAFE_STICKY' },
    slick(-40, TOP - 40, 530, 40),
  ],
  doors: [{ id: ARENA_ROOF, shape: rect(130, CANYON, 190, 30), surface: 'NON_STICKY', style: 'wings' }],
  zones: [],
  enemies: [],
  pulsing: [],
  shrimps: [],
  darkness: [{ y: 0, opacity: 0.88 }],

  hides: [
    { kind: 'niche', shape: rect(318, -1440, 72, 70) },
    { kind: 'smoke', shape: { kind: 'circle', x: 100, y: -1580, r: 44 } },
  ],
  moray: {
    hunters: [{ id: ARENA_MORAY, water: rect(20, ROOF, 410, -ROOF), home: { x: 225, y: -600 } }],
    // Each shaft of light covers only the hold of its own crack.
    cracks: [
      { x: 26, y: -335, sun: rect(20, -460, 90, 200) },
      { x: 424, y: -485, sun: rect(340, -610, 90, 200) },
      { x: 225, y: -794, sun: rect(180, ROOF, 90, 110) },
    ],
    burrows: [
      {
        left: 60,
        right: 390,
        burrows: [
          { x: 60, y: -1125 },
          { x: 390, y: -1280 },
          { x: 60, y: -1440 },
        ],
      },
    ],
  },
  script: [
    {
      id: 'arena-in',
      when: { kind: 'enter', rect: rect(0, ROOF, 450, 900) },
      steps: [{ type: 'morayWake', id: ARENA_MORAY }],
    },
    // Tips need a line above the spawn: a trigger the spawn already lies in counts as passed.
    { id: 'arena-tip', when: { kind: 'above', y: -60 }, steps: [{ type: 'tip', id: 'morayRoof', target: { x: 26, y: -335 } }] },
    {
      id: 'arena-won',
      when: { kind: 'signal', name: 'roofBroken' },
      steps: [
        { type: 'door', id: ARENA_ROOF, open: true },
        { type: 'morayLeave', id: ARENA_MORAY, at: 0.6 },
      ],
    },
    { id: 'burrows-tip', when: { kind: 'above', y: CANYON - 70 }, steps: [{ type: 'tip', id: 'morayBurrow', target: { x: 60, y: -1125 } }] },
  ],
};
