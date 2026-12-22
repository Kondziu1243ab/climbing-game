import { describe, expect, it } from 'vitest';
import { TimeController } from '../../../../engine/TimeController';
import { GameplayRuntime } from '../../../../game/GameplayRuntime';
import { PHYSICS_CONSTANTS as C } from '../../../../physics/constants';
import { CP10_Y, CP9_Y, LANES, RIVER_LEDGES, STRETCHES, type Stretch } from '../level3Currents';
import { LEVEL3 } from '../level3Script';

/**
 * The river can be crossed: from each ledge a shot into a current and leaps through the reef's
 * windows reach the next ledge without a sting. Real shots in the real simulation.
 */

const R = C.PLAYER_PHYSICS_R;
const DT = 1 / 60;
type Lane = keyof typeof LANES;
interface Shot {
  at: number;
  angle: number;
  power: number;
}

const STARTS = [{ x: 110, y: CP9_Y }, ...RIVER_LEDGES.map((l) => ({ x: l.x + l.w / 2, y: l.y }))];
const GOALS = [...RIVER_LEDGES.map((l) => l.y), CP10_Y];

/** Stands on a ledge, fires the shots at their frames and runs `frames` frames. */
function play(from: { x: number; y: number }, shots: Shot[], frames: number, landed = false): GameplayRuntime {
  const r = new GameplayRuntime(LEVEL3, { time: new TimeController(), getPull: () => null, getMaxDrag: () => 200, maxHp: 3, inkRestoreMultiplier: 1, hazardSpeedMultiplier: 1, difficultyRank: 1 });
  r.respawn();
  r.restartAtCheckpoint(8);
  Object.assign(r.player.body, { position: { x: from.x, y: from.y - R - 1 }, velocity: { x: 0, y: 0 }, state: 'SWIMMING', canAttach: true });
  for (let i = 0; i < 18; i++) r.fixedUpdate(DT);
  for (let i = 0; i < frames; i++) {
    const s = shots.find((x) => x.at === i);
    if (s) {
      const drag = C.MIN_DRAG_PX + (200 - C.MIN_DRAG_PX) * s.power ** (1 / C.POWER_CURVE_EXPONENT);
      r.queueRelease({ x: -Math.cos(s.angle) * drag, y: -Math.sin(s.angle) * drag });
    }
    r.fixedUpdate(DT);
    if (landed && i > 60 && r.player.body.state === 'ATTACHED') break;
  }
  return r;
}

const inLane = (r: GameplayRuntime, lane: Lane) => Math.abs(r.player.body.position.x - LANES[lane]) < 70;
const other = (lane: Lane): Lane => (lane === 'left' ? 'right' : 'left');

/** The opening shot into the free current of the first urchin. */
function* openings(i: number, stretch: Stretch): Generator<Shot> {
  const lane = other(stretch.urchins[0].lane);
  for (const power of [0.6, 0.75, 0.9]) {
    for (let a = 6; a <= 54; a += 3) {
      const shot = { at: 0, angle: (a / 60) * Math.PI, power };
      const r = play(STARTS[i], [shot], 100);
      if (r.player.stats.hits === 0 && inLane(r, lane) && r.player.body.position.y < stretch.from - 40) yield shot;
    }
  }
}

/** Leaps that change the current between urchin `k - 1` and urchin `k`. */
function* leaps(i: number, stretch: Stretch, k: number, shots: Shot[]): Generator<Shot> {
  const lane = other(stretch.urchins[k].lane);
  const toRight = lane === 'right';
  for (let at = shots[shots.length - 1].at + 10; at < 500; at += 6) {
    for (const power of [0.35, 0.55, 0.75]) {
      for (const deg of [20, 45]) {
        const shot = { at, angle: ((toRight ? 180 - deg : deg) * Math.PI) / 180, power };
        const r = play(STARTS[i], [...shots, shot], at + 70);
        const y = r.player.body.position.y;
        if (r.player.stats.hits === 0 && inLane(r, lane) && y < stretch.urchins[k - 1].y - 40 && y > stretch.urchins[k].y + 70) yield shot;
      }
    }
  }
}

function cross(i: number, stretch: Stretch, shots: Shot[], k: number): boolean {
  if (k === stretch.urchins.length) {
    const r = play(STARTS[i], shots, 1200, true);
    return r.player.stats.hits === 0 && Math.abs(r.player.body.position.y - (GOALS[i] - R)) < 3;
  }
  if (stretch.urchins[k].lane === stretch.urchins[k - 1].lane) return cross(i, stretch, shots, k + 1);
  let tries = 0;
  for (const leap of leaps(i, stretch, k, shots)) {
    if (cross(i, stretch, [...shots, leap], k + 1)) return true;
    if (++tries === 6) break;
  }
  return false;
}

describe('level 3: the river (slow)', () => {
  it.each(STRETCHES.map((s, i) => [i, s] as const))('stretch %i can be crossed without a sting', (i, stretch) => {
    let tries = 0;
    for (const opening of openings(i, stretch)) {
      if (cross(i, stretch, [opening], 1)) return;
      if (++tries === 4) break;
    }
    expect.fail('no way across');
  }, 90_000);
});
