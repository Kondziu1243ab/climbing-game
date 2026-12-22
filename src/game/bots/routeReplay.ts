import { TimeController } from '../../engine/TimeController';
import { PHYSICS_CONSTANTS as C } from '../../physics/constants';
import type { Vec2 } from '../../physics/types';
import { GameplayRuntime } from '../GameplayRuntime';
import type { LevelDef } from '../level/LevelDef';
import { aimAt, checkSectionRoute, type ReachNode, type ReachOptions, type ReachResult } from './reachability';

/**
 * Plays a route found by `checkSectionRoute` in the real gameplay runtime, with every timed
 * hazard running. Like a careful player, before each shot it may wait on the wall (in steps of
 * `waitStepS`, up to `maxWaitS`) for a moment when the shot lands where planned without a hit.
 *
 * Before each shot it re-aims from where it really landed (`aimAt`). The runtime is
 * deterministic, so each candidate wait is tried by replaying the section from its spawn with the
 * waits chosen so far.
 */

export interface ReplayOptions {
  maxWaitS?: number;
  waitStepS?: number;
  /** How close the landing must be to the planned attach point. */
  tolerance?: number;
  /** Difficulty hazard speed (1 = normal). */
  hazardSpeedMultiplier?: number;
  /** Chase speed (× base); default derived from the hazard speed. */
  chaseSpeedMultiplier?: number;
  /** Extra time spent aiming before every shot, like a human player (s). Default 0. */
  aimDelayS?: number;
}

export interface ReplayResult {
  /** Shots that landed safely, out of `path.length - 1`. */
  landed: number;
  shots: number;
  /** Chosen wait before each landed shot (s); shots at a moving platform are in `platformWaits`. */
  waits: number[];
  /** Waits before shots that land on a moving platform (the bot waits for it to come). */
  platformWaits: number[];
  /** Platform rides on the route. */
  rides: number;
  /** Simulated time of the clean run (s). */
  timeS: number;
  /** Closest the bulkhead chase came to the player during the clean run (px), or null without a chase. */
  minChaseGap: number | null;
  /** First shot no wait could make safe (index into the path), or null. */
  blockedAt: number | null;
  /** What went wrong with the blocked shot when fired without waiting. */
  reason?: string;
}

const MAX_DRAG = 200;
/** Ink refills 0.15 s after attaching; a player never shoots faster than this. */
const SETTLE_STEPS = 15;
const MAX_FLIGHT_STEPS = 60 * 4;

function pullFor(dir: Vec2, power: number): Vec2 {
  const raw = Math.pow(power, 1 / C.POWER_CURVE_EXPONENT);
  const len = C.MIN_DRAG_PX + raw * (MAX_DRAG - C.MIN_DRAG_PX) + 0.01;
  return { x: dir.x * len, y: dir.y * len };
}

interface Attempt {
  ok: boolean;
  timeS: number;
  minChaseGap?: number | null;
  reason?: string;
}

