import type { CheckpointDef, DarknessStop, LevelDef, SectionDef } from '../../../game/level/LevelDef';
import { onTop, UP } from '../../../game/level/mapKit';
import { CP10_Y, CP9_Y, CURRENTS } from './level3Currents';
import { CP6_Y, CP7_Y, CP8_Y, GARDEN } from './level3Garden';
import { ARENA_Y, CP11_Y, GATE } from './level3Gate';
import { CP2_Y, CP3_Y, LAIR } from './level3Lair';
import { CP4_Y, CP5_Y, ROCKS, WINDOW_Y } from './level3Rocks';
import { join, Y3 } from './pieces';

/**
 * Level 3 — the Coral Reef (plan 13 §2). World X 0..450, Y = 0 at the bottom, the climb goes up.
 * Every section has its own file; this one puts them together with what spans the whole level.
 */

/** Where each checkpoint's hero stands: x, top of the hold. */
const POINTS: [number, number][] = [
  [225, 0],
  [225, CP2_Y],
  [360, CP3_Y],
  [190, CP4_Y],
  [225, CP5_Y],
  [225, CP6_Y],
  [100, CP7_Y],
  [345, CP8_Y],
  [110, CP9_Y],
  [205, CP10_Y],
  [225, CP11_Y],
  [100, ARENA_Y],
];

const CHECKPOINTS: CheckpointDef[] = POINTS.map(([x, y], i) => ({ id: `cp${i + 1}`, spawn: onTop(x, y), spawnNormal: UP, activateY: y }));

/** The spawn of a section is its first hold. */
const SECTIONS: SectionDef[] = [
  { id: 'lair', bottom: Y3.lair, top: Y3.rocks, spawn: onTop(225, 0), spawnNormal: UP },
  { id: 'rocks', bottom: Y3.rocks, top: Y3.garden, spawn: onTop(190, CP4_Y), spawnNormal: UP },
  { id: 'garden', bottom: Y3.garden, top: Y3.currents, spawn: onTop(225, CP6_Y), spawnNormal: UP },
  { id: 'currents', bottom: Y3.currents, top: Y3.gate, spawn: onTop(110, CP9_Y), spawnNormal: UP },
  { id: 'gate', bottom: Y3.gate, top: Y3.top, spawn: onTop(225, -16570), spawnNormal: UP },
];

/** Half dark in the lair and the crags, clear in the garden and the currents, shade behind the gate. */
const darkness: DarknessStop[] = [
  { y: 0, opacity: 0.65 },
  { y: -6400, opacity: 0.65 },
  { y: WINDOW_Y, opacity: 0 },
  { y: -16650, opacity: 0 },
  { y: -16900, opacity: 0.55 },
  { y: Y3.top, opacity: 0.55 },
];

const NONE = { solids: [], zones: [], enemies: [], pulsing: [], shrimps: [] };

export const LEVEL3_MAP: LevelDef = {
  ...NONE,
  ...join(LAIR, ROCKS, GARDEN, CURRENTS, GATE),
  floorY: 60,
  topY: Y3.top,
  sections: SECTIONS,
  checkpoints: CHECKPOINTS,
  depth: [
    { y: Y3.lair, meters: 1350 },
    { y: Y3.rocks, meters: 1180 },
    { y: Y3.garden, meters: 1000 },
    { y: Y3.currents, meters: 650 },
    { y: Y3.gate, meters: 350 },
    { y: Y3.top, meters: 200 },
  ],
  shrimpRespawnS: null,
  darkness,
};
