import { BubbleJet } from '../hazards/BubbleJet';
import { NetArm } from '../hazards/NetArm';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { PhysicsWorld } from '../../physics/PhysicsWorld';
import { launchSpeed } from '../../physics/slingshot';
import { BubbleZone } from '../reef/BubbleZone';
import { ClamCatapult } from '../reef/ClamCatapult';
import { streamZone } from '../reef/streams';
import type { PhysicsBody, Vec2 } from '../../physics/types';
import type { DoorDef, LevelDef, SolidDef } from '../level/LevelDef';
import { LevelScript } from '../script/LevelScript';

/**
 * Route checker for level data ("no dead ends", "beatable without shrimps").
 *
 * A bot explores the level with real physics, shooting only from ATTACHED positions (full ink
 * after every attach, no mid-water shots, no shrimps): from each attach point it tries a fan of
 * launch directions and powers and records where it attaches next. Only robust shots count: the
 * same shot aimed slightly off must land on the same spot. A section counts as passable when the
 * bot gets from its spawn to an attach point above its top (or onto the finish platform in the last
 * section). `stretchBetween` checks a part of a level between two checkpoints instead.
 *
 * Unknown to the bot (leave such places out): sideways gravity, valve wheels, hooks, floating
 * crates and living platforms, crumbling floors, glass that has to be broken.
 *
 * Moving platforms (plan 05): each platform stands as a static solid at both ends of its track.
 * Attaching to one adds a "ride" edge to the same spot at the other end (a shuttle rides both
 * ways, a lift only from its start to its end); the replay then waits for the platform to be at
 * the planned end before shooting at it, and rides it instead of shooting.
 *
 * Simplifications, all of them conservative except the last: timed hazards (nets, wires, clamps)
 * are left out (net housings stay, they are static), pulsed jets are off, constant jets are on,
 * static HAZARD solids end a trajectory. Hazard timing is checked afterwards by `replayRoute`,
 * which plays the found route in the real runtime and waits for safe moments.
 */

export interface ReachOptions {
  /** Number of launch directions tried around the full circle. */
  angles?: number;
  /** Launch powers tried (0..1). */
  powers?: number[];
  /** Longest simulated flight per shot. */
  maxFlightS?: number;
  /** Attach points closer than this are merged into one search node. */
  cell?: number;
  /** Safety cap on explored nodes. */
  maxNodes?: number;
}

export interface ReachNode {
  position: Vec2;
  normal: Vec2;
  /** The shot that reached this node from the previous one (direction and power). */
  shot?: { direction: Vec2; power: number };
  /** Index into `level.platforms` when this attach point is on a moving platform. */
  platform?: number;
  /** Reached by riding platform `platform` from the previous node (no shot). */
  ride?: boolean;
}

export interface ReachResult {
  passable: boolean;
  /** Attach points found (search nodes). */
  explored: number;
  /** Highest attach point reached (smallest y). */
  highestY: number;
  /** Attach points from the spawn to the goal (when passable). */
  path: ReachNode[];
}

const DEFAULTS: Required<ReachOptions> = {
  angles: 40,
  powers: [1, 0.7, 0.4],
  maxFlightS: 2.6,
  cell: 22,
  maxNodes: 1500,
};

/** Doors closed when the player restarts at `spawnY` (the script's state replayed up to there). */
export function closedDoorsAt(level: LevelDef, spawnY: number): DoorDef[] {
  // Each door as the player finds it on arrival: the script triggers passed between the spawn and
  // the door's bottom have already run (an airlock opens before you reach its upper door).
  // Cyclic bulkheads count as open: the replay waits for them like for any timed hazard.
  return (level.doors ?? []).filter((d) => !d.cycle && !doorOpenAfter(level, d, Math.min(spawnY, d.shape.y + d.shape.h)));
}

function doorOpenAfter(level: LevelDef, door: DoorDef, y: number): boolean {
  let open = Boolean(door.open);
  new LevelScript(level.script ?? [], (action) => {
    if (action.type === 'door' && action.id === door.id) open = action.open;
  }).resetTo(y, false);
  return open;
}