function attempt(
  level: LevelDef,
  sectionIndex: number,
  path: ReachNode[],
  waitSteps: number[],
  tolerance: number,
  speed: number,
  aimSteps: number,
  chaseSpeed: number | undefined,
): Attempt {
  let hit: string | null = null;
  const runtime = new GameplayRuntime(level, {
    time: new TimeController(),
    getPull: () => null,
    getMaxDrag: () => MAX_DRAG,
    maxHp: 99,
    inkRestoreMultiplier: 1,
    hazardSpeedMultiplier: speed,
    chaseSpeedMultiplier: chaseSpeed,
    events: { hit: (collider) => (hit ??= `hit by ${collider.id} at y=${Math.round(runtime.player.body.position.y)}`) },
  });
  // The bot proves the route with every machine running: a sensor it brushes past with ink would
  // switch currents off and change its pre-computed shots, so sensors are ignored here.
  runtime.sensors.length = 0;
  runtime.respawn();
  runtime.teleportToSection(sectionIndex);
  // Platforms called with a sensor run from the start (the bot ignores sensors, see above).
  for (const platform of runtime.platforms) if (platform.def.idle && !platform.running) platform.start();
  let steps = 0;
  let minChaseGap: number | null = null;
  const tick = () => {
    runtime.fixedUpdate(C.FIXED_DT);
    steps++;
    const chase = runtime.chase;
    if (chase?.running) {
      const gap = chase.gap(runtime.player.body.position.y);
      minChaseGap = minChaseGap === null ? gap : Math.min(minChaseGap, gap);
    }
  };
  for (let i = 0; i < waitSteps.length; i++) {
    const node = path[i + 1];
    if (node.ride) {
      // Stay attached: the platform carries the player to the other end of its track.
      const platform = runtime.platforms[node.platform!];
      const maxSteps = Math.ceil((2 * ((platform.def.dwell ?? 1) + platform.def.travel) + 2) / C.FIXED_DT);
      let arrived = false;
      for (let k = 0; k < maxSteps; k++) {
        tick();
        if (hit) return { ok: false, timeS: 0, reason: `while riding: ${hit}` };
        if (runtime.player.body.state !== 'ATTACHED') return { ok: false, timeS: 0, reason: 'fell off the platform' };
        const p = runtime.player.body.position;
        if (!platform.moving && Math.hypot(p.x - node.position.x, p.y - node.position.y) <= tolerance) {
          arrived = true;
          break;
        }
      }
      if (!arrived) return { ok: false, timeS: 0, reason: 'the platform never delivered' };
      continue;
    }
    for (let k = 0; k < SETTLE_STEPS + aimSteps + waitSteps[i]; k++) tick();
    if (hit) return { ok: false, timeS: 0, reason: `while waiting: ${hit}` };
    if (runtime.player.body.state !== 'ATTACHED') return { ok: false, timeS: 0, reason: 'not attached before the shot' };
    // Re-aim from where the player really landed (a few px off the plan changes a lot).
    const body = runtime.player.body;
    const from = { position: { ...body.position }, normal: { ...body.surfaceNormal } };
    const shot = aimAt(level, sectionIndex, from, node.position, node.shot!) ?? node.shot!;
    runtime.queueRelease(pullFor(shot.direction, shot.power));
    tick();
    for (let k = 0; k < MAX_FLIGHT_STEPS && runtime.player.body.state !== 'ATTACHED'; k++) tick();
    const p = runtime.player.body.position;
    if (hit) return { ok: false, timeS: 0, reason: hit };
    if (runtime.player.body.state !== 'ATTACHED') return { ok: false, timeS: 0, reason: 'never attached' };
    if (Math.hypot(p.x - node.position.x, p.y - node.position.y) > tolerance) {
      return { ok: false, timeS: 0, reason: `landed at ${Math.round(p.x)},${Math.round(p.y)}` };
    }
  }
  return { ok: true, timeS: steps * C.FIXED_DT, minChaseGap };
}

