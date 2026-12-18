import { describe, expect, it } from 'vitest';
import type { RectShape } from '../../../physics/types';
import type { LevelDef } from '../../level/LevelDef';
import type { MovingPlatformDef } from '../../hazards/MovingPlatform';
import { checkSectionRoute } from '../reachability';
import { replayRoute } from '../routeReplay';

const UP = { x: 0, y: -1 };
const rect = (x: number, y: number, w: number, h: number): RectShape => ({ kind: 'rect', x, y, w, h });

/** A shaft with slick walls: from the floor nothing sticky is in reach but the platform. */
function chasm(platforms: MovingPlatformDef[]): LevelDef {
  const ledge = rect(300, -1300, 150, 18);
  return {
    floorY: 60,
    topY: -2000,
    solids: [
      { shape: rect(-40, 0, 530, 80), surface: 'SAFE_STICKY' },
      { shape: rect(-40, -2000, 40, 2000), surface: 'NON_STICKY' },
      { shape: rect(450, -2000, 40, 2000), surface: 'NON_STICKY' },
      { shape: ledge, surface: 'SAFE_STICKY' },
    ],
    zones: [],
    enemies: [],
    pulsing: [],
    shrimps: [],
    platforms,
    sections: [{ id: 'a', bottom: 0, top: -1250, spawn: { x: 100, y: -16 }, spawnNormal: UP }],
    checkpoints: [{ id: 'start', spawn: { x: 100, y: -16 }, spawnNormal: UP, activateY: 0 }],
    depth: [{ y: 0, meters: 0 }],
    finish: ledge,
    shrimpRespawnS: null,
  } as LevelDef;
}

const elevator: MovingPlatformDef = { id: 'up', kind: 'shuttle', from: { x: 180, y: -150 }, to: { x: 180, y: -1200 }, w: 90, h: 16, travel: 3, dwell: 1.4 };

describe('route bots ride moving platforms', () => {
  it('finds no route when only a platform can reach the ledge and there is none', () => {
    expect(checkSectionRoute(chasm([]), 0).passable).toBe(false);
  });

  it('lands on the platform, rides it up and climbs off, in the real runtime', () => {
    const level = chasm([elevator]);
    const route = checkSectionRoute(level, 0);
    expect(route.passable).toBe(true);
    expect(route.path.some((n) => n.ride)).toBe(true);
    const run = replayRoute(level, 0, route.path);
    expect(run.blockedAt, run.reason).toBeNull();
    expect(run.rides).toBe(1);
  }, 60_000);

  it('waits for a shuttle that is at the far end when the bot is ready', () => {
    const level = chasm([{ ...elevator, offset: 1.4 + 3 + 0.2 }]); // starts standing at the top
    const route = checkSectionRoute(level, 0);
    const run = replayRoute(level, 0, route.path);
    expect(run.blockedAt, run.reason).toBeNull();
    expect(Math.max(...run.platformWaits)).toBeGreaterThan(1);
  }, 60_000);
});
