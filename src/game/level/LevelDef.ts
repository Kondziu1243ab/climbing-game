import type { CycleTiming } from '../hazards/CycleTimeline';
import type { PatrolPath } from '../enemies/PatrolEnemy';
import type { BubbleJetDef } from '../hazards/BubbleJet';
import type { GroupSensorDef } from '../hazards/GroupSensor';
import type { ChaseDef } from '../hazards/BulkheadChase';
import type { LiveWireDef } from '../hazards/LiveWire';
import type { BreakableGlassDef } from '../hazards/BreakableGlass';
import type { MovingPlatformDef } from '../hazards/MovingPlatform';
import type { NetArmDef } from '../hazards/NetArm';
import type { SideClampDef } from '../hazards/SideClamp';
import type { PulseTiming } from '../enemies/PulsingHazard';
import type { RectShape, Shape, SurfaceType, Vec2 } from '../../physics/types';
import type { ScriptTrigger } from '../script/LevelScript';
import type { JellyfishDef } from '../enemies/Jellyfish';
import type { AnglerDef } from '../enemies/Anglerfish';
import type { FallingRockDef } from '../hazards/FallingRock';
import type { DarknessStop, LightDef } from '../light/LightField';
import type { SwingHookDef } from '../wreck/SwingHook';
import type { ValveWheelDef } from '../wreck/ValveWheel';
import type { IsopodDef } from '../wreck/Isopod';

/**
 * A playable map written as plain data (levels and the physics sandbox share this format).
 * World X: 0..WORLD_WIDTH. Y grows downward; the climb goes toward negative Y.
 */

export interface SolidDef {
  shape: Shape;
  surface: SurfaceType;
  bounceSpeed?: number;
  /** BOUNCE_PAD: launch direction instead of the surface normal (angled membranes). */
  bounceDirection?: Vec2;
  /**
   * Conveyor belt (plan 05): px/s an attached player is carried along the surface (on the top face
   * positive = to the right). Past the belt's end the player slides off into the water.
   */
  conveyor?: number;
}

export type { AnglerDef, DarknessStop, FallingRockDef, IsopodDef, JellyfishDef, LightDef, SwingHookDef, ValveWheelDef };
export type { BreakableGlassDef, BubbleJetDef, ChaseDef, GroupSensorDef, LiveWireDef, MovingPlatformDef, NetArmDef, SideClampDef };

export type ZoneDef =
  /** `group`: a group sensor of that group switches the zone off (machine-driven currents). */
  | { kind: 'directional'; rect: RectShape; force: Vec2; group?: string }
  | { kind: 'radial'; center: Vec2; radius: number; radialStrength: number; tangentialStrength: number };

export interface EnemyDef {
  path: PatrolPath;
  radius?: number;
}

export interface PulsingDef {
  shape: Shape;
  timing: PulseTiming;
}

export interface SectionDef {
  /** Short id, also used as an i18n key suffix by the scene that shows the map. */
  id: string;
  /** Y of the section bottom (larger) and top (smaller). */
  bottom: number;
  top: number;
  /** Where the debug teleport puts the player (standing on a SAFE_STICKY surface). */
  spawn: Vec2;
  spawnNormal: Vec2;
}

export interface CheckpointDef {
  id: string;
  /** Respawn point, resting on a SAFE_STICKY surface. */
  spawn: Vec2;
  spawnNormal: Vec2;
  /** The checkpoint activates once the player is attached at or above this Y. */
  activateY: number;
}

/**
 * A solid the level script can open and close (tank lid, shaft bulkhead, purge valve).
 * Doors are not part of `solids`; the runtime adds their colliders itself.
 */
export interface DoorDef {
  id: string;
  shape: RectShape;
  surface: SurfaceType;
  /** Open (no collider) when the level starts. Default: closed. */
  open?: boolean;
  /** How the greybox view animates it: a lid flipping up, a slab sliding into the wall, two wings. */
  style?: 'lid' | 'slide' | 'wings';
  /**
   * Cyclic bulkhead (plan 05, U2): opens and closes on its own. `rest` = open, `telegraph` = open
   * with the warning lamp, `active` = closed, `recover` = still closed. The script leaves it alone;
   * closing on the player pushes them out to the nearer side (never crushes).
   */
  cycle?: CycleTiming;
}

/** Depth counter key point: world Y ↔ metres. The counter interpolates linearly between stops. */
export interface DepthStop {
  y: number;
  meters: number;
}

export interface LevelDef {
  solids: SolidDef[];
  zones: ZoneDef[];
  enemies: EnemyDef[];
  pulsing: PulsingDef[];
  shrimps: Vec2[];
  sections: SectionDef[];
  /** Ordered bottom → top. The first one is the level start. */
  checkpoints: CheckpointDef[];
  /** Attaching to this solid (listed in `solids` or `doors`) finishes the run. */
  finish?: RectShape;
  /** Lowest world Y the camera may show at the bottom of the screen. */
  floorY: number;
  topY: number;
  /** Ordered bottom → top (decreasing Y). */
  depth: DepthStop[];
  /** Eaten shrimps come back after this many seconds; null keeps them eaten until a restart. */
  shrimpRespawnS: number | null;

  // --- Level 1 mechanics (all optional) ---
  jets?: BubbleJetDef[];
  nets?: NetArmDef[];
  /** Group sensors: ink shorts one out and its whole machine group goes offline. */
  sensors?: GroupSensorDef[];
  wires?: LiveWireDef[];
  clamps?: SideClampDef[];
  /** Moving platforms (shuttles and lifts), plan 05. */
  platforms?: MovingPlatformDef[];
  /** Glass that cracks and breaks under hard hits (plan 05, U1). */
  breakables?: BreakableGlassDef[];
  chase?: ChaseDef;
  /** Y ranges where a hit never throws the player downward (chase sections). */
  noDownwardKnockback?: { top: number; bottom: number }[];
  /** Solids opened and closed by the script. The finish may be one of them (a valve). */
  doors?: DoorDef[];
  /** Scripted events (station mood, scientists, blackout, cutscenes). */
  script?: ScriptTrigger[];

  // --- Level 2 mechanics (Ocean Trench, all optional) ---
  /** Glowing jellyfish: slow stingers that also light the water. */
  jellyfish?: JellyfishDef[];
  anglers?: AnglerDef[];
  /** Falling rocks and wreck scrap. */
  rocks?: FallingRockDef[];
  /** Static lights (wreck lamps, crystals, embers); with `darkness`, the level is dark. */
  lights?: LightDef[];
  /** Darkness by height (bottom → top); a level without it has no darkness. */
  darkness?: DarknessStop[];
  /** Level 2, the wreck (plan 08): crane hooks on chains the hero rides. */
  hooks?: SwingHookDef[];
  /** Level 2, the wreck: valve wheels that open hatch doors while the hero holds on. */
  valves?: ValveWheelDef[];
  /** Level 2, the wreck: giant isopods crawling on walls and ceilings (afraid of ink flashes). */
  isopods?: IsopodDef[];
}