export function replayRoute(level: LevelDef, sectionIndex: number, path: ReachNode[], options: ReplayOptions = {}): ReplayResult {
  const maxWait = Math.round((options.maxWaitS ?? 4) / C.FIXED_DT);
  const waitStep = Math.max(1, Math.round((options.waitStepS ?? 0.1) / C.FIXED_DT));
  const tolerance = options.tolerance ?? 30;
  const speed = options.hazardSpeedMultiplier ?? 1;
  const aimSteps = Math.round((options.aimDelayS ?? 0) / C.FIXED_DT);
  const waits: number[] = [];
  let timeS = 0;
  let minChaseGap: number | null = null;
  const platforms = level.platforms ?? [];
  for (let n = 1; n < path.length; n++) {
    let chosen: number | null = null;
    const node = path[n];
    // A ride needs no wait; a shot at a moving platform may wait a whole cycle for it to come.
    const target = node.platform !== undefined ? platforms[node.platform] : null;
    const limit = node.ride ? 0 : target ? Math.max(maxWait, Math.round((2 * ((target.dwell ?? 1) + target.travel) + 0.5) / C.FIXED_DT)) : maxWait;
    // A platform stands still for at least 0.8 s: coarser steps find it just as well, much faster.
    const step = target && !node.ride ? Math.max(waitStep, Math.round(0.2 / C.FIXED_DT)) : waitStep;
    for (let w = 0; w <= limit; w += step) {
      const result = attempt(level, sectionIndex, path, [...waits, w], tolerance, speed, aimSteps, options.chaseSpeedMultiplier);
      if (result.ok) {
        chosen = w;
        timeS = result.timeS;
        minChaseGap = result.minChaseGap ?? null;
        break;
      }
    }
    if (chosen === null) {
      const reason = attempt(level, sectionIndex, path, [...waits, 0], tolerance, speed, aimSteps, options.chaseSpeedMultiplier).reason;
      return { landed: n - 1, shots: path.length - 1, ...split(path, waits), timeS, minChaseGap, blockedAt: n, reason };
    }
    waits.push(chosen);
  }
  return { landed: path.length - 1, shots: path.length - 1, ...split(path, waits), timeS, minChaseGap, blockedAt: null };
}

/** Waits (steps, one per node after the first) → seconds, split into wall waits and platform waits. */
function split(path: ReachNode[], waits: number[]): Pick<ReplayResult, 'waits' | 'platformWaits' | 'rides'> {
  const out = { waits: [] as number[], platformWaits: [] as number[], rides: 0 };
  waits.forEach((w, i) => {
    const node = path[i + 1];
    if (node.ride) out.rides++;
    else if (node.platform !== undefined) out.platformWaits.push(w * C.FIXED_DT);
    else out.waits.push(w * C.FIXED_DT);
  });
  return out;
}

/**
 * Search settings tried in turn by `findPlayableRoute`. The route search takes the first route it
 * finds, and a route can be fragile (a landing that a real run misses by a few px); a level is
 * passable when *some* route can be played, so the next settings pick a different route.
 */
const ROUTE_SEARCH_VARIANTS: readonly ReachOptions[] = [
  {},
  { angles: 36 },
  { angles: 44 },
  { angles: 48 },
  { cell: 18 },
  { cell: 26 },
  { angles: 32, powers: [1, 0.8, 0.55, 0.35] },
  { angles: 60, powers: [1, 0.85, 0.7, 0.55, 0.4] },
];

export interface PlayableRoute {
  route: ReachResult;
  run: ReplayResult;
  /** How many search settings were tried (1 = the default one worked). */
  attempts: number;
}

/**
 * Finds a route for a section that the real runtime can play with every hazard running: the first
 * search variant whose route replays cleanly. When none does, returns the default variant's result
 * (so the failure message is the usual one). It lets go of the thread after every variant: a search
 * takes tens of seconds, and Vitest's worker gives up when it cannot report for 60 s.
 */
export async function findPlayableRoute(
  level: LevelDef,
  sectionIndex: number,
  replay: ReplayOptions = {},
  variants: readonly ReachOptions[] = ROUTE_SEARCH_VARIANTS,
): Promise<PlayableRoute> {
  let first: PlayableRoute | null = null;
  for (let i = 0; i < variants.length; i++) {
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    const route = checkSectionRoute(level, sectionIndex, variants[i]);
    if (!route.passable) {
      first ??= { route, run: { landed: 0, shots: 0, waits: [], platformWaits: [], rides: 0, timeS: 0, minChaseGap: null, blockedAt: 0, reason: 'no route' }, attempts: i + 1 };
      continue;
    }
    const run = replayRoute(level, sectionIndex, route.path, replay);
    const result = { route, run, attempts: i + 1 };
    if (run.blockedAt === null) return result;
    first ??= result;
  }
  return first!;
}
