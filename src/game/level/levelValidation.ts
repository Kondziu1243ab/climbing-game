import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import { PhysicsWorld } from '../../physics/PhysicsWorld';
import type { PhysicsBody, Vec2 } from '../../physics/types';
import { validateDepthStops } from './depthMapping';
import { MIN_PLATFORM_DWELL_S } from '../hazards/MovingPlatform';
import type { LevelDef } from './LevelDef';

/** Physics world with only the level's static solids (no moving hazards). */
export function staticWorldFor(level: LevelDef): PhysicsWorld {
  const world = new PhysicsWorld();
  level.solids.forEach((s, i) =>
    world.addCollider({
      id: `s${i}`,
      shape: s.shape,
      surface: s.surface,
      enabled: true,
      bounceSpeed: s.bounceSpeed,
      bounceDirection: s.bounceDirection,
    }),
  );
  return world;
}

/**
 * Drops a body just off `spawn` (along `normal`, normally up) and reports whether it attaches
 * there, away from static hazards. A spawn on a side face (Level 2's river) falls toward it.
 */
export function spawnRests(world: PhysicsWorld, spawn: Vec2, normal: Vec2 = { x: 0, y: -1 }): string | null {
  const g = { ...world.gravity };
  world.setGravityDir(-normal.x, -normal.y);
  const result = dropOnto(world, spawn, normal);
  world.gravity.x = g.x;
  world.gravity.y = g.y;
  return result;
}

function dropOnto(world: PhysicsWorld, spawn: Vec2, normal: Vec2): string | null {
  const body: PhysicsBody = {
    position: { x: spawn.x + normal.x * 2, y: spawn.y + normal.y * 2 },
    velocity: { x: 0, y: 0 },
    mass: 1,
    radius: C.PLAYER_PHYSICS_R,
    state: 'SWIMMING',
    surfaceNormal: { x: 0, y: -1 },
    speedMultiplier: 1,
    impulseMultiplier: 1,
    canAttach: true,
  };
  for (let i = 0; i < 30 && body.state !== 'ATTACHED'; i++) world.step(body, C.FIXED_DT);
  if (body.state !== 'ATTACHED') return 'does not attach to a SAFE_STICKY surface';
  if (Math.abs(body.position.y - spawn.y) >= 1) return `settles at y=${body.position.y.toFixed(1)}, not ${spawn.y}`;
  if (world.findHazardOverlap(spawn, C.PLAYER_PICKUP_R)) return 'is next to a hazard';
  return null;
}

/** The static world plus every door that starts open and that the script closes at some point. */
function closedDoorsWorld(level: LevelDef, base: PhysicsWorld): PhysicsWorld {
  const closes = new Set<string>();
  for (const trigger of level.script ?? []) for (const step of trigger.steps) if (step.type === 'door' && !step.open) closes.add(step.id);
  const doors = (level.doors ?? []).filter((d) => d.open && closes.has(d.id));
  if (doors.length === 0) return base;
  const world = staticWorldFor(level);
  doors.forEach((d, i) => world.addCollider({ id: `d${i}`, shape: d.shape, surface: d.surface, enabled: true }));
  return world;
}

/**
 * Structural checks for level data. Returns human-readable problems (empty when valid).
 * Level-specific design rules (e.g. clamp gaps, blackout fairness) live in each level's tests.
 */