/** Physics world of the level between two heights: static solids, closed doors and constant jets. */
function routeWorld(level: LevelDef, top: number, bottom: number, spawnY: number): { world: PhysicsWorld; finishId: string | null } {
  const world = new PhysicsWorld();
  let finishId: string | null = null;
  [...level.solids, ...closedDoorsAt(level, spawnY)].forEach((s: SolidDef, i) => {
    const shape = s.shape;
    if (shape.kind === 'rect' && (shape.y > bottom || shape.y + shape.h < top)) return;
    const id = `s${i}`;
    if (shape === level.finish) finishId = id;
    world.addCollider({
      id,
      shape,
      surface: s.surface,
      enabled: true,
      bounceSpeed: s.bounceSpeed,
      bounceDirection: s.bounceDirection,
    });
  });
  // Breakable glass counts as intact glass (the conservative case: a route never needs it broken).
  (level.breakables ?? []).forEach((g, i) => {
    const s = g.shape;
    if (s.y > bottom || s.y + s.h < top) return;
    world.addCollider({ id: `glass-${i}`, shape: s, surface: 'NON_STICKY', enabled: true });
  });
  // Moving platforms: a static solid at each end of the track (see the module comment).
  (level.platforms ?? []).forEach((p, i) => {
    for (const [end, at] of [['a', p.from], ['b', p.to]] as const) {
      if (at.y > bottom || at.y + p.h < top) continue;
      world.addCollider({ id: `plat-${i}-${end}`, shape: { kind: 'rect', x: at.x, y: at.y, w: p.w, h: p.h }, surface: p.surface ?? 'SAFE_STICKY', enabled: true });
    }
  });
  // Net housings are static solids on the walls.
  (level.nets ?? []).forEach((def, i) => {
    if (def.y > bottom || def.y < top) return;
    world.addCollider({ ...new NetArm(`net-${i}`, def).housing });
  });
  // Directional currents (machine-driven ones as if their machines run: the worst case).
  for (const zone of level.zones) {
    if (zone.kind !== 'directional') continue;
    const r = zone.rect;
    if (r.y > bottom || r.y + r.h < top) continue;
    world.addForceZone({
      kind: 'directional',
      id: `zone-${world.forceZones.length}`,
      force: zone.force,
      contains: (p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h,
    });
  }
  // Level 3's waters: bubbles pull up, streams carry (those there from the start). A clam is a plain hold.
  (level.bubbles ?? []).forEach((def, i) => {
    if (!def.off) world.addForceZone(new BubbleZone(`bubbles-${i}`, def).force);
  });
  (level.streams ?? []).forEach((def, i) => {
    if (!def.off) world.addForceZone(streamZone(`stream-${i}`, def));
  });
  (level.clams ?? []).forEach((def, i) => world.addCollider(new ClamCatapult(`clam-${i}`, def).collider));
  (level.jets ?? []).forEach((def, i) => {
    if (def.pulse) return;
    const jet = new BubbleJet(`jet-${i}`, def);
    jet.update(0);
    world.addForceZone(jet.zone);
  });
  return { world, finishId };
}

function makeBody(position: Vec2, velocity: Vec2): PhysicsBody {
  return {
    position: { ...position },
    velocity: { ...velocity },
    mass: 1,
    radius: C.PLAYER_PHYSICS_R,
    state: 'SWIMMING',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
    impulseMultiplier: 1,
    canAttach: false,
  };
}

/**
 * Simulates one shot. Returns the attach point, or null when the flight ends elsewhere
 * (timeout, falling out, touching a static hazard).
 */
function fly(
  world: PhysicsWorld,
  from: Vec2,
  velocity: Vec2,
  maxFlightS: number,
  fallLimitY: number,
): { node: ReachNode; colliderId: string } | null {
  const body = makeBody(from, velocity);
  world.launched();
  const steps = Math.ceil(maxFlightS / C.FIXED_DT);
  for (let i = 0; i < steps; i++) {
    // Same timing as Player: the cooldown ticks before the physics step.
    if (!body.canAttach && (i + 1) * C.FIXED_DT >= C.REATTACH_COOLDOWN_S) body.canAttach = true;
    const result = world.step(body, C.FIXED_DT);
    if (world.findHazardOverlap(body.position, C.PLAYER_HURTBOX_R)) return null;
    if (result.attached) {
      return {
        node: { position: { ...body.position }, normal: { ...body.surfaceNormal } },
        colliderId: result.attached.collider.id,
      };
    }
    if (body.position.y > fallLimitY) return null;
  }
  return null;
}

/** Aim error a real player makes (rad); a shot counts only if it survives it. */
const AIM_JITTER = 0.012;

/** The same shot aimed slightly off to both sides lands on the same spot (no corner grazing). */
function robust(
  world: PhysicsWorld,
  from: ReachNode,
  angle: number,
  speed: number,
  landing: ReachNode,
  opts: Required<ReachOptions>,
  fallLimitY: number,
): boolean {
  for (const delta of [-AIM_JITTER, AIM_JITTER]) {
    const a = angle + delta;
    const hit = fly(world, from.position, { x: Math.cos(a) * speed, y: Math.sin(a) * speed }, opts.maxFlightS, fallLimitY);
    if (!hit) return false;
    const dx = hit.node.position.x - landing.position.x;
    const dy = hit.node.position.y - landing.position.y;
    if (Math.hypot(dx, dy) > opts.cell * 1.5) return false;
  }
  return true;
}

/** `plat-<index>-<a|b>` → which platform and which end of its track. */
function platformEnd(colliderId: string): { index: number; end: 'a' | 'b' } | null {
  const m = /^plat-(\d+)-([ab])$/.exec(colliderId);
  return m ? { index: Number(m[1]), end: m[2] as 'a' | 'b' } : null;
}

/** The level with one section reaching from checkpoint `from` to checkpoint `to` (section 0), for the bots. */
export function stretchBetween(level: LevelDef, from: string, to: string): LevelDef {
  const find = (id: string) => {
    const checkpoint = level.checkpoints.find((c) => c.id === id);
    if (!checkpoint) throw new Error(`no checkpoint "${id}"`);
    return checkpoint;
  };
  const { spawn, spawnNormal } = find(from);
  const top = find(to).activateY + 1;
  const stretch = { id: `${from}→${to}`, bottom: spawn.y + 40, top, spawn, spawnNormal };
  // A section above it, so that the stretch does not count as the last one (which ends on the finish).
  return { ...level, sections: [stretch, { ...stretch, id: 'above', bottom: top, top: top - 1 }] };
}

/** Checks that the bot can climb from a section's spawn past its top (see the module comment). */
export function checkSectionRoute(level: LevelDef, sectionIndex: number, options: ReachOptions = {}): ReachResult {
  const opts = { ...DEFAULTS, ...options };
  const section = level.sections[sectionIndex];
  const isLast = sectionIndex === level.sections.length - 1;
  // Include some geometry above the top (the next section's landing) and below the bottom.
  const { world, finishId } = routeWorld(level, section.top - 500, section.bottom + 400, section.spawn.y);
  const fallLimitY = section.bottom + 300;

  // The merge grid is laid out from the section's spawn, so lengthening the level below a section
  // (shifting it as a whole) cannot change which attach points the search merges.
  const originY = section.spawn.y;
  const key = (p: Vec2, n: Vec2) =>
    `${Math.round(p.x / opts.cell)},${Math.round((p.y - originY) / opts.cell)},${Math.round(n.x)},${Math.round(n.y)}`;
  const start: ReachNode = { position: { ...section.spawn }, normal: { ...section.spawnNormal } };
  const parent = new Map<string, string | null>();
  const nodes = new Map<string, ReachNode>();
  const startKey = key(start.position, start.normal);
  parent.set(startKey, null);
  nodes.set(startKey, start);
  const queue: string[] = [startKey];
  let highestY = start.position.y;
  let goalKey: string | null = null;

  const minSin = Math.sin((C.MIN_LAUNCH_ANGLE_FROM_WALL_DEG * Math.PI) / 180);

  search: while (queue.length > 0 && nodes.size < opts.maxNodes) {
    const currentKey = queue.shift()!;
    const current = nodes.get(currentKey)!;
    for (let a = 0; a < opts.angles; a++) {
      const angle = (a / opts.angles) * Math.PI * 2;
      const dir = { x: Math.cos(angle), y: Math.sin(angle) };
      if (dir.x * current.normal.x + dir.y * current.normal.y < minSin) continue;
      for (const power of opts.powers) {
        const speed = launchSpeed(power);
        const hit = fly(world, current.position, { x: dir.x * speed, y: dir.y * speed }, opts.maxFlightS, fallLimitY);
        if (!hit) continue;
        const onPlatform = platformEnd(hit.colliderId);
        // The platform under the bot is not at its other end any more: no landing back on it.
        if (onPlatform && onPlatform.index === current.platform) continue;
        const k = key(hit.node.position, hit.node.normal);
        if (parent.has(k)) continue;
        if (!robust(world, current, angle, speed, hit.node, opts, fallLimitY)) continue;
        parent.set(k, currentKey);
        nodes.set(k, { ...hit.node, shot: { direction: dir, power }, platform: onPlatform?.index });
        highestY = Math.min(highestY, hit.node.position.y);
        const reachedGoal = isLast ? hit.colliderId === finishId : hit.node.position.y < section.top;
        if (reachedGoal) {
          goalKey = k;
          break search;
        }
        queue.push(k);
        // Ride the platform to the other end of its track (a lift only forwards), standing on it.
        if (onPlatform && hit.node.normal.y < -0.5) {
          const def = level.platforms![onPlatform.index];
          if (def.kind === 'lift' && onPlatform.end === 'b') continue;
          const sign = onPlatform.end === 'a' ? 1 : -1;
          const ridden: ReachNode = {
            position: { x: hit.node.position.x + sign * (def.to.x - def.from.x), y: hit.node.position.y + sign * (def.to.y - def.from.y) },
            normal: { ...hit.node.normal },
            platform: onPlatform.index,
            ride: true,
          };
          const rk = key(ridden.position, ridden.normal);
          if (parent.has(rk)) continue;
          parent.set(rk, k);
          nodes.set(rk, ridden);
          highestY = Math.min(highestY, ridden.position.y);
          if (!isLast && ridden.position.y < section.top) {
            goalKey = rk;
            break search;
          }
          queue.push(rk);
        }
      }
    }
  }

  const path: ReachNode[] = [];
  for (let k = goalKey; k !== null; k = parent.get(k) ?? null) path.unshift(nodes.get(k)!);
  return { passable: goalKey !== null, explored: nodes.size, highestY, path };
}

/**
 * Re-aims from where the player really is: the robust shot (direction near `hint`) whose landing
 * is closest to `target`, or null when none lands within `tolerance`.
 */
export function aimAt(
  level: LevelDef,
  sectionIndex: number,
  from: ReachNode,
  target: Vec2,
  hint: { direction: Vec2; power: number },
  tolerance = 24,
): { direction: Vec2; power: number } | null {
  const opts = DEFAULTS;
  const section = level.sections[sectionIndex];
  const { world } = routeWorld(level, section.top - 500, section.bottom + 400, section.spawn.y);
  const fallLimitY = section.bottom + 300;
  const minSin = Math.sin((C.MIN_LAUNCH_ANGLE_FROM_WALL_DEG * Math.PI) / 180);
  const baseAngle = Math.atan2(hint.direction.y, hint.direction.x);
  let best: { direction: Vec2; power: number; d: number } | null = null;
  for (let da = -0.2; da <= 0.2001; da += 0.02) {
    const angle = baseAngle + da;
    const dir = { x: Math.cos(angle), y: Math.sin(angle) };
    if (dir.x * from.normal.x + dir.y * from.normal.y < minSin) continue;
    for (let dp = -0.15; dp <= 0.1501; dp += 0.05) {
      const power = Math.min(1, Math.max(0, hint.power + dp));
      const speed = launchSpeed(power);
      const hit = fly(world, from.position, { x: dir.x * speed, y: dir.y * speed }, opts.maxFlightS, fallLimitY);
      if (!hit) continue;
      const d = Math.hypot(hit.node.position.x - target.x, hit.node.position.y - target.y);
      if (d > tolerance || (best && d >= best.d)) continue;
      if (!robust(world, from, angle, speed, hit.node, opts, fallLimitY)) continue;
      best = { direction: dir, power, d };
    }
  }
  return best ? { direction: best.direction, power: best.power } : null;
}
