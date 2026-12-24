import { PatrolEnemy } from './enemies/PatrolEnemy';
import type { Anglerfish } from './enemies/Anglerfish';
import type { Jellyfish } from './enemies/Jellyfish';
import { PulsingHazard } from './enemies/PulsingHazard';
import { Player } from './entities/Player';
import { BreakableGlass } from './hazards/BreakableGlass';
import { BubbleJet } from './hazards/BubbleJet';
import { BulkheadChase, chaseDifficultyFactor } from './hazards/BulkheadChase';
import { InkCloud } from './hazards/InkCloud';
import { LAB_CONSTANTS as L } from './hazards/labConstants';
import { LiveWire } from './hazards/LiveWire';
import { GroupSensor } from './hazards/GroupSensor';
import { MovingPlatform } from './hazards/MovingPlatform';
import { CycleTimeline } from './hazards/CycleTimeline';
import { NetArm } from './hazards/NetArm';
import { SideClamp } from './hazards/SideClamp';
import { Shrimp } from './entities/Shrimp';
import type { TimeController } from '../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../physics/constants';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { evaluateShot, type ShotOutcome } from '../physics/slingshot';
import type { Collider, ContactEvent, RectShape, Vec2 } from '../physics/types';
import { CheckpointTracker, type RespawnPoint } from './level/checkpoints';
import { depthAtY } from './level/depthMapping';
import { guardNoDownward, knockbackDirection } from './level/knockback';
import type { LevelDef } from './level/LevelDef';
import { LevelScript, type ScriptAction } from './script/LevelScript';
import { StationState } from './script/StationState';
import { TrenchSystems } from './trench/TrenchSystems';
import { TRENCH_CONSTANTS as T } from './hazards/trenchConstants';
import { SwingHook } from './wreck/SwingHook';
import { ValveWheel } from './wreck/ValveWheel';
import type { Isopod } from './wreck/Isopod';
import { CrumbleFloor } from './wreck/CrumbleFloor';
import { FallingMast } from './wreck/FallingMast';
import { RescueRide } from './wreck/RescueRide';
import { DEFAULT_QUAKE, Quakes } from './wreck/Quakes';
import { CAVE_IN_S, WreckCollapse } from './wreck/WreckCollapse';
import { GiantJelly } from './abyss/GiantJelly';
import { SinkingCrate } from './abyss/SinkingCrate';
import { Siphonophore } from './abyss/Siphonophore';
import { LureShoal } from './abyss/LureShoal';
import { MORAY as M } from './moray/morayConstants';
import { REEF as R } from './reef/reefConstants';
import { ReefSystems, type ReefEventKind } from './reef/ReefSystems';

export type LaunchOutcome = Extract<ShotOutcome, { kind: 'launch' }>;

/** Why the run ended in a failure (later levels add their own, e.g. the bulkhead chase). */
export type FailReason = 'no-hp' | 'caught' | 'timeout' | 'crushed' | 'collapsed' | 'swallowed';

/** Hooks the scene uses for feedback (views, audio, messages). All optional. */
export interface RuntimeEvents {
  launch?(outcome: LaunchOutcome): void;
  noInk?(): void;
  /** Ink stunned an anglerfish or slowed a jellyfish (Level 2). */
  stunned?(target: Anglerfish | Jellyfish): void;
  /** The hero landed on an isopod's back: it curled into a ball (Level 2, the wreck). */
  curled?(isopod: Isopod): void;
  /** An ink flash chased an isopod away. */
  repelled?(isopod: Isopod): void;
  /** A curled isopod was hit again and rolls away. */
  rolled?(isopod: Isopod): void;
  /** A rolling isopod ran into something and is gone. */
  crushed?(isopod: Isopod): void;
  /** A floor of the wreck started to crack / gave way. */
  crumbleCracked?(floor: CrumbleFloor): void;
  crumbleFell?(floor: CrumbleFloor): void;
  /** A quake broke a pipe open (plan 11 B). */
  pipeBurst?(jet: BubbleJet): void;
  /** The moray struck the wreck (a quake). */
  quake?(): void;
  /** The mast reached its lean and holds there, groaning. */
  mastStrike?(): void;
  /** The wreck starts to topple over with the mast. */
  mastTopple?(): void;
  /** The probe of the depths came to a stop beside the mast (its back can be landed on). */
  probeReady?(): void;
  /** The hero landed on the probe: the ride begins. */
  probeBoarded?(): void;
  /** A secret was found. */
  secret?(id: string): void;
  /** The hero fell into the abyss and was brought back onto the last place they clung to. */
  abyssFall?(): void;
  /** The hero turned a valve wheel all the way: its hatch opened. */
  valveOpened?(valve: ValveWheel): void;
  contact?(contact: ContactEvent): void;
  attached?(contact: ContactEvent): void;
  hit?(collider: Collider): void;
  /** A net sensor was blinded by ink. */
  netBlinded?(net: NetArm): void;
  /** A group sensor was shorted by ink: its machine group went offline. */
  sensorTripped?(sensor: GroupSensor): void;
  /** Breakable glass took a hard hit and cracked / broke (plan 05, U1). */
  glassCracked?(glass: BreakableGlass): void;
  glassBroken?(glass: BreakableGlass): void;
  /** The bulkheads came close and wait for the player's first jump. */
  chaseHalted?(): void;
  chaseStarted?(): void;
  chaseStopped?(): void;
  shrimp?(shrimp: Shrimp): void;
  /** The player failed; a restart from the active checkpoint follows after `failDelayS`. */
  fail?(reason: FailReason): void;
  /** Level 2 (plan 11): the hull groans (the collapse clock passed a step) or caves in (time is up). */
  collapse?(kind: 'groan' | 'caveIn'): void;
  /** Level 3: the moray warns, strikes or breaks a crack. */
  reef?(kind: ReefEventKind, at: Vec2): void;
  /** Called after every (re)spawn, including the first one. */
  respawn?(point: RespawnPoint): void;
  checkpoint?(index: number): void;
  section?(index: number): void;
  finish?(): void;
  /**
   * A level-script action (station mood, scientists, doors, effects). `instant` marks the replay
   * after a restart: apply the end state without transitions or effects.
   */
  scriptAction?(action: ScriptAction, instant: boolean): void;
  /** Before a restart replays the script: views go back to the level's initial look. */
  scriptReset?(): void;
  /** The finale finished (the script's `complete` action): save progress and show the summary. */
  complete?(): void;
}

export interface RuntimeOptions {
  time: TimeController;
  /** Current slingshot pull in screen pixels (null when not dragging). */
  getPull: () => Vec2 | null;
  /** Full-power drag length in screen pixels (depends on the screen width). */
  getMaxDrag: () => number;
  maxHp: number;
  inkRestoreMultiplier: number;
  hazardSpeedMultiplier: number;
  /** Difficulty as a rank (0 easy, 1 normal, 2 hard; default normal): isopods with a `minDifficulty` above it are left out. */
  difficultyRank?: number;
  /** Chase speed (× base); default: derived from `hazardSpeedMultiplier` (`chaseDifficultyFactor`). */
  chaseSpeedMultiplier?: number;
  /** Delay between a failure and the restart. */
  failDelayS?: number;
  /** Level 2: falling into the abyss costs 1 HP (false on Easy). Default true. */
  abyssFallCostsHp?: boolean;
  events?: RuntimeEvents;
}

const DEFAULT_FAIL_DELAY_S = 1.1;
/** Falling this far below the floor counts as out of the map (instant respawn, no HP loss). */
const FALL_OUT_MARGIN = 400;

/**
 * Shared gameplay simulation of the levels: physics world, player,
 * slingshot release, aim slow-motion, contacts, hazards, shrimps, HP, failure and checkpoints.
 * Pure logic (no PixiJS). Advance it only from the fixed-step loop.
 */
