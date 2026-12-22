import type { CheckpointDef, LevelDef, SectionDef } from '../../../game/level/LevelDef';
import { onTop, rect, slick, sticky, UP } from '../../../game/level/mapKit';
import { arena, ARENA_H, arenaScript } from '../data/level3Gate';

/**
 * Level 3 mechanics polygon: the arena of the final fight on its own, over a floor at 0, with a
 * finish above its roof. The other mechanics are tried in the level itself, where they first appear.
 */

const ROOF_TOP = -ARENA_H - 30;
const TOP = -1300;
const FINISH = rect(130, -1120, 190, 20);

const SECTIONS: SectionDef[] = [
  { id: 'arena', bottom: 0, top: ROOF_TOP, spawn: onTop(100, 0), spawnNormal: UP },
  { id: 'finish', bottom: ROOF_TOP, top: TOP, spawn: onTop(75, ROOF_TOP - 10), spawnNormal: UP },
];

const CHECKPOINTS: CheckpointDef[] = SECTIONS.map((s) => ({ id: s.id, spawn: s.spawn, spawnNormal: s.spawnNormal, activateY: s.bottom }));

const ARENA = arena(0);

export const REEF_MECHANICS_MAP: LevelDef = {
  ...ARENA,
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
    sticky(-40, 0, 530, 80),
    ...ARENA.solids!,
    sticky(20, ROOF_TOP - 10, 110, 10),
    slick(-40, TOP, 60, ROOF_TOP - TOP),
    slick(430, TOP, 60, ROOF_TOP - TOP),
    { shape: FINISH, surface: 'SAFE_STICKY' },
    slick(-40, TOP - 40, 530, 40),
  ],
  zones: [],
  enemies: [],
  pulsing: [],
  shrimps: [],
  darkness: [{ y: 0, opacity: 0.55 }],
  script: arenaScript(0),
};
