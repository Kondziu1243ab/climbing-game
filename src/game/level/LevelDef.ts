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
import type { CrumbleFloorDef } from '../wreck/CrumbleFloor';
import type { FallingMastDef } from '../wreck/FallingMast';
import type { RescueDef } from '../wreck/RescueRide';
import type { QuakeDef } from '../wreck/Quakes';
import type { GiantJellyDef } from '../abyss/GiantJelly';
import type { SinkingCrateDef } from '../abyss/SinkingCrate';
import type { SiphonophoreDef } from '../abyss/Siphonophore';
import type { LureShoalDef } from '../abyss/LureShoal';
import type { BurrowsDef } from '../moray/MorayBurrows';
import type { CrackDef } from '../moray/CrackedRoof';
import type { MorayChaseDef } from '../moray/MorayChase';
import type { HunterDef } from '../moray/MorayHunter';
import type { BubbleZoneDef } from '../reef/BubbleZone';
import type { ClamDef } from '../reef/ClamCatapult';
import type { HideZone } from '../reef/HideZone';
import type { PufferDef } from '../reef/Pufferfish';
import type { RideDef } from '../reef/RideAnimal';

/**
 * A playable map written as plain data.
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

/** The moray of Level 3 (plan 13 §3.1). */
export interface MorayDef {
  /** Walls with burrows it strikes from. */
  burrows?: BurrowsDef[];
  /** Chases up a canyon (woken and ended by the script). */
  chases?: MorayChaseDef[];
  /** The free moray, by the water it hunts in (woken and sent away by the script). */
  hunters?: HunterDef[];
  /** Sunlit places it never enters. */
  brightZones?: RectShape[];
  /** Weak spots of the arena it must be lured into; the last one raises the signal `roofBroken`. */
  cracks?: CrackDef[];
  /** Bubble water that comes with the last phase of the fight (its id in `bubbles`). */
  arenaBubbles?: string;
}

/** A stream of water (plan 13 §3.6). */
export interface StreamDef {
  id?: string;
  /** Middle of the ribbon, in the direction of the flow. */
  points: Vec2[];
  /** px/s. */
  speed: number;
  /** Default 60. */
  halfWidth?: number;
  /** Not flowing until the script turns it on. */
  off?: boolean;
}

export type { BubbleZoneDef, BurrowsDef, ClamDef, CrackDef, HideZone, HunterDef, MorayChaseDef, PufferDef, RideDef };
export type { GiantJellyDef, LureShoalDef, SinkingCrateDef, SiphonophoreDef };
export type { AnglerDef, CrumbleFloorDef, DarknessStop, FallingMastDef, RescueDef, FallingRockDef, IsopodDef, JellyfishDef, LightDef, QuakeDef, SwingHookDef, ValveWheelDef };

/** A hidden collectible (plan 09: the captain's log): counted on the level summary and saved. */
/** What a secret is (its picture and its name). */
export type SecretKind = 'tag' | 'log' | 'compass' | 'bell' | 'pearl';

export interface SecretDef {
  id: string;
  kind: SecretKind;
  x: number;
  y: number;
}

/**
 * Pure decoration of the world (plan 09 §3: the wreck reads as a ship): stencilled labels, hull
 * ribs, portholes and pipes. No collision; views draw them under the darkness.
 */
export type DecalDef =
  | { kind: 'label'; text: string; x: number; y: number; size?: number; rot?: number }
  | { kind: 'ribs'; x: number; w: number; top: number; bottom: number; step?: number }
  | { kind: 'porthole'; x: number; y: number; r?: number }
  | { kind: 'pipe'; points: number[]; w?: number };
export type { BreakableGlassDef, BubbleJetDef, ChaseDef, GroupSensorDef, LiveWireDef, MovingPlatformDef, NetArmDef, SideClampDef };

/**
 * The den: `mouth` is the gap, closed by an unseen slick wall until the hero has clung at `checkpoint`
 * (nobody is eaten on the way in); past `biteX` (world X, to the left) they are swallowed.
 */