export class GameplayRuntime {
  public readonly physics = new PhysicsWorld();
  public readonly player: Player;
  public readonly enemies: PatrolEnemy[] = [];
  public readonly pulsing: PulsingHazard[] = [];
  public readonly shrimps: Shrimp[] = [];
  public readonly padColliders: Collider[] = [];
  public readonly jets: BubbleJet[] = [];
  public readonly nets: NetArm[] = [];
  public readonly sensors: GroupSensor[] = [];
  /** Machine groups shut down by their sensor (until the next restart). */
  private readonly offlineGroups = new Set<string>();
  public readonly wires: LiveWire[] = [];
  public readonly clamps: SideClamp[] = [];
  public readonly platforms: MovingPlatform[] = [];
  public readonly breakables: BreakableGlass[] = [];
  /** Crane hooks on chains (Level 2, the wreck): the attached hero rides the swing. */
  public readonly hooks: SwingHook[] = [];
  /** Hatch valve wheels (Level 2, the wreck). */
  public readonly valves: ValveWheel[] = [];
  /** Script countdown (the wreck sliding away): seconds left and the total, null when off. */
  public timer: { left: number; total: number } | null = null;
  /** Level 2, the wreck (plan 09): cracking floors, quakes, the mast of the finale. */
  public readonly crumbles: CrumbleFloor[] = [];
  public readonly quakes: Quakes | null = null;
  /** Level 2 (plan 11): the wreck's hidden collapse clock (only with quakes). */
  public readonly collapse: WreckCollapse | null = null;
  public readonly mast: FallingMast | null = null;
  /** The finale: the probe carries the hero away (null while it is not running or in other levels). */
  public readonly rescue: RescueRide | null = null;
  /** Height of the last hold while the mast leans (a fall far below it loses the run). */
  private mastHoldY: number | null = null;
  /** Level 2, the Abyss: living platforms. */
  public readonly giantJellies: GiantJelly[] = [];
  public readonly crates: SinkingCrate[] = [];
  public readonly siphonophores: Siphonophore[] = [];
  /** Lure-fish shoals of the Abyss (plan 10): small biting fish with glowing lures. */
  public readonly shoals: LureShoal[] = [];
  /** The last place the hero clung to (collider and offset from its reference point). */
  /** The last place clung to, rock or animal (a point: gravity may turn before it is read). */
  private lastSeat: Vec2 | null = null;
  private knockedOff = false;
  /** Seconds left until a hero stung in a current is back on the last ledge; null = not washed out. */
  private washedS: number | null = null;
  private lastHold: { collider: Collider; dx: number; dy: number; normal: Vec2; x: number; y: number } | null = null;
  /** Secrets found in this run (they stay found after restarts). */
  public readonly secretsFound = new Set<string>();
  /** Shrimps eaten in this run, each counted once (a restart brings them back). */
  public readonly shrimpsEaten = new Set<Shrimp>();
  /** Valves turned in this run: they stay turned after a restart at a checkpoint (plan 09 §4.3). */
  private readonly latchedValves = new Set<string>();
  /** The solid the player is attached to (a moving platform carries the player along). */
  private attachedCollider: Collider | null = null;

  /** The solid the player hangs on right now (null in flight). */
  public get attachedTo(): Collider | null {
    return this.player.body.state === 'ATTACHED' ? this.attachedCollider : null;
  }
  public readonly inkClouds: InkCloud[] = [];
  public readonly chase: BulkheadChase | null;
  public readonly checkpoints: CheckpointTracker;
  public finishCollider: Collider | null = null;
  /** Script-controlled solids by door id (collider disabled = open). */
  public readonly doors = new Map<string, Collider>();
  /** Conveyor belts by collider (plan 05): speed along the surface, px/s. */
  public readonly conveyors = new Map<Collider, number>();
  /** Doors that open and close on their own (plan 05, U2). */
  public readonly cyclicDoors: { id: string; collider: Collider; timeline: CycleTimeline }[] = [];
  public readonly station = new StationState();
  /** Level 2: jellyfish, anglers, rocks, ink flashes, darkness (null in levels without them). */
  public trench: TrenchSystems | null = null;
  /** Level 3: the moray and the hides (null in levels without them). */
  public reef: ReefSystems | null = null;
  /** Shuts the den's mouth until its checkpoint is reached (null in levels without a den). */
  private denGate: Collider | null = null;
  /** The last hit came from the moray's jaws (a lost last heart then reads as being caught). */
  private bitten = false;
  /** Seconds of the jellyfish sting's slow-down left. */
  private stingLeft = 0;
  public readonly script: LevelScript | null;
  /** Lab blackout state set by the script (the view reads it). */
  public blackout = false;

  public sectionIndex = 0;
  /** World seconds since the run started (paused during failures, cutscenes and after the finish). */
  public runTime = 0;
  /** Restarts (failures, `R`, teleports) since the run started; 0 means a clean full run. */
  public restarts = 0;
  /** Failures in this run (caught, out of HP). */
  public fails = 0;
  /** The run jumped ahead (debug section teleport or a test start at a checkpoint): it cannot count as a record. */
  public skippedAhead = false;
  private spawned = false;
  public finished = false;
  /** Debug pause; `stepOnce` advances a single fixed step. */
  public paused = false;
  public stepOnce = false;
  /** Cutscenes: shots are ignored while locked. */
  public controlsLocked = false;
  /** Scripted flight of the finale: the player cannot attach and drifts toward this X. */
  private scriptedFlightX: number | null = null;
  /** The flight home at the end of the game; nothing else is simulated any more. */
  private homeFlight: { from: Vec2; over: Vec2; to: Vec2; duration: number; t: number; start: number } | null = null;

  private readonly options: RuntimeOptions;
  private readonly events: RuntimeEvents;
  private pendingRelease: Vec2 | null = null;
  private failTimer = 0;
  private lastNoInkAt = -1;

  constructor(
    public readonly level: LevelDef,
    options: RuntimeOptions,
  ) {
    this.options = options;
    this.events = options.events ?? {};
    this.player = new Player({ maxHp: options.maxHp, inkRestoreMultiplier: options.inkRestoreMultiplier });
    this.checkpoints = new CheckpointTracker(level.checkpoints);
    this.chase = level.chase ? new BulkheadChase(level.chase, options.chaseSpeedMultiplier ?? chaseDifficultyFactor(options.hazardSpeedMultiplier)) : null;
    this.script = level.script ? new LevelScript(level.script, (action, instant) => this.applyScript(action, instant)) : null;
    this.build();
  }

  public get isFailing(): boolean {
    return this.failTimer > 0;
  }

  /** No heart lost since the start of the run. */
  public get flawless(): boolean {
    return this.fails === 0 && this.player.stats.hits === 0;
  }