export function validateLevel(level: LevelDef): string[] {
  const problems: string[] = [];
  const world = staticWorldFor(level);

  problems.push(...validateDepthStops(level.depth).map((p) => `depth: ${p}`));

  level.sections.forEach((section, i) => {
    if (!(section.top < section.bottom)) problems.push(`section ${section.id}: top must be above bottom`);
    const next = level.sections[i + 1];
    if (next && next.bottom !== section.top) problems.push(`section ${section.id}: next section must start at its top`);
    if (!(section.spawn.y <= section.bottom && section.spawn.y > section.top)) {
      problems.push(`section ${section.id}: spawn outside the section`);
    }
    const rest = spawnRests(world, section.spawn, section.spawnNormal);
    if (rest) problems.push(`section ${section.id}: spawn ${rest}`);
  });

  if (level.checkpoints.length === 0) problems.push('no checkpoints');
  level.checkpoints.forEach((cp, i) => {
    const prev = level.checkpoints[i - 1];
    if (prev && !(cp.activateY < prev.activateY)) problems.push(`checkpoint ${cp.id}: must activate above the previous one`);
    if (cp.spawn.y > cp.activateY) problems.push(`checkpoint ${cp.id}: spawn below its activation line`);
    // A checkpoint may rest on a door the script has closed by then (Level 2's landing shelf).
    const rest = spawnRests(closedDoorsWorld(level, world), cp.spawn, cp.spawnNormal);
    if (rest) problems.push(`checkpoint ${cp.id}: spawn ${rest}`);
  });

  const doors = level.doors ?? [];
  if (level.finish && !level.solids.some((s) => s.shape === level.finish) && !doors.some((d) => d.shape === level.finish)) {
    problems.push('finish shape is not one of the solids or doors');
  }
  const doorIds = new Set<string>();
  for (const door of doors) {
    if (doorIds.has(door.id)) problems.push(`door ${door.id}: duplicate id`);
    doorIds.add(door.id);
  }
  for (const trigger of level.script ?? []) {
    for (const step of trigger.steps) {
      if (step.type === 'door' && !doorIds.has(step.id)) problems.push(`script ${trigger.id}: unknown door ${step.id}`);
      if (step.type === 'platform' && !(level.platforms ?? []).some((p) => p.id === step.id && (p.kind === 'lift' || p.idle))) {
        problems.push(`script ${trigger.id}: unknown lift ${step.id}`);
      }
      if (step.type === 'armChase' && !level.chase?.requiresArm) problems.push(`script ${trigger.id}: arms a chase that needs no arming`);
    }
  }
  if (level.chase?.requiresArm && !(level.script ?? []).some((tr) => tr.steps.some((st) => st.type === 'armChase'))) {
    problems.push('the chase needs arming but no script step arms it');
  }
  // Group sensors: unique ids; every sensor controls something; every machine group has a sensor.
  const sensorIds = new Set<string>();
  const sensorGroups = new Set<string>();
  for (const sensor of level.sensors ?? []) {
    if (sensorIds.has(sensor.id)) problems.push(`duplicate sensor id ${sensor.id}`);
    sensorIds.add(sensor.id);
    sensorGroups.add(sensor.group);
  }
  const machineGroups = new Set<string>();
  for (const net of level.nets ?? []) if (net.group) machineGroups.add(net.group);
  for (const zone of level.zones) if (zone.kind === 'directional' && zone.group) machineGroups.add(zone.group);
  // A sensor may also be a call button: the script listens to it (e.g. it starts a lift).
  for (const trigger of level.script ?? []) {
    if (trigger.when.kind === 'signal' && trigger.when.name.startsWith('sensor:')) machineGroups.add(trigger.when.name.slice('sensor:'.length));
  }
  for (const group of sensorGroups) if (!machineGroups.has(group)) problems.push(`sensor group ${group} controls nothing`);
  for (const group of machineGroups) if (!sensorGroups.has(group)) problems.push(`machine group ${group} has no sensor`);
  problems.push(...validatePlatforms(level));
  if (!(level.topY < level.floorY)) problems.push('topY must be above floorY');
  return problems;
}

/** Moving platforms: unique ids, sensible timing, and a track that never runs into a wall. */
function validatePlatforms(level: LevelDef): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  (level.platforms ?? []).forEach((p, i) => {
    const name = `platform ${p.id ?? i}`;
    if (p.id) {
      if (ids.has(p.id)) problems.push(`${name}: duplicate id`);
      ids.add(p.id);
    }
    if ((p.kind === 'lift' || p.idle) && !p.id) problems.push(`${name}: a lift needs an id (the script starts it)`);
    if (!(p.travel > 0)) problems.push(`${name}: travel time must be positive`);
    if (p.kind === 'shuttle' && (p.dwell ?? MIN_PLATFORM_DWELL_S) < MIN_PLATFORM_DWELL_S) {
      problems.push(`${name}: dwell shorter than ${MIN_PLATFORM_DWELL_S} s`);
    }
    if (p.from.x === p.to.x && p.from.y === p.to.y) problems.push(`${name}: the track has no length`);
    // The platform's rectangle swept along the track must stay clear of every rectangular solid.
    const steps = 40;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps;
      const x = p.from.x + (p.to.x - p.from.x) * u;
      const y = p.from.y + (p.to.y - p.from.y) * u;
      const hit = level.solids.find(
        (s) => s.shape.kind === 'rect' && x < s.shape.x + s.shape.w && x + p.w > s.shape.x && y < s.shape.y + s.shape.h && y + p.h > s.shape.y,
      );
      if (hit) {
        problems.push(`${name}: the track runs into a solid at ${Math.round(u * 100)} % of its length`);
        break;
      }
    }
  });
  return problems;
}