export interface DenDef {
  mouth: RectShape;
  biteX: number;
  checkpoint: string;
}

/**
 * A band where falling into the abyss brings the hero back (plan 08 §3.7). `top`..`bottom` holds
 * the last hold's Y; `fall` is how far below it (along gravity) the rescue comes. `side` bands only
 * work while gravity pulls sideways (Level 2's river, plan 10), the others only while it pulls
 * down. `deep`: instead of `fall`, the rescue comes past this coordinate along gravity (X in the
 * river — there a jump down to a lower jellyfish is fine, only sinking toward the floor is not).
 */
export interface AbyssBand {
  fall: number;
  top: number;
  bottom: number;
  side?: boolean;
  deep?: number;
  /**
   * Where a fall puts the hero back (with the surface normal they cling with) instead of the last
   * hold: the river's start, so sinking to its floor costs the whole stretch.
   */
  restartAt?: { x: number; y: number; normal: Vec2 };
}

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

/** A shrimp's place; `maxDifficulty`: only on this difficulty rank and easier (0 easy, 1 normal, 2 hard). */
export type ShrimpDef = Vec2 & { maxDifficulty?: 0 | 1 | 2 };

export interface LevelDef {
  solids: SolidDef[];
  zones: ZoneDef[];
  enemies: EnemyDef[];
  pulsing: PulsingDef[];
  /** Shrimps; `maxDifficulty` (0 easy, 1 normal, 2 hard) hides one on harder settings. */
  shrimps: ShrimpDef[];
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
  /** Level 2, the wreck (plan 09): floors that crack under the hero or in a quake. */
  crumbles?: CrumbleFloorDef[];
  /** Level 2, the wreck: rhythm of the wreck's quakes (started and stopped by the script). */
  quake?: QuakeDef;
  /** Level 2, the finale of the wreck: the mast that leans, holds and topples the wreck. */
  mast?: FallingMastDef;
  /** Level 2, the finale: the probe that carries the hero away from the ledge (plan 10 §3.11). */
  rescue?: RescueDef;
  /** Hidden collectibles (the captain's log). */
  secrets?: SecretDef[];
  /** Decoration: labels, ribs, portholes, pipes. */
  decals?: DecalDef[];

  // --- Level 2, the Abyss (plan 09 §5): open water, living platforms ---
  /** Giant umbrella jellyfish: grippy bell tops (refill ink), stinging tentacles under them. */
  giantJellies?: GiantJellyDef[];
  /** Drifting ABYSS containers that sink under the hero. */
  crates?: SinkingCrateDef[];
  /** The living ladder: a swaying rope of grippy nodes. */
  siphonophores?: SiphonophoreDef[];
  /** Lure-fish shoals (plan 10): small biting fish whose glowing lures are the only light. */
  shoals?: LureShoalDef[];
  /** Schools of lanternfish: light only; an ink flash near them scares them dark for a while. */
  schools?: { x: number; y: number; r?: number }[];
  /**
   * Falling into the abyss: in each band (`top`..`bottom`, world Y), a hero falling `fall` px below
   * the last place they clung to is brought back onto it — 1 HP lost (not on Easy). Also used for
   * the jellyfish soup at the bottom of the wreck's lower hold.
   */
  abyss?: AbyssBand[];
  /** A gap in the side of the map where something lives (an easter egg): leaving through it is a loss. */
  den?: DenDef;

  // --- Level 3 (the Coral Reef, plan 13) ---
  /** Niches and smoke that hide the hero's own light from the moray. */
  hides?: HideZone[];
  moray?: MorayDef;
  /** Water in which gravity pulls up. */
  bubbles?: BubbleZoneDef[];
  puffers?: PufferDef[];
  clams?: ClamDef[];
  /** The turtle and the manta. */
  rides?: RideDef[];
  streams?: StreamDef[];
}
