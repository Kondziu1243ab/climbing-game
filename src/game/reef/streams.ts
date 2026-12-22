import type { StreamForceZone } from '../../physics/types';
import type { StreamDef } from '../level/LevelDef';

/** The force zone of a stream of the level. */
export function streamZone(id: string, def: StreamDef): StreamForceZone {
  return { kind: 'stream', id: def.id ?? id, points: def.points, halfWidth: def.halfWidth ?? 60, speed: def.speed, edge: 18, enabled: !def.off };
}
