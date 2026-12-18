import type { Engine } from '../../../engine/Engine';
import { SandboxScene, type SandboxConfig } from '../../../devtools/SandboxScene';
import { PHYSICS_CONSTANTS as C } from '../../../physics/constants';
import { createLabHazardArt } from '../view/labHazardArt';
import { LabSurfacesView } from '../view/LabSurfacesView';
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
    for (const view of createLabHazardArt({ runtime: this.runtime, textures: engine.textures, clock: this.worldClock, vfx: this.vfx, machinesGroup: LAB_MACHINES_GROUP, zones: CONFIG.level.zones, fans: [] })) this.useHazardArt(view);
  }
}
