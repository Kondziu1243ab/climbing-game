import type { StreamDef } from '../../../game/level/LevelDef';
import { canyon, ledge, shrimps, urchin, type Piece } from './pieces';

/**
 * 4. The Currents (−13000 → −16500): open water. Streams carry the hero from one to the next; each
 * ends over an island, so a missed change always has a place to come down. Then a quiet lagoon.
 */

export const CP9_Y = -13030;
export const CP10_Y = -16080;

const stream = (speed: number, ...points: [number, number][]): StreamDef => ({ speed, points: points.map(([x, y]) => ({ x, y })) });

export const STREAMS: StreamDef[] = [
  // 4A: a gentle one to learn on
  stream(300, [270, -13080], [330, -13330], [200, -13620], [150, -13760], [75, -13790]),
  // 4B: the highway
  stream(380, [190, -13830], [285, -14080], [285, -14240], [395, -14310]),
  stream(420, [250, -14240], [165, -14500], [165, -14690], [55, -14760]),
  stream(520, [190, -14740], [285, -14960], [285, -15150], [395, -15220]),
  stream(420, [250, -15150], [165, -15400], [165, -15560], [55, -15630]),
  stream(460, [200, -15600], [370, -15830], [370, -16080], [230, -16150]),
];

export const CURRENTS: Piece = {
  solids: [
    ...canyon(-16500, -13000, 0, 450),
    ledge(40, CP9_Y, 140),
    ledge(0, -13730, 110),
    ledge(370, -14250, 80),
    ledge(0, -14700, 80),
    ledge(370, -15160, 80),
    ledge(0, -15570, 80),
    // The gate of coral on the fast stream
    urchin(195, -15070, 20),
    urchin(378, -15060, 20),

    // 4C: the lagoon
    ledge(120, CP10_Y, 170),
    ledge(350, -16240, 100),
    ledge(0, -16410, 100),
  ],
  streams: STREAMS,
  rides: [{ kind: 'manta', points: [{ x: 90, y: -14960 }, { x: 240, y: -14900 }] }],
  enemies: [{ path: { kind: 'line', from: { x: 270, y: -14560 }, to: { x: 400, y: -14560 }, speed: 45 }, radius: 20 }],
  abyss: [{ top: -16100, bottom: CP9_Y + 20, fall: 520 }],
  shrimps: shrimps([265, -13480], [330, -14170], [110, -14610], [225, -14960], [110, -15500]),
};
