import type { AnimClock } from '../../../anim/AnimClock';
import type { TextureFactory } from '../../../art/TextureFactory';
import type { GameplayRuntime } from '../../../game/GameplayRuntime';
import type { ZoneDef } from '../../../game/level/LevelDef';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import type { Vec2 } from '../../../physics/types';
import type { HazardArt } from '../../../render/contracts/hazardArt';
import type { WorldVfx } from '../../../vfx/WorldVfx';
import { FaunaView } from './FaunaView';
import { ClampView } from './hazards/ClampView';
import { InkCloudView } from './hazards/InkCloudView';
import { JetView } from './hazards/JetView';
import { NetArmView } from './hazards/NetArmView';
import { PlatformView } from './hazards/PlatformView';
import { SensorView } from './hazards/SensorView';
import { WireView } from './hazards/WireView';

export interface LabHazardArtOptions {
  runtime: GameplayRuntime;
  textures: TextureFactory;
  clock: AnimClock;
  vfx: WorldVfx;
  /** Group of the machine-hall arms (their housings look different). */
  machinesGroup: string;
  /** Force zones and the hall's intake fans, for the shrimps and currents. */
  zones: readonly ZoneDef[];
  fans: readonly Vec2[];
}

/**
 * The art views of the lab's hazards: jets, nets, ink, clamps, wires, sensors, moving
 * platforms, glass, conveyors, shrimps and currents. One list for the level, the mechanics polygon and the studio, so they always look alike.
 */
export function createLabHazardArt(o: LabHazardArtOptions): HazardArt[] {
  const { runtime, textures, clock, vfx } = o;
  const online = (group: string) => !runtime.isGroupOffline(group);
  return [
    new JetView(runtime.jets, textures, vfx),
    new NetArmView(runtime.nets, textures, clock, vfx, o.machinesGroup),
    new InkCloudView(runtime.inkClouds, textures),
    new ClampView(runtime.clamps, textures, vfx),
    new WireView(runtime.wires, textures, vfx),
    new SensorView(runtime.sensors, runtime.nets, textures, vfx, C.WORLD_WIDTH / 2),
    new PlatformView(runtime.platforms, runtime.breakables, runtime.conveyors, textures, vfx),
    new FaunaView(o.zones, runtime.shrimps, o.fans, textures, vfx, online),
  ];
}
