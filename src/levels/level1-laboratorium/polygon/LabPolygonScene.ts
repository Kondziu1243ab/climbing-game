import type { Engine } from '../../../engine/Engine';
import { SandboxScene, type SandboxConfig } from '../../../devtools/SandboxScene';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { LabSurfacesView } from '../view/LabSurfacesView';
import { JetView } from '../view/hazards/JetView';
import { NetArmView } from '../view/hazards/NetArmView';
import { InkCloudView } from '../view/hazards/InkCloudView';
import { ClampView } from '../view/hazards/ClampView';
import { WireView } from '../view/hazards/WireView';
import { SensorView } from '../view/hazards/SensorView';
import { FaunaView } from '../view/FaunaView';
import { LAB_BLACKOUT_SECTION, LAB_MACHINES_GROUP, LAB_MECHANICS_MAP } from './labMechanicsMap';

const CONFIG: SandboxConfig = {
  level: LAB_MECHANICS_MAP,
  sectionPrefix: 'lab_section_',
  keysKey: 'lab_keys',
  blackoutSection: LAB_BLACKOUT_SECTION,
};

/**
 * Level 1 mechanics polygon (`#lab-sandbox`, and the "Mechanics polygon" button of the test list):
 * jets, membranes, wires, nets, clamps, blackout and a mini chase, in the level's art look.
 */
export class LabPolygonScene extends SandboxScene {
  constructor(engine: Engine, onBack: () => void) {
    super(engine, onBack, CONFIG);
    this.useSurfacesArt(new LabSurfacesView(CONFIG.level, engine.textures, this.worldClock, C.WORLD_WIDTH));
    this.useHazardArt(new JetView(this.runtime.jets, engine.textures, this.vfx));
    this.useHazardArt(new NetArmView(this.runtime.nets, engine.textures, this.worldClock, this.vfx, LAB_MACHINES_GROUP));
    this.useHazardArt(new InkCloudView(this.runtime.inkClouds, engine.textures));
    this.useHazardArt(new ClampView(this.runtime.clamps, engine.textures, this.vfx));
    this.useHazardArt(new WireView(this.runtime.wires, engine.textures, this.vfx));
    this.useHazardArt(new SensorView(this.runtime.sensors, this.runtime.nets, engine.textures, this.vfx, C.WORLD_WIDTH / 2));
    this.useHazardArt(new FaunaView(CONFIG.level.zones, this.runtime.shrimps, [], engine.textures, this.vfx, (g) => !this.runtime.isGroupOffline(g)));
  }
}