  public get depthMeters(): number {
    return depthAtY(this.level.depth, this.player.body.position.y);
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------

  /** Queues a slingshot release; it is applied at the start of the next fixed step (determinism). */
  public queueRelease(pull: Vec2): void {
    this.pendingRelease = pull;
    if (this.paused) this.stepOnce = true;
  }

  /** The shot the current drag would fire, without changing any state (null when none). */
  public aimPreview(): { outcome: Exclude<ShotOutcome, { kind: 'cancelled' }>; pull: Vec2 } | null {
    const pull = this.options.getPull();
    if (!pull || !this.player.canAim || this.failTimer > 0 || this.controlsLocked) return null;
    const body = this.player.body;
    const outcome = evaluateShot({
      pull,
      maxDrag: this.options.getMaxDrag(),
      ink: this.player.ink,
      attachedNormal: body.state === 'ATTACHED' ? body.surfaceNormal : null,
      impulseMultiplier: body.impulseMultiplier,
      infiniteInk: this.player.infiniteInk,
    });
    if (outcome.kind === 'cancelled') return null;
    const carry = this.hookCarry();
    if (carry && outcome.kind === 'launch') {
      return { outcome: { ...outcome, velocity: { x: outcome.velocity.x + carry.x, y: outcome.velocity.y + carry.y } }, pull };
    }
    return { outcome, pull };
  }

  // ---------------------------------------------------------------------------
  // Simulation
  // ---------------------------------------------------------------------------

  public fixedUpdate(dt: number): void {
    if (this.paused && !this.stepOnce) return;
    this.stepOnce = false;

    const time = this.options.time;
    const player = this.player;

    if (this.failTimer > 0) {
      this.failTimer -= dt;
      if (this.failTimer <= 0) this.respawn();
      return;
    }

    // Aim slow-motion (§5.3): only while pulling a valid shot in water, limited per flight.
    const aiming = this.aimPreview() !== null;
    if (aiming && player.state !== 'ATTACHED' && player.consumeSlowmo(dt)) {
      time.target = C.AIM_TIME_SCALE;
    } else {
      time.target = 1;
    }

    const worldDt = time.advance(dt);

    if (this.pendingRelease) {
      const pull = this.pendingRelease;
      this.pendingRelease = null;
      if (!this.controlsLocked) this.applyRelease(pull);
    }

    // The script runs on real time (cutscenes are not slowed by aim slow-motion or hitstop).
    this.script?.update(dt, player.body.position, player.body.state === 'ATTACHED');

    // The finale ride: the hero is carried by the probe, nothing else is simulated.
    if (this.rescue?.aboard) {
      this.updateRescue(dt);
      return;
    }

    if (this.homeFlight) {
      this.updateHomeFlight(this.homeFlight, worldDt);
      return;
    }

    if (worldDt <= 0) return;
    if (!this.finished && !this.controlsLocked) this.runTime += worldDt;

    const hazardDt = worldDt * this.options.hazardSpeedMultiplier;
    for (const enemy of this.enemies) enemy.update(hazardDt);
    this.trench?.update(worldDt, hazardDt, player.body.position);
    this.reef?.update(worldDt, player.body.position, player.body.state === 'ATTACHED');
    this.applyReefPushes();
    this.updateSting(worldDt);
    for (const hazard of this.pulsing) hazard.update(worldDt);
    // Timeline-based hazards carry the difficulty multiplier themselves (keeps telegraphs readable).
    for (const jet of this.jets) jet.update(worldDt);
    for (const wire of this.wires) wire.update(worldDt);
    for (const clamp of this.clamps) clamp.update(worldDt);
    this.updatePlatforms(worldDt);
    this.updateCyclicDoors(worldDt);
    for (const glass of this.breakables) glass.update(worldDt);
    this.updateWreck(worldDt);
    for (const shrimp of this.shrimps) shrimp.update(worldDt);
    this.updateInkAndNets(worldDt);

    // A net shaft sliding into an attached player pushes it off the wall.
    const pushed = this.physics.resolveAttachedOverlap(player.body);
    if (pushed) this.events.contact?.(pushed);

    player.update(worldDt);
    if (this.scriptedFlightX !== null) this.steerScriptedFlight();
    const result = this.physics.step(player.body, worldDt);
    for (const contact of result.contacts) {
      this.trench?.kickIsopod(contact.collider, contact.normal, contact.impactSpeed);
      this.hitGlass(contact);
      // A bounce pad is an active launcher: every real bounce refills the ink.
      if (contact.collider.surface === 'BOUNCE_PAD') player.ink = C.INK_MAX;
      this.events.contact?.(contact);
    }
    if (result.attached) this.onAttached(result.attached);
    if (this.rescue?.phase === 'wait' && this.attachedCollider === this.rescue.collider) this.boardProbe();
    this.washedS = this.washedS === null ? null : this.washedS - worldDt;
    if (this.updateDen()) return;
    this.updateAbyssFall();
    this.updateValves(worldDt);

    // Landing on an isopod's back stuns it before it can bite (plan 09 §2).
    if (this.trench && player.body.state !== 'ATTACHED') {
      const bounce = this.trench.tryStomp(player.body.position, player.body.velocity, C.PLAYER_PHYSICS_R);
      if (bounce) {
        player.body.velocity.x = bounce.x;
        player.body.velocity.y = bounce.y;
      }
    }

    // Damage uses the small hurtbox (§7.1); hazards are not solid.
    if (player.invulnerabilityTimer <= 0) {
      const hit = this.physics.findHazardOverlap(player.body.position, C.PLAYER_HURTBOX_R);
      if (hit) {
        let dir = knockbackDirection(hit.collider.knockback, hit.contact.normal, player.body.position);
        if (this.inNoDownwardZone(player.body.position.y)) dir = guardNoDownward(dir, L.KNOCKBACK_MIN_UP);
        const ride = player.body.state === 'ATTACHED' ? this.reef?.rides.find((r) => r.collider === this.attachedCollider) : undefined;
        const swept = player.body.state === 'SWIMMING' && this.physics.streamAt(player.body.position) !== null;
        if (player.takeHit(dir)) {
          if (swept) {
            // Out of the current: it does not carry them back into the sting.
            this.physics.streamsOff = true;
            this.washedS = R.WASH_BACK_S;
            this.knockedOff = true;
          }
          if (ride) {
            // Down, past the shell: there is no landing back on it.
            ride.throwOff(R.KNOCK_OFF_S);
            this.attachedCollider = null;
            this.knockedOff = true;
          }
          this.onHit(hit.collider);
          // The free moray on Hard: no second chance.
          const bite = this.reef?.jaws(hit.collider, player.body.position);
          if (bite?.lethal && !player.godMode) {
            this.fail('caught');
            return;
          }
          if (bite?.toss) {
            player.body.velocity.x = bite.toss.x;
            player.body.velocity.y = bite.toss.y;
          }
        }
      }
    }

    this.updateSecrets();
    for (const shrimp of this.shrimps) {
      if (shrimp.overlaps(player.body.position, C.PLAYER_PICKUP_R)) {
        shrimp.collect();
        player.collectShrimp();
        this.shrimpsEaten.add(shrimp);
        this.events.shrimp?.(shrimp);
      }
    }

    this.updateSection();
    if (this.updateChase(dt)) return;
    if (this.updateTimer(dt)) return;
    const activated = this.checkpoints.update(player.body.position.y, player.state === 'ATTACHED');
    if (activated !== null) this.events.checkpoint?.(activated);

    if (player.isDead) {
      this.fail(this.bitten ? 'caught' : 'no-hp');
    } else if (player.body.position.y > this.level.floorY + FALL_OUT_MARGIN) {
      this.respawn();
    }
  }

  /** Starts the failure delay; the run restarts from the active checkpoint afterwards. */
  public fail(reason: FailReason): void {
    if (this.failTimer > 0) return;
    this.fails++;
    this.failTimer = this.options.failDelayS ?? DEFAULT_FAIL_DELAY_S;
    this.options.time.target = 1;
    this.events.fail?.(reason);
  }

  // ---------------------------------------------------------------------------
  // Respawn / checkpoints / sections
  // ---------------------------------------------------------------------------

  /**
   * Restart from the active checkpoint: full HP and ink, hazards and shrimps reset, the level
   * script replayed up to that point. `intro` plays the level's start cutscene (fresh start only).
   */
  public respawn(options: { intro?: boolean } = {}): void {
    const point = this.checkpoints.current;
    if (this.spawned) this.restarts++;
    this.spawned = true;
    this.player.respawn(point.spawn, point.spawnNormal);
    this.failTimer = 0;
    this.pendingRelease = null;
    this.options.time.reset();
    for (const enemy of this.enemies) enemy.reset();
    for (const hazard of this.pulsing) hazard.reset();
    for (const shrimp of this.shrimps) shrimp.reset();
    for (const jet of this.jets) jet.reset();
    for (const net of this.nets) net.reset();
    for (const sensor of this.sensors) sensor.reset();
    this.offlineGroups.clear();
    for (const wire of this.wires) wire.reset();
    for (const clamp of this.clamps) clamp.reset();
    for (const platform of this.platforms) platform.reset();
    for (const glass of this.breakables) glass.reset();
    for (const hook of this.hooks) hook.reset();
    for (const valve of this.valves) valve.reset();
    for (const floor of this.crumbles) {
      floor.reset();
      const { goneAbove, behindY } = floor.def;
      if ((goneAbove !== undefined && point.spawn.y <= goneAbove) || (behindY !== undefined && point.spawn.y < behindY)) floor.collapse();
    }
    for (const j of this.giantJellies) j.reset();
    for (const c of this.crates) c.reset();
    for (const s of this.siphonophores) s.reset();
    for (const shoal of this.shoals) shoal.reset();
    this.physics.setGravityDir(0, 1);
    this.viewTurned = false;
    this.lastHold = null;
    this.lastSeat = null;
    this.knockedOff = false;
    this.washedS = null;
    this.physics.streamsOff = false;
    this.quakes?.reset();
    this.collapse?.reset();
    this.mast?.reset();
    this.rescue?.reset();
    this.mastHoldY = null;
    this.timer = null;
    this.trench?.reset();
    this.reef?.reset();
    this.bitten = false;
    this.stingLeft = 0;
    for (const door of this.cyclicDoors) door.timeline.reset();
    this.attachedCollider = null;
    this.inkClouds.length = 0;
    this.chase?.reset();
    this.resetScript(point.spawn.y, options.intro ?? false);
    this.reopenPassedHatches(point.spawn.y);
    // A valve turned in this run stays turned when the restart is at a checkpoint (not the start).
    if (this.checkpoints.index > 0) {
      for (const valve of this.valves) {
        if (!this.latchedValves.has(valve.def.id)) continue;
        // A wheel below the spawn (a descent to turn it) is to be turned again: its hatch shuts once more.
        if (valve.shape.y > point.spawn.y) {
          this.latchedValves.delete(valve.def.id);
          continue;
        }
        valve.open();
        this.applyScript({ type: 'door', id: valve.def.door, open: true }, true);
      }
    } else this.latchedValves.clear();
    this.attachedCollider = this.platformUnder(point.spawn);
    // The hold under the spawn (also static): a fall into the abyss brings the hero back to it.
    if (!this.attachedCollider) {
      const n = point.spawnNormal;
      const probe = { x: point.spawn.x - n.x * 3, y: point.spawn.y - n.y * 3 };
      const hit = this.physics.findDeepestSolidContact(probe, C.PLAYER_PHYSICS_R);
      if (hit && hit.collider.surface === 'SAFE_STICKY') this.attachedCollider = hit.collider;
    }
    this.updateSection(true);
    this.events.respawn?.(point);
  }

  /**
   * Holds the level intro (and the player's controls) until released: the start menu lies over
   * the prologue (plan 03, O8). Call after a respawn with `intro`.
   */
  public holdIntro(held: boolean): void {
    if (!this.script) return;
    this.script.introHeld = held;
    this.controlsLocked = held;
    if (held) this.pendingRelease = null;
  }

  /** Debug: make a checkpoint active and restart there. */
  public restartAtCheckpoint(index: number): void {
    this.skippedAhead = true;
    this.checkpoints.activate(index);
    this.respawn();
  }

  /** Debug: restart at a section's spawn point (it becomes a temporary checkpoint). */
  public teleportToSection(index: number): void {
    const section = this.level.sections[index];
    if (!section) return;
    this.skippedAhead = true;
    this.checkpoints.setCustom({ spawn: section.spawn, spawnNormal: section.spawnNormal });
    this.respawn();
  }

  public resetRun(): void {
    this.runTime = 0;
    this.restarts = 0;
    this.fails = 0;
    this.skippedAhead = false;
    this.finished = false;
    this.player.stats.jumps = 0;
    this.player.stats.shrimps = 0;
    this.shrimpsEaten.clear();
    this.player.stats.hits = 0;
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  private build(): void {
    const level = this.level;
    for (const solid of level.solids) {
      const collider = this.physics.addCollider({
        id: `solid-${this.physics.colliders.length}`,
        shape: solid.shape,
        surface: solid.surface,
        enabled: true,
        bounceSpeed: solid.bounceSpeed,
        bounceDirection: solid.bounceDirection,
      });
      if (solid.surface === 'BOUNCE_PAD') this.padColliders.push(collider);
      if (solid.conveyor) this.conveyors.set(collider, solid.conveyor);
      if (solid.shape === level.finish) this.finishCollider = collider;
    }
    if (level.den) this.denGate = this.physics.addCollider({ id: 'den-gate', shape: level.den.mouth, surface: 'NON_STICKY', enabled: true });
    for (const door of level.doors ?? []) {
      const collider = this.physics.addCollider({
        id: `door-${door.id}`,
        shape: door.shape,
        surface: door.surface,
        enabled: !door.open,
      });
      this.doors.set(door.id, collider);
      if (door.shape === level.finish) this.finishCollider = collider;
      if (door.cycle) this.cyclicDoors.push({ id: door.id, collider, timeline: new CycleTimeline(door.cycle, this.options.hazardSpeedMultiplier) });
    }

    for (const zone of level.zones) {
      if (zone.kind === 'directional') {
        const r = zone.rect;
        const group = zone.group;
        this.physics.addForceZone({
          kind: 'directional',
          id: `zone-${this.physics.forceZones.length}`,
          force: zone.force,
          contains: (p) =>
            (group === undefined || !this.offlineGroups.has(group)) &&
            p.x >= r.x &&
            p.x <= r.x + r.w &&
            p.y >= r.y &&
            p.y <= r.y + r.h,
        });
      } else {
        this.physics.addForceZone({ ...zone, id: `zone-${this.physics.forceZones.length}` });
      }
    }

    level.enemies.forEach((def, i) => {
      const enemy = new PatrolEnemy(`enemy-${i}`, def.path, def.radius);
      this.enemies.push(enemy);
      this.physics.addCollider(enemy.collider);
    });
    level.pulsing.forEach((def, i) => {
      const hazard = new PulsingHazard(`pulse-${i}`, def.shape, def.timing, this.options.hazardSpeedMultiplier);
      this.pulsing.push(hazard);
      this.physics.addCollider(hazard.collider);
    });
    const rank = this.options.difficultyRank ?? 1;
    level.shrimps.forEach((def, i) => {
      if ((def.maxDifficulty ?? 2) < rank) return;
      this.shrimps.push(new Shrimp({ x: def.x, y: def.y }, level.shrimpRespawnS, i));
    });

    const speed = this.options.hazardSpeedMultiplier;
    (level.jets ?? []).forEach((def, i) => {
      const jet = new BubbleJet(`jet-${i}`, def, speed);
      this.jets.push(jet);
      this.physics.addForceZone(jet.zone);
    });
    (level.nets ?? []).forEach((def, i) => {
      const net = new NetArm(`net-${i}`, def, speed);
      this.nets.push(net);
      this.physics.addCollider(net.housing);
      this.physics.addCollider(net.shaft);
      this.physics.addCollider(net.head);
    });
    for (const def of level.sensors ?? []) this.sensors.push(new GroupSensor(def));
    (level.wires ?? []).forEach((def, i) => {
      const wire = new LiveWire(`wire-${i}`, def, speed);
      this.wires.push(wire);
      this.physics.addCollider(wire.collider);
    });
    (level.clamps ?? []).forEach((def, i) => {
      const clamp = new SideClamp(`clamp-${i}`, def, speed);
      this.clamps.push(clamp);
      this.physics.addCollider(clamp.left);
      this.physics.addCollider(clamp.right);
    });
    (level.breakables ?? []).forEach((def, i) => {
      const glass = new BreakableGlass(`glass-${i}`, def);
      this.breakables.push(glass);
      this.physics.addCollider(glass.collider);
      this.physics.addForceZone(glass.zone);
    });
    if (TrenchSystems.wanted(level)) {
      this.trench = new TrenchSystems(level, speed, this.physics, {
        stunned: (target) => this.events.stunned?.(target),
        curled: (isopod) => this.events.curled?.(isopod),
        repelled: (isopod) => this.events.repelled?.(isopod),
        rolled: (isopod) => this.events.rolled?.(isopod),
        crushed: (isopod) => this.events.crushed?.(isopod),
      }, this.options.difficultyRank ?? 1);
    }
    if (ReefSystems.wanted(level)) {
      this.reef = new ReefSystems(level, this.physics, { flashes: () => this.trench?.flashes ?? [], crumbles: () => this.crumbles }, {
        event: (kind, at) => {
          this.events.reef?.(kind, at);
          if (kind === 'roofBroken' || kind === 'crackBroken' || kind === 'bubblesOn' || kind === 'glowing') this.script?.signal(kind);
        },
      }, rank);
    }
    (level.hooks ?? []).forEach((def, i) => {
      const hook = new SwingHook(def.id ?? `hook-${i}`, def, speed);
      this.hooks.push(hook);
      this.physics.addCollider(hook.collider);
    });
    for (const def of level.valves ?? []) {
      const valve = new ValveWheel(def);
      this.valves.push(valve);
      this.physics.addCollider(valve.collider);
    }
    (level.giantJellies ?? []).forEach((def, i) => {
      const j = new GiantJelly(`giant-jelly-${i}`, def, speed);
      this.giantJellies.push(j);
      this.physics.addCollider(j.cap);
      this.physics.addCollider(j.tentacles);
    });
    (level.crates ?? []).forEach((def, i) => {
      const c = new SinkingCrate(`crate-${i}`, def);
      this.crates.push(c);
      this.physics.addCollider(c.collider);
    });
    (level.siphonophores ?? []).forEach((def, i) => {
      const s = new Siphonophore(`siphonophore-${i}`, def, speed);
      this.siphonophores.push(s);
      for (const node of s.nodes) this.physics.addCollider(node);
    });
    (level.shoals ?? []).forEach((def, i) => {
      const shoal = new LureShoal(`shoal-${i}`, def, speed);
      this.shoals.push(shoal);
      for (const c of shoal.colliders) this.physics.addCollider(c);
    });
    if (level.quake) {
      (this as { quakes: Quakes | null }).quakes = new Quakes(level.quake ?? DEFAULT_QUAKE, speed);
      (this as { collapse: WreckCollapse | null }).collapse = new WreckCollapse(speed);
    }
    (level.crumbles ?? []).forEach((def, i) => {
      const floor = new CrumbleFloor(def.id ?? `crumble-${i}`, def);
      this.crumbles.push(floor);
      this.physics.addCollider(floor.collider);
    });
    if (level.mast) {
      const mast = new FallingMast(level.mast, speed);
      (this as { mast: FallingMast | null }).mast = mast;
      for (const c of mast.colliders) this.physics.addCollider(c);
    }
    if (level.rescue) {
      const rescue = new RescueRide(level.rescue, C.PLAYER_PHYSICS_R);
      (this as { rescue: RescueRide | null }).rescue = rescue;
      this.physics.addCollider(rescue.collider);
    }
    (level.platforms ?? []).forEach((def, i) => {
      const platform = new MovingPlatform(def.id ?? `platform-${i}`, def, speed);
      this.platforms.push(platform);
      this.physics.addCollider(platform.collider);
    });
  }

  /** The jellyfish sting slows the hero: a lower top speed and weaker shots for a moment. */
  private updateSting(dt: number): void {
    const body = this.player.body;
    if (this.stingLeft > 0) {
      this.stingLeft = Math.max(0, this.stingLeft - dt);
      body.speedMultiplier = T.JELLY_SLOW_MULT;
      body.impulseMultiplier = T.JELLY_SLOW_MULT;
    } else if (body.speedMultiplier !== 1 || body.impulseMultiplier !== 1) {
      body.speedMultiplier = 1;
      body.impulseMultiplier = 1;
    }
  }

  /**
   * Moves the platforms; a player attached to one rides along (the body is moved by the platform's
   * step before the physics step). A platform that slides into an attached player pushes it off.
   */
  private updatePlatforms(dt: number): void {
    const body = this.player.body;
    if (body.state !== 'ATTACHED') this.attachedCollider = null;
    for (const platform of this.platforms) {
      platform.update(dt);
      if (this.attachedCollider === platform.collider) {
        body.position.x += platform.delta.x;
        body.position.y += platform.delta.y;
      }
    }
    for (const hook of this.hooks) {
      hook.update(dt);
      if (this.attachedCollider === hook.collider) {
        body.position.x += hook.delta.x;
        body.position.y += hook.delta.y;
      }
    }
    this.updateMast(dt);
    this.updateAbyssCreatures(dt);
    const ridden = this.reef?.moveHolds(dt, this.attachedCollider, body.position);
    if (ridden) {
      body.position.x += ridden.x;
      body.position.y += ridden.y;
    }
    this.applyReefPushes();
    this.updateConveyor(dt);
  }

  /** A clam throws the hero, a roar shakes them off the rock. */
  private applyReefPushes(): void {
    const reef = this.reef;
    if (!reef) return;
    const thrown = reef.takeLaunch();
    const push = thrown ?? reef.takeShove();
    const body = this.player.body;
    if (!push || body.state !== 'ATTACHED') return;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.velocity.x = push.x;
    body.velocity.y = push.y;
    this.player.reattachCooldown = thrown ? R.CLAM_NO_HOLD_S : M.ROAR_NO_HOLD_S;
    this.attachedCollider = null;
    if (thrown) this.physics.launched();
  }

  /** Giant jellyfish, sinking crates and the living ladder carry a hero clinging to them. */
  private updateAbyssCreatures(dt: number): void {
    const body = this.player.body;
    const carry = (d: Vec2) => {
      body.position.x += d.x;
      body.position.y += d.y;
    };
    for (const j of this.giantJellies) {
      j.update(dt);
      if (this.attachedCollider !== j.cap) continue;
      carry(j.delta);
      // A domed bell (the river's): the hero slides off toward the nearer end of the bell.
      const slide = j.def.slide ?? 0;
      if (slide > 0 && j.def.side && body.state === 'ATTACHED') {
        const half = j.w / 2;
        const off = body.position.y - (j.cap.shape.kind === 'rect' ? j.cap.shape.y + half : body.position.y);
        const dir = off >= 0 ? 1 : -1;
        const v = slide * (0.5 + 0.5 * Math.min(1, Math.abs(off) / half));
        body.position.y += dir * v * dt;
        if (Math.abs(off) > half) {
          // Off the rim: let go and fall (with a little of the slide's speed), no instant re-grab.
          body.state = 'SWIMMING';
          body.velocity.x = 0;
          body.velocity.y = dir * v;
          this.player.reattachCooldown = 0.25;
          this.attachedCollider = null;
        }
      }
    }
    for (const c of this.crates) {
      c.update(dt, this.attachedCollider === c.collider);
      if (this.attachedCollider === c.collider) carry(c.delta);
    }
    for (const s of this.siphonophores) {
      s.update(dt);
      const i = this.attachedCollider ? s.nodes.indexOf(this.attachedCollider) : -1;
      if (i >= 0) carry(s.deltas[i]);
    }
    for (const shoal of this.shoals) shoal.update(dt);
  }

  /** Whether the script asked the camera to turn the world on its side (read by the scene). */
  public viewTurned = false;

  /** Whether gravity pulls sideways now (Level 2's river, plan 10). */
  public get sideways(): boolean {
    return Math.abs(this.physics.gravity.x) > Math.abs(this.physics.gravity.y);
  }

  /** Reference point of a collider (it moves with it): rect corner, circle centre, capsule end. */
  private static anchorOf(c: Collider): Vec2 {
    const s = c.shape;
    if (s.kind === 'rect') return { x: s.x, y: s.y };
    if (s.kind === 'circle') return { x: s.x, y: s.y };
    return { x: s.ax, y: s.ay };
  }

  /** The den's mouth is open: something in it watches. */
  public get denOpen(): boolean {
    return this.denGate !== null && !this.denGate.enabled;
  }

  /** The den: opens once its checkpoint is reached; whoever swims in is swallowed. */
  private updateDen(): boolean {
    const den = this.level.den;
    if (!den || !this.denGate) return false;
    const from = this.level.checkpoints.findIndex((c) => c.id === den.checkpoint);
    this.denGate.enabled = this.checkpoints.index < from || this.player.godMode;
    const { x, y } = this.player.body.position;
    if (this.denGate.enabled || x > den.biteX || y < den.mouth.y || y > den.mouth.y + den.mouth.h) return false;
    this.fail('swallowed');
    return true;
  }

  /**
   * Falling into the abyss (plan 08 §3.7): far below the last hold, inside the abyss band, the
   * screen dips and the hero is put back onto that hold (wherever it has drifted), 1 HP lost.
   */
  private updateAbyssFall(): boolean {
    const bands = this.level.abyss;
    const body = this.player.body;
    if (!bands || bands.length === 0) return false;
    const g = this.physics.gravity;
    const glen = Math.hypot(g.x, g.y) || 1;
    // Measured along gravity (sideways in the river, plan 10).
    const along = (p: Vec2) => (p.x * g.x + p.y * g.y) / glen;
    if (body.state === 'ATTACHED' && this.attachedCollider) {
      this.knockedOff = false;
      this.washedS = null;
      this.physics.streamsOff = false;
      this.lastSeat = { ...body.position };
      // An animal's back is no place to be put back on (it swims away): the last rock counts.
      if (this.reef?.rides.some((r) => r.collider === this.attachedCollider)) return false;
      const a = GameplayRuntime.anchorOf(this.attachedCollider);
      this.lastHold = {
        collider: this.attachedCollider,
        dx: body.position.x - a.x,
        dy: body.position.y - a.y,
        normal: { ...body.surfaceNormal },
        x: body.position.x,
        y: body.position.y,
      };
      return false;
    }
    const hold = this.lastHold;
    if (!hold) return false;
    const side = this.sideways;
    const band = bands.find((b) => !!b.side === side && hold.y >= b.top && hold.y <= b.bottom);
    if (!band) return false;
    // The fall counts from the last thing clung to, an animal included.
    const fallen = band.deep !== undefined ? along(body.position) >= band.deep : along(body.position) - Math.min(along(this.lastSeat ?? hold), along(hold)) >= band.fall;
    if (!fallen && !(this.washedS !== null && this.washedS <= 0)) return false;
    this.washedS = null;
    this.physics.streamsOff = false;
    const back = band.restartAt;
    const a = !back && hold.collider.enabled ? GameplayRuntime.anchorOf(hold.collider) : null;
    const point = back ? { x: back.x, y: back.y } : a ? { x: a.x + hold.dx, y: a.y + hold.dy } : { ...this.checkpoints.current.spawn };
    const normal = back ? back.normal : hold.normal;
    const player = this.player;
    this.bitten = false;
    // Thrown off an animal: the hit has already cost the heart.
    if ((this.options.abyssFallCostsHp ?? true) && !player.godMode && !this.knockedOff) {
      player.hp -= 1;
      player.stats.hits++;
    }
    player.body.position.x = point.x;
    player.body.position.y = point.y;
    player.body.velocity.x = 0;
    player.body.velocity.y = 0;
    player.body.surfaceNormal = { ...normal };
    player.body.state = 'ATTACHED';
    player.body.canAttach = false;
    // Back on solid rock: clinging refills the ink again (the last hold may have been a river jelly, which gives none).
    player.onAttached();
    if (back) {
      // Back on the shelf the river starts from: find what the hero now clings to.
      const probe = { x: point.x - normal.x * 3, y: point.y - normal.y * 3 };
      const hit = this.physics.findDeepestSolidContact(probe, C.PLAYER_PHYSICS_R);
      this.attachedCollider = hit && hit.collider.surface === 'SAFE_STICKY' ? hit.collider : null;
      this.lastHold = null;
    } else this.attachedCollider = a ? hold.collider : null;
    this.events.abyssFall?.();
    return true;
  }

  /** The mast leans, holds, then the whole wreck topples; a hero hanging on it rides along (turned with it). */
  private updateMast(dt: number): void {
    const mast = this.mast;
    if (!mast) return;
    const body = this.player.body;
    const event = mast.update(dt);
    if (mast.owns(this.attachedCollider)) {
      const d = mast.carry(body.position);
      body.position.x += d.x;
      body.position.y += d.y;
      // The face it clings to turns with the mast.
      const a = mast.turned;
      const n = body.surfaceNormal;
      const nx = n.x * Math.cos(a) - n.y * Math.sin(a);
      const ny = n.x * Math.sin(a) + n.y * Math.cos(a);
      n.x = nx;
      n.y = ny;
    }
    if (this.rescue?.update(dt) === 'ready') this.events.probeReady?.();
    if (event === 'strike') {
      this.events.mastStrike?.();
      this.script?.signal('mastStrike');
    } else if (event === 'topple') {
      this.events.mastTopple?.();
      this.script?.signal('mastTopple');
    } else if (event === 'down') {
      // Everyone still on the wreck is crushed under it.
      this.fail('crushed');
      return;
    }
    // Once it leans there is no way back down: a fall far below the last hold (a missed jump to
    // the probe) loses the run.
    if (mast.state === 'standing') {
      this.mastHoldY = null;
    } else if (body.state === 'ATTACHED') {
      this.mastHoldY = body.position.y;
    } else if (this.mastHoldY !== null && body.position.y - this.mastHoldY > (mast.def.failFall ?? 360)) {
      this.fail('crushed');
    }
  }

  /** The hero rides the probe (they landed on it): the mast goes on toppling behind them. */
  private updateRescue(dt: number): void {
    const ride = this.rescue!;
    const body = this.player.body;
    ride.update(dt);
    this.mast?.update(dt);
    // The world goes on (the darkness eases, the lights breathe) while the probe carries the hero.
    this.trench?.update(dt, dt, body.position);
    body.position.x = ride.hero.x;
    body.position.y = ride.hero.y;
    body.velocity.x = ride.heroVelocity.x;
    body.velocity.y = ride.heroVelocity.y;
    body.canAttach = false;
    this.attachedCollider = null;
    // Sitting on its back, like on a floor.
    body.state = 'ATTACHED';
    body.surfaceNormal.x = ride.heroNormal.x;
    body.surfaceNormal.y = ride.heroNormal.y;
  }

  /** Cracking floors (standing on one, left behind, or a quake) and the wreck's quakes. */
  private updateWreck(dt: number): void {
    const body = this.player.body;
    for (const floor of this.crumbles) {
      if (body.state === 'ATTACHED' && this.attachedCollider === floor.collider && floor.stand()) {
        this.events.crumbleCracked?.(floor);
      }
      if (this.attachedCollider !== floor.collider && floor.leftBehind(body.position.y)) this.events.crumbleCracked?.(floor);
      if (!floor.update(dt)) continue;
      this.events.crumbleFell?.(floor);
      this.script?.signal(`crumble:${floor.collider.id}`);
      if (this.attachedCollider === floor.collider) {
        body.state = 'SWIMMING';
        body.canAttach = false;
        body.velocity.x = 0;
        body.velocity.y = C.MIN_IMPULSE * 0.3;
        this.attachedCollider = null;
      }
    }
    // The wreck waits out cutscenes (and the wait for the phone to be turned): no clock, no strikes.
    if (this.controlsLocked) return;
    const collapse = this.updateCollapse(dt);
    if (!this.quakes?.update(dt)) return;
    // A strike: what is near the hero reacts (floors crack, scrap drops, tables slide). The further
    // the wreck has come apart, the further a strike reaches.
    const y = body.position.y;
    const range = this.quakes.def.range * (1 + 0.6 * collapse);
    const near = (top: number, bottom: number) => bottom >= y - range && top <= y + range;
    for (const floor of this.crumbles) {
      const s = floor.collider.shape;
      const top = s.kind === 'rect' ? s.y : s.kind === 'capsule' ? Math.min(s.ay, s.by) : s.y;
      if (!near(top - 20, top + 20)) continue;
      const whole = floor.state === 'whole';
      floor.shake();
      if (whole && floor.state === 'cracking') this.events.crumbleCracked?.(floor);
    }
    for (const rock of this.trench?.rocks ?? []) if (rock.def.onQuake && near(rock.lane.top, rock.lane.bottom)) rock.trigger();
    for (const jet of this.jets) {
      const { y: jy } = jet.zone.origin;
      if (jet.def.quake && near(jy, jy) && jet.burst()) this.events.pipeBurst?.(jet);
    }
    for (const platform of this.platforms) {
      if (platform.def.quake && near(platform.shape.y - 40, platform.shape.y + 40)) platform.start();
    }
    this.events.quake?.();
    this.script?.signal('quake');
  }

  /**
   * The hidden collapse clock (plan 11): strikes come faster as it runs, the hull groans at set
   * points (scrap near the hero falls), and when it is up the light goes out and the run is lost.
   * Returns the progress (0..1) for the strikes' reach.
   */
  private updateCollapse(dt: number): number {
    const c = this.collapse;
    if (!c || this.finished || this.failTimer > 0) return c?.progress ?? 0;
    const event = c.update(dt);
    if (this.quakes) this.quakes.pace = c.active ? 1 + 1.3 * c.progress : 1;
    const y = this.player.body.position.y;
    if (event === 'groan') {
      for (const rock of this.trench?.rocks ?? []) if (rock.def.onQuake && Math.abs(rock.def.y - y) < 900) rock.trigger();
      this.events.collapse?.('groan');
    } else if (event === 'caveIn') {
      this.trench?.setDarkness(1, CAVE_IN_S * 0.9);
      // The whole screen goes black, not only the darkness around the hero (the restart clears it).
      this.events.scriptAction?.({ type: 'fade', duration: CAVE_IN_S * 0.85 }, false);
      this.events.collapse?.('caveIn');
    } else if (event === 'collapsed') {
      this.fail('collapsed');
    }
    return c.progress;
  }

  /** Secrets are picked up like shrimps, once per run. */
  private updateSecrets(): void {
    const p = this.player.body.position;
    for (const s of this.level.secrets ?? []) {
      if (this.secretsFound.has(s.id)) continue;
      if ((p.x - s.x) ** 2 + (p.y - s.y) ** 2 > (C.PLAYER_PICKUP_R + 12) ** 2) continue;
      this.secretsFound.add(s.id);
      this.events.secret?.(s.id);
    }
  }

  /** A conveyor belt carries the attached player along its face; past the end they slide off. */
  private updateConveyor(dt: number): void {
    const body = this.player.body;
    const belt = this.attachedCollider;
    const speed = belt ? this.conveyors.get(belt) : undefined;
    if (!belt || speed === undefined || body.state !== 'ATTACHED') return;
    const n = body.surfaceNormal;
    const tx = -n.y;
    const ty = n.x;
    body.position.x += tx * speed * dt;
    body.position.y += ty * speed * dt;
    const r = belt.shape as RectShape;
    const along = Math.abs(tx) > Math.abs(ty) ? body.position.x : body.position.y;
    const [lo, hi] = Math.abs(tx) > Math.abs(ty) ? [r.x, r.x + r.w] : [r.y, r.y + r.h];
    if (along >= lo && along <= hi) return;
    body.state = 'SWIMMING';
    body.canAttach = false;
    body.velocity.x = tx * speed;
    body.velocity.y = ty * speed;
    this.attachedCollider = null;
  }

  /** A hard bounce off breakable glass cracks it; the second one breaks it (events: `glassBroken`). */
  private hitGlass(contact: ContactEvent): void {
    const glass = this.breakables.find((g) => g.collider === contact.collider);
    if (!glass) return;
    const before = glass.hits;
    const broke = glass.registerHit(contact.impactSpeed);
    if (broke) {
      this.events.glassBroken?.(glass);
      if (glass.def.id) this.script?.signal(`glass:${glass.def.id}`);
    }
    else if (glass.hits > before) this.events.glassCracked?.(glass);
  }

  /**
   * Cyclic bulkheads: closed while active or recovering. A slab closing on the player pushes them
   * out to the nearer side of it (a short shove, never a crush or a hit).
   */
  private updateCyclicDoors(dt: number): void {
    const body = this.player.body;
    for (const door of this.cyclicDoors) {
      door.timeline.update(dt);
      const closed = door.timeline.phase === 'active' || door.timeline.phase === 'recover';
      if (closed === door.collider.enabled) continue;
      door.collider.enabled = closed;
      if (!closed) continue;
      const r = door.collider.shape as RectShape;
      const R = body.radius;
      const p = body.position;
      if (p.x + R <= r.x || p.x - R >= r.x + r.w || p.y + R <= r.y || p.y - R >= r.y + r.h) continue;
      const up = p.y - (r.y - R);
      const down = r.y + r.h + R - p.y;
      const dir = up <= down ? -1 : 1;
      p.y = dir < 0 ? r.y - R - 0.5 : r.y + r.h + R + 0.5;
      if (this.attachedCollider === door.collider || body.state === 'ATTACHED') {
        body.state = 'SWIMMING';
        body.canAttach = false;
        this.attachedCollider = null;
      }
      body.velocity.x *= 0.3;
      body.velocity.y = dir * C.MIN_IMPULSE * 0.4;
    }
  }

  /** The platform or conveyor a spawn point rests on (the player then rides it), if any. */
  private platformUnder(spawn: Vec2): Collider | null {
    const feet = spawn.y + C.PLAYER_PHYSICS_R;
    for (const p of this.platforms) {
      const s = p.shape;
      if (spawn.x >= s.x && spawn.x <= s.x + s.w && Math.abs(feet - s.y) <= 4) return p.collider;
    }
    for (const belt of this.conveyors.keys()) {
      const s = belt.shape as RectShape;
      if (spawn.x >= s.x && spawn.x <= s.x + s.w && Math.abs(feet - s.y) <= 4) return belt;
    }
    return null;
  }

  /** Starts a lift by its id (script action); returns whether a lift was found. */
  public startPlatform(id: string): boolean {
    const platform = this.platforms.find((p) => p.id === id);
    if (!platform) return false;
    platform.start();
    return true;
  }

  /** Shorts a group sensor: its nets retract for good and its currents stop (until a restart). */
  public tripSensor(sensor: GroupSensor): void {
    if (!sensor.trip()) return;
    this.offlineGroups.add(sensor.group);
    for (const net of this.nets) if (net.def.group === sensor.group) net.shutDown();
    this.events.sensorTripped?.(sensor);
    this.script?.signal(`sensor:${sensor.group}`);
  }

  public isGroupOffline(group: string): boolean {
    return this.offlineGroups.has(group);
  }

  /** Ink clouds age; a cloud touching a net sensor blinds it (§3.4). */
  private updateInkAndNets(dt: number): void {
    for (const cloud of this.inkClouds) cloud.update(dt);
    for (let i = this.inkClouds.length - 1; i >= 0; i--) {
      if (!this.inkClouds[i].alive) this.inkClouds.splice(i, 1);
    }
    for (const sensor of this.sensors) {
      if (sensor.tripped) continue;
      if (this.inkClouds.some((cloud) => cloud.touchesCircle(sensor.pos, L.GROUP_SENSOR_RADIUS))) this.tripSensor(sensor);
    }
    for (const net of this.nets) {
      if (net.sensorPosition && !net.blinded) {
        const sensor = net.sensorPosition;
        if (this.inkClouds.some((cloud) => cloud.touchesCircle(sensor, L.SENSOR_RADIUS))) {
          net.blind();
          this.events.netBlinded?.(net);
        }
      }
      net.update(dt);
    }
  }

  /** Bulkhead chase in REAL time (immune to aim slow-motion). Returns true when it caught the player. */
  private updateChase(realDt: number): boolean {
    const chase = this.chase;
    if (!chase || this.finished) {
      chase?.stop();
      return false;
    }
    const result = chase.update(realDt, this.player.body.position.y, this.player.body.state === 'ATTACHED');
    if (result === 'halted') this.events.chaseHalted?.();
    else if (result === 'started') this.events.chaseStarted?.();
    else if (result === 'stopped') this.events.chaseStopped?.();
    else if (result === 'caught') {
      chase.stop();
      this.fail('caught');
      return true;
    }
    return false;
  }

  /** Back to the level's initial state, then replay the script up to the restart point. */
  private resetScript(spawnY: number, intro: boolean): void {
    this.controlsLocked = false;
    this.scriptedFlightX = null;
    this.homeFlight = null;
    this.timer = null;
    this.blackout = false;
    this.station.reset();
    for (const door of this.level.doors ?? []) this.doors.get(door.id)!.enabled = !door.open;
    for (const door of this.cyclicDoors) door.collider.enabled = door.timeline.phase === 'active' || door.timeline.phase === 'recover';
    if (!this.script) return;
    this.events.scriptReset?.();
    this.script.resetTo(spawnY, intro);
  }

  /** Applies the simulation side of a script action and forwards it to the scene. */
  private applyScript(action: ScriptAction, instant: boolean): void {
    switch (action.type) {
      case 'station':
        this.station.set(action.state, action.panel);
        break;
      case 'blackout':
        this.blackout = action.on;
        break;
      case 'door': {
        const collider = this.doors.get(action.id);
        // Cyclic bulkheads run on their own: the script never moves them.
        if (collider && !this.cyclicDoors.some((d) => d.id === action.id)) collider.enabled = !action.open;
        break;
      }
      case 'platform': {
        const platform = this.platforms.find((p) => p.id === action.id);
        if (platform) {
          if (instant) platform.finishRide();
          else platform.start();
        }
        break;
      }
      case 'armChase':
        this.chase?.arm();
        break;
      case 'darkness':
        this.trench?.setDarkness(action.to, instant ? 0 : action.duration);
        break;
      case 'aura':
        this.trench?.setAura(action.from, instant ? 0 : action.duration);
        break;
      case 'morayWake':
        this.reef?.wake(action.id);
        break;
      case 'morayLeave':
        this.reef?.leave(action.id);
        break;
      case 'stream':
        this.reef?.setStream(action.id, action.on);
        break;
      case 'collapse':
        // Replayed on a restart too: the stretch starts with its whole time again.
        if (!this.collapse) break;
        if (action.seconds > 0) this.collapse.start(action.seconds);
        else this.collapse.stop();
        break;
      case 'quakes':
        if (!this.quakes) break;
        if (!action.on) this.quakes.stop();
        else this.quakes.start(!instant && !!action.now);
        break;
      case 'gravity': {
        if (action.side) this.physics.setGravityDir(1, 0);
        else this.physics.setGravityDir(0, 1);
        // Without `drop` the hero holds on to their shelf while gravity turns, so nothing moves; with it
        // they let go and fall onto the shelf that is now under them.
        const body = this.player.body;
        if (action.drop && !instant) {
          body.velocity.x = 0;
          body.velocity.y = 0;
          if (body.state === 'ATTACHED') {
            body.state = 'SWIMMING';
            this.player.reattachCooldown = 0;
            this.attachedCollider = null;
          }
        }
        break;
      }
      case 'catch': {
        // Only before the world has turned (a skipped river gate); never on a restart.
        if (instant || this.sideways || this.viewTurned) break;
        const body = this.player.body;
        body.position.x = action.pos.x;
        body.position.y = action.pos.y;
        body.velocity.x = 0;
        body.velocity.y = 0;
        body.state = 'ATTACHED';
        body.canAttach = true;
        body.surfaceNormal.x = action.normal.x;
        body.surfaceNormal.y = action.normal.y;
        this.player.reattachCooldown = 0;
        const probe = { x: action.pos.x - action.normal.x * 3, y: action.pos.y - action.normal.y * 3 };
        const hit = this.physics.findDeepestSolidContact(probe, C.PLAYER_PHYSICS_R);
        this.attachedCollider = hit && hit.collider.surface === 'SAFE_STICKY' ? hit.collider : null;
        break;
      }
      case 'turnView':
        this.viewTurned = action.on;
        break;
      case 'mast':
        if (!instant) this.mast?.start();
        break;
      case 'rescue':
        // The probe comes in (never replayed after a restart: the mast starts again anyway).
        if (!instant) this.rescue?.arrive();
        break;
      case 'timer':
        if (instant || action.seconds <= 0) this.timer = null;
        else {
          // Easy (slower hazards) gets more time, Hard less.
          const total = action.seconds / Math.max(0.5, this.options.hazardSpeedMultiplier);
          this.timer = { left: total, total };
        }
        break;
      case 'beat':
        if (!instant) this.options.time.beat(action.scale, action.duration);
        break;
      case 'controls':
        this.controlsLocked = action.locked;
        if (action.locked) this.pendingRelease = null;
        break;
      case 'homecoming':
        if (!instant) {
          const { position: from, velocity } = this.player.body;
          // The flight takes over at the hero's own speed.
          const start = (Math.hypot(velocity.x, velocity.y) * action.duration) / (2 * Math.hypot(action.over.x - from.x, action.over.y - from.y));
          this.homeFlight = { from: { ...from }, over: action.over, to: action.to, duration: action.duration, t: 0, start: Math.min(2, start) };
        }
        break;
      case 'launchPlayer': {
        const body = this.player.body;
        body.state = 'SWIMMING';
        body.canAttach = false;
        body.velocity.x = 0;
        body.velocity.y = -action.speed;
        this.scriptedFlightX = action.towardX;
        break;
      }
      default:
        break;
    }
    this.events.scriptAction?.(action, instant);
    if (action.type === 'complete') {
      this.paused = true;
      this.events.complete?.();
    }
  }

  /** The hero follows the curve home, slowing down, and settles like on a floor. */
  private updateHomeFlight(flight: NonNullable<GameplayRuntime['homeFlight']>, dt: number): void {
    const body = this.player.body;
    this.trench?.update(dt, dt, body.position);
    this.player.update(dt);
    flight.t += dt;
    const u = Math.min(1, flight.t / flight.duration);
    const k = flight.start * u + (3 - 2 * flight.start) * u * u + (flight.start - 2) * u ** 3;
    const at = (axis: 'x' | 'y') => (1 - k) ** 2 * flight.from[axis] + 2 * (1 - k) * k * flight.over[axis] + k ** 2 * flight.to[axis];
    const { x, y } = body.position;
    body.position.x = at('x');
    body.position.y = at('y');
    this.attachedCollider = null;
    if (u >= 1) {
      body.velocity.x = body.velocity.y = 0;
      body.state = 'ATTACHED';
      body.surfaceNormal.x = 0;
      body.surfaceNormal.y = -1;
    } else if (dt > 0) {
      body.velocity.x = (body.position.x - x) / dt;
      body.velocity.y = (body.position.y - y) / dt;
      body.state = 'SWIMMING';
    }
  }

  /** Keeps the finale flight free (no attaching) and eases it toward the valve's centre. */
  private steerScriptedFlight(): void {
    const body = this.player.body;
    body.canAttach = false;
    if (body.state === 'ATTACHED') body.state = 'SWIMMING';
    body.velocity.x = (this.scriptedFlightX! - body.position.x) * 4;
  }

  /** The share of a swinging hook's speed a shot from it keeps (null when not on a hook). */
  private hookCarry(): Vec2 | null {
    if (this.player.body.state !== 'ATTACHED' || !this.attachedCollider) return null;
    const hook = this.hooks.find((h) => h.collider === this.attachedCollider);
    if (!hook) return null;
    return { x: hook.velocity.x * T.HOOK_CARRY, y: hook.velocity.y * T.HOOK_CARRY };
  }

  /** The hero holding on to a valve wheel turns it; a fully turned wheel opens its hatch. */
  private updateValves(dt: number): void {
    const body = this.player.body;
    if (body.state !== 'ATTACHED') return;
    const valve = this.valves.find((v) => v.collider === this.attachedCollider);
    if (!valve || !valve.turn(dt)) return;
    this.applyScript({ type: 'door', id: valve.def.door, open: true }, false);
    this.latchedValves.add(valve.def.id);
    this.events.valveOpened?.(valve);
    this.script?.signal(`valve:${valve.def.id}`);
  }

  /** After a restart above a hatch, its valve counts as turned and the hatch stays open. */
  private reopenPassedHatches(spawnY: number): void {
    for (const valve of this.valves) {
      const door = (this.level.doors ?? []).find((d) => d.id === valve.def.door);
      if (!door || door.shape.y <= spawnY) continue;
      valve.open();
      this.applyScript({ type: 'door', id: valve.def.door, open: true }, true);
    }
  }

  /** The script countdown runs in real time; when it runs out the run fails. */
  private updateTimer(realDt: number): boolean {
    const timer = this.timer;
    if (!timer || this.finished) return false;
    timer.left -= realDt;
    if (timer.left > 0) return false;
    this.timer = null;
    this.fail('timeout');
    return true;
  }

  private inNoDownwardZone(y: number): boolean {
    return (this.level.noDownwardKnockback ?? []).some((z) => y <= z.bottom && y >= z.top);
  }

  private applyRelease(pull: Vec2): void {
    const carry = this.hookCarry();
    const outcome = this.player.tryLaunch(pull, this.options.getMaxDrag());
    if (outcome.kind === 'launch') {
      if (carry) {
        this.player.body.velocity.x += carry.x;
        this.player.body.velocity.y += carry.y;
      }
      this.inkClouds.push(new InkCloud(this.player.body.position, outcome.direction));
      this.trench?.onLaunch(this.player.body.position);
      this.reef?.onLaunch(this.player.body.position);
      this.physics.launched();
      for (const shoal of this.shoals) shoal.flash(this.player.body.position, T.INK_FLASH_RADIUS);
      this.events.launch?.(outcome);
    } else if (outcome.kind === 'no-ink') {
      // Throttle the feedback when the player keeps tapping with an empty tank.
      if (this.runTime - this.lastNoInkAt < 0.3 && this.lastNoInkAt >= 0) return;
      this.lastNoInkAt = this.runTime;
      this.events.noInk?.();
    }
  }

  /** The hero landed on the probe's back: it takes them away from the wreck. */
  private boardProbe(): void {
    const ride = this.rescue!;
    ride.board(this.player.body.position);
    this.mastHoldY = null;
    this.events.probeBoarded?.();
    this.script?.signal('boarded');
  }

  private onAttached(contact: ContactEvent): void {
    this.attachedCollider = contact.collider;
    // A giant jellyfish's bell refills the ink (the river's do not: landing there is no rest);
    // a node of the living ladder lights it up.
    if (this.giantJellies.some((j) => j.cap === contact.collider && !j.def.side)) this.player.ink = C.INK_MAX;
    for (const s of this.siphonophores) s.touch(contact.collider);
    this.player.onAttached(this.giantJellies.some((j) => j.cap === contact.collider && j.def.side));
    this.events.attached?.(contact);
    if (contact.collider === this.finishCollider && !this.finished) {
      this.finished = true;
      this.events.finish?.();
      this.script?.signal('finish');
    }
  }

  private onHit(collider: Collider): void {
    this.options.time.triggerHitstop(C.HITSTOP_S);
    this.chase?.onPlayerHit();
    this.bitten = !!this.reef?.jaws(collider, this.player.body.position);
    // A jellyfish sting also slows the hero for a moment (weaker shots and a lower top speed).
    if (collider.tag === 'sting') this.stingLeft = T.JELLY_SLOW_S;
    this.events.hit?.(collider);
  }

  private updateSection(force = false): void {
    const y = this.player.body.position.y;
    const index = this.level.sections.findIndex((s) => y <= s.bottom && y > s.top);
    if (index >= 0 && (force || index !== this.sectionIndex)) {
      this.sectionIndex = index;
      this.events.section?.(index);
    }
  }
}
